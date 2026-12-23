// Lesson 18: why quartzite breaks through its grains. Two lens views side by
// side, each with a crack. In sandstone the cement is the weak part, so the
// crack winds round the rounded quartz grains and the broken face is grainy.
// In quartzite the grains have grown into one another and are welded as
// firmly as they are strong, so the crack runs straight through them and the
// broken face is smooth and glassy. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { ink, soft, still } from './art';
import { cells, pebble } from './textures';

const W = 400;
const H = 248;

export function throughGrainsStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const defs = svg('defs');
  s.append(defs);
  const panel = (x0: number, id: string) => {
    const cp = svg('clipPath', { id });
    cp.append(svg('rect', { x: x0, y: 56, width: 180, height: 156, rx: 8 }));
    defs.append(cp);
    const g = svg('g', { 'clip-path': `url(#${id})` });
    s.append(g);
    return g;
  };
  // Sandstone: rounded grains in cement, crack winding between them.
  const a = panel(12, 'tg-a');
  a.append(svg('rect', { x: 12, y: 56, width: 180, height: 156, fill: '#b79a6c' }));
  const rng = makeRng(5);
  const grains: [number, number, number][] = [];
  for (let k = 0; k < 2000 && grains.length < 70; k++) {
    const r = 8 + rng() * 5;
    const x = 8 + rng() * 188;
    const y = 52 + rng() * 166;
    if (grains.some(([gx, gy, gr]) => Math.hypot(gx - x, gy - y) < gr + r + 1.5)) continue;
    grains.push([x, y, r]);
    a.append(pebble(x, y, r, r * 0.88, rng() * 180, rng() < 0.5 ? '#e6dcc4' : '#d3c39f'));
  }
  // The crack: walk down, stepping round any grain in the way.
  let x = 102;
  let path = `M${x},56`;
  for (let y = 60; y <= 214; y += 4) {
    const hit = grains.find(([gx, gy, gr]) => Math.hypot(gx - x, gy - y) < gr + 1);
    if (hit) x = hit[0] + (x < hit[0] ? -(hit[2] + 2) : hit[2] + 2);
    path += ` L${x.toFixed(1)},${y}`;
  }
  a.append(svg('path', { d: path, fill: 'none', stroke: COL.weak, 'stroke-width': 3.6, 'stroke-linejoin': 'round' }));
  // Quartzite: interlocked grains, straight crack through them.
  const b = panel(208, 'tg-b');
  const rng2 = makeRng(9);
  cells(b, rng2, 208, 56, 180, 156, 22, 18, () => (rng2() < 0.5 ? '#e6dcc4' : '#d3c39f'));
  b.append(svg('path', { d: 'M298,56 L293,108 L300,160 L295,214', fill: 'none', stroke: COL.weak, 'stroke-width': 3.6, 'stroke-linejoin': 'round' }));
  s.append(
    svg('rect', { x: 12, y: 56, width: 180, height: 156, rx: 8, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
    svg('rect', { x: 208, y: 56, width: 180, height: 156, rx: 8, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
    ink(12, 24, 'Where the crack runs', { as: 'title' }),
    ink(102, 48, 'sandstone', { anchor: 'middle' }), ink(298, 48, 'quartzite', { anchor: 'middle' }),
    ink(102, 229, 'around the grains', { anchor: 'middle', color: '#a8481c' }), ink(298, 229, 'straight through them', { anchor: 'middle', color: '#a8481c' }),
    soft(102, 243, 'the cement is weak', { anchor: 'middle' }), soft(298, 243, 'the grains are welded', { anchor: 'middle' }),
  );
  return { node };
}
