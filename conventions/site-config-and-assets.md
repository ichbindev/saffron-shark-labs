# Site Config and Assets

## `src/config/`

Content that appears in more than one place lives here, not inline in a component.

### `settings.js` — default export

```js
export default {
	title: `Saffron Shark Labs`,
	description: `Software done right.`,
	url: `https://saffronsharklabs.com`, // No trailing slash!
	name: `Saffron Shark Labs`,
	enableThemeSwitcher, // computed, see below
};
```

- `title` / `description` are the fallbacks `BaseHead.astro` uses when a page passes no `seo`.
- `url` has **no trailing slash**, and `test/unit/config.test.js` enforces that. Note that `site` in `astro.config.mjs` _does_ have one, and that is the value canonical URLs and the sitemap are actually built from. Changing the domain means changing both.
- `enableThemeSwitcher` is true under `pnpm dev` and on Vercel preview deploys (`VERCEL_ENV=preview`), false in every other build, including a local `pnpm build`. When false, neither the footer switcher nor its script is in the output and the site follows the system preference. To build the preview variant locally, run `VERCEL_ENV=preview pnpm build`; `pnpm test:build` expects the production variant.

Every setting here has to be read by something. `showPlug` used to live in this file and controlled nothing — the footer's only use of it was commented out — so it and the `Plug.astro` component it gated were both removed.

### `nav.js` — named export `nav`

Header links, each `{ title, slug }`. Slugs are absolute paths (`/company/about`). Adding a page does not add it here; do it explicitly.

### `footer.js` — named exports `footerSocials` and `footerLists`

`footerSocials` entries are `{ name, url, icon }` where `icon` is an Iconify name (`mdi:github`). `footerLists` is an array of `{ title, items: [{ title, slug }] }` link columns.

Both configs are consumed in `Page.astro` and passed down as props — components never import config directly. `BaseHead.astro` importing `settings.js` is the one exception, because it has no parent to receive props from.

## Icons

Use `astro-icon`, not inline SVG:

```astro
import {Icon} from 'astro-icon/components';

