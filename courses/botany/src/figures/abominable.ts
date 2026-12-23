// Lesson 21, Darwin's abominable mystery: a monocot beside a eudicot (still).
// The flowering plants grouped by looks and by DNA, with the sacred lotus
// moving from the water lilies to the plane trees, are a regroup block in the
// lesson's JSON (didactics/live-charts).

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { COL } from './kit';
import { cell, INK, LOOK } from './look';
import { blade, leaf, lines, petals, shape, soil, stem } from './plate';

const W = 400;

// ---- A monocot and a eudicot (still) -----------------------------------------------------------------

/** What the reader should work out: any one of four things, from seed leaf to flower, can sort a plant into one of the two big groups. */
export const twoStill = () => {
  const s = LOOK.still(W, 432);
  const { ink, soft } = LOOK;
  const [a, b] = [168, 316];
  const PETAL = '#d98aa4';
  const veil = (d: string, w = 0.7) => svg('path', { d, fill: 'none', stroke: INK, 'stroke-width': w, opacity: 0.75, 'stroke-linecap': 'round' });
  const row = (y: number, name: readonly string[], left: string, right: string) => [
    svg('path', { d: `M12,${y} H388`, stroke: INK, opacity: 0.22 }),
    ...lines(12, y + 40, name, ink), soft(a, y + 87, left, { anchor: 'middle' }), soft(b, y + 87, right, { anchor: 'middle' }),
  ];
  const scatter: P[] = [[-14, -11], [4, -19], [15, 0], [-4, 3], [-19, 6], [3, 18], [18, -13], [-8, -22], [13, 13], [1, -7], [-10, 17], [22, 6]];
  const bundle = (x: number, y: number, i: number) => shape(cell(x, y, 8.5, 8.5, i, 0, 0.05), COL.water, 0.75, 1.1);
  s.svg.append(
    ink(a, 20, 'Monocot', { anchor: 'middle' }), soft(a, 35, 'grasses, lilies, palms', { anchor: 'middle' }),
    ink(b, 20, 'Eudicot', { anchor: 'middle' }), soft(b, 35, 'beans, roses, oaks', { anchor: 'middle' }),
    ...row(46, ['seed leaves'], 'one', 'two'),
    ...soil(a - 48, 112, 96, 8), ...soil(b - 48, 112, 96, 8),
    ...stem([[a, 112], [a + 1, 96], [a, 82]], 5, 4), ...leaf(a, 84, 32, 9, -84, { w: 1.4 }),
    ...stem([[b, 112], [b - 1, 98], [b, 84]], 5, 4), ...leaf(b, 85, 36, 21, -24, { w: 1.4, full: 0.6 }), ...leaf(b, 85, 36, 21, -156, { w: 1.4, full: 0.6 }),
    ...row(142, ['leaf veins'], 'side by side', 'a branching net'),
    ...shape(blade(a - 58, 184, 116, 32, 0), COL.leaf, 0.5, 1.8), ...[-10, -6, -2, 2, 6, 10].map((d) => veil(`M${a - 50},${184 + d * 0.25} Q${a},${184 + d * 2} ${a + 50},${184 + d * 0.25}`)),
    ...shape(blade(b - 50, 184, 100, 58, 0, 0.42), COL.leaf, 0.5, 1.8), veil(`M${b - 50},184 H${b + 44}`, 1.3),
    ...[-34, -18, -2, 14].flatMap((x, i) => [-1, 1].flatMap((d) => { const k = [15, 19, 15, 9][i]; return [veil(`M${b + x},184 L${b + x + 12},${184 + d * k}`, 0.9), veil(`M${b + x + 5},${184 + d * k * 0.42} L${b + x + 15},${184 + d * k * 0.42}`, 0.6), veil(`M${b + x + 9},${184 + d * k * 0.75} L${b + x + 17},${184 + d * k * 0.66}`, 0.6)]; })),
    ...row(238, ['stem, cut', 'across'], 'pipes scattered', 'pipes in a ring'),
    ...shape(cell(a, 281, 64, 64, 2, 0, 0.02), COL.leaf, 0.24, 1.8), ...scatter.flatMap(([x, y], i) => bundle(a + x, 281 + y, i)),
    ...shape(cell(b, 281, 64, 64, 3, 0, 0.02), COL.leaf, 0.24, 1.8), ...Array.from({ length: 9 }, (_, i) => bundle(b + 21 * Math.cos((i / 9) * 6.283), 281 + 21 * Math.sin((i / 9) * 6.283), i + 20)).flat(),
    ...row(334, ['flower parts'], 'in threes', 'in fours or fives'),
    ...petals(a, 378, 3, 30, 19, PETAL, { turn: -30, from: 4 }), ...petals(a, 378, 3, 32, 22, PETAL, { from: 4, alpha: 0.6 }), ...shape(cell(a, 378, 11, 11, 1, 0), COL.light, 0.9, 1),
    ...petals(b - 36, 378, 4, 27, 23, COL.light, { from: 3, turn: -45, alpha: 0.6 }), ...shape(cell(b - 36, 378, 9, 9, 1, 0), COL.leaf, 0.8, 1),
    ...petals(b + 34, 378, 5, 28, 25, PETAL, { from: 4 }), ...shape(cell(b + 34, 378, 11, 11, 1, 0), COL.light, 0.9, 1),
  );
  return { node: s.node };
};
