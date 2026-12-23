// Lesson 15: the grain-size scale as a still. A logarithmic bar from clay to
// boulder with the Wentworth boundaries (1/256, 1/16, 2, 64, 256 mm), each
// band named (boulders start at 256 mm), with the rock each makes when hardened and how it feels.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { ink, soft, still } from './art';

import { pebble } from './textures';

const W = 400;
const H = 252;

const BANDS: { name: string; from: number; to: number; fill: string; rock: string[]; feel: string[] }[] = [
  { name: 'clay', from: 1 / 2048, to: 1 / 256, fill: '#94735c', rock: ['shale'], feel: ['smooth,', 'sticky'] },
  { name: 'silt', from: 1 / 256, to: 1 / 16, fill: '#ad8f70', rock: ['siltstone'], feel: ['like flour'] },
  { name: 'sand', from: 1 / 16, to: 2, fill: '#dcc593', rock: ['sandstone'], feel: ['gritty'] },
  { name: 'pebbles', from: 2, to: 64, fill: '#b9a78a', rock: ['conglomerate', 'or breccia'], feel: [] },
  { name: 'cobbles', from: 64, to: 256, fill: '#9c8a73', rock: [], feel: [] },
  { name: 'boulders', from: 256, to: 2048, fill: '#7f7466', rock: [], feel: [] },
];

export function grainSizeStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const rng = makeRng(15);
  const [x0, x1] = [12, 388];
  const lo = Math.log2(1 / 2048);
  const hi = Math.log2(2048);
  const X = (mm: number) => x0 + ((Math.log2(mm) - lo) / (hi - lo)) * (x1 - x0);
  const y = 66;
  s.append(ink(12, 24, 'Grain size, in millimeters', { as: 'title' }));
  BANDS.forEach((b, i) => {
    const a = X(b.from);
    const z = X(b.to);
    const mid = (a + z) / 2;
    const clip = `gs-${i}`;
    s.append(svg('clipPath', { id: clip }, svg('rect', { x: a, y, width: z - a, height: 62 })), svg('rect', { x: a, y, width: z - a, height: 62, fill: b.fill, opacity: 0.45 }));
    // Grains of each size: too fine to see, then a dusting, then grains, then stones.
    const g = svg('g', { 'clip-path': `url(#${clip})` });
    const r = [0, 0.8, 3, 9, 19, 34][i];
    if (r === 0) g.append(svg('rect', { x: a, y, width: z - a, height: 62, fill: b.fill }));
    else {
      const put: [number, number, number][] = [];
      for (let k = 0; k < 900; k++) {
        const q = r * (0.8 + rng() * 0.4);
        const [px, py] = i >= 4 ? [mid, y + 62 - q * 0.8] : [a + rng() * (z - a), y + rng() * 62];
        if (put.some(([ux, uy, ur]) => Math.hypot(ux - px, uy - py) < ur + q)) continue;
        put.push([px, py, q]);
        g.append(r < 2 ? svg('circle', { cx: px, cy: py, r: q, fill: '#6d553d' }) : pebble(px, py, i === 5 ? 28 : q, q * 0.82, i >= 4 ? 0 : rng() * 180, b.fill));
      }
    }
    s.append(g, ink(mid, y - (i === 4 ? 24 : 10), b.name, { anchor: 'middle', ...(i > 3 ? { as: 'note' as const } : {}) }));
    b.rock.forEach((t, n) => s.append(ink(mid, 192 + n * 15, t, { anchor: 'middle' })));
    b.feel.forEach((t, n) => s.append(soft(mid, 208 + n * 14, t, { anchor: 'middle' })));
  });
  s.append(svg('rect', { x: x0, y, width: x1 - x0, height: 62, fill: 'none', stroke: COL.ink, 'stroke-width': 1.4 }));
  for (const [mm, text] of [[1 / 256, '1/256'], [1 / 16, '1/16'], [2, '2'], [64, '64'], [256, '256']] as const) s.append(svg('line', { x1: X(mm), x2: X(mm), y1: y, y2: y + 70, stroke: COL.ink, 'stroke-width': 1.4 }), ink(X(mm), y + 86, text, { as: 'note', anchor: 'middle' }));
  s.append(soft(12, 172, 'hardened, each makes its own rock'), soft(W / 2, 245, 'Each step to the right multiplies the size.', { anchor: 'middle' }));
  return { node };
}
