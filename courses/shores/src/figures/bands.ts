// Lesson 1, Why the bands sit where they do: two rocks, one sheltered and one
// exposed, measured old line against new line after a lift (guess first);
// and the rulers of a Pacific Northwest shore against the tide (a still).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { crust, LOOK } from './look';

const W = 400;

/** How far spray raises the barnacles on the exposed point above the sheltered cove, m. */
export const SPRAY = 1.0;

/**
 * The year-to-year wander of a barnacle line's top, m: the same small numbers
 * every time for a given lift, so the figure reads the same on every visit.
 */
export const wobble = (seed: number) => 0.06 * Math.sin(seed * 12.9898 + 4.1);

export interface Reading {
  /** Old line above new line on the rock, m. */
  measured: number;
  /** The dead line's top above today's mean higher high water, m. */
  aboveTide: number;
}

/** What a geologist reads on a rock after a lift of `uplift` m: `spray` is that rock's extra height, `seed` picks its wobble. */
export function readRock(uplift: number, spray: number, seed: number): Reading {
  const oldTop = spray + wobble(seed);
  const newTop = spray + wobble(seed + 7 + uplift * 3.7) - uplift;
  return { measured: oldTop - newTop, aboveTide: oldTop + uplift };
}

export const rulerFigure = figure(['measured'], (_ctx, t) => {
  const f = LOOK.frame(W, 300, 5);
  let uplift = 0;
  // Heights on the rock, m above the old mean higher high water.
  const Y = (h: number) => 24 + (2.4 - h) * 29;
  const [deep, foot] = [-4.9, 236];
  const rocks = [
    { name: 'Sheltered cove', x: 46, spray: 0, seed: 1 },
    { name: 'Exposed point', x: 238, spray: SPRAY, seed: 2 },
  ];
  const w = 88;
  const [green, blue] = [LOOK.deep(COL.rose), LOOK.deep(COL.sea)];
  // A rock's outline, a little uneven: the bands are painted inside it.
  const shape = (x: number) => `M${x + 9},${Y(2.4) + 6}Q${x + w / 2},${Y(2.4) - 7} ${x + w - 11},${Y(2.4) + 5}Q${x + w - 1},70 ${x + w - 3},120T${x + w + 1},${foot}H${x - 2}Q${x + 5},180 ${x + 1},130T${x + 9},${Y(2.4) + 6}Z`;
  const g = svg('g');
  f.svg.append(...rocks.map((r, i) => svg('clipPath', { id: `shore-rock-${i}` }, svg('path', { d: shape(r.x) }))), g);
  const paint = () => {
    const up = uplift > 0.05;
    const tide = Y(-uplift);
    const parts: SVGElement[] = [svg('rect', { x: 0, y: tide, width: W, height: foot - tide, fill: COL.water, 'fill-opacity': 0.3 })];
    rocks.forEach((r, i) => {
      const oldTop = r.spray + wobble(r.seed);
      const newTop = up ? r.spray + wobble(r.seed + 7 + uplift * 3.7) - uplift : oldTop;
      const box = (hi: number, lo: number, kind: 'barnacle' | 'mussel' | 'lichen' | 'dead') => crust(r.x - 4, Y(hi), w + 8, Y(Math.max(deep, lo)) - Y(hi), kind, r.seed + kind.length);
      parts.push(
        svg('g', { 'clip-path': `url(#shore-rock-${i})` },
          svg('rect', { x: r.x - 6, y: 0, width: w + 12, height: foot, fill: '#a69d8b' }), svg('path', { d: `M${r.x + 20},0l-8,90l14,60l-10,90M${r.x + 62},0l9,70l-12,80l8,90`, stroke: '#877e6d', 'stroke-width': 1.4, fill: 'none' }),
          box(newTop + 1.2, newTop, 'lichen'), ...(up ? [box(oldTop, newTop, 'dead')] : []), box(newTop, newTop - 0.8, 'barnacle'), box(newTop - 0.8, newTop - 1.8, 'mussel'),
          svg('rect', { x: r.x - 6, y: tide, width: w + 12, height: foot - tide, fill: COL.water, 'fill-opacity': 0.22 })),
        svg('path', { d: shape(r.x), fill: 'none', stroke: '#6d6555', 'stroke-width': 1.3 }));
      if (up) {
        // The two ways to measure the lift: to the new line on the same rock, and to today's tide.
        const bar = (x: number, a: number, b: number, color: string, dash = '') => svg('path', { d: `M${x - 5},${a}h10M${x},${a}V${b}M${x - 5},${b}h10`, stroke: color, 'stroke-width': 2.4, fill: 'none', ...(dash ? { 'stroke-dasharray': dash } : {}) });
        const read = readRock(uplift, r.spray, r.seed);
        parts.push(bar(r.x + w + 14, Y(oldTop), Y(newTop), green), bar(r.x + w + 32, Y(oldTop), tide, blue, '5 3'),
          LOOK.ink(r.x - 6, 276, `to the new line: ${read.measured.toFixed(2)} m`, { color: green }), LOOK.soft(r.x - 6, 292, `to today’s tide: ${read.aboveTide.toFixed(1)} m`, { color: blue }));
      }
      parts.push(LOOK.ink(r.x + w / 2, 254, r.name, { anchor: 'middle', as: 'title' }));
    });
    // The point catches the swell: spray wets it a meter higher.
    parts.push(svg('path', { d: `M330,${tide - 4}q8,-16 4,-25M337,${tide - 3}q13,-11 14,-22M326,${tide - 5}q-1,-12 -7,-19`, stroke: up ? 'none' : blue, 'stroke-width': 1.6, fill: 'none', 'stroke-dasharray': '3 3' }));
    parts.push(svg('path', { d: `M0,${tide}H${W}`, stroke: blue, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }), LOOK.ink(up ? 203 : 186, tide - 6, 'high tide', { anchor: 'middle', color: blue, edge: '#e9eedb' }));
    if (up) parts.push(svg('path', { d: `M0,${Y(0)}H${W}`, stroke: blue, 'stroke-width': 1, 'stroke-dasharray': '2 4' }), LOOK.soft(203, Y(0) - 6, 'before', { anchor: 'middle', color: blue, edge: '#e9eedb' }));
    else parts.push(LOOK.soft(200, 278, 'pale: barnacles; dark blue: mussels; gray: lichen', { anchor: 'middle' }));
    redraw(g, ...parts);
    if (!open()) return;
    if (!up) {
      f.readout.textContent = 'Before the earthquake. Spray keeps the exposed point wet higher up, so its barnacles reach a meter above those in the cove. Lift the coast.';
      return;
    }
    const [c, p] = rocks.map((r) => readRock(uplift, r.spray, r.seed));
    f.readout.textContent = `The true lift is ${uplift.toFixed(1)} m. Old line to new line reads ${c.measured.toFixed(2)} m in the cove and ${p.measured.toFixed(2)} m on the point; the odd centimeters are the barnacles’ year-to-year wobble. Measured to today’s tide, the point reads about a meter more.`;
    if (uplift >= 1 && t.goal === 'measured') t.done();
  };
  const s = slider('Lift the coast', 0, 3, 0.1, 0, (v) => `${v.toFixed(1)} m`, (v) => { uplift = v; paint(); }, 'rose');
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'The coast is about to rise. On each rock, the geologist will measure from the top of the dead barnacles to the top of the new barnacle line. Which rock will show the larger lift?',
    options: ['The exposed point', 'The sheltered cove', 'Both the same'],
    answer: 2,
    why: [
      'The spray raises the old line on the point, but it raises the new line by the same meter, so the difference is the lift.',
      'Shelter lowers both lines in the cove by the same amount, so the difference is still the lift.',
      'Right: whatever sets the top of the barnacles on a rock sets it the same way before and after, so it cancels.',
    ],
    sliders: [s],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** The rulers of an outer-coast shore: where each mark is found, m above mean lower low water (approximate). */
export const RULERS = [
  { name: 'Top of the barnacles', lo: 2.45, hi: 2.75, color: COL.barnacle },
  { name: 'Top of the rockweed', lo: 2.0, hi: 2.45, color: COL.rockweed },
  { name: 'Top of the big kelps', lo: -0.3, hi: 0.6, color: COL.kelp },
  { name: 'Low marsh', lo: 2.1, hi: 2.7, color: COL.marsh },
  { name: 'High marsh', lo: 2.7, hi: 3.3, color: '#a7c46e' },
  { name: 'Forest edge', lo: 3.2, hi: 3.6, color: COL.forest },
  { name: 'One slice of mud, read by its microfossils', lo: 2.45, hi: 2.75, color: COL.model },
] as const;

/** The tide levels the rulers are read against, m above mean lower low water. */
export const LEVELS = [
  { name: 'Mean lower low water', h: 0 },
  { name: 'Mean higher high water', h: 2.6 },
  { name: 'Highest tides of the year', h: 3.3 },
] as const;

export const rulersStill = () => {
  const s = LOOK.still(W, 312);
  const x0 = 112;
  const X = (h: number) => x0 + ((h + 0.5) / 4.3) * (W - 14 - x0);
  const row = (i: number) => 76 + i * 28;
  const axisY = row(RULERS.length) - 8;
  const blue = LOOK.deep(COL.sea);
  s.svg.append(
    // The sea: always wet, wet by most tides, wet a few times a year.
    svg('rect', { x: x0, y: 52, width: X(0) - x0, height: axisY - 52, fill: COL.water, 'fill-opacity': 0.34 }), svg('rect', { x: X(0), y: 52, width: X(2.6) - X(0), height: axisY - 52, fill: COL.water, 'fill-opacity': 0.18 }), svg('rect', { x: X(2.6), y: 52, width: X(3.3) - X(2.6), height: axisY - 52, fill: COL.water, 'fill-opacity': 0.08 }));
  LEVELS.forEach((l, i) => s.svg.append(svg('path', { d: `M${X(l.h)},${[24, 38, 22][i]}V${axisY}`, stroke: blue, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }), LOOK.soft(X(l.h) + (i ? -5 : 5), [32, 46, 18][i], l.name.toLowerCase(), { anchor: i ? 'end' : 'start', color: blue })));
  RULERS.forEach((r, i) => s.svg.append(
    LOOK.ink(x0 - 8, row(i) + 4, SHORT[i], { anchor: 'end' }), svg('path', { d: `M${x0},${row(i)}H${W - 14}`, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.15 }),
    svg('rect', { x: X(r.lo), y: row(i) - 8, width: X(r.hi) - X(r.lo), height: 16, rx: 3, fill: r.color, stroke: LOOK.color.ink, 'stroke-width': 1 }),
    LOOK.soft(r.lo < 0 ? X(r.hi) + 6 : X(r.lo) - 6, row(i) + 4, `${(r.hi - r.lo).toFixed(1)} m`, { anchor: r.lo < 0 ? 'start' : 'end', edge: '#dfe8dc' })));
  s.svg.append(svg('path', { d: `M${x0},${axisY}H${W - 14}`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }),
    ...[0, 1, 2, 3].flatMap((m) => [svg('path', { d: `M${X(m)},${axisY}v5`, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), LOOK.soft(X(m), axisY + 18, `${m} m`, { anchor: 'middle' })]),
    LOOK.soft(W - 14, axisY + 34, 'height above mean lower low water', { anchor: 'end' }));
  return { node: s.node };
};

/** The rulers' names as the still writes them. */
const SHORT = ['Barnacle top', 'Rockweed top', 'Kelp top', 'Low marsh', 'High marsh', 'Forest edge', 'Microfossils'];
