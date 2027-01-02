import { beforeAll, describe, expect, it } from 'vitest';
import SharkTank from '../../src/components/SharkTank.astro';
import { render } from '../helpers/render';

describe('SharkTank', () => {
	let html: string;
	let document: Document;

	beforeAll(async () => {
		({ html, document } = (await render(SharkTank)) as never);
	});

	it('is hidden from assistive tech and has nothing to focus', () => {
		expect(
			document.querySelector('.shark-tank')?.getAttribute('aria-hidden'),
		).toBe('true');
		expect(document.querySelectorAll('a, button, [tabindex]')).toHaveLength(0);
	});

	it('ships the generated choreography', () => {
		for (const name of ['shark-swim', 'school-scatter', 'crab-walk']) {
			expect(html).toContain(`@keyframes ${name}{`);
		}
	});

	it('uses no script', () => {
		expect(document.querySelector('.shark-tank script')).toBeNull();
	});

	// SVG animation ignores reduced motion, so each bending piece has a still twin.
	it('gives every bending piece a still drawing for reduced motion', () => {
		const moving = document.querySelectorAll('.swim-path').length;
		expect(moving).toBeGreaterThan(0);
		expect(document.querySelectorAll('.swim-path--still')).toHaveLength(moving);
	});

	it('gives every SVG id once, and points only at ids that exist', () => {
		const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const [, id] of html.matchAll(/url\(#([\w-]+)\)/g)) {
			expect(ids).toContain(id);
		}
	});
});
