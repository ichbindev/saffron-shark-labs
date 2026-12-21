# Migrating from npm to pnpm

**Status: done.** This is a record of the migration, not a plan. The repo uses
pnpm today: `pnpm-lock.yaml` is the committed lockfile, `packageManager` in
`package.json` pins the version, and `package-lock.json` is gone.

Kept because the reasoning behind a few of the odder files — `pnpm-workspace.yaml`
in a repo with no workspaces, the ordering inside `ci.yml` — is not obvious from
the files themselves, and because the "what went wrong" notes below are the part
worth having if the repo ever changes package manager again.

## Why it was a small job here

The site has no workspaces, no runtime dependencies, and fourteen
devDependencies. The only consumers of the package manager are Vercel and CI,
and both are one line each.

The one thing that genuinely bites: **two lockfiles in the repo break the Vercel
build**, because Vercel picks its package manager by which lockfile it finds.
`package-lock.json` was deleted in the same commit that added `pnpm-lock.yaml`.

## What was done

1. **Generated the lockfile from the existing one**, so resolved versions did not
   move:

   ```bash
   corepack enable
   pnpm import          # reads package-lock.json -> pnpm-lock.yaml
   rm package-lock.json
   rm -rf node_modules
   pnpm install
   ```

2. **Pinned the package manager** so CI, Vercel, and contributors all agree —
   `"packageManager": "pnpm@12.29.0"` in `package.json`, the version
   `corepack enable` installed. Vercel reads this field if its lockfile
   detection picks the wrong pnpm version.

3. **Changed the pre-commit hook command** off `npx`, which is npm's runner, to
   `pnpm exec pretty-quick --staged`, then re-ran `pnpm exec simple-git-hooks` to
   rewrite `.git/hooks/pre-commit`. It is `exec` and not `dlx` on purpose: `dlx`
   ignores the installed copy and fetches the latest `pretty-quick` and Prettier,
   so the hook could format differently from the locked Prettier `pnpm lint` runs.

4. **Changed the `check` script** to `pnpm lint && pnpm typecheck && pnpm test`;
   it shelled out to `npm run` before.

5. **`vercel.json`:** `"buildCommand": "pnpm build"`.

6. **`.github/workflows/ci.yml`:** added `pnpm/action-setup@v4` _before_
   `setup-node`, or the `cache: pnpm` line has no pnpm to find. `npm ci` became
   `pnpm install --frozen-lockfile` and each `npm run <x>` step became
   `pnpm <x>`. Still validation-only — Vercel's Git integration deploys.

7. **Deleted `.npmrc`.** Its only line was `shamefully-hoist=true`, a pnpm-only
   setting added in anticipation and inert under npm. It flattens `node_modules`
   and defeats most of what pnpm's strict layout buys you, so the install was
   tried without it first. One phantom dependency surfaced — see below — and the
   fix was to declare it, not to put the hoisting back.

8. **Added `sharp` as a direct devDependency** at the version already in the
   lockfile (0.35.4), so nothing moved.

9. **Swapped `package-lock.json` for `pnpm-lock.yaml` in `.prettierignore`.**
   Prettier formats `.yaml` and will happily reformat a generated lockfile that
   pnpm then rewrites on the next install.

10. **Updated the docs** that named npm: `AGENTS.md` (Tech Stack, Commands,
    Things to Avoid — the "do not install with pnpm" bullet now reads the other
    way round), `conventions/site-config-and-assets.md` (Build and deploy) and
    `conventions/testing.md` (the command column).

## The phantom dependency: `sharp`

`astro:assets` optimizes the four content images at build time through `sharp`,
which the repo never declared — it is an optional dependency of `astro`, and
npm's flat tree hoisted it to the top-level `node_modules` where Astro's image
service could resolve it. Under pnpm's strict layout it is not visible from the
project root, and the build fails every image with
`MissingSharp: Could not find Sharp`, then exits 1.

The fix is `sharp` as a direct devDependency, pinned to the 0.35.4 the lockfile
already resolved. Astro's own error message asks for exactly this. Reaching for
`shamefully-hoist=true` instead would have hidden it again.

**This one got through local verification, and the reason is worth knowing.**
The migration was done in a git worktree under `.claude/worktrees/` _inside_ the
main checkout, whose `node_modules` was still the old flat npm one. Node resolves
`node_modules` by walking up parent directories, so the build in the worktree
found the parent's hoisted `sharp` and optimized the images happily. CI, with
nothing above the checkout, failed. If you are verifying an install-layout change
from a worktree nested inside the repo, build a clean copy somewhere outside the
tree — `git ls-files | tar` into a temp directory, install, build — or you are
testing the parent's `node_modules`.

## The other surprise: `pnpm-workspace.yaml`

pnpm refuses to run a dependency's install scripts unless it is listed, and
exits with `ERR_PNPM_IGNORED_BUILDS` rather than skipping them quietly. Two
packages here have postinstall scripts that also ran under npm: `esbuild`
fetches its platform binary and `simple-git-hooks` writes
`.git/hooks/pre-commit`. Both are allowed in `pnpm-workspace.yaml`:

```yaml
allowBuilds:
  esbuild: true
  simple-git-hooks: true
```

That file is **not** a workspace manifest — this repo has no workspaces. From
pnpm 10 onward it is simply where pnpm reads settings from; the `pnpm` field in
`package.json` is no longer read, and pnpm warns if you put the setting there.
The key is `allowBuilds` on pnpm 12; older majors spell it
`onlyBuiltDependencies` as a list.

## Verifying a change to the toolchain

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm build
pnpm test:build
```

`test:build` reads `dist/`, so it has to come after the build. The Vercel
preview deployment is the only check this list cannot do locally — confirm it
builds green before merging anything that touches install or build config.
