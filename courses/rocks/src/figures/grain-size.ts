// Lesson 15: the grain-size scale as a still. A logarithmic bar from clay to
// boulder with the Wentworth boundaries (1/256, 1/16, 2, 64, 256 mm), each
// band named (boulders start at 256 mm), with the rock each makes when hardened and how it feels.

import { svg } from 'didactics/dom';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;
const H = 210;

const BANDS: { name: string; from: number; to: number; fill: string; rock: string; feel: string }[] = [
  { name: 'clay', from: 1 / 1024, to: 1 / 256, fill: '#8a6e5a', rock: 'shale', feel: 'smooth, sticky' },
  { name: 'silt', from: 1 / 256, to: 1 / 16, fill: '#a88c70', rock: 'siltstone', feel: 'like flour' },
  { name: 'sand', from: 1 / 16, to: 2, fill: '#d8c49a', rock: 'sandstone', feel: 'gritty' },
  { name: 'pebbles', from: 2, to: 64, fill: '#b8a88e', rock: 'conglomerate', feel: 'or breccia' },
  { name: 'cobbles, boulders', from: 64, to: 1024, fill: '#9a8a74', rock: '', feel: '' },
];

export function grainSizeStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const x0 = 20;
  const x1 = 380;
  const lo = Math.log2(1 / 1024);
  const hi = Math.log2(1024);
  const X = (mm: number) => x0 + ((Math.log2(mm) - lo) / (hi - lo)) * (x1 - x0);
  const y = 70;
  BANDS.forEach((b) => {
    const a = X(b.from);
    const z = X(b.to);
    s.append(svg('rect', { x: a, y, width: z - a, height: 26, fill: b.fill, stroke: COL.ink, 'stroke-width': 0.8 }));
    s.append(label((a + z) / 2, y - 8, b.name, { size: 'small', bold: true, anchor: 'middle' }));
    if (b.rock) s.append(label((a + z) / 2, y + 44, b.rock, { size: 'small', anchor: 'middle' }));
    if (b.feel) s.append(label((a + z) / 2, y + 60, b.feel, { size: 'small', soft: true, anchor: 'middle' }));
  });
  for (const [mm, text] of [[1 / 256, '1/256'], [1 / 16, '1/16'], [2, '2'], [64, '64']] as const) {
    s.append(line(X(mm), y + 26, X(mm), y + 32, COL.ink, 1));
    s.append(label(X(mm), 182, `${text} mm`, { size: 'small', soft: true, anchor: 'middle' }));
    s.append(line(X(mm), y + 70, X(mm), 170, COL.grid, 1));
  }
  s.append(label(16, 18, 'Grain size, on a scale that multiplies at each step', { bold: true }));
  s.append(label(200, 204, 'hardened, each makes its own rock; feel between finger and thumb', { size: 'small', soft: true, anchor: 'middle' }));
  return { node };
}
