// The members of the soil food web, each drawn small and plain in pale light on
// the dark ground, about 44 units across around (0, 0). None is to scale: a
// bacterium is a thousandth of a millimeter long and a blackbird 25 cm.

import { svg } from 'didactics/dom';
import type { Dweller } from '../../core/life';
import { leafPath } from './pieces';

const line = (d: string, stroke: string, w: number) => svg('path', { d, stroke, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const body = (d: string, fill: string) => svg('path', { d, fill });
const dots = (at: [number, number, number][], fill: string) => body(at.map(([x, y, r]) => `M${x - r},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`).join(''), fill);

export const CREATURE: Record<Dweller, () => SVGElement[]> = {
  roots: () => [
    line('M0,-15C-2,-6 3,2 0,16M-1,-8C-8,-4 -11,2 -19,4M1,-2C9,0 12,6 20,7M0,5C-5,8 -7,12 -12,15M1,8C6,10 8,13 12,15', '#e9dcc0', 2.6),
    line('M-12,2l-3,7M-7,-3l-7,-3M12,4l4,7M8,1l6,-5M-6,10l-7,0', '#e9dcc0', 1),
  ],
  litter: () => [
    body(leafPath(-20, 8, 30, 8, -24), '#c98f45'), line('M-20,8L6,-4', '#7d5322', 1.2),
    body(leafPath(20, 10, 30, 8, -160), '#a96a35'), line('M20,10L-7,0', '#6b3f1a', 1.2),
    body(leafPath(-6, 14, 24, 6, -8), '#dcae5e'), line('M-6,14L16,11', '#8a5f28', 1.1),
  ],
  bacteria: () => [
    line('M-17,-5l7,-4M-5,-10l8,2M9,-7l6,5M-15,5l8,1M-1,1l7,-3M10,6l8,-1M-7,11l7,2M5,12l6,-2', '#f0b48c', 5),
    line('M-17,-6l6,-3.4M-5,-11l7,1.8M-15,4l7,0.8M-1,0l6,-2.6M-7,10l6,1.8', '#fbe0cb', 1.2),
  ],
  fungi: () => [
    line('M-21,9C-12,5 -8,-2 2,-4C10,-6 14,-11 21,-12M-9,1C-10,-6 -14,-9 -18,-13M2,-4C5,3 12,5 19,11M-14,6C-10,10 -6,13 -2,14M8,1C6,7 7,11 5,15M12,-8C10,-11 9,-13 9,-15', '#f8f0d8', 1.8),
    dots([[-18, -13, 2.2], [9, -15, 2.2], [21, -12, 2.2]], '#f8f0d8'),
  ],
  protozoa: () => [
    body('M-17,1C-19,-8 -10,-7 -7,-11C-3,-16 5,-13 8,-9C12,-5 20,-6 18,2C17,8 10,6 8,10C4,15 -3,11 -7,12C-13,13 -16,8 -17,1Z', '#a9cdd2'),
    dots([[2, -1, 4.2]], '#4d7d88'), dots([[-8, 3, 2], [9, 1, 1.6], [-5, -6, 1.6]], '#e7f4f2'),
  ],
  nematodes: () => [
    line('M-21,6C-15,-9 -8,-9 -3,1C2,11 9,11 20,-6', '#c9cf9f', 5), line('M-20,5C-15,-9 -8,-9 -3,1C2,11 9,10 17,-1', '#eef0d2', 1.4),
  ],
  arthropods: () => [
    line('M-10,2l-9,-6M-11,6l-9,2M-7,9l-7,6M10,2l9,-6M11,6l9,2M7,9l7,6M-4,-7l-4,-7M4,-7l4,-7', '#d99b62', 1.8),
    body('M-12,4C-12,-5 -6,-9 0,-9C6,-9 12,-5 12,4C12,11 6,14 0,14C-6,14 -12,11 -12,4Z', '#c9783f'), body('M-8,2C-8,-3 -4,-6 0,-6C2,-6 -2,0 -8,2Z', '#efb98a'),
  ],
  worms: () => [
    line('M-23,4C-14,-10 -6,-6 0,2C6,10 14,10 23,-3', '#c98676', 7.4), line('M-7,-3.4C-5,-2.4 -3,-1 -1,1', '#a65f52', 8), line('M-22,2C-14,-11 -6,-7.5 0,0', '#eebaa9', 1.4),
  ],
  birds: () => [
    body('M-20,7C-14,3 -11,-3 -5,-6C0,-9 4,-8 6,-11C9,-15 16,-14 17,-9L24,-7L17,-5C17,4 10,11 0,11C-5,11 -8,9 -20,7Z', '#efe3c2'),
    body('M-10,3C-4,-3 3,-3 8,0C4,6 -3,8 -10,3Z', '#b8a67c'), dots([[12.6, -9.6, 1.4]], '#2b2418'), line('M-1,11v6M4,10v7', '#d9a94a', 1.6),
  ],
};
