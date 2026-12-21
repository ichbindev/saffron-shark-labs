/*
 * Theme preview icons for the switcher, as plain SVG strings.
 *
 * They live here rather than coming from astro-icon because the switcher is a
 * custom element: its shadow DOM is built at runtime and cannot render an
 * Astro component.
 *
 * Each icon is a circle split into arcs. Keep the paths as short arc commands:
 * the footer script must stay under Vite's 4kB inline limit, or it ships as a
 * separate .js file and test/build/output.test.ts fails.
 */

export const classicThemeIcon = `<svg
	width="24"
	height="24"
	viewBox="0 0 24 24"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
>
	<circle cx="12" cy="12" r="12" fill="#F2F2F2" />
	<path
		d="M12 22a10 10 0 0 1 0-20z"
		fill="#f4e8c5"
	/>
	<path
		d="M22 12a10 10 0 0 1-10 10V12z"
		fill="#1987b6"
	/>
	<path
		d="M12 2a10 10 0 0 1 10 10H12z"
		fill="#f2a123"
	/>
</svg>`;

export const darkThemeIcon = `<svg
	width="24"
	height="24"
	viewBox="0 0 24 24"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
>
	<circle cx="12" cy="12" r="12" fill="#F2F2F2" />
	<path
		d="M12 22a10 10 0 0 1 0-20z"
		fill="#1987b6"
	/>
	<path
		d="M22 12a10 10 0 0 1-10 10V12z"
		fill="#203422"
	/>
	<path
		d="M12 2a10 10 0 0 1 10 10H12z"
		fill="#f2a123"
	/>
</svg>`;
