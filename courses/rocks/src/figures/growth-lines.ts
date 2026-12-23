// Lesson 20: how a gemmologist tells a flame-grown ruby from a natural one,
// as a still. Two views through a microscope. Natural ruby grew slowly face
// by face, so its colour lies in straight bands meeting at angles, with tiny
// needle-like crystals of other minerals. A Verneuil ruby grew as droplets
// landed on a spinning, rounded top, so its colour lies in curved lines like
// the grooves of a record, with round gas bubbles. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { line } from 'didactics/draw';
import { DUSK, cream, pale, still } from './art';

const W = 400;
const H = 266;

export function growthLinesStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H, DUSK);
  const [cy, R] = [128, 86];
  const disc = (cx: number, id: string) => {
    s.append(svg('radialGradient', { id: `${id}-red`, cx: 0.4, cy: 0.35, r: 0.8 }, svg('stop', { offset: 0, 'stop-color': '#e8455a' }), svg('stop', { offset: 1, 'stop-color': '#9d1630' })),
      svg('clipPath', { id }, svg('circle', { cx, cy, r: R })), svg('circle', { cx, cy, r: R + 5, fill: '#130d1c' }), svg('circle', { cx, cy, r: R, fill: `url(#${id}-red)` }));
    const g = svg('g', { 'clip-path': `url(#${id})` });
    s.append(g);
    return g;
  };
  // Natural: straight bands meeting at 120°, and needles along three directions.
  const a = disc(102, 'gl-a');
  for (let k = -9; k <= 9; k++) {
    const y = cy - 6 + k * 13;
    a.append(svg('path', { d: `M2,${y - 57.7} L102,${y} L202,${y - 57.7}`, fill: 'none', stroke: '#7d0c22', 'stroke-width': [4, 2, 6][(k + 9) % 3], opacity: 0.75 }));
  }
  const rng = makeRng(4);
  for (let k = 0; k < 17; k++) {
    const [x, y] = [40 + rng() * 120, 66 + rng() * 120];
    const r = ([0, 60, 120][k % 3] * Math.PI) / 180;
    a.append(line(x, y, x + Math.cos(r) * 19, y + Math.sin(r) * 19, '#ffe7df', 1.6));
  }
  // Flame-grown: curved bands like a record's grooves, and round bubbles.
  const b = disc(298, 'gl-b');
  for (let k = 0; k < 17; k++) b.append(svg('circle', { cx: 270, cy: cy + 170, r: 82 + k * 11, fill: 'none', stroke: '#7d0c22', 'stroke-width': [3, 2, 4][k % 3], opacity: 0.75 }));
  for (let k = 0; k < 10; k++) {
    const [x, y, r] = [246 + rng() * 104, 74 + rng() * 104, 3 + rng() * 4.5];
    b.append(svg('circle', { cx: x, cy: y, r, fill: '#f7b9c1', stroke: '#4d0614', 'stroke-width': 1.6 }), svg('circle', { cx: x - r * 0.3, cy: y - r * 0.3, r: r * 0.35, fill: '#ffffff' }));
  }
  s.append(
    cream(12, 24, 'Two rubies under the microscope', { as: 'title' }),
    cream(102, 236, 'natural', { as: 'title', anchor: 'middle' }), pale(102, 254, 'straight bands, needles', { anchor: 'middle' }),
    cream(298, 236, 'flame-grown', { as: 'title', anchor: 'middle' }), pale(298, 254, 'curved bands, bubbles', { anchor: 'middle' }),
  );
  return { node };
}
