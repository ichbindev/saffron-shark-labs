/*
 * Build-time helpers for the reef's choreography: curves through timed
 * points, and the CSS @keyframes text made from them. Nothing here reaches
 * the browser; components call it in their frontmatter and ship the CSS.
 */

const round = (n, places = 2) => Number(n.toFixed(places));

/**
 * A smooth curve through [time, value] points that never overshoots them
 * (monotone cubic Hermite, Fritsch–Carlson), returned as value(time).
 * Before the first point and after the last it holds steady.
 */
export function curve(points) {
	const slopes = points
		.slice(1)
		.map(([t, v], i) => (v - points[i][1]) / (t - points[i][0]));
	const tangents = points.map((_, i) => {
		if (i === 0) return slopes[0];
		if (i === points.length - 1) return slopes[i - 1];
		const [before, after] = [slopes[i - 1], slopes[i]];
		return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
	});
	return time => {
		if (time <= points[0][0]) return points[0][1];
		const i = points.findIndex(([t]) => t >= time) - 1;
		if (i < 0) return points[points.length - 1][1];
		const [t0, v0] = points[i];
		const [t1, v1] = points[i + 1];
		const span = t1 - t0;
		const u = (time - t0) / span;
		return (
			(1 + 2 * u) * (1 - u) ** 2 * v0 +
			u * (1 - u) ** 2 * span * tangents[i] +
			u ** 2 * (3 - 2 * u) * v1 +
			u ** 2 * (u - 1) * span * tangents[i + 1]
		);
	};
}

/**
 * CSS text for @keyframes `name` from [seconds, declarations] frames on a
 * `duration`-second clock. The first and last frames are held out to 0% and
 * 100%, so a cycle never falls back to the element's resting style.
 */
export function keyframes(name, duration, frames) {
	const sorted = [...frames].sort((a, b) => a[0] - b[0]);
	const all = [...sorted];
	if (sorted[0][0] > 0) all.unshift([0, sorted[0][1]]);
	if (sorted[sorted.length - 1][0] < duration) {
		all.push([duration, sorted[sorted.length - 1][1]]);
	}
	const body = all.map(
		([time, css]) => `${round((time / duration) * 100, 3)}%{${css}}`,
	);
	return `@keyframes ${name}{${body.join('')}}`;
}

/** Turns one pass's points into frames: position, size and nose angle. */
export function passFrames({ points, facing, scale, layer, opacity = 1 }) {
	const xAt = curve(points.map(([t, x]) => [t, x]));
	const yAt = curve(points.map(([t, , y]) => [t, y]));
	const start = points[0][0];
	const end = points[points.length - 1][0];
	const steps = Math.ceil((end - start) / 0.5);
	const times = [
		...new Set([
			...Array.from({ length: steps + 1 }, (_, i) =>
				round(start + ((end - start) * i) / steps),
			),
			...points.map(([t]) => t),
		]),
	];
	return times.map(time => {
		const from = Math.max(start, time - 0.2);
		const to = Math.min(end, time + 0.2);
		const run = Math.abs(xAt(to) - xAt(from));
		const rise = yAt(to) - yAt(from);
		/* Eased off, so he leans into a climb rather than pointing along it. */
		const pitch = ((Math.atan2(rise, run) * 180) / Math.PI) * 0.7;
		return {
			time,
			x: round(xAt(time)),
			y: round(yAt(time)),
			pitch: round(Math.max(-16, Math.min(16, pitch)), 1),
			facing,
			scale,
			layer,
			opacity,
		};
	});
}
