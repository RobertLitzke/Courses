// Small pieces the strips and charts on the gray card share: the triangle
// that marks a value on a scale, a row of one-stop cells, a patch of pixels
// with its grain, and a loose bar.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { LOOK } from './look';

/** A triangle whose tip is at the point: over a scale (`way` 1) or under it (−1). */
export const pointer = (x: number, y: number, color: string = COL.ink, way: 1 | -1 = 1): SVGElement =>
  svg('path', { d: `M${x.toFixed(1)} ${y}l-6 ${-9 * way}h12z`, fill: color, stroke: LOOK.paper[0], 'stroke-width': 1 });

/** An amount cut into cells of `step` units, the last one short: from x0 to x1. */
export function cells(x0: number, x1: number, y: number, h: number, step: number, color: string, opacity = 1): SVGElement[] {
  const n = Math.ceil((x1 - x0) / step - 0.08);
  return Array.from({ length: Math.max(0, n) }, (_, k) =>
    svg('rect', { x: (x0 + k * step + 0.5).toFixed(1), y, width: Math.max(1, Math.min(step, x1 - x0 - k * step) - 1.2).toFixed(1), height: h, rx: 1.5, fill: color, opacity }));
}

/** A plain rule. */
export const rule = (x1: number, y1: number, x2: number, y2: number, color: string = COL.ink, width = 1, opacity = 1, dash = ''): SVGElement =>
  svg('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': width, opacity, ...(dash ? { 'stroke-dasharray': dash } : {}) });

const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/** A linear brightness, 0 to 1, as a gray. */
export const gray = (linear: number): string => {
  const v = Math.round(255 * toSrgb(Math.min(1, Math.max(0, linear))));
  return `rgb(${v},${v},${v})`;
};

/** Roughly normal: a spread of 1. */
export const spread = (rng: () => number): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, rng()))) * Math.cos(2 * Math.PI * rng());

/** What each pixel of an even mid-gray patch comes out as when its count is `sigma` of white rough. */
export function grainOf(count: number, sigma: number, seed = 7): number[] {
  const rng = makeRng(seed);
  return Array.from({ length: count }, () => 0.18 + spread(rng) * sigma);
}

/** A patch of pixels, `across` to a row, each `size` wide. */
export const patch = (x: number, y: number, across: number, size: number, values: readonly number[]): SVGElement[] => [
  ...values.map((v, i) => svg('rect', { x: (x + (i % across) * size).toFixed(1), y: (y + Math.floor(i / across) * size).toFixed(1), width: size + 0.3, height: size + 0.3, fill: gray(v) })),
  svg('rect', { x, y, width: across * size, height: (values.length / across) * size, fill: 'none', stroke: COL.ink, 'stroke-width': 1, opacity: 0.45 }),
];
