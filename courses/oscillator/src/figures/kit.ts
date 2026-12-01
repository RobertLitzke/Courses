// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), the figure kit with them filled in, and the pieces
// every figure in the course draws: the scope, the spectrum and the parts of
// a schematic.

import { courseKit } from 'didactics/kit';
import { svg } from 'didactics/dom';
import { line, polyline, small, type P } from 'didactics/draw';

export * from 'didactics/figure';
export * from './plot';

export const COL = {
  ink: '#1f2629',
  soft: '#5d676c',
  paper: '#fbfaf6',
  grid: 'rgba(31, 38, 41, 0.12)',
  /** The timing capacitor's voltage, wherever it is drawn. */
  cap: '#d98c12',
  /** The 555's output, pin 3. */
  out: '#1f93b8',
  /** A signal after the RC filter. */
  filt: '#3a9a4e',
  /** A control voltage: pin 5, and whatever drives it. */
  cv: '#8a55c4',
  /** The two levels the comparators watch. */
  level: '#8b9296',
  /** Wires and parts in a schematic. */
  wire: '#38434a',
  good: '#2f8a4f',
  bad: '#c7362f',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);

export interface Trace {
  /** Volts, evenly spaced in time across the screen. */
  v: ArrayLike<number>;
  color: string;
  width?: number;
}

/**
 * A scope screen at (x, y), `w` by `h`: 0 V at the bottom, `vmax` at the top,
 * a dashed grey line at each of `levels`, and the traces over it. `time`
 * labels the screen's width ("4.5 ms across").
 */
export function scope(x: number, y: number, w: number, h: number, traces: readonly Trace[], o: { vmax?: number; levels?: readonly number[]; time?: string; label?: string } = {}): SVGElement[] {
  const vmax = o.vmax ?? 9;
  const Y = (v: number) => y + h - (Math.max(-0.2, Math.min(vmax * 1.04, v)) / vmax) * h;
  const parts: SVGElement[] = [
    svg('rect', { x, y, width: w, height: h, fill: '#fff', stroke: COL.grid, 'stroke-width': 1 }),
    ...[0.25, 0.5, 0.75].map((f) => line(x, y + h * f, x + w, y + h * f, COL.grid, 0.6)),
    ...(o.levels ?? []).map((v) => line(x, Y(v), x + w, Y(v), COL.level, 1, { 'stroke-dasharray': '4 3' })),
    small(x - 4, y + h + 3, '0 V', { anchor: 'end', fill: COL.soft }),
    small(x - 4, y + 4, `${vmax} V`, { anchor: 'end', fill: COL.soft }),
  ];
  for (const t of traces) {
    const n = t.v.length;
    const pts: P[] = [];
    for (let i = 0; i < n; i++) pts.push([x + (i / (n - 1)) * w, Y(t.v[i])]);
    parts.push(polyline(pts, t.color, t.width ?? 2, { 'stroke-linejoin': 'round' }));
  }
  if (o.time) parts.push(small(x + w, y + h + 13, o.time, { anchor: 'end', fill: COL.soft }));
  if (o.label) parts.push(small(x, y - 5, o.label, { fill: COL.soft, bold: true }));
  return parts;
}

/** `cycles` cycles of one cycle's samples, `n` points in all, for a scope. */
export function repeat(one: ArrayLike<number>, cycles: number, n = 360): Float64Array {
  const v = new Float64Array(n);
  const m = one.length;
  for (let i = 0; i < n; i++) v[i] = one[Math.floor(((i / (n - 1)) * cycles * m) % m) || 0];
  return v;
}

export interface BarSet {
  /** Harmonic sizes from the first. */
  sizes: readonly number[];
  color: string;
  /** Drawn as a pale outline behind, for "before". */
  ghost?: boolean;
}

/**
 * The spectrum: one bar per harmonic, the note's own pitch on the left, at
 * (x, y), `w` by `h`, scaled so `max` fills the height. A curve (0 to 1 at
 * each harmonic, such as a filter's) can be drawn over the bars.
 */
export function bars(x: number, y: number, w: number, h: number, sets: readonly BarSet[], o: { count?: number; max?: number; curve?: (k: number) => number; label?: string } = {}): SVGElement[] {
  const count = o.count ?? 12;
  const max = o.max ?? Math.max(1e-9, ...sets.flatMap((s) => s.sizes.slice(0, count)));
  const slot = w / count;
  const parts: SVGElement[] = [line(x, y + h, x + w, y + h, COL.soft, 1)];
  for (const s of sets) {
    for (let k = 0; k < count; k++) {
      const a = Math.min(1.05, (s.sizes[k] ?? 0) / max);
      const bh = Math.max(0, a * h);
      const bx = x + k * slot + slot * 0.18;
      const bw = slot * 0.64;
      parts.push(s.ghost
        ? svg('rect', { x: bx, y: y + h - bh, width: bw, height: bh, fill: 'none', stroke: s.color, 'stroke-width': 1, 'stroke-dasharray': '2 2', opacity: 0.8 })
        : svg('rect', { x: bx, y: y + h - bh, width: bw, height: bh, fill: s.color }));
    }
  }
  if (o.curve) {
    const pts: P[] = [];
    for (let i = 0; i <= 120; i++) {
      const k = 0.5 + (i / 120) * count;
      pts.push([x + (k - 0.5) * slot, y + h - Math.min(1, o.curve(k)) * h]);
    }
    parts.push(polyline(pts, COL.filt, 1.5, { 'stroke-dasharray': '5 3' }));
  }
  for (const k of [1, 2, 3, 4, 6, 8, 12].filter((k) => k <= count)) parts.push(small(x + (k - 0.5) * slot, y + h + 11, String(k), { anchor: 'middle', fill: COL.soft }));
  if (o.label) parts.push(small(x, y - 5, o.label, { fill: COL.soft, bold: true }));
  return parts;
}

