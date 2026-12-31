/*
 * The tank's story, on one clock that the shark, his shadow, the school, the
 * turtle and the crab all share. The shark makes four passes at four depths and turns
 * around out of sight between them:
 *
 *    0–13s   a cruise through the middle of the reef
 *   15–27s   far off in the haze, small, behind the reef
 *   30–41s   the hunt: he stalks up from below, dashes at the school, and
 *            snaps shut on nothing as it scatters
 *   44–57s   right up against the glass, huge, with a grin for you
 *
 * Times are seconds. Positions are the shark's centre, in hundredths of the
 * tank's width (cqi), so the tank spans 0–100 across and 0–37.5 down. To
 * change the story, edit the points; the keyframes are worked out from them.
 */
import { curve, keyframes, passFrames } from '../../utils/keyframes.js';

export const CLOCK = 60;
/* Start a few seconds in, so the shark is already arriving on first paint. */
export const HEAD_START = 3;

/* Where the shark sits with motion reduced; every move is relative to it. */
export const REST = { x: 29, y: 12 };

/*
 * He is drawn at his largest and scaled down for the other passes. Safari
 * paints a moving layer at its own size and stretches the result, so scaling
 * up instead would blur him at the glass.
 */
export const LARGEST = 2.3;

/* Layers of the tank, back to front; the shark's passes slot between them. */
export const LAYER = {
	far: 1,
	sharkFar: 2,
	back: 3,
	swimmers: 4,
	shark: 5,
	close: 6,
	front: 7,
	sharkNear: 8,
	light: 9,
};

/* The dash begins, the school bolts, and the jaws meet. */
export const DASH = 35;
export const SCATTER = 35.45;
export const SNAP = 36.2;

export const passes = [
	{
		facing: 1,
		scale: 1,
		layer: LAYER.shark,
		points: [
			[0, -16, 11],
			[4, 26, 15],
			[7.5, 58, 10.5],
			[13, 116, 15],
		],
	},
	{
		facing: -1,
		scale: 0.42,
		layer: LAYER.sharkFar,
		opacity: 0.55,
		points: [
			[15, 108, 11],
			[20, 64, 15],
			[24, 30, 12],
			[27, -8, 14],
		],
	},
	{
		facing: 1,
		scale: 1,
		layer: LAYER.shark,
		points: [
			[29, -16, 21],
			[33, 15, 22],
			[DASH, 22, 20.5],
			[35.6, 43, 15.5],
			[SNAP, 63, 12.5],
			[37.2, 75, 12],
			[41, 116, 14],
		],
	},
	{
		facing: -1,
		scale: LARGEST,
		layer: LAYER.sharkNear,
		points: [
			[43, 132, 17],
			[48, 66, 20],
			[52, 32, 18],
			[57, -34, 20],
		],
	},
];

const swim = passes.flatMap(pass => passFrames(pass));

const drawn = scale => +(scale / LARGEST).toFixed(4);

const sharkSwim = keyframes(
	'shark-swim',
	CLOCK,
	swim.map(({ time, x, y, pitch, facing, scale, layer, opacity }) => [
		time,
		`transform:translate(${+(x - REST.x).toFixed(2)}cqi,${+(y - REST.y).toFixed(2)}cqi) scale(${facing * drawn(scale)},${drawn(scale)}) rotate(${pitch}deg);z-index:${layer};opacity:${opacity}`,
	]),
);

/* His shadow on the sand: only where he is over it, tighter as he sinks. */
const sharkShadow = keyframes(
	'shark-shadow',
	CLOCK,
	swim.map(({ time, x, y, layer }) => [
		time,
		`transform:translateX(${+(x - REST.x).toFixed(2)}cqi) scaleX(${(1.35 - y / 60).toFixed(2)});opacity:${layer === LAYER.shark ? (0.35 + y / 45).toFixed(2) : 0}`,
	]),
);

/* The tail beats hard through the dash, on top of its steady swim. */
const beats = Array.from({ length: 11 }, (_, i) => [
	DASH + i * 0.13,
	`transform:scaleX(${i % 2 ? 0.55 : 1})`,
]);
const sharkDash = keyframes('shark-dash', CLOCK, beats);

const jaw = degrees => `transform:rotate(${degrees}deg)`;
const sharkJaw = keyframes('shark-jaw', CLOCK, [
	[5, jaw(0)],
	[6.6, jaw(15)],
	[7.4, jaw(15)],
	[8, jaw(0)],
	[DASH + 0.2, jaw(0)],
	[SNAP - 0.25, jaw(27)],
	[SNAP - 0.08, jaw(27)],
	[SNAP, jaw(0)],
	[47, jaw(0)],
	[49, jaw(20)],
	[50.6, jaw(20)],
	[51, jaw(0)],
]);

