import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';

// https://astro.build/config
export default defineConfig({
	site: 'https://saffronsharklabs.com/', // Your public domain, e.g.: https://my-site.dev/. Used to generate sitemaps and canonical URLs.
	integrations: [
		// The contact form's post-submit page is not a page anyone should land on from search.
		sitemap({ filter: page => !page.endsWith('/company/thanks/') }),
		icon(),
	],
});
