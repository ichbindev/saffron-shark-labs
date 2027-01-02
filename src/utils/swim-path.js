/*
 * Bends a drawing the way a shark's body bends. A wave runs from the
 * shoulders to the tail, side to side; seen from the side and slightly above,
 * that shows as the rear of the body shortening, swinging gently on the page
 * and growing a little as it comes toward you. Each phase of the wave is one
 * frame of an SVG path animation, worked out here at build time.
 *
 * Coordinates are the shark drawing's own: nose at x = 1386, tail at x = 62.
 */

const SHOULDER = 1010; // Ahead of this the body is rigid.
const TAIL = 62;
const SPINE = 357; // The body's mid-line, which sizes are measured from.
const SWING = 260; // How far the tail tip travels to each side.
const WAVELENGTH = 1050;
const CAMERA_LIFT = 0.24; // How much of the swing shows as up and down.
const CAMERA_DISTANCE = 1700;

/** How far point x of the spine is from the centre line, toward the viewer. */
const swing = (x, phase) => {
	if (x >= SHOULDER) return 0;
	const reach = (SHOULDER - x) / (SHOULDER - TAIL);
	return (
		SWING *
		reach ** 1.7 *
		Math.sin((2 * Math.PI * (SHOULDER - x)) / WAVELENGTH - phase)
	);
};

/** Where a point of the straight drawing lands once the body is bent. */
export function bendPoint([x, y], phase) {
	if (x >= SHOULDER) return [x, y];
	const step = 12;
	let across = SHOULDER;
	for (let at = SHOULDER; at > x; at -= step) {
		const next = Math.max(x, at - step);
		const run = at - next;
		const slope = (swing(at, phase) - swing(next, phase)) / run;
		across -= run / Math.hypot(1, slope);
	}
	const z = swing(x, phase);
	const nearness = 1 + z / CAMERA_DISTANCE;
	return [across, SPINE + (y - SPINE) * nearness + z * CAMERA_LIFT];
}

/* Splits a cubic Bézier in two at its middle. */
const halve = ([a, b, c, d]) => {
	const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
	const [ab, bc, cd] = [mid(a, b), mid(b, c), mid(c, d)];
	const [abc, bcd] = [mid(ab, bc), mid(bc, cd)];
	const centre = mid(abc, bcd);
	return [
		[a, ab, abc, centre],
		[centre, bcd, cd, d],
	];
};

/*
 * Reads a path of absolute M, L, C and Z commands (all the shark uses), and
 * splits its long curves so that they have enough points to bend.
 */
const parse = d => {
	const commands = [];
	let pen = [0, 0];
	for (const [, type, args] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
		if (!'MLCZ'.includes(type)) {
			throw new Error(`swim-path: unsupported path command "${type}"`);
		}
		const numbers = args
			.trim()
			.split(/[\s,]+/)
			.filter(Boolean)
			.map(Number);
		const points = [];
		for (let i = 0; i < numbers.length; i += 2) {
			points.push([numbers[i], numbers[i + 1]]);
		}
		if (type === 'Z') commands.push({ type, points });
		else if (type === 'C') {
			for (let i = 0; i < points.length; i += 3) {
				let pieces = [[pen, ...points.slice(i, i + 3)]];
				while (Math.abs(pieces[0][3][0] - pieces[0][0][0]) > 130) {
					pieces = pieces.flatMap(halve);
				}
				pieces.forEach(([, ...rest]) => commands.push({ type, points: rest }));
				pen = points[i + 2];
			}
		} else {
			commands.push({ type, points });
			pen = points[points.length - 1];
		}
	}
	return commands;
};

const write = (commands, phase) =>
	commands
		.map(
			({ type, points }) =>
				type +
				points
					.map(p => bendPoint(p, phase).map(Math.round).join(' '))
					.join(' '),
		)
		.join('');

/** The frames of one full tail beat; the last repeats the first. */
export function swimFrames(d, count = 8) {
	const commands = parse(d);
	return Array.from({ length: count + 1 }, (_, i) =>
		write(commands, (2 * Math.PI * i) / count),
	);
}