<Icon name="ic:baseline-chevron-right" />
<Icon name="mdi:github" width={24} height={24} />
```

Only the `ic` and `mdi` icon sets are installed. Using a name from another set means adding an `@iconify-json/*` devDependency — check whether an equivalent already exists in `ic` or `mdi` first.

The theme switcher imports its own SVG strings from `src/components/theme-switcher/icons.ts`, because a custom element's shadow DOM cannot use the Astro component. That file is the only place a hand-pasted SVG belongs. (`src/icons/icons.js` held four more, imported by nothing, and was deleted.)

Pass icon dimensions as numbers (`width={24}`), not strings (`width="24px"`) — `astro-icon` types them as numbers, and `pnpm typecheck` fails on the string form.

## Images: `src/assets/`, not `public/`

**Every content image goes in `src/assets/`, is imported, and is rendered through `astro:assets`.** Astro re-encodes it to webp at build time, at the width you ask for, and emits a content-hashed filename that can be cached forever. The four images this site uses were 3.7MB of jpeg/png in `public/`; the same images now ship as 347kB — the logo alone went from 431kB to 3kB.

```astro
---
import { Image } from 'astro:assets';
import aboutImage from '../../assets/images/about/about.jpeg';
---

<Image src={aboutImage} alt="…" width={1200} format="webp" loading="eager" />
```

An image referenced by path from `public/` skips all of that, so `test/build/output.test.ts` fails if any `<img>` on a built page has a `src` outside `/_astro/`.

- **Always pass `width`.** The sources are 2400px squares; 1200 is already 2× the largest display size on this site. Without it Astro emits the image at full size.
- **Let the component set `width`/`height` on the tag.** They are the intrinsic dimensions and they are what stops the page reflowing as the image loads; a build test enforces that both are present.
- **`loading="eager"` / `fetchpriority="high"` on above-the-fold heroes.** They are the largest contentful paint; lazy-loading them makes the page slower, not faster.
- **Every image needs real `alt` text**, and where a `<picture>` swaps variants, the one `alt` has to describe all of them.

The shark art on the home page, below the aquarium hero, has two variants that follow the theme. `index.astro` calls `getImage()` for both and renders a `<picture>` whose `<source media="(prefers-color-scheme: dark)">` holds the night one, so no script is needed. Where the theme switcher is enabled, it rewrites that `media` attribute to force a variant.

## `public/`

Served verbatim at the site root and **never processed**. Only four kinds of file belong here:

- `public/assets/fonts/` — Lato and Roboto Serif, self-hosted as `.woff2` + `.woff`, declared in `src/styles/typography.css` with `font-display: swap`. Self-hosting is deliberate: no Google Fonts request at runtime. Adding a weight means adding both file formats and an `@font-face` block.
- `public/favicon.png` — referenced by a literal `<link rel="icon">` path.
- `public/social.png` — the default Open Graph card. It has to stay at a stable, unhashed URL because it is resolved against `Astro.site` and handed to crawlers.
- `public/robots.txt` — allows everyone except the crawlers under "Blocked crawlers" below, and points at the sitemap. It is a static file because nothing in it changes between builds.

`assets/` at the repo root (not `public/assets/`) holds two README badge SVGs from the upstream theme and is not part of the site.

`test/build/output.test.ts` fails if a built page references an image or font that is not in `dist/`, so a typo'd path is caught in CI rather than in production.

## Build and deploy

**Production is served by Vercel** — `curl -I https://saffronsharklabs.com` answers `server: Vercel`. `vercel.json` is the only deploy config in the repo, and it is the one that takes effect: **a redirect or header has to go there to reach production.** It declares `framework`, `buildCommand` (`pnpm build`) and `outputDirectory` explicitly rather than leaning on Vercel's auto-detection, so the build is the same one CI runs.

Deploys come from Vercel's Git integration, not from GitHub Actions — a push to `main` ships, a pull request gets a preview URL. `.github/workflows/ci.yml` only validates (lint, typecheck, tests, build, build-output tests); it never deploys, and it should stay that way or the site gets built twice.

`@astrojs/sitemap` v3 emits `dist/sitemap-index.xml` and `dist/sitemap-0.xml` from `site` in `astro.config.mjs`, where the v0.1 this repo used before emitted a single `sitemap.xml`. `vercel.json` redirects the old URL to the new index so anything already pointing at it keeps working — Search Console submissions, crawler caches. **If you resubmit the sitemap to Search Console, submit `/sitemap-index.xml`.**

**Blocked crawlers.** Meta's AI crawler, `meta-externalagent`, is blocked twice: `public/robots.txt` asks it to stay away, and a `routes` entry in `vercel.json` has Vercel's firewall deny it by user agent. The deny rule skips `/robots.txt` on purpose, so that it does not stop the crawler reading that it is unwanted. Firewall rules set in the Vercel dashboard apply as well and are not in this repo: as of December 2026 something there also denies this crawler, GPTBot and ClaudeBot, on every path including `/robots.txt`. Do not widen the match to other Meta agents: `facebookexternalhit` builds the link previews on Facebook and other Meta apps. `pnpm preview` ignores `vercel.json`, so the deny rule can only be seen working on a Vercel deploy.

Dependencies are installed with pnpm: `pnpm-lock.yaml` is the committed lockfile and the only one in the repo — Vercel picks its package manager by which lockfile it finds, so a second one breaks the build — and `packageManager` in `package.json` pins the pnpm version Vercel and CI use. `pnpm-workspace.yaml` is not a workspace manifest; it is where pnpm 10+ reads settings from, and it lists the two dependencies allowed to run postinstall scripts.

Node is pinned to >=22.23.4 in `engines` (Astro 7.5's minimum) — Vercel reads that field to pick its Node version. `.nvmrc` pins the same major locally, and CI runs Node 22.

`dist/`, `node_modules/` and `.astro/` are gitignored; `.astro/` is generated by `astro sync` and by every build.
