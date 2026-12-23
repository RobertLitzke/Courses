// A small drawing of each of ten families' signatures, for the families still
// (families.ts): the part of the plant that gives it away, 56 or so across.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { COL } from './kit';
import { cell, INK, inked, LOOK } from './look';
import { blade, leaf, petals, shape, stem } from './plate';

const line = (d: string, w = 1.2, color = INK) => svg('path', { d, stroke: color, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' });
const dots = (x: number, y: number, n: number, r0: number, r1: number, size: number, color: string) => Array.from({ length: n }, (_, k) => { const [a, r] = [k * 2.4, r0 + ((r1 - r0) * k) / n]; return svg('circle', { cx: (x + Math.cos(a) * r).toFixed(1), cy: (y + Math.sin(a) * r).toFixed(1), r: size, fill: color, stroke: INK, 'stroke-width': 0.6 }); });
const [ROSE, VIOLET, MAUVE, SUN, CREAM] = ['#e08fa6', '#8d78cf', '#a87bcb', '#f0c330', '#f8f4e2'];

export const GLYPHS: Record<string, (x: number, y: number) => SVGElement[]> = {
  rose: (x, y) => [...petals(x, y, 5, 27, 27, ROSE, { from: 3, w: 1.3 }), ...dots(x, y, 18, 4, 11, 1.7, SUN), svg('circle', { cx: x, cy: y, r: 3, fill: COL.leaf, stroke: INK, 'stroke-width': 0.8 })],
  pea: (x, y) => [
    ...shape(cell(x - 8, y - 12, 34, 28, 3, 0.1, 0.04), VIOLET, 0.42, 1.3), line(`M${x - 8},${y - 25} V${y - 4}`, 0.8),
    ...[-1, 1].flatMap((d) => shape(blade(x - 8, y - 4, 20, 12, 90 - d * 46, 0.6, true), VIOLET, 0.6, 1.1)), ...shape(blade(x - 8, y - 2, 19, 10, 90, 0.6), '#6a54b0', 0.8, 1.1),
    ...shape([[x + 8, y + 26], [x + 8, y + 26], [x + 17, y + 24], [x + 26, y + 12], [x + 29, y - 4], [x + 29, y - 4], [x + 20, y + 4], [x + 11, y + 16]], COL.leaf, 0.55, 1.2), ...[[14, 20], [19, 13], [24, 5]].map(([dx, dy]) => svg('circle', { cx: x + dx, cy: y + dy, r: 2.6, fill: COL.leaf, stroke: INK, 'stroke-width': 0.7 })),
  ],
  mint: (x, y) => [
    // The flower from the side: a hood over a three-part lip.
    ...shape([[x - 26, y + 6], [x - 18, y - 4], [x - 8, y - 20], [x + 6, y - 20], [x + 7, y - 13], [x - 3, y - 8], [x + 1, y + 2], [x + 10, y + 10], [x + 2, y + 17], [x - 9, y + 10], [x - 22, y + 13]], MAUVE, 0.55, 1.4), line(`M${x - 6},${y - 10} q8,1 9,7`, 1), ...shape([[x - 30, y + 3], [x - 30, y + 3], [x - 21, y - 1], [x - 17, y + 12], [x - 27, y + 15]], COL.leaf, 0.6, 1.1),
    ...shape([[x + 15, y - 4], [x + 15, y - 4], [x + 31, y - 4], [x + 31, y - 4], [x + 31, y + 12], [x + 31, y + 12], [x + 15, y + 12], [x + 15, y + 12]], COL.leaf, 0.4, 1.6),
    LOOK.soft(x + 33, y + 28, 'stem', { anchor: 'end' }),
  ],
  aster: (x, y) => [...petals(x, y, 15, 19, 8, SUN, { from: 9, w: 0.9 }), ...shape(cell(x, y, 21, 21, 3, 0, 0.02), '#8a5a2a', 0.8, 1.2), ...dots(x, y, 20, 1, 8.6, 1.1, SUN)],
  carrot: (x, y) => [
    ...stem([[x, y + 30], [x + 0.5, y + 22], [x, y + 13]], 4, 3, COL.leaf, 0.6, 1.1),
    ...Array.from({ length: 7 }, (_, k) => {
      const a = Math.PI + 0.42 + (k / 6) * (Math.PI - 0.84);
      const [ex, ey] = [x + Math.cos(a) * 25, y + 13 + Math.sin(a) * 27];
      return [line(`M${x},${y + 13} L${ex.toFixed(1)},${ey.toFixed(1)}`, 1), ...[-5, 0, 5].map((d) => svg('circle', { cx: (ex + d * Math.cos(a + 1.57)).toFixed(1), cy: (ey + d * Math.sin(a + 1.57) - 2).toFixed(1), r: 3.1, fill: CREAM, stroke: INK, 'stroke-width': 0.8 }))];
    }).flat(),
  ],
  mustard: (x, y) => [...petals(x - 7, y - 2, 4, 22, 17, SUN, { turn: -45, from: 2, w: 1.2 }), ...[0, 60, 120, 180, 240, 300].map((d) => { const [a, r] = [(d * Math.PI) / 180, d % 180 ? 8 : 5]; return svg('circle', { cx: x - 7 + Math.cos(a) * r, cy: y - 2 + Math.sin(a) * r, r: 1.7, fill: '#a87b12', stroke: INK, 'stroke-width': 0.5 }); }), svg('circle', { cx: x - 7, cy: y - 2, r: 2.4, fill: COL.leaf, stroke: INK, 'stroke-width': 0.7 }), ...shape(blade(x + 15, y + 27, 46, 7, -74, 0.5), COL.leaf, 0.6, 1.2)],
  buttercup: (x, y) => [...petals(x, y, 5, 25, 26, SUN, { from: 3, w: 1.3, turn: -54 }), ...dots(x, y, 20, 8, 12, 1.5, '#d9a322'), ...shape(cell(x, y, 15, 15, 4, 0, 0.03), COL.leaf, 0.75, 1.1), ...dots(x, y, 9, 1, 5.5, 1.5, '#a9cf6a')],
  heath: (x, y) => [
    inked([[x - 25, y - 18], [x - 14, y - 24], [x + 6, y - 24], [x + 27, y - 18]], COL.wood, 4.4),
    ...[-17, 1, 19].flatMap((dx, i) => { const [px, py] = [x + dx, y - 14 + (i === 1 ? -3 : 0)]; return [line(`M${px},${py - 7} v8`, 1.1), ...shape([[px - 3, py], [px - 9, py + 8], [px - 8, py + 20], [px - 4, py + 25], [px - 6, py + 28], [px + 6, py + 28], [px + 4, py + 25], [px + 8, py + 20], [px + 9, py + 8], [px + 3, py]], ROSE, 0.42, 1.3)]; }),
    ...leaf(x - 22, y - 20, 13, 7, 150, { w: 1 }), ...leaf(x + 24, y - 19, 12, 7, 40, { w: 1 }),
  ],
  grass: (x, y) => [
    line(`M${x - 10},${y + 30} Q${x - 8},${y} ${x - 10},${y - 24}`, 1.4),
    ...[-18, -7, 4, 15].flatMap((dy, i) => shape(blade(x - 9, y + dy + 8, 20, 8, i % 2 ? -52 : -128, 0.45), '#a9b45a', 0.65, 1.1)), ...shape(blade(x - 10, y - 12, 18, 7, -90, 0.45), '#a9b45a', 0.65, 1.1),
    svg('circle', { cx: x + 20, cy: y + 7, r: 9.5, fill: COL.leaf, 'fill-opacity': 0.5, stroke: INK, 'stroke-width': 1.4 }), svg('circle', { cx: x + 20, cy: y + 7, r: 5, fill: '#f1f4e3', stroke: INK, 'stroke-width': 1 }), LOOK.soft(x + 33, y + 33, 'stem', { anchor: 'end' }),
  ],
  lily: (x, y) => [...petals(x, y, 3, 29, 15, '#ec9a55', { from: 2, turn: 90, w: 1.2, full: 0.5 }), ...petals(x, y, 3, 30, 16, '#ec9a55', { from: 2, w: 1.3, full: 0.5, alpha: 0.6 }), ...Array.from({ length: 6 }, (_, k): P => { const a = (k * Math.PI) / 3; return [x + Math.cos(a) * 11, y + Math.sin(a) * 11]; }).flatMap(([px, py]) => [line(`M${x},${y} L${px},${py}`, 0.9), svg('circle', { cx: px, cy: py, r: 2, fill: '#8a4a2a' })]), svg('circle', { cx: x, cy: y, r: 2.8, fill: COL.leaf, stroke: INK, 'stroke-width': 0.8 })],
};
