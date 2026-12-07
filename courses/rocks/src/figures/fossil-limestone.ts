// Lesson 16: a slab of fossil limestone, wetted, as a still. Grey lime mud
// with shells and pieces of animals in it: crinoid stems (stacks of discs, and
// single discs seen end on as rings), brachiopod shells (ribbed fans), a
// branching coral, and lacy bryozoan, each labelled. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;
const H = 240;
const SHELL = '#ece6d6';

export function fossilLimestoneStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const rng = makeRng(29);
  const x0 = 16;
  const y0 = 30;
  const w = 250;
  const h = 196;
  s.append(svg('rect', { x: x0, y: y0, width: w, height: h, rx: 8, fill: '#8f8d86', stroke: COL.ink, 'stroke-width': 1.5 }));
  for (let k = 0; k < 120; k++) s.append(svg('circle', { cx: x0 + 4 + rng() * (w - 8), cy: y0 + 4 + rng() * (h - 8), r: 0.6 + rng(), fill: '#a6a49c' }));
  // Crinoid stems: stacks of discs.
  const stem = (x: number, y: number, ang: number, n: number) => {
    const g = svg('g', { transform: `rotate(${ang} ${x} ${y})` });
    for (let i = 0; i < n; i++) g.append(svg('rect', { x: x + i * 5, y: y - 4, width: 4.4, height: 8, rx: 1, fill: SHELL, stroke: '#7a766c', 'stroke-width': 0.5 }));
    s.append(g);
  };
  stem(40, 60, 12, 9);
  stem(150, 190, -20, 7);
  stem(200, 80, 70, 6);
  // Crinoid discs end on: rings.
  for (const [x, y] of [[60, 150], [120, 70], [230, 200], [100, 205]]) s.append(svg('circle', { cx: x, cy: y, r: 5, fill: SHELL, stroke: '#7a766c' }), svg('circle', { cx: x, cy: y, r: 1.2, fill: '#8f8d86' }));
  // Brachiopods: ribbed fans.
  const brach = (x: number, y: number, r: number, ang: number) => {
    const g = svg('g', { transform: `rotate(${ang} ${x} ${y})` });
    g.append(svg('path', { d: `M${x - r},${y} Q${x},${y - r * 1.5} ${x + r},${y} Q${x},${y + r * 0.35} ${x - r},${y} Z`, fill: SHELL, stroke: '#7a766c' }));
    for (let i = 1; i < 6; i++) {
      const tx = x - r + (2 * r * i) / 6;
      g.append(line(x, y + r * 0.15, tx, y - r * 0.6 - Math.sin((i / 6) * Math.PI) * r * 0.25, '#a49e90', 0.7));
    }
    s.append(g);
  };
  brach(110, 120, 18, -10);
  brach(190, 140, 15, 25);
  brach(70, 100, 12, 160);
  // Branching coral.
  const coral = svg('g');
  const branch = (x: number, y: number, a: number, len: number, d: number) => {
    const x2 = x + Math.cos(a) * len;
    const y2 = y + Math.sin(a) * len;
    coral.append(line(x, y, x2, y2, SHELL, 4 - d));
    if (d < 2) { branch(x2, y2, a - 0.45, len * 0.75, d + 1); branch(x2, y2, a + 0.4, len * 0.75, d + 1); }
  };
  branch(230, 120, -1.9, 20, 0);
  s.append(coral);
  // Bryozoan lace.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) s.append(svg('ellipse', { cx: 150 + i * 7 + (j % 2) * 3.5, cy: 52 + j * 6, rx: 3, ry: 2.2, fill: 'none', stroke: SHELL, 'stroke-width': 1.2 }));
  const tag = (x: number, y: number, ty: number, text: string, sub: string) =>
    s.append(line(x, y, 280, ty - 4, COL.soft, 1), label(284, ty, text, { bold: true, size: 'small' }), label(284, ty + 13, sub, { size: 'small', soft: true }));
  tag(178, 60, 48, 'bryozoan', 'a lacy colony');
  tag(242, 104, 92, 'coral', 'branching');
  tag(204, 134, 136, 'brachiopod', 'a ribbed shell');
  tag(236, 196, 180, 'crinoid stem', 'discs, or rings end on');
  s.append(label(16, 18, 'Fossil limestone, wetted', { bold: true }));
  return { node };
}
