import { describe, expect, it } from 'vitest';
import { curve, keyframes, passFrames } from '../../src/utils/keyframes.js';
import { bendPoint, swimFrames } from '../../src/utils/swim-path.js';
import {
	CLOCK,
	SCHOOL_ARRIVES,
	passes,
	turtle,
} from '../../src/components/reef/choreography.js';

describe('curve', () => {
	const at = curve([
		[0, 0],
		[1, 10],
		[2, 12],
		[4, 4],
	]);

	it('passes through its points and holds steady outside them', () => {
		expect([at(-1), at(0), at(1), at(2), at(4), at(9)]).toEqual([
			0, 0, 10, 12, 4, 4,
		]);
	});

	it('never overshoots', () => {
		for (let t = 0; t <= 4; t += 0.05) {
			expect(at(t)).toBeGreaterThanOrEqual(0);
			expect(at(t)).toBeLessThanOrEqual(12);
		}
	});
});

describe('keyframes', () => {
	it('sorts frames and holds the ends out to 0% and 100%', () => {
		expect(
			keyframes('blink', 10, [
				[5, 'opacity:0'],
				[2, 'opacity:1'],
			]),
		).toBe(
			'@keyframes blink{0%{opacity:1}20%{opacity:1}50%{opacity:0}100%{opacity:0}}',
		);
	});
});

describe('swimFrames', () => {
	const line = 'M 62 300 L 1386 300 Z';

	it('ends where it began, so the tail beat loops without a jump', () => {
		const frames = swimFrames(line);
		expect(frames).toHaveLength(9);
		expect(frames.at(-1)).toBe(frames[0]);
	});

	it('keeps the same commands in every frame, as SVG needs to blend them', () => {
		const shapes = swimFrames('M 400 300 C 600 250 800 250 1000 300 Z').map(d =>
			d.replace(/[^A-Z]/g, ''),
		);
		expect(new Set(shapes).size).toBe(1);
	});

	it('bends the tail and leaves the head still', () => {
		expect(bendPoint([1200, 300], 1)).toEqual([1200, 300]);
		expect(bendPoint([62, 300], 1)).not.toEqual(bendPoint([62, 300], 3));
	});

	it('refuses path commands it cannot bend', () => {
		expect(() => swimFrames('M 0 0 h 10')).toThrow(/unsupported/);
	});
});

describe('the shark’s passes', () => {
	it('start and end out of sight, where he turns and changes size', () => {
		for (const { points, facing, scale } of passes) {
			const reach = 13 * scale; // Half his length, in hundredths of the tank.
			const [first, last] = [points[0][1], points.at(-1)[1]];
			const [left, right] = facing > 0 ? [first, last] : [last, first];
			expect(left).toBeLessThan(-reach);
			expect(right).toBeGreaterThan(100 + reach);
		}
	});

	it('follow one another within the clock, each from where the last ended', () => {
		passes.forEach((pass, i) => {
			const next = passes[i + 1];
			const end = pass.points.at(-1);
			expect(end[0]).toBeLessThan(next ? next.points[0][0] : CLOCK);
			if (next) expect(next.facing).toBe(-pass.facing);
		});
	});

	it('leave before the school arrives, so he never swims through calm fish', () => {
		expect(passes[0].points.at(-1)[0]).toBeLessThan(SCHOOL_ARRIVES);
	});

	it('pass below the turtle on the hunt, never through her', () => {
		const x = curve(turtle.map(([t, left]) => [t, left]));
		const y = curve(turtle.map(([t, , top]) => [t, top]));
		const sameSize = passes.filter(({ scale }) => scale === 1);
		for (const frame of sameSize.flatMap(pass => passFrames(pass))) {
			const [left, top] = [x(frame.time), y(frame.time)];
			const across =
				left < 100 && frame.x + 13 > left && frame.x - 13 < left + 13.5;
			/* His dorsal fin reaches about 5.6 above his centre. */
			if (across) expect(frame.y - 5.6).toBeGreaterThan(top + 8);
		}
	});

	it('never pitch him past a gentle lean', () => {
		for (const { pitch } of passes.flatMap(pass => passFrames(pass))) {
			expect(Math.abs(pitch)).toBeLessThanOrEqual(16);
		}
	});
});
