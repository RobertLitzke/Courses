// Lesson 1, Why the bands sit where they do: two rocks, one sheltered and one
// exposed, measured old line against new line after a lift (guess first);
// and the rulers of a Pacific Northwest shore against the tide (a still).

import { svg } from 'didactics/dom';
import { line, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider } from './kit';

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
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let uplift = 0;
  // Heights on the rock, m above the old mean higher high water.
  const top = 2.4;
  const bottom = -3.6;
  const Y = (h: number) => 20 + ((top - h) / (top - bottom)) * 200;
  const rocks = [
    { name: 'Sheltered cove', x: 96, spray: 0, seed: 1 },
    { name: 'Exposed point', x: 254, spray: SPRAY, seed: 2 },
  ];
  const paint = () => {
    const parts: SVGElement[] = [];
    // The sea, at today's high tide, which falls against the rock as the coast rises.
    parts.push(svg('rect', { x: 0, y: Y(-uplift), width: W, height: 220 - Y(-uplift), fill: COL.water, opacity: 0.18 }));
    parts.push(line(0, Y(-uplift), W, Y(-uplift), COL.sea, 1.4, { 'stroke-dasharray': '5 3' }));
    parts.push(small(6, Y(-uplift) - 4, 'high tide now', { soft: true }));
    if (uplift > 0.05) {
      parts.push(line(0, Y(0), W, Y(0), COL.sea, 1, { 'stroke-dasharray': '1 3' }));
      parts.push(small(6, Y(0) - 4, 'high tide before', { soft: true }));
    }
    for (const r of rocks) {
      const oldTop = r.spray + wobble(r.seed);
      const newTop = uplift > 0.05 ? r.spray + wobble(r.seed + 7 + uplift * 3.7) - uplift : oldTop;
      const w = 80;
      parts.push(svg('rect', { x: r.x, y: Y(top), width: w, height: Y(bottom) - Y(top), fill: COL.rock, rx: 6 }));
      // Lichen above, barnacles 0.8 m deep, mussels below them.
      parts.push(svg('rect', { x: r.x, y: Y(newTop + 1.2), width: w, height: Y(newTop) - Y(newTop + 1.2), fill: COL.lichen, opacity: 0.55 }));
      if (uplift > 0.05) parts.push(svg('rect', { x: r.x, y: Y(oldTop), width: w, height: Y(newTop) - Y(oldTop), fill: COL.dead }));
      parts.push(svg('rect', { x: r.x, y: Y(newTop), width: w, height: Y(newTop - 0.8) - Y(newTop), fill: COL.barnacle }));
      parts.push(svg('rect', { x: r.x, y: Y(newTop - 0.8), width: w, height: Y(newTop - 1.8) - Y(newTop - 0.8), fill: COL.mussel }));
      parts.push(small(r.x + w / 2, 240, r.name, { anchor: 'middle' }));
      if (uplift > 0.05) {
        const ax = r.x + w + 8;
        parts.push(line(ax, Y(oldTop), ax, Y(newTop), COL.rose, 2));
        parts.push(line(ax - 4, Y(oldTop), ax + 4, Y(oldTop), COL.rose, 2), line(ax - 4, Y(newTop), ax + 4, Y(newTop), COL.rose, 2));
        parts.push(small(ax + 6, (Y(oldTop) + Y(newTop)) / 2 + 4, `${(oldTop - newTop).toFixed(2)} m`));
      }
    }
    redraw(g, ...parts);
    if (!open()) return;
    if (uplift < 0.05) {
      f.readout.textContent = 'Before the earthquake. Spray keeps the exposed point wet higher up, so its barnacles reach a metre above those in the cove. Lift the coast.';
      return;
    }
    const [c, p] = rocks.map((r) => readRock(uplift, r.spray, r.seed));
    f.readout.textContent = `Old line above new line: ${c.measured.toFixed(2)} m in the cove, ${p.measured.toFixed(2)} m on the point; the true lift is ${uplift.toFixed(1)} m. ` +
      `Measured against today's high tide instead, the dead line sits ${c.aboveTide.toFixed(1)} m up in the cove and ${p.aboveTide.toFixed(1)} m on the point. ` +
      'The few centimetres between the two good readings are the barnacles’ own year-to-year wobble.';
    if (uplift >= 1 && t.goal === 'measured') t.done();
  };
  const s = slider('Lift the coast', 0, 3, 0.1, 0, (v) => `${v.toFixed(1)} m`, (v) => { uplift = v; paint(); }, 'rose');
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'The coast is about to rise. On each rock, the geologist will measure from the top of the dead barnacles to the top of the new barnacle line. Which rock will show the larger lift?',
    options: ['The exposed point', 'The sheltered cove', 'Both the same'],
    answer: 2,
    why: [
      'The spray raises the old line on the point, but it raises the new line by the same metre, so the difference is the lift.',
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
  const s = still(W, 275);
  const x0 = 150;
  const X = (h: number) => x0 + ((h + 0.6) / 4.4) * (W - 12 - x0);
  const row = (i: number) => 52 + i * 26;
  const parts: SVGElement[] = [];
  LEVELS.forEach((l, i) => {
    parts.push(line(X(l.h), 40, X(l.h), row(RULERS.length) - 6, COL.sea, 1, { 'stroke-dasharray': '4 3' }));
    parts.push(small(X(l.h), 14 + i * 11, l.name, i === 0 ? { soft: true } : { anchor: 'end', soft: true }));
  });
  RULERS.forEach((r, i) => {
    parts.push(small(x0 - 8, row(i) + 4, SHORT[i], { anchor: 'end' }));
    parts.push(svg('rect', { x: X(r.lo), y: row(i) - 8, width: X(r.hi) - X(r.lo), height: 14, fill: r.color, stroke: COL.ink, 'stroke-width': 0.6, rx: 2 }));
  });
  const axisY = row(RULERS.length) - 2;
  parts.push(line(x0, axisY, W - 12, axisY, COL.ink, 1));
  for (const m of [0, 1, 2, 3]) parts.push(line(X(m), axisY, X(m), axisY + 4, COL.ink, 1), small(X(m), axisY + 15, `${m} m`, { anchor: 'middle', soft: true }));
  parts.push(small(W - 12, axisY + 28, 'height above mean lower low water', { anchor: 'end', soft: true }));
  s.svg.append(...parts);
  return { node: s.node };
};

/** The rulers' names as the still writes them. */
const SHORT = ['Barnacle top', 'Rockweed top', 'Kelp top', 'Low marsh', 'High marsh', 'Forest edge', 'Microfossils'];
