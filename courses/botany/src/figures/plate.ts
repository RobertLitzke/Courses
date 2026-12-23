// Pieces of a plate that several figures draw: leaves, stems, petals, bars and
// a few lines of words, all in the course's pen and wash (look.ts).

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { COL } from './kit';
import { curve, INK, inked, LOOK, through, wash } from './look';

type Say = typeof LOOK.ink;

/** A closed shape washed and inked. */
export const shape = (pts: readonly P[], color: string, alpha = 0.5, w = 1.4, ink = INK): SVGElement[] => [wash(through(pts, true), color, alpha), inked(pts, ink, w, true)];

/** Points of a leaf or petal from its base at (x, y), `len` long and `wide` across, pointing `deg` (0 is right, -90 up). `full` 0.5 is widest in the middle, more is widest toward the tip. */
export function blade(x: number, y: number, len: number, wide: number, deg: number, full = 0.5, round = false): P[] {
  const a = (deg * Math.PI) / 180;
  const k = Math.log(0.5) / Math.log(full);
  const at = (s: number, side: number): P => {
    const across = (side * wide * Math.sin(Math.PI * s ** k) ** (round ? 0.6 : 0.95)) / 2;
    return [x + Math.cos(a) * s * len - Math.sin(a) * across, y + Math.sin(a) * s * len + Math.cos(a) * across];
  };
  const steps = [0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92];
  const tip = at(1, 0);
  return [at(0, 0), ...steps.map((s) => at(s, -1)), ...(round ? [tip] : [tip, tip]), ...[...steps].reverse().map((s) => at(s, 1)), at(0, 0)];
}

/** A leaf with its midrib, and side veins when it is big enough to show them. */
export function leaf(x: number, y: number, len: number, wide: number, deg: number, o: { color?: string; alpha?: number; w?: number; veins?: number; full?: number } = {}): SVGElement[] {
  const a = (deg * Math.PI) / 180;
  const on = (s: number, t: number): P => [x + Math.cos(a) * s * len - Math.sin(a) * t * wide, y + Math.sin(a) * s * len + Math.cos(a) * t * wide];
  const seg = (p: P, q: P, w: number) => svg('line', { x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: q[0].toFixed(1), y2: q[1].toFixed(1), stroke: INK, 'stroke-width': w, opacity: 0.7 });
  const n = o.veins ?? 0;
  return [
    ...shape(blade(x, y, len, wide, deg, o.full ?? 0.45), o.color ?? COL.leaf, o.alpha ?? 0.5, o.w ?? 1.2),
    seg(on(0, 0), on(0.9, 0), 0.8),
    ...Array.from({ length: n }, (_, i) => 0.18 + (i / n) * 0.6).flatMap((s) => [seg(on(s, 0), on(s + 0.13, 0.3), 0.5), seg(on(s, 0), on(s + 0.13, -0.3), 0.5)]),
  ];
}

/** The outline of a stem or root along a line of points, `w0` wide at its start and `w1` at its end. */
export function ribbon(mid: readonly P[], w0: number, w1 = w0): P[] {
  const n = mid.length;
  const side = (s: number): P[] => mid.map((p, i) => {
    const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(n - 1, i + 1)]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (s * (w0 + ((w1 - w0) * i) / (n - 1))) / 2;
    return [p[0] - ((b[1] - a[1]) / len) * w, p[1] + ((b[0] - a[0]) / len) * w];
  });
  const [l, r] = [side(1), side(-1).reverse()];
  // Doubled ends keep the corners square.
  return [l[0], ...l, l[n - 1], r[0], ...r, r[n - 1]];
}
export const stem = (mid: readonly P[], w0: number, w1 = w0, color: string = COL.leaf, alpha = 0.5, ink = 1.2): SVGElement[] => shape(ribbon(mid, w0, w1), color, alpha, ink);

/** `n` petals round (x, y), each starting `from` out from the middle. */
export function petals(x: number, y: number, n: number, len: number, wide: number, color: string, o: { turn?: number; from?: number; alpha?: number; w?: number; full?: number } = {}): SVGElement[] {
  return Array.from({ length: n }, (_, k) => {
    const deg = (o.turn ?? -90) + (k * 360) / n;
    const a = (deg * Math.PI) / 180;
    return shape(blade(x + Math.cos(a) * (o.from ?? 0), y + Math.sin(a) * (o.from ?? 0), len, wide, deg, o.full ?? 0.62, true), color, o.alpha ?? 0.5, o.w ?? 1.1);
  }).flat();
}

/** Lines of words, one under the other. */
export const lines = (x: number, y: number, text: readonly string[], say: Say = LOOK.soft, o: Parameters<Say>[3] = {}, step = 15): SVGElement[] => text.map((t, i) => say(x, y + i * step, t, o));

/** A bar washed to `share` of its track. */
export const bar = (x: number, y: number, w: number, share: number, color: string, h = 11, line = INK): SVGElement[] => [
  svg('rect', { x, y, width: w, height: h, fill: line, opacity: 0.12 }),
  svg('rect', { x, y, width: Math.max(0, Math.min(1, share) * w).toFixed(1), height: h, fill: color, 'fill-opacity': 0.8 }),
  svg('line', { x1: x, x2: x, y1: y - 2, y2: y + h + 2, stroke: line, 'stroke-width': 1.2 }),
];

/** Data points as a pen curve on a chart from diagram-art's `axes`. */
export const plot = (a: { X: (v: number) => number; Y: (v: number) => number }, pts: readonly (readonly [number, number])[], color: string, w = 3): SVGElement[] => curve(pts.map(([x, y]): P => [a.X(x), a.Y(y)]), color, w);

/** The ground a plant stands in: a pen line and a thin wash of soil. */
export const soil = (x: number, y: number, w: number, h: number): SVGElement[] => [
  svg('rect', { x, y, width: w, height: h, fill: COL.soil, opacity: 0.24 }),
  inked(Array.from({ length: 9 }, (_, i): P => [x + (i * w) / 8, y + (i % 2 ? 0.8 : -0.8)]), INK, 1.6),
];

/** Words broken into lines of at most `chars` letters. */
export const broken = (text: string, chars: number): string[] => text.split(' ').reduce<string[]>((out, w) => {
  const last = out[out.length - 1];
  if (last !== undefined && `${last} ${w}`.length <= chars) out[out.length - 1] = `${last} ${w}`;
  else out.push(w);
  return out;
}, []);