// Schematic parts. Each draws between two points, in the wire colour.

/** A resistor's zigzag from a to b (horizontal or vertical), with leads. */
export function resistor(a: P, b: P, name?: string, color: string = COL.wire): SVGElement[] {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const body = 26;
  const s = (len - body) / 2;
  const pts: P[] = [[x1, y1], [x1 + ux * s, y1 + uy * s]];
  for (let i = 1; i <= 6; i++) {
    const t = s + (body * (i - 0.5)) / 6;
    const side = i % 2 ? 5 : -5;
    pts.push([x1 + ux * t - uy * side, y1 + uy * t + ux * side]);
  }
  pts.push([x1 + ux * (s + body), y1 + uy * (s + body)], [x2, y2]);
  const out: SVGElement[] = [polyline(pts, color, 1.6, { 'stroke-linejoin': 'round' })];
  if (name) out.push(small((x1 + x2) / 2 + (uy ? 9 : 0), (y1 + y2) / 2 + (uy ? 4 : -9), name, { anchor: uy ? undefined : 'middle', fill: COL.ink }));
  return out;
}

/** A capacitor from a to b: two plates across the middle. */
export function capacitor(a: P, b: P, name?: string, plate: string = COL.wire): SVGElement[] {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const m1: P = [x1 + ux * (len / 2 - 3), y1 + uy * (len / 2 - 3)];
  const m2: P = [x1 + ux * (len / 2 + 3), y1 + uy * (len / 2 + 3)];
  const across = (p: P): SVGElement => line(p[0] - uy * 9, p[1] + ux * 9, p[0] + uy * 9, p[1] - ux * 9, plate, 2.4);
  const out = [line(x1, y1, m1[0], m1[1], COL.wire, 1.6), line(m2[0], m2[1], x2, y2, COL.wire, 1.6), across(m1), across(m2)];
  if (name) out.push(small((x1 + x2) / 2 + (uy ? 13 : 0), (y1 + y2) / 2 + (uy ? 4 : -13), name, { anchor: uy ? undefined : 'middle', fill: COL.ink }));
  return out;
}

/** A ground symbol hanging from (x, y). */
export function ground(x: number, y: number): SVGElement[] {
  return [line(x, y, x, y + 6, COL.wire, 1.6), line(x - 8, y + 6, x + 8, y + 6, COL.wire, 1.6), line(x - 5, y + 9, x + 5, y + 9, COL.wire, 1.4), line(x - 2, y + 12, x + 2, y + 12, COL.wire, 1.2)];
}

/** A wire through points. */
export const wire = (pts: P[], color: string = COL.wire, width = 1.6) => polyline(pts, color, width, { 'stroke-linejoin': 'round' });

/** A joint: a dot where wires meet. */
export const dot = (x: number, y: number, color: string = COL.wire) => svg('circle', { cx: x, cy: y, r: 2.6, fill: color });

/** The 555 drawn as a box with its pins: each pin's number by the box and its name inside. */
export function chip(x: number, y: number, w: number, h: number, pins: readonly { n: number; name: string; side: 'l' | 'r' | 't' | 'b'; at: number }[]): SVGElement[] {
  const out: SVGElement[] = [svg('rect', { x, y, width: w, height: h, rx: 3, fill: '#2b3136', stroke: COL.ink, 'stroke-width': 1 })];
  out.push(small(x + w / 2, y + h / 2 + 4, '555', { anchor: 'middle', fill: '#fff', bold: true }));
  for (const p of pins) {
    const px = p.side === 'l' ? x : p.side === 'r' ? x + w : x + p.at;
    const py = p.side === 't' ? y : p.side === 'b' ? y + h : y + p.at;
    const ix = p.side === 'l' ? px + 4 : p.side === 'r' ? px - 4 : px;
    const iy = p.side === 't' ? py + 11 : p.side === 'b' ? py - 5 : py + 3;
    out.push(small(ix, iy, p.name, { anchor: p.side === 'l' ? undefined : p.side === 'r' ? 'end' : 'middle', fill: '#e8ecee' }));
    const nx = p.side === 'l' ? px - 3 : p.side === 'r' ? px + 3 : px + 4;
    const ny = p.side === 't' ? py - 3 : p.side === 'b' ? py + 10 : py - 3;
    out.push(small(nx, ny, String(p.n), { anchor: p.side === 'l' ? 'end' : undefined, fill: COL.soft }));
  }
  return out;
}

/** A loudspeaker at (x, y), facing right, its two leads on the left. */
export function speakerIcon(x: number, y: number): SVGElement[] {
  return [
    svg('rect', { x, y: y - 7, width: 8, height: 14, fill: 'none', stroke: COL.wire, 'stroke-width': 1.6 }),
    svg('polygon', { points: `${x + 8},${y - 7} ${x + 20},${y - 16} ${x + 20},${y + 16} ${x + 8},${y + 7}`, fill: 'none', stroke: COL.wire, 'stroke-width': 1.6 }),
  ];
}

/** An amplifier triangle from (x, y) pointing right, `w` wide. */
export function amp(x: number, y: number, w = 26, name?: string): SVGElement[] {
  const out: SVGElement[] = [svg('polygon', { points: `${x},${y - w / 2} ${x + w},${y} ${x},${y + w / 2}`, fill: '#fff', stroke: COL.wire, 'stroke-width': 1.6 })];
  if (name) out.push(small(x + w / 2 - 4, y + w / 2 + 11, name, { anchor: 'middle', fill: COL.soft }));
  return out;
}