/* At the glass the eye rolls round to look at you. */
const glance = (x, y) => `transform:translate(${x}px,${y}px)`;
const sharkGlance = keyframes('shark-glance', CLOCK, [
	[46, glance(0, 0)],
	[46.6, glance(-12, 7)],
	[52.6, glance(-12, 7)],
	[53.2, glance(0, 0)],
]);

/* The bubbles left behind where the jaws met. */
export const snapBubbles = [
	{ x: -1, rise: 12, size: 1.5, late: 0 },
	{ x: 1.5, rise: 16, size: 1, late: 0.15 },
	{ x: 3, rise: 10, size: 1.9, late: 0.05 },
	{ x: 4.5, rise: 15, size: 0.8, late: 0.25 },
	{ x: 0.5, rise: 18, size: 0.7, late: 0.35 },
];
const snapBurst = keyframes('shark-snap', CLOCK, [
	[SNAP, 'opacity:0;transform:none'],
	[SNAP + 0.1, 'opacity:1;transform:translateY(-0.5cqi)'],
	[SNAP + 1.6, 'opacity:0;transform:translateY(calc(var(--rise) * -1cqi))'],
]);

/*
 * The school comes in once the first pass is over, so the shark never swims
 * through calm fish; it mills about in open water, and is gone the instant
 * he dashes.
 */
export const SCHOOL_ARRIVES = 14;
const schoolX = curve([
	[SCHOOL_ARRIVES, 104],
	[22, 78],
	[30, 65],
	[SCATTER, 57],
]);
const schoolY = curve([
	[SCHOOL_ARRIVES, 4],
	[20, 2],
	[27, 4],
	[SCATTER, 8],
]);
const at = (x, y) =>
	`transform:translate(${x.toFixed(1)}cqi,${y.toFixed(1)}cqi)`;
const schoolSwim = keyframes('school-swim', CLOCK, [
	[SCHOOL_ARRIVES, at(104, 4)],
	...Array.from({ length: 21 }, (_, i) => {
		const time = SCHOOL_ARRIVES + ((SCATTER - SCHOOL_ARRIVES) * (i + 1)) / 21;
		return [time, at(schoolX(time), schoolY(time))];
	}),
	[39, at(57, 8)],
	[39.01, at(104, 4)],
]);
const schoolScatter = keyframes('school-scatter', CLOCK, [
	[
		SCATTER,
		'translate:0 0;animation-timing-function:cubic-bezier(0.35,0.45,0.6,1)',
	],
	[SCATTER + 2.2, 'translate:var(--bolt)'],
	[39.2, 'translate:var(--bolt)'],
	[39.3, 'translate:0 0'],
]);
const schoolFlip = keyframes('school-flip', CLOCK, [
	[SCATTER - 0.05, 'transform:scaleX(1)'],
	[SCATTER + 0.08, 'transform:scaleX(-1)'],
	[39.2, 'transform:scaleX(-1)'],
	[39.3, 'transform:scaleX(1)'],
]);

/*
 * The turtle is the slowest of them all. She passes below the school, then
 * climbs for the surface, so the shark hunts underneath her rather than
 * through her. These are her top left corner; she is 13.5 wide and 8 tall.
 */
export const turtle = [
	[15, 105, 13.5],
	[25, 60, 15],
	[32, 29, 3],
	[45, -25, 2],
];
const turtleX = curve(turtle.map(([t, x]) => [t, x]));
const turtleY = curve(turtle.map(([t, , y]) => [t, y]));
const turtleSwim = keyframes(
	'turtle-swim',
	CLOCK,
	Array.from({ length: 31 }, (_, i) => [
		15 + i,
		at(turtleX(15 + i), turtleY(15 + i)),
	]),
);

/*
 * The crab sidles about, and is down in the sand before the shark strikes.
 * He keeps left of x = 116: beyond that he would bump into the eel.
 */
const crab = (x, y) => `transform:translate(${x}px,${y}px)`;
const crabWalk = keyframes('crab-walk', CLOCK, [
	[2, crab(0, 0)],
	[5, crab(-14, 1)],
	[11, crab(-14, 1)],
	[14, crab(0, 0)],
	[20, crab(0, 0)],
	[23, crab(-9, 1)],
	[30, crab(-9, 1)],
	[30.5, crab(-9, 17)],
	[39, crab(-9, 17)],
	[40.2, crab(-9, 1)],
	[44, crab(-9, 1)],
	[47, crab(0, 0)],
]);

export const choreography = [
	sharkSwim,
	sharkShadow,
	sharkDash,
	sharkJaw,
	sharkGlance,
	snapBurst,
	schoolSwim,
	schoolScatter,
	schoolFlip,
	turtleSwim,
	crabWalk,
].join('\n');
