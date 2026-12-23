// Lines: paths through points, a line that glows, and the marks that travel
// along one. For SVG unless a canvas is passed. `sweep` in paint is the smooth
// line for a canvas.

import { svg } from 'didactics/dom';
import type { Ctx } from './stage';
import { fade } from './paint';

export type Pt = readonly [x: number, y: number];
const n = (v: number) => v.toFixed(1);

/** Straight from point to point. */
export const pathOf = (pts: readonly Pt[], closed = false): string => `M${pts.map(([x, y]) => `${n(x)},${n(y)}`).join('L')}${closed ? 'Z' : ''}`;

/** A smooth line through every point. For measured data use `pathOf`: a smooth line can bulge past the values. */
export function smooth(pts: readonly Pt[], closed = false): string {
  if (pts.length < 3) return pathOf(pts, closed);
  const at = (i: number): Pt => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)},${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)},${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])},${n(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}

const GLOW = [[5, 0.12], [2.4, 0.3], [1, 1]] as const;

/** A line of light on a dark ground: a soft halo under a bright thread. `on`, 0 to 1, dims it. */
export const glowLine = (d: string, color: string, width = 2.2, on = 1): SVGElement =>
  svg('g', { fill: 'none', stroke: color, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
    ...GLOW.map(([w, a]) => svg('path', { d, 'stroke-width': n(width * w), 'stroke-opacity': (a * on).toFixed(2) })));

/** The same on a canvas, along the path already begun there. */
export function glowStroke(c: Ctx, color: string, width = 2.2, on = 1): void {
  c.lineCap = c.lineJoin = 'round';
  for (const [w, a] of GLOW) {
    c.strokeStyle = fade(color, a * on);
    c.lineWidth = width * w;
    c.stroke();
  }
}

/**
 * Something that moves through a diagram (a request, a parcel, a dose), big
 * enough to follow: 17 wide and pointed the way it goes (1 right, -1 left), or
 * square while it waits. For a still: what moves every frame is drawn by
 * `traffic`, which keeps each mark's element so that it glides. Give each
 * direction a lane of its own.
 */
export const courier = (x: number, y: number, color: string, way: 1 | 0 | -1 = 1, edge = '#ffffff'): SVGElement =>
  svg('path', {
    d: way ? `M${-8 * way},-5.5H${3 * way}L${9 * way},0L${3 * way},5.5H${-8 * way}Z` : 'M-5,-5h10v10h-10Z',
    transform: `translate(${n(x)} ${n(y)})`, fill: color, stroke: edge, 'stroke-width': 1.4, 'stroke-linejoin': 'round',
  });
