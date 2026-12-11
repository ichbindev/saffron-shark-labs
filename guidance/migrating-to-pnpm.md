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
   `pnpm dlx pretty-quick --staged`, then re-ran `pnpm exec simple-git-hooks` to
   rewrite `.git/hooks/pre-commit`.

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
   tried without it first — and nothing failed to resolve. No phantom
   dependencies surfaced; `astro check` found its types.

8. **Swapped `package-lock.json` for `pnpm-lock.yaml` in `.prettierignore`.**
   Prettier formats `.yaml` and will happily reformat a generated lockfile that
   pnpm then rewrites on the next install.

9. **Updated the docs** that named npm: `AGENTS.md` (Tech Stack, Commands,
   Things to Avoid — the "do not install with pnpm" bullet now reads the other
   way round), `conventions/site-config-and-assets.md` (Build and deploy) and
   `conventions/testing.md` (the command column).

## The one surprise: `pnpm-workspace.yaml`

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
