// Lesson 16: a slab of fossil limestone, wetted, as a still. Grey lime mud
// with shells and pieces of animals in it: crinoid stems (stacks of discs, and
// single discs seen end on as rings), brachiopod shells (ribbed fans), a
// branching coral, and lacy bryozoan, each labelled. Fixed seed.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { line } from 'didactics/draw';
import { COL } from './kit';
import { ink, soft, still } from './art';

const W = 400;
const H = 262;
const SHELL = '#ece6d6';

export function fossilLimestoneStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const rng = makeRng(29);
  const x0 = 12;
  const y0 = 38;
  const w = 252;
  const h = 212;
  s.append(svg('rect', { x: x0, y: y0, width: w, height: h, rx: 12, fill: '#4b4d50' }), svg('rect', { x: x0, y: y0, width: w, height: h - 6, rx: 12, fill: '#6d7074' }), svg('path', { d: `M${x0 + 20},${y0 + 50} Q${x0 + 90},${y0 + 4} ${x0 + 170},${y0 + 10} L${x0 + 236},${y0 + 10} Q${x0 + 110},${y0 + 34} ${x0 + 40},${y0 + 110} Z`, fill: '#ffffff', opacity: 0.08 }));
  for (let k = 0; k < 170; k++) s.append(svg('circle', { cx: x0 + 4 + rng() * (w - 8), cy: y0 + 4 + rng() * (h - 8), r: 0.6 + rng(), fill: '#8b8e92' }));
  // Crinoid stems: stacks of discs.
  const stem = (x: number, y: number, ang: number, n: number) => {
    const g = svg('g', { transform: `rotate(${ang} ${x} ${y})` });
    for (let i = 0; i < n; i++) g.append(svg('rect', { x: x + i * 5, y: y - 4, width: 4.4, height: 8, rx: 1, fill: SHELL, stroke: '#7a766c', 'stroke-width': 0.5 }));
    s.append(g);
  };
  stem(34, 64, 12, 12);
  stem(150, 206, -20, 10);
  stem(30, 200, -58, 8);
  // Crinoid discs end on: rings.
  for (const [x, y] of [[56, 138], [122, 74], [226, 226], [98, 222], [176, 160], [240, 66]]) s.append(svg('circle', { cx: x, cy: y, r: 7, fill: SHELL, stroke: '#8d887b', 'stroke-width': 1.2 }), svg('circle', { cx: x, cy: y, r: 4, fill: 'none', stroke: '#b9b3a4', 'stroke-width': 1 }), svg('circle', { cx: x, cy: y, r: 1.6, fill: '#55585b' }));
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
  brach(108, 130, 27, -10);
  brach(196, 178, 22, 25);
  brach(66, 104, 16, 160);
  brach(120, 232, 13, 60);
  // Branching coral.
  const coral = svg('g');
  const branch = (x: number, y: number, a: number, len: number, d: number) => {
    const x2 = x + Math.cos(a) * len;
    const y2 = y + Math.sin(a) * len;
    coral.append(line(x, y, x2, y2, SHELL, 7 - d * 1.6));
    if (d < 2) { branch(x2, y2, a - 0.45, len * 0.75, d + 1); branch(x2, y2, a + 0.4, len * 0.75, d + 1); }
  };
  branch(226, 146, -1.75, 26, 0);
  s.append(coral);
  // Bryozoan lace.
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) s.append(svg('ellipse', { cx: 150 + i * 8 + (j % 2) * 4, cy: 56 + j * 7, rx: 3, ry: 2.2, fill: 'none', stroke: SHELL, 'stroke-width': 1.2 }));
  const tag = (x: number, y: number, ty: number, text: string, subs: string[]) =>
    s.append(svg('path', { d: `M${x},${y} L272,${ty - 4}`, stroke: '#2c2e30', 'stroke-width': 1.4 }), svg('circle', { cx: x, cy: y, r: 3, fill: COL.you }), ink(277, ty, text), ...subs.map((t, i) => soft(277, ty + 15 + i * 14, t)));
  tag(204, 62, 56, 'bryozoan', ['a lacy colony']);
  tag(223.5, 111, 106, 'coral', ['branching']);
  tag(210, 172, 158, 'brachiopod', ['a ribbed shell']);
  tag(194, 192, 210, 'crinoid stem', ['a stack of discs, or', 'rings seen end on']);
  s.append(ink(12, 24, 'Fossil limestone, wetted', { as: 'title' }));
  return { node };
}
