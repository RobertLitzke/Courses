// Lesson 20: how a gemmologist tells a flame-grown ruby from a natural one,
// as a still. Two views through a microscope. Natural ruby grew slowly face
// by face, so its colour lies in straight bands meeting at angles, with tiny
// needle-like crystals of other minerals. A Verneuil ruby grew as droplets
// landed on a spinning, rounded top, so its colour lies in curved lines like
// the grooves of a record, with round gas bubbles. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;
const H = 220;

export function growthLinesStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const defs = svg('defs');
  s.append(defs);
  const disc = (cx: number, id: string) => {
    const cp = svg('clipPath', { id });
    cp.append(svg('circle', { cx, cy: 110, r: 78 }));
    defs.append(cp);
    s.append(svg('circle', { cx, cy: 110, r: 78, fill: '#c2263a' }));
    const g = svg('g', { 'clip-path': `url(#${id})` });
    s.append(g);
    return g;
  };
  // Natural: straight bands at 120°, and needles.
  const a = disc(100, 'gl-a');
  for (let k = -6; k <= 6; k++) {
    const o = k * 11;
    a.append(line(20, 64 + o, 100, 110 + o, '#9e1428', 3), line(100, 110 + o, 180, 64 + o, '#9e1428', 3));
  }
  const rng = makeRng(4);
  for (let k = 0; k < 14; k++) {
    const x = 40 + rng() * 120;
    const y = 50 + rng() * 120;
    const ang = [0, 60, 120][k % 3];
    const r = (ang * Math.PI) / 180;
    a.append(line(x, y, x + Math.cos(r) * 14, y + Math.sin(r) * 14, '#f2e6e0', 1));
  }
  // Synthetic: curved bands and round bubbles.
  const b = disc(300, 'gl-b');
  for (let k = 0; k < 16; k++) {
    b.append(svg('path', { d: `M200,${40 + k * 12} Q300,${-50 + k * 12} 400,${40 + k * 12}`, fill: 'none', stroke: '#9e1428', 'stroke-width': 3 }));
  }
  for (let k = 0; k < 9; k++) {
    const x = 250 + rng() * 100;
    const y = 60 + rng() * 100;
    const r = 2 + rng() * 4;
    b.append(svg('circle', { cx: x, cy: y, r, fill: '#f6d8dc', stroke: '#5a0c18', 'stroke-width': 1 }));
  }
  s.append(
    svg('circle', { cx: 100, cy: 110, r: 78, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
    svg('circle', { cx: 300, cy: 110, r: 78, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }),
    label(100, 206, 'natural: straight bands, needles', { size: 'small', soft: true, anchor: 'middle' }),
    label(300, 206, 'flame-grown: curved lines, bubbles', { size: 'small', soft: true, anchor: 'middle' }),
    label(16, 18, 'Two rubies under the microscope', { bold: true }),
  );
  return { node };
}
