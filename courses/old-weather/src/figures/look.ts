// The look of this bridge's figures. A bridge has none of its own: a figure
// about rock, sand, silt or mud takes Geology's (its limestone ground, `bed`),
// and one about the air takes Clouds' (its dusk, `wind`). The values are
// copied from those two courses' look.ts, so a change there is made here too.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import { mix } from '../../../../models/diagram-art/src/paint';

export const LOOK = look({
  paper: ['#faf4e8', '#f1e7d5'], ink: '#2b2118', soft: '#5d4431',
  dusk: ['#2c2458', '#87527e'], cream: '#fdf0dc', pale: '#ddcfea', grain: 0.5,
});

type Points = readonly (readonly [number, number])[];
const join = (pts: Points, down = 0) => pts.map(([x, y]) => `${x.toFixed(1)},${(y + down).toFixed(1)}`).join(' ');

/** A bed of rock or soil, as in Geology: a flat wash between two lines, both given left to right, with a dry brush along its top. */
export function bed(top: Points, base: Points, fill: string, seed = 1, brush = 1): SVGElement {
  const rng = makeRng(seed * 31 + 7);
  return svg('g', {},
    svg('polygon', { points: `${join(top)} ${join(base.slice().reverse(), 0.5)}`, fill }),
    ...[0.5, 1.9, 3.4].map((off, i) => svg('polyline', {
      points: join(top), transform: `translate(0 ${off})`, fill: 'none', stroke: mix(fill, '#fff4dc', 0.62), 'stroke-opacity': ((0.6 - i * 0.16) * brush).toFixed(2), 'stroke-width': (1.3 - i * 0.3).toFixed(2),
      'stroke-dasharray': Array.from({ length: 6 }, (_, k) => (k % 2 ? 2 + rng() * (5 + i * 9) : (46 - i * 13) * (0.35 + rng())).toFixed(1)).join(' '), 'stroke-dashoffset': (rng() * 90).toFixed(1),
    })));
}

/** A bed with a level top: x, y, width, height. */
export const slab = (x: number, y: number, w: number, h: number, fill: string, seed = 1): SVGElement => bed([[x, y], [x + w / 2, y + 0.8], [x + w, y]], [[x, y + h], [x + w, y + h]], fill, seed);

/** Moving air, as in Clouds: one brush stroke along `pts`, thin where it starts and `wide` at its head. */
export function wind(pts: Points, wide = 5, head = 2.6): string {
  const n = pts.length;
  const side = (s: 1 | -1) => pts.slice(0, n - 1).map(([x, y], i) => {
    const [p, q] = [pts[Math.max(0, i - 1)], pts[i + 1]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const w = (0.18 + 0.82 * Math.sqrt(i / Math.max(1, n - 2))) * wide * 0.5 * s;
    return [x - ((q[1] - p[1]) / len) * w, y + ((q[0] - p[0]) / len) * w] as const;
  });
  const [a, b] = [pts[n - 2], pts[n - 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const h = wide * head * 0.5;
  const poly = [...side(1), [a[0] - uy * h, a[1] + ux * h] as const, [b[0] + ux * h * 1.5, b[1] + uy * h * 1.5] as const, [a[0] + uy * h, a[1] - ux * h] as const, ...side(-1).reverse()];
  return `M${poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
}

/** A gust about (x, y), `len` long, blowing toward a compass bearing, on a drawing with north up. */
export function gust(x: number, y: number, toward: number, len: number, color: string, o: { wide?: number; edge?: string } = {}): SVGElement {
  const a = (toward * Math.PI) / 180;
  const [ux, uy] = [Math.sin(a), -Math.cos(a)];
  const wide = o.wide ?? 5;
  const pts = Array.from({ length: 9 }, (_, i): P => {
    const s = (i / 8 - 0.5) * (len - wide * 2);
    const bow = 0.035 * len * Math.cos((i / 8 - 0.5) * Math.PI);
    return [x + ux * (s - wide) + uy * bow, y + uy * (s - wide) - ux * bow];
  });
  return svg('path', { d: wind(pts, wide), fill: color, ...(o.edge ? { stroke: o.edge, 'stroke-width': 2, 'paint-order': 'stroke', 'stroke-linejoin': 'round' } : {}) });
}
