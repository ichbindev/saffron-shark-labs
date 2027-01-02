# AGENTS.md

Guidelines for AI agents working in this repository.

## Project Overview

**Saffron Shark Labs** is the public marketing site for a software development and consulting company. It is a small, static, content-first site — a handful of pages, no backend, no database, no auth. It is built on the [Odyssey theme](https://github.com/treefarmstudio/odyssey-theme) for Astro and deployed to Vercel from `main`.

Because the site is small and static, the bar for changes is different from an application repo: keep the dependency footprint flat, keep pages hand-written, and prefer editing an existing component over introducing a new abstraction.

## Tech Stack

- **Framework:** Astro 7 (static output, file-based routing)
- **Components:** `.astro` files, plus one plain custom element (`theme-switcher`, in dev and preview deploys only). No client framework — see "Things to Avoid".
- **Styling:** Plain CSS — global stylesheets in `src/styles/` plus Astro scoped `<style>` blocks. No Tailwind, no CSS framework, no preprocessor.
- **Icons:** `astro-icon` with the `@iconify-json/ic` and `@iconify-json/mdi` sets
- **Images:** `astro:assets` — content images live in `src/assets/` and are re-encoded to webp at build time. `sharp` is a direct devDependency: it does the encoding, and under pnpm it has to be declared rather than inherited from `astro`.
- **Content:** none — no content collections, no Markdown routes; every page is hand-written `.astro`. `@astrojs/mdx` was removed as unused, so adding a blog means adding it back.
- **Package Manager:** pnpm, pinned by `packageManager` in `package.json` (`pnpm-lock.yaml` is the committed lockfile; Vercel runs `pnpm build`)

## Commands

```bash
pnpm install       # Install dependencies (also installs the pre-commit hook)
                   # Needs Node >=22.23.4 — see `engines` and `.nvmrc`
pnpm dev           # Dev server (localhost:4321)
pnpm build         # Production build to dist/
pnpm preview       # Serve the built dist/ locally (localhost:4322)
pnpm lint          # Prettier in check mode
pnpm format        # Prettier over the whole repo
pnpm typecheck     # astro check
pnpm test          # Unit + component tests (fast, no build needed)
pnpm test:build    # Checks against the built dist/ — run `pnpm build` first
pnpm check         # lint + typecheck + test
```

Run `pnpm check` before you commit, and `pnpm build && pnpm test:build` as well if you touched anything that reaches the built page. A pre-commit hook runs `pretty-quick --staged`, so formatting is enforced on commit — but it does not run the tests. CI runs all of it.

If a change is visual, also run `pnpm dev` and look at the affected page **in both light and dark theme** (the footer switcher is there in dev, not in production); most of this repo's styling bugs only showed up in one of them.

## Code Conventions

- **Formatting:** Prettier with `prettier-plugin-astro`. Tabs for indentation, single quotes, semicolons, `arrowParens: "avoid"`. The whole repo is formatted and `pnpm lint` enforces it, so never reformat a file wholesale as part of an unrelated change — there is nothing left to clean up and it only buries the real diff.
- **Imports:** `src/components/odyssey-theme.js` is a barrel re-exporting the theme's shared components. Import from `@components/odyssey-theme` for anything it exports; use a relative path for components it does not (the hero sections, `ContactForm`, `Logo`, `BaseHead`). Path aliases are declared in `tsconfig.json` (`@components/*`, `@config/*`, `@layouts/*`, `@pages/*`, `@styles/*`, `@utils/*`).
- **Components are props-in, slots-out.** Destructure `Astro.props` at the top of the frontmatter, give optional props defaults inline, and expose content through named `<slot>`s rather than string props. See `src/components/sections/heros/TextAndImageHero.astro` for the pattern.
- **Build conditional class lists with a filtered array**, never string interpolation — `${prop && 'cls'}` inside a template literal stringifies to `undefined` and ships that to production. See `conventions/astro-components.md`.
- **Order every component the same way:** frontmatter, then markup, then `<style>`.
- **Styles are colocated and scoped.** A component's CSS lives in its own `<style>` block. Only put a rule in `src/styles/` if it genuinely applies site-wide.
- **Colors, spacing, radii, and fonts come from CSS custom properties** defined in `src/styles/theme.css`. Never hard-code a hex color in a component — the site has a light/dark theme switcher and a literal color breaks one of them.
- **No client-side JavaScript unless the feature requires it.** Pages ship zero JS by default; keep it that way. The few scripts that exist, and why each one earns its place, are listed in `conventions/astro-components.md`.
- **TypeScript is optional here.** Config files (`src/config/*.js`), the icons module, and helpers are plain JavaScript. `.astro` frontmatter is TypeScript-capable and a few components declare `export interface Props`, but most do not. Match the file you are editing rather than converting it.

## Key Directories

| Path                          | Purpose                                                             |
| ----------------------------- | ------------------------------------------------------------------- |
| `src/pages/`                  | Routes — file path is the URL. `404.astro` is the not-found page.   |
| `src/layouts/`                | `Base.astro` (html shell) and `Page.astro` (header + footer chrome) |
| `src/components/core/`        | Header, Footer, Container, SkipLink, YouTubeEmbed                   |
| `src/components/sections/`    | Page-level content blocks, including `heros/`                       |
| `src/components/form-fields/` | Input, select, textarea primitives                                  |
| `src/components/forms/`       | Assembled forms (`ContactForm.astro`)                               |
| `src/assets/`                 | Content images — optimized at build time by `astro:assets`          |
| `src/config/`                 | Site settings, nav items, footer lists and socials                  |
| `src/styles/`                 | `index.css` imports reset → theme → typography → global             |
| `public/`                     | Fonts, favicon, `social.png` — served verbatim, never optimized     |
| `test/`                       | `unit/`, `components/`, `build/` — see `conventions/testing.md`     |
| `dist/`                       | Build output — gitignored, never edit                               |

## Conventions

Before writing code, check the relevant conventions file:

| Topic                          | File                                    |
| ------------------------------ | --------------------------------------- |
| Writing and using components   | `conventions/astro-components.md`       |
| CSS, themes, responsive design | `conventions/styling-and-theming.md`    |
| Adding or editing a page, SEO  | `conventions/pages-and-seo.md`          |
| The contact form               | `conventions/forms.md`                  |
| Site config, images, fonts     | `conventions/site-config-and-assets.md` |
| Writing and running tests      | `conventions/testing.md`                |

One-off how-tos live in `guidance/`:

| Topic                      | File                            |
| -------------------------- | ------------------------------- |
| How the repo moved off npm | `guidance/migrating-to-pnpm.md` |

## Things to Avoid

- Do not edit anything in `dist/` — it is generated by `pnpm build` and gitignored.
- Do not install with `npm` or `yarn`. `pnpm-lock.yaml` is the lockfile Vercel builds from, and Vercel picks its package manager by which lockfile it finds; a stray `package-lock.json` will break the build. Run `corepack enable` once and pnpm comes from the `packageManager` field.
- Do not add a CSS framework, a UI library, or a client-side framework to solve a problem plain CSS and an `.astro` file can solve. The site ships **zero external JavaScript files** — every script is small enough that Astro inlines it — and `test/build/output.test.ts` fails if a `.js` bundle or a framework island appears. Lit was here for exactly one component and cost ~29kB across four requests to render two buttons.
- Do not hard-code colors, font sizes, or radii — use the custom properties in `src/styles/theme.css` and `src/styles/typography.css`.
- Do not add tracking, analytics, or third-party scripts without being asked. `BaseHead.astro` has an empty analytics slot already guarded against `localhost`; leave it empty unless the change is specifically to add analytics.
- Do not delete the honeypot field in `ContactForm.astro`. It looks like dead code and is not — see `conventions/forms.md`.
- Do not put a content image in `public/`. It skips build-time optimization entirely — the four images that were there totalled 3.7MB and now ship as 347kB of webp. `test/build/output.test.ts` fails if one reappears. See `conventions/site-config-and-assets.md`.
- Do not leave commented-out blocks of markup behind. `index.astro` already carries one; don't add more.
