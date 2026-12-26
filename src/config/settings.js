/*
 * The theme switcher is a testing aid: `pnpm dev` and Vercel preview deploys get
 * it, every other build follows the visitor's system preference. It is opt-in
 * so that a build which cannot tell where it is running leaves it out.
 */
const enableThemeSwitcher =
	import.meta.env.DEV || process.env.VERCEL_ENV === 'preview';

export default {
	title: `Saffron Shark Labs`,
	description: `Software done right.`,
	url: `https://saffronsharklabs.com`, // No trailing slash!
	name: `Saffron Shark Labs`, // The short name of the business or brand name. Used for things like the copyright in the footer.
	enableThemeSwitcher,
};
