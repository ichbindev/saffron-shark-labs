import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/*
 * Meta's AI crawler is blocked by robots.txt and by a firewall rule in
 * vercel.json. Neither shows up in a local build, and a pattern that is too
 * broad would silently kill link previews, so pin both down here.
 */
const { routes } = JSON.parse(readFileSync('vercel.json', 'utf8'));
const rule = routes.find(route => route.mitigate?.action === 'deny');

const denies = (path, userAgent) =>
	new RegExp(`^(?:${rule.src})$`).test(path) &&
	new RegExp(`^(?:${rule.has[0].value.re})$`).test(userAgent);

const metaAgent =
	'meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)';

describe('the meta-externalagent block', () => {
	it('matches on the user agent header only', () => {
		expect(rule.has).toHaveLength(1);
		expect(rule.has[0]).toMatchObject({ type: 'header', key: 'user-agent' });
	});

	it.each(['/', '/company/about', '/sitemap-index.xml', '/social.png'])(
		'denies %s',
		path => {
			expect(denies(path, metaAgent)).toBe(true);
			expect(denies(path, 'Meta-ExternalAgent/1.1')).toBe(true);
		},
	);

	it('leaves robots.txt readable so the crawler can learn to stop', () => {
		expect(denies('/robots.txt', metaAgent)).toBe(false);
	});

	it.each([
		'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
		'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
	])('lets %s through', userAgent => {
		expect(denies('/', userAgent)).toBe(false);
	});

	it('is also stated in robots.txt', () => {
		expect(readFileSync('public/robots.txt', 'utf8')).toMatch(
			/^User-agent: meta-externalagent\nDisallow: \/$/m,
		);
	});
});
