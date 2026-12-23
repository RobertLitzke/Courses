// Lesson 23: three ways to get a long-chain fibre, as a still. The reader
// should be able to work out why rayon is neither natural nor synthetic: it
// has cotton's chain and nylon's spinneret. One row to a fiber, one column to
// a question: what it starts from, what its chain is made of, and how the
// chains become a thread. Repeat units are beads: one kind for cellulose, two
// taking turns for nylon, which is built from two building blocks.

import { svg } from 'didactics/dom';
import { blend } from '../../../../models/diagram-art/src/tone';
import { LIT, LOOK, strand } from './look';
import { step } from './pieces';

const [W, H] = [400, 402];
const CELL = '#d8bd86';
const [A, B] = ['#7fa9d6', '#d08cc2'];

const bead = (x: number, y: number, r: number, fill: string): SVGElement => svg('g', {},
  svg('polygon', { points: Array.from({ length: 6 }, (_, k) => `${(x + r * Math.cos((Math.PI / 3) * k + Math.PI / 6)).toFixed(1)},${(y + r * Math.sin((Math.PI / 3) * k + Math.PI / 6)).toFixed(1)}`).join(' '), fill, stroke: blend(fill, '#0d1130', 0.55), 'stroke-width': 1.2, 'stroke-linejoin': 'round' }),
  svg('path', { d: `M${x - r * 0.5},${y - r * 0.25} L${x},${y - r * 0.6}`, stroke: '#ffffff', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0.7 }));
/** A stretch of chain, running on past both ends. */
const chain = (x: number, y: number, kinds: string[]): SVGElement[] => [
  svg('path', { d: `M${x - 13},${y} H${x + 103}`, stroke: LOOK.color.pale, 'stroke-width': 2, 'stroke-dasharray': '0.1 5', 'stroke-linecap': 'round' }), svg('path', { d: `M${x},${y} H${x + 90}`, stroke: LOOK.color.pale, 'stroke-width': 2 }),
  ...Array.from({ length: 6 }, (_, i) => bead(x + i * 18, y, 8.2, kinds[i % kinds.length]))];
/** A metal cap with fine holes, and the filaments that come out of it. */
const spinneret = (x: number, y: number): SVGElement[] => [
  ...[-13, -4.5, 4.5, 13].map((d) => strand(`M${x + 20},${y + d} C${x + 44},${y + d} ${x + 52},${y + d * 0.35} ${x + 88},${y + d * 0.35}`, 3.2, LIT.yarn)),
  svg('path', { d: `M${x},${y - 11} h10 v-7 h12 v36 h-12 v-7 h-10 Z`, fill: '#aab3c8', stroke: '#5a6482', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }), svg('path', { d: `M${x + 13},${y - 15} v30`, stroke: '#ffffff', 'stroke-width': 2, opacity: 0.5 })];

const boll = (x: number, y: number): SVGElement => svg('g', {},
  ...[[-13, 2], [13, 2], [0, 7], [-7, -9], [8, -9]].map(([a, b]) => svg('circle', { cx: x + a, cy: y + b, r: 11, fill: '#f4f0e4' })), svg('path', { d: `M${x - 20},${y - 2} q8,-6 12,-1 M${x + 2},${y - 13} q7,-3 10,3 M${x + 4},${y + 8} q8,-3 12,-8`, fill: 'none', stroke: '#b9b5aa', 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
  svg('path', { d: `M${x},${y + 30} V${y + 14} M${x},${y + 19} C${x - 12},${y + 20} ${x - 22},${y + 14} ${x - 25},${y + 5} C${x - 13},${y + 9} ${x - 4},${y + 12} ${x},${y + 19} C${x + 4},${y + 12} ${x + 13},${y + 9} ${x + 25},${y + 5} C${x + 22},${y + 14} ${x + 12},${y + 20} ${x},${y + 19}`, fill: '#8a6a4c', stroke: '#8a6a4c', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
const log = (x: number, y: number): SVGElement => svg('g', {},
  svg('path', { d: `M${x - 26},${y - 13} H${x + 20} V${y + 13} H${x - 26} Z`, fill: '#7b5a40' }), svg('path', { d: `M${x - 22},${y - 6} h32 M${x - 16},${y + 1} h34 M${x - 24},${y + 8} h28`, stroke: '#543c2b', 'stroke-width': 1.6 }),
  svg('ellipse', { cx: x - 26, cy: y, rx: 7.5, ry: 13, fill: '#dcb98a', stroke: '#543c2b', 'stroke-width': 1.4 }), svg('ellipse', { cx: x - 26, cy: y, rx: 3.6, ry: 7, fill: 'none', stroke: '#a67f55', 'stroke-width': 1.2 }), svg('ellipse', { cx: x + 20, cy: y, rx: 6, ry: 13, fill: '#7b5a40' }));

export function polymersStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H, LOOK.dusk);
  const [X1, X2, X3] = [16, 137, 278];
  const col = (x: number, y: number, lines: string[]) => lines.map((l, i) => LOOK.pale(x, y + i * 14, l));
  s.append(LOOK.pale(X1, 22, 'starts from'), LOOK.pale(X2, 22, 'its chain'), LOOK.pale(X3, 22, 'becomes a thread'));
  const rows: [string, SVGElement[], string[], string[], string[], SVGElement[], string[]][] = [
    ['Cotton', [boll(52, 0)], ['a plant'], [CELL], ['cellulose, grown', 'by the plant'], [strand('M280,-11 C310,-17 338,-5 382,-11', 6, '#e6dcc2'), strand('M280,0 C312,-6 340,6 382,0', 6, '#e6dcc2'), strand('M280,11 C310,5 338,17 382,11', 6, '#e6dcc2')], ['already a fiber', 'in the boll']],
    ['Rayon', [log(50, 0)], ['wood pulp'], [CELL], ['cellulose, the same', 'chain as cotton'], spinneret(284, 0), ['dissolved, then', 'pushed through', 'a spinneret']],
    ['Nylon, polyester', [bead(28, -9, 8.2, A), bead(56, -13, 8.2, B), bead(42, 8, 8.2, B), bead(72, 5, 8.2, A), bead(22, 14, 8.2, A)], ['small molecules', 'made from oil'], [A, B], ['two building blocks,', 'taking turns'], spinneret(284, 0), ['melted, then', 'pushed through', 'a spinneret']],
  ];
  rows.forEach(([name, from, start, kinds, what, thread, how], i) => {
    const y = 48 + i * 115;
    s.append(svg('line', { x1: X1, y1: y - 17, x2: 384, y2: y - 17, stroke: LOOK.color.pale, 'stroke-width': 0.8, opacity: 0.35 }), LOOK.cream(X1, y + 2, name, { as: 'title' }),
      svg('g', { transform: `translate(0 ${y + 32})` }, ...from, step('M94,0 h16', 114, 0, 0, LOOK.color.cream), ...chain(146, 0, kinds), step('M256,0 h12', 272, 0, 0, LOOK.color.cream), ...thread),
      ...col(X1, y + 74, start), ...col(X2, y + 74, what), ...col(X3, y + (i ? 67 : 74), how));
  });
  s.append(LOOK.pale(X1, H - 12, 'Each bead is one repeat unit; real chains have thousands.'));
  return { node };
}
