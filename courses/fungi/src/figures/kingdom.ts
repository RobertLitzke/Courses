// Lesson 2, Closer to us than to plants: a still of three cells. The two
// sortings of living things, by looks (Linnaeus) and by shared proteins and
// genes (Baldauf and Palmer, 1993), are a regroup block in the lesson's JSON
// (didactics/live-charts).
//
// For: compare the three on wall, food and store, and see that the fungus
// shares its store with animals, and its wall with neither.

import { svg } from 'didactics/dom';
import { fade } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import { INK, LOOK, stipple } from './look';

const PLANT = COL.leaf;
const ANIMAL = COL.matB;
const [P, A, F] = [104, 222, 338];

const dots = (pts: readonly (readonly [number, number])[], r: number, fill: string, extra = {}) => pts.map(([cx, cy]) => svg('circle', { cx, cy, r, fill, ...extra }));

export const cellsStill = () => {
  const s = LOOK.still(400, 268);
  const row = (y: number, name: string, cells: readonly (readonly string[])[]) => [
    svg('path', { d: `M10,${y - 17}H390`, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.3 }),
    LOOK.soft(10, y, name),
    ...cells.flatMap((lines, i) => lines.map((t, k) => LOOK.ink([P, A, F][i], y + k * 14, t, { anchor: 'middle' }))),
  ];
  const oval = 'M174,92 C172,52 206,36 230,46 C262,56 276,80 268,112 C260,142 218,148 196,136 C176,126 176,112 174,92 Z';
  s.svg.append(
    LOOK.ink(P, 20, 'Plant', { as: 'title', anchor: 'middle', color: LOOK.deep(PLANT) }),
    LOOK.ink(A, 20, 'Animal', { as: 'title', anchor: 'middle', color: LOOK.deep(ANIMAL) }),
    LOOK.ink(F, 20, 'Fungus', { as: 'title', anchor: 'middle', color: LOOK.deep(COL.cap) }),
    // A plant cell: a thick wall, chloroplasts, a big sac of water, grains of starch.
    svg('rect', { x: P - 52, y: 36, width: 104, height: 108, rx: 7, fill: '#eef2dc', stroke: PLANT, 'stroke-width': 6 }),
    svg('rect', { x: P - 30, y: 58, width: 60, height: 58, rx: 12, fill: fade(COL.water, 0.22) }),
    ...[[-40, 52], [34, 50], [-39, 126], [36, 124], [0, 130], [-2, 47]].map(([dx, y]) => svg('g', {}, svg('ellipse', { cx: P + dx, cy: y, rx: 9, ry: 5.6, fill: PLANT }), svg('path', { d: `M${P + dx - 5},${y}h10`, stroke: '#2c5a20', 'stroke-width': 1 }))),
    ...dots([[P - 40, 88], [P + 40, 90], [P + 20, 128]], 4, '#fff', { stroke: INK.soft, 'stroke-width': 1 }),
    // An animal cell: a thin skin and no wall, a nucleus, grains of glycogen.
    svg('path', { d: oval, fill: '#dcebe7', stroke: ANIMAL, 'stroke-width': 1.3 }),
    stipple([176, 40, 92, 104], (x, y) => (((x - 222) / 40) ** 2 + ((y - 92) / 42) ** 2 < 1 ? 0.35 * Math.max(0, (x - 222) / 40) : 0), '#1f5f5f', { size: 1, gap: 2.6 }),
    svg('circle', { cx: 222, cy: 92, r: 15, fill: '#b7d5d2', stroke: ANIMAL, 'stroke-width': 1 }),
    ...dots([[196, 72], [248, 76], [202, 120], [250, 114], [230, 128]], 3.2, COL.food),
    // A hypha: a tube with a chitin wall, cross walls with a pore, glycogen, and enzymes leaving the tip.
    svg('path', { d: `M${F - 14},146 V66 Q${F - 14},48 ${F},48 Q${F + 14},48 ${F + 14},66 V146`, fill: '#fbf0dc', stroke: COL.hypha, 'stroke-width': 5 }),
    ...[88, 120].map((y) => svg('path', { d: `M${F - 12},${y}h8 M${F + 4},${y}h8`, stroke: COL.hypha, 'stroke-width': 3 })),
    ...dots([[F - 4, 72], [F + 5, 104], [F - 5, 136]], 3.2, COL.food),
    ...dots([[F - 24, 44], [F - 9, 36], [F + 9, 36], [F + 24, 44], [F - 27, 62], [F + 27, 62]], 3, COL.enzyme),
    LOOK.ink(F - 34, 42, 'enzymes', { anchor: 'end', color: LOOK.deep(COL.enzyme) }),
    // The store the animal and the fungus share.
    svg('rect', { x: 166, y: 235, width: 228, height: 24, rx: 6, fill: fade(COL.food, 0.26) }),
    ...row(176, 'wall', [['cellulose'], ['none'], ['chitin']]),
    ...row(206, 'food', [['chloroplasts', 'make sugar'], ['eats it whole'], ['digests outside,', 'then absorbs']]),
    ...row(251, 'store', [['starch'], ['glycogen'], ['glycogen']]),
    ...dots([[P - 28, 247]], 4, '#fff', { stroke: INK.soft, 'stroke-width': 1 }), ...dots([[A - 36, 247], [F - 36, 247]], 3.2, COL.food),
  );
  return { node: s.node };
};
