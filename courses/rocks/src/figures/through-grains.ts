// Lesson 18: why quartzite breaks through its grains. Two lens views side by
// side, each with a crack. In sandstone the cement is the weak part, so the
// crack winds round the rounded quartz grains and the broken face is grainy.
// In quartzite the grains have grown into one another and are welded as
// firmly as they are strong, so the crack runs straight through them and the
// broken face is smooth and glassy. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, still } from 'didactics/draw';
import { COL } from './kit';
import { cells } from './textures';

const W = 400;
const H = 230;

export function throughGrainsStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const defs = svg('defs');
  s.append(defs);
  const panel = (x0: number, id: string) => {
    const cp = svg('clipPath', { id });
    cp.append(svg('rect', { x: x0, y: 40, width: 170, height: 150, rx: 8 }));
    defs.append(cp);
    const g = svg('g', { 'clip-path': `url(#${id})` });
    s.append(g);
    return g;
  };
  // Sandstone: rounded grains in cement, crack winding between them.
  const a = panel(20, 'tg-a');
  a.append(svg('rect', { x: 20, y: 40, width: 170, height: 150, fill: '#efe4cc' }));
  const rng = makeRng(5);
  const grains: [number, number, number][] = [];
  for (let k = 0; k < 2000 && grains.length < 70; k++) {
    const r = 8 + rng() * 5;
    const x = 14 + rng() * 182;
    const y = 34 + rng() * 162;
    if (grains.some(([gx, gy, gr]) => Math.hypot(gx - x, gy - y) < gr + r + 1.5)) continue;
    grains.push([x, y, r]);
    a.append(svg('ellipse', { cx: x, cy: y, rx: r, ry: r * 0.85, fill: '#e2dccb', stroke: 'rgba(0,0,0,0.3)', 'stroke-width': 0.7 }));
  }
  // The crack: walk down, stepping round any grain in the way.
  let x = 105;
  let path = `M${x},40`;
  for (let y = 44; y <= 190; y += 4) {
    const hit = grains.find(([gx, gy, gr]) => Math.hypot(gx - x, gy - y) < gr + 1);
    if (hit) x = hit[0] + (x < hit[0] ? -(hit[2] + 2) : hit[2] + 2);
    path += ` L${x.toFixed(1)},${y}`;
  }
  a.append(svg('path', { d: path, fill: 'none', stroke: COL.weak, 'stroke-width': 2.2 }));
  // Quartzite: interlocked grains, straight crack through them.
  const b = panel(210, 'tg-b');
  const rng2 = makeRng(9);
  cells(b, rng2, 210, 40, 170, 150, 22, 18, () => (rng2() < 0.5 ? '#e2dccb' : '#d6cfbc'));
  b.append(svg('path', { d: 'M298,40 L292,90 L300,140 L294,190', fill: 'none', stroke: COL.weak, 'stroke-width': 2.2 }));
  s.append(
    svg('rect', { x: 20, y: 40, width: 170, height: 150, rx: 8, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
    svg('rect', { x: 210, y: 40, width: 170, height: 150, rx: 8, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
    label(105, 34, 'sandstone', { bold: true, size: 'small', anchor: 'middle' }),
    label(295, 34, 'quartzite', { bold: true, size: 'small', anchor: 'middle' }),
    label(105, 208, 'the crack goes round the grains', { size: 'small', soft: true, anchor: 'middle' }),
    label(295, 208, 'the crack goes through them', { size: 'small', soft: true, anchor: 'middle' }),
    label(16, 18, 'Where the crack runs', { bold: true }),
  );
  return { node };
}
