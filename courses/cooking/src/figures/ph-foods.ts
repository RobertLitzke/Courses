// The foods on the pH ladder, each a small gouache shape about 22 units
// across, drawn round (0, 0).

import { svg } from 'didactics/dom';
import { dab } from './look';

const disc = (r: number, x = 0, y = 0) => `M${x - r},${y} a${r},${r} 0 1 1 ${2 * r},0 a${r},${r} 0 1 1 ${-2 * r},0 Z`;
const line = (d: string, stroke: string, width = 1.6) => svg('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const TUMBLER = 'M-7.5,-9.5 H7.5 L6,10 H-6 Z';
const glass = (liquid: string, more: SVGElement[] = []) => [dab(TUMBLER, '#d3dfdc'), dab('M-6.6,-5 H6.6 L5.4,8.6 H-5.4 Z', liquid, 'M-4.6,-3 L-4,6', 1.4), ...more];

const DRAW = {
  'lemon juice': () => [dab(disc(10.5), '#e3b92c'), svg('path', { d: disc(8), fill: '#fbf3c8' }), svg('path', { d: disc(6.8), fill: '#efd45c' }), line('M0,-6.8 V6.8 M-5.9,-3.4 L5.9,3.4 M-5.9,3.4 L5.9,-3.4', '#fbf3c8', 1.5)],
  vinegar: () => [dab('M-2.5,-11 H2.5 V-4.5 C7,-2.5 7,0 7,2 V11 H-7 V2 C-7,0 -7,-2.5 -2.5,-4.5 Z', '#a5602f', 'M-4.4,2 V8'), dab('M-3.2,-12.5 H3.2 V-9 H-3.2 Z', '#4b4238', '', 1), svg('path', { d: 'M-7,2.5 H7 V7.5 H-7 Z', fill: '#f3ead2' })],
  tamarind: () => [dab('M-11,5 C-12,0 -8,-1 -6,-4 C-4,-8 1,-6 3,-7.5 C6,-10 12,-8 11,-4 C10,0 6,-1 4,2 C2,6 -2,4 -4,6 C-6,9 -10,9 -11,5 Z', '#8d5630', 'M-7,-0.5 C-4,-5 0,-4 3,-5.4')],
  apple: () => [line('M0,-6 C0,-9 1,-11 3,-12', '#5b3d22', 1.8), dab('M0,-6.5 C-3,-9 -10.5,-8 -10.5,0 C-10.5,7 -5,11 0,9 C5,11 10.5,7 10.5,0 C10.5,-8 3,-9 0,-6.5 Z', '#b8382f', 'M-7.4,-1.5 C-7.4,-4 -6,-5.4 -4.6,-5.6')],
  tomato: () => [dab('M0,-7.5 C-7,-9.5 -11.5,-5 -11,1 C-10.5,7 -5,9.5 0,9.5 C5,9.5 10.5,7 11,1 C11.5,-5 7,-9.5 0,-7.5 Z', '#d1482c', 'M-8,-0.5 C-7.8,-3 -6.6,-4.4 -5,-5'), svg('path', { d: 'M0,-6.4 L-5.5,-8.4 L-2.4,-5.4 L-4,-2.4 L0,-4.6 L4,-2.4 L2.4,-5.4 L5.5,-8.4 Z', fill: '#4f7a3a' })],
  yogurt: () => [dab('M-10,-2.5 C-8,-8.5 8,-8.5 10,-2.5 Z', '#fdfbf0'), dab('M-11,-3 H11 C10.5,5 6,9.5 0,9.5 C-6,9.5 -10.5,5 -11,-3 Z', '#5f8590', 'M-7.6,0 C-7,3 -5.6,5 -4,6')],
  coffee: () => [line('M7,-3 C13,-4 13,5 6,4.5', '#e9dfc6', 2.4), dab('M-9.5,-6 H8 C8,4 5,9.5 -0.7,9.5 C-6.5,9.5 -9.5,4 -9.5,-6 Z', '#efe6cf', 'M-6.8,-2 C-6.6,2 -5.6,4.6 -4,6'), svg('ellipse', { cx: -0.7, cy: -6, rx: 8.7, ry: 2.8, fill: '#4a2c1a' })],
  milk: () => glass('#fffdf4'),
  'pure water': () => glass('#7fb2cf'),
  'baking soda in water': () => glass('#b9d0d6', [svg('path', { d: 'M-5.6,6.4 C-3,3.6 3,3.6 5.6,6.4 L5.4,8.6 H-5.4 Z', fill: '#ffffff' })]),
  // Half a shell with the white in it, and no yolk, which is nearer neutral.
  'egg white': () => [dab('M-10.5,-3 L-6,-6 L-2.5,-2.6 L2,-6 L6,-2.8 L10.5,-4 C11,5 6,10.5 0,10.5 C-6,10.5 -11,5 -10.5,-3 Z', '#c9905f', 'M-7.4,1 C-7,4 -5.4,6 -4,7'), dab('M-9.6,-3 C-8,-9.5 8,-9.5 9.8,-3.4 C6,-0.6 4,2.6 1.4,2 C-1,1.4 -3,-0.4 -9.6,-3 Z', '#fdfaee')],
} as const;
export type FoodName = keyof typeof DRAW;

export const foodIcon = (name: FoodName): SVGElement => svg('g', { 'aria-hidden': 'true' }, ...DRAW[name]());
