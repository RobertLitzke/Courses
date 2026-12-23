// Lesson 7: the silkworm's year as a farmer runs it, as a still. The reader
// should be able to see why most cocoons never become moths: the year is a
// loop kept going by a few, and the thread leaves it at the cocoon. Eggs
// hatch in spring, the caterpillars eat mulberry leaves for about four weeks,
// spin a cocoon in two or three days, and most cocoons are heated to kill the
// pupa before it can break the filament.

import { svg } from 'didactics/dom';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL } from './kit';
import { linen, LOOK, strand } from './look';
import { step } from './pieces';

const [W, H] = [400, 322];
const [PALE, EDGE, GREEN] = ['#fdf8e8', '#8a7a58', '#6f9a5e'];

const leaf = (x: number, y: number, k = 1): SVGElement => svg('g', { transform: `translate(${x} ${y}) scale(${k})` },
  svg('path', { d: 'M-44,10 C-30,-24 16,-30 46,-6 C30,20 -10,30 -44,10 Z', fill: GREEN }),
  svg('path', { d: 'M-52,13 C-24,8 10,2 44,-6 M-20,8 L-6,-15 M4,3 L20,-15 M-14,7 L2,20 M12,1 L26,11', fill: 'none', stroke: '#3f6637', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));

const eggs = (x: number, y: number): SVGElement => svg('g', {}, leaf(x, y + 2, 0.86),
  ...[[-14, -4], [-6, -9], [3, -5], [11, -10], [-9, 3], [0, 4], [9, 2], [-2, -1], [17, -3]].map(([a, b]) => svg('circle', { cx: x + a, cy: y + b, r: 3.6, fill: '#e9e2cb', stroke: EDGE, 'stroke-width': 0.9 })));

const worm = (x: number, y: number): SVGElement => {
  const at = Array.from({ length: 10 }, (_, i): [number, number] => [x - 34 + i * 7.4, y - 9 - 7 * Math.sin((i / 9) * Math.PI * 1.5)]);
  return svg('g', {}, leaf(x, y + 4),
    ...at.map(([a, b], i) => svg('g', {}, svg('circle', { cx: a, cy: b, r: 7.6, fill: PALE, stroke: EDGE, 'stroke-width': 1 }), ...(i > 1 && i < 8 ? [svg('circle', { cx: a, cy: b + 2.6, r: 1, fill: EDGE })] : []))),
    svg('circle', { cx: at[9][0] + 3, cy: at[9][1] - 1, r: 1.4, fill: LOOK.color.ink }));
};

const cocoon = (x: number, y: number, k = 1): SVGElement => svg('g', { transform: `translate(${x} ${y}) scale(${k})` },
  svg('path', { d: 'M-30,0 C-30,-20 -8,-16 0,-15 S30,-20 30,0 S8,16 0,15 S-30,20 -30,0 Z', fill: PALE, stroke: LOOK.deep(COL.silk), 'stroke-width': 1.4 }),
  svg('path', { d: 'M-26,-4 C-10,-16 12,4 26,-6 M-27,5 C-12,-8 8,14 27,3 M-20,12 C-6,0 10,16 21,10 M-18,-12 C-4,-4 12,-14 22,-11', fill: 'none', stroke: COL.silk, 'stroke-width': 1.2 }));

/** Cocoons in a basin of hot water, their filaments drawn up together and wound on a reel. */
const reel = (x: number, y: number): SVGElement => svg('g', {},
  svg('path', { d: `M${x - 44},${y + 4} h62 l-7,26 h-48 Z`, fill: '#8d6a4c' }), svg('ellipse', { cx: x - 13, cy: y + 4, rx: 31, ry: 7, fill: '#b9d0da', stroke: '#6d5240', 'stroke-width': 1.4 }),
  ...[-30, -13, 4].map((a) => cocoon(x + a, y + 3, 0.27)),
  svg('path', { d: `M${x - 30},${y} Q${x - 12},${y - 14} ${x},${y - 25} M${x - 13},${y} Q${x - 4},${y - 12} ${x},${y - 25} M${x + 4},${y} Q${x + 3},${y - 12} ${x},${y - 25}`, fill: 'none', stroke: LOOK.deep(COL.silk), 'stroke-width': 1 }),
  strand(`M${x},${y - 25} L${x + 30},${y - 33}`, 3, COL.silk),
  svg('circle', { cx: x + 38, cy: y - 20, r: 15, fill: 'none', stroke: COL.silk, 'stroke-width': 5 }), svg('circle', { cx: x + 38, cy: y - 20, r: 18, fill: 'none', stroke: '#6d5240', 'stroke-width': 1.4 }),
  svg('path', { d: `M${x + 38},${y - 38} v36 M${x + 20},${y - 20} h36 M${x + 38},${y - 20} L${x + 38},${y + 30}`, stroke: '#6d5240', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));

const moth = (x: number, y: number): SVGElement => {
  const wing = 'M0,-6 C-12,-26 -44,-24 -42,-4 C-40,8 -20,8 -3,3 C-22,8 -28,20 -14,22 C-6,22 -2,12 0,6 Z';
  return svg('g', { transform: `translate(${x} ${y})` },
    ...[1, -1].map((k) => svg('g', { transform: `scale(${k} 1)` }, svg('path', { d: wing, fill: PALE, stroke: EDGE, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }), svg('path', { d: 'M-4,-4 C-16,-12 -28,-14 -38,-10 M-4,0 C-16,-2 -26,-2 -38,0', fill: 'none', stroke: EDGE, 'stroke-width': 0.8, opacity: 0.7 }), svg('path', { d: 'M-1,-13 C-6,-20 -10,-22 -15,-23', fill: 'none', stroke: EDGE, 'stroke-width': 1.6 }))),
    svg('ellipse', { cx: 0, cy: 2, rx: 5, ry: 15, fill: blend(PALE, EDGE, 0.25), stroke: EDGE, 'stroke-width': 1 }));
};

export function sericultureStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H);
  const told = (x: number, y: number, title: string, lines: string[], anchor: 'middle' | 'start' | 'end' = 'middle') => [LOOK.ink(x, y, title, { as: 'title', anchor }), ...lines.map((l, i) => LOOK.soft(x, y + 16 + i * 14, l, { anchor }))];
  const [a, b, c] = [66, 200, 334];
  s.append(linen(W, H),
    eggs(a, 40), worm(b, 42), cocoon(c, 40),
    ...told(a, 84, 'Eggs', ['laid in summer,', 'hatch next spring']), ...told(b, 84, 'Caterpillar', ['eats mulberry leaves', 'day and night', 'for about 4 weeks']), ...told(c, 84, 'Cocoon', ['one filament,', 'spun in 2 to 3 days']),
    step('M112,40 h24', 141, 40), step('M254,40 h34', 293, 40),
    // Most leave the loop as thread; a few go round again.
    step('M334,124 V166', 334, 170, 90, LOOK.deep(COL.silk)), LOOK.ink(344, 148, 'most', { color: LOOK.deep(COL.silk) }),
    step('M308,124 C290,160 262,176 226,198', 222, 200, 150), LOOK.ink(254, 162, 'a few', { anchor: 'end' }),
    reel(324, 216), moth(170, 222),
    ...told(326, 266, 'Reeled', ['heated to kill the pupa,', 'then unwound in hot', 'water into thread']),
    ...told(170, 266, 'Moth', ['left to hatch and', 'lay the next eggs']),
    step('M122,222 C78,220 64,180 64,124', 64, 119, -90), LOOK.soft(16, 238, 'their eggs start'), LOOK.soft(16, 252, 'the next year'));
  return { node };
}
