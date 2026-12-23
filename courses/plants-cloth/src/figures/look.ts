// A bridge has no look of its own. A figure about the plant takes Botany's (a
// pressed sheet, a pen line and a wash of color); a figure about the fiber or
// the dye takes Fabric & Form's (cloth out of a deep indigo vat, lines that
// are thread, measures in running stitch). The values and the small tools are
// copied from those two courses' look.ts.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { mix } from '../../../../models/diagram-art/src/paint';

export const INK = '#22301f';
/** The dark edge of anything on the indigo ground. */
export const NIGHT = '#0d1130';

export const LOOK = look({
  paper: ['#f1f4e3', '#dfe8d0'], ink: INK, soft: '#55644c', // Botany
  dusk: ['#141a44', '#28356f'], cream: '#f5f0e2', pale: '#c3cbe4', // Fabric & Form
  grain: 0.45,
});

const f1 = (v: number) => v.toFixed(1);

/** A smooth path through points, round again to the first when `closed`. */
export function through(pts: readonly Pt[], closed = false): string {
  const mid = (a: Pt, b: Pt) => `${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2)}`;
  const n = pts.length;
  if (closed) return `M${mid(pts[n - 1], pts[0])} ${pts.map((p, i) => `Q${f1(p[0])},${f1(p[1])} ${mid(p, pts[(i + 1) % n])}`).join(' ')} Z`;
  return `M${f1(pts[0][0])},${f1(pts[0][1])} ${pts.slice(1, -1).map((p, i) => `Q${f1(p[0])},${f1(p[1])} ${mid(p, pts[i + 2])}`).join(' ')} L${f1(pts[n - 1][0])},${f1(pts[n - 1][1])}`;
}

/** A cell or a leaf's outline: a rounded box `w` by `h` about (x, y), a little uneven. `box` 0 is an oval, 1 nearly square. */
export function cell(x: number, y: number, w: number, h: number, seed: number, box = 0.6, rough = 0.06): P[] {
  const rng = makeRng(seed);
  const [p, q] = [rng() * 6, rng() * 6];
  const e = 2 / (2 + box * 5);
  return Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const k = 1 + rough * (Math.sin(a * 2 + p) + 0.7 * Math.sin(a * 3 + q));
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [x + (Math.sign(c) * Math.abs(c) ** e * k * w) / 2, y + (Math.sign(s) * Math.abs(s) ** e * k * h) / 2];
  });
}

/** Color laid by hand inside a line: see-through, darker where it dried at the edge, and a little off its line. */
export const wash = (d: string, color: string, alpha = 0.45, off: P = [1.2, 0.8]): SVGElement =>
  svg('path', { d, fill: color, 'fill-opacity': alpha, stroke: color, 'stroke-opacity': alpha * 0.7, 'stroke-width': 1, transform: `translate(${off.join(' ')})` });

/** A pen line on the sheet. */
export const pen = (d: string, w = 1.3, color: string = INK): SVGElement => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

/** A running stitch through points: a measure, or how something was. */
export const stitch = (pts: readonly Pt[], color: string, o: { wide?: number; opacity?: number } = {}): SVGElement =>
  svg('path', { d: `M${pts.map((p) => p.map(f1).join(',')).join(' L')}`, fill: 'none', stroke: color, 'stroke-width': o.wide ?? 1.6, 'stroke-linecap': 'round', 'stroke-dasharray': '5 4.5', opacity: o.opacity ?? 1 });

/** One thread along any path: a darker edge of its own dye, a round body, the light along its top. */
export const strand = (d: string, wide: number, color: string): SVGElement => svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  svg('path', { d, stroke: mix(color, NIGHT, 0.5), 'stroke-width': f1(wide * 1.35) }),
  svg('path', { d, stroke: color, 'stroke-width': f1(wide) }),
  svg('path', { d, stroke: mix(color, '#ffffff', 0.55), 'stroke-width': f1(wide * 0.28), transform: `translate(0 ${f1(-wide * 0.2)})`, opacity: 0.85 }));

/** A hand's pull: an arrow in the reader's own orange, its tail at (x, y), pointing right (1) or left (-1). */
export const tug = (x: number, y: number, way: 1 | -1, color: string, len = 14): SVGElement =>
  svg('path', { d: `M${f1(x)},${y} h${way * len} m${-way * 7},-6 l${way * 8},6 l${-way * 8},6`, fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
