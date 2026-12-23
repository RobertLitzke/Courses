// Small pieces several everyday figures of the course share: the fills of
// water, ice and loose ground on the light sheet, the head of a drawing, a
// measure between two heights, and a line of text that names a color.

import { svg } from 'didactics/dom';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL } from './kit';
import { INK, LOOK } from './look';

/** Flat fills on the light ground. Water is the same wash in every section. */
export const FILL = {
  water: blend(COL.water, '#e6ece6', 0.5),
  ice: '#e3f0f7',
  iceEdge: '#86aec4',
  /** Sand and gravel, greyer than the ground so neither reads as the other. */
  gravel: '#d2b98c',
  till: '#a39a8c',
  clay: '#8d99a0',
  rock: '#97a0a4',
} as const;

type Pts = readonly (readonly [number, number])[];
export const said = (pts: Pts): string => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** A filled shape. */
export const shape = (pts: Pts, fill: string, extra: Record<string, string | number> = {}): SVGElement => svg('polygon', { points: said(pts), fill, ...extra });

/** Points along a function of x. */
export const along = (y: (x: number) => number, from: number, to: number, step = 5): [number, number][] =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => [from + i * step, y(from + i * step)]);

/** An arrow with a firm head: 1.8 wide unless told. */
export function arrow(x1: number, y1: number, x2: number, y2: number, color: string = INK, width = 1.8): SVGElement {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 5 + width * 1.8;
  const at = (da: number) => `${(x2 - h * Math.cos(a + da)).toFixed(1)},${(y2 - h * Math.sin(a + da)).toFixed(1)}`;
  return svg('g', {},
    svg('path', { d: `M${x1.toFixed(1)},${y1.toFixed(1)} L${(x2 - h * 0.7 * Math.cos(a)).toFixed(1)},${(y2 - h * 0.7 * Math.sin(a)).toFixed(1)}`, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', fill: 'none' }),
    svg('polygon', { points: `${x2.toFixed(1)},${y2.toFixed(1)} ${at(0.45)} ${at(-0.45)}`, fill: color }));
}

/** An upright measure between two heights, with a bar at each end. */
export const measure = (x: number, y1: number, y2: number, color: string = INK, width = 1.6): SVGElement =>
  svg('path', { d: `M${x - 4},${y1.toFixed(1)}h8M${x},${y1.toFixed(1)}V${y2.toFixed(1)}M${x - 4},${y2.toFixed(1)}h8`, stroke: color, 'stroke-width': width, fill: 'none', 'stroke-linecap': 'round' });

/** Entries of a key: a short line in its color, then its words. Give each its place. */
export const keyLine = (x: number, y: number, text: string, color: string, dash = ''): SVGElement[] => [
  svg('path', { d: `M${x},${y - 4}h18`, stroke: color, 'stroke-width': 2.4, ...(dash ? { 'stroke-dasharray': dash } : {}) }),
  LOOK.soft(x + 24, y, text, { color: INK }),
];

/** The same with a swatch of a fill. */
export const keyBox = (x: number, y: number, text: string, color: string): SVGElement[] => [
  svg('rect', { x, y: y - 10, width: 14, height: 11, rx: 2, fill: color }),
  LOOK.soft(x + 20, y, text, { color: INK }),
];

/** Turns the words at the ends of an axis inward, so they stay on the drawing: finds each by its text. */
export function tuck(parts: readonly SVGElement[], x: number, text: string, anchor: 'start' | 'end' = 'end'): void {
  const t = parts.find((e) => e.tagName === 'text' && e.textContent === text);
  t?.setAttribute('x', `${x}`);
  t?.setAttribute('text-anchor', anchor);
}
