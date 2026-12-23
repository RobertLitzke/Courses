// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), the figure kit with them filled in, and the pieces
// every figure in the course draws: the scope, the spectrum and the parts of
// a schematic.

import { courseKit } from 'didactics/kit';
import { svg } from 'didactics/dom';
import { line, polyline, type P } from 'didactics/draw';
import { beamLine, INK, LOOK, ribbon } from './look';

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
  /** Drawn faint: the wave beside the one that counts. */
  faint?: boolean;
}

/**
 * A scope screen at (x, y), `w` by `h`: 0 V at the bottom, `vmax` at the top,
 * a dashed line at each of `levels` with its volts at the right, and the
 * traces over it, ribbons on the light ground or beams on the dark one.
 * `time` labels the screen's width ("4.5 ms across").
 */
export function scope(x: number, y: number, w: number, h: number, traces: readonly Trace[], o: { vmax?: number; levels?: readonly number[]; time?: string; label?: string; dusk?: boolean } = {}): SVGElement[] {
  const vmax = o.vmax ?? 9;
  const [say, quiet, rule] = o.dusk ? [LOOK.cream, LOOK.pale, LOOK.color.pale] : [LOOK.ink, LOOK.soft, LOOK.color.ink];
  const Y = (v: number) => y + h - (Math.max(-0.2, Math.min(vmax * 1.04, v)) / vmax) * h;
  const grid = [0.25, 0.5, 0.75].map((f) => `M${x},${(y + h * f).toFixed(1)} h${w}`).join('');
  const parts: SVGElement[] = [
    svg('rect', { x, y, width: w, height: h, fill: o.dusk ? '#000000' : '#ffffff', opacity: o.dusk ? 0.22 : 0.45 }),
    svg('path', { d: grid, stroke: rule, 'stroke-width': 0.7, opacity: 0.2 }),
    svg('path', { d: `M${x},${y} v${h} h${w}`, fill: 'none', stroke: rule, 'stroke-width': 1.2, opacity: o.dusk ? 0.5 : 1 }),
    ...(o.levels ?? []).flatMap((v) => [
      line(x, Y(v), x + w, Y(v), rule, 1.2, { 'stroke-dasharray': '5 4', opacity: 0.75 }),
      quiet(x + w + 4, Y(v) + 4, `${v < 10 ? v.toFixed(1).replace('.0', '') : Math.round(v)} V`),
    ]),
    quiet(x - 5, y + h + 1, '0 V', { anchor: 'end' }),
    quiet(x - 5, y + 9, `${vmax} V`, { anchor: 'end' }),
  ];
  for (const t of traces) {
    const n = t.v.length;
    const pts: P[] = [];
    for (let i = 0; i < n; i++) pts.push([x + (i / (n - 1)) * w, Y(t.v[i])]);
    if (o.dusk) parts.push(beamLine(pts, t.color, t.width ?? 2, t.faint ? 0.5 : 1));
    else parts.push(svg('g', { opacity: t.faint ? 0.6 : 1 }, ribbon(pts, t.color, t.width ?? 2)));
  }
  if (o.time) parts.push(quiet(x + w, y + h + 16, o.time, { anchor: 'end' }));
  if (o.label) parts.push(say(x, y - 7, o.label));
  return parts;
}

/** Names of the traces, each after a short stroke of its color, in a row from (x, y). */
export function names(x: number, y: number, items: readonly { text: string; color: string; dash?: boolean }[], dusk = false): SVGElement[] {
  let at = x;
  return items.flatMap(({ text, color, dash }) => {
    const c = dusk ? LOOK.lit(color) : LOOK.deep(color);
    const from = at;
    at += 34 + text.length * 6.6;
    return [line(from, y - 4, from + 14, y - 4, dusk ? c : color, 3, dash ? { 'stroke-dasharray': '4 3' } : {}), (dusk ? LOOK.cream : LOOK.ink)(from + 19, y, text, { color: c })];
  });
}

/** `cycles` cycles of one cycle's samples, `n` points in all, for a scope. */
export function repeat(one: ArrayLike<number>, cycles: number, n = 360): Float64Array {
  const v = new Float64Array(n);
  const m = one.length;
  for (let i = 0; i < n; i++) v[i] = one[Math.floor(((i / (n - 1)) * cycles * m) % m) || 0];
  return v;
}

/**
 * The harmonics of one wave, a bar each, the note's own pitch on the left, at
 * (x, y), `w` by `h`; `max` fills the height.
 */
export function bars(x: number, y: number, w: number, h: number, sizes: readonly number[], color: string, o: { count?: number; max?: number; label?: string; dusk?: boolean } = {}): SVGElement[] {
  const count = o.count ?? 12;
  const max = o.max ?? Math.max(1e-9, ...sizes.slice(0, count));
  const slot = w / count;
  const [say, quiet, rule] = o.dusk ? [LOOK.cream, LOOK.pale, LOOK.color.pale] : [LOOK.ink, LOOK.soft, LOOK.color.ink];
  const wide = Math.min(13, slot * 0.64);
  const box = (k: number, tall: number, fill: string, opacity = 1) => svg('rect', { x: (x + (k + 0.5) * slot - wide / 2).toFixed(1), y: (y + h - tall).toFixed(1), width: wide.toFixed(1), height: tall.toFixed(1), fill, opacity });
  return [
    ...Array.from({ length: count }, (_, k) => box(k, h, rule, 0.08)),
    ...Array.from({ length: count }, (_, k) => box(k, Math.min(1, (sizes[k] ?? 0) / max) * h, color)),
    line(x, y + h, x + w, y + h, rule, 1.3),
    ...[1, 3, 6, 9, 12].filter((k) => k <= count).map((k) => quiet(x + (k - 0.5) * slot, y + h + 15, String(k), { anchor: 'middle' })),
    ...(o.label ? [say(x, y - 7, o.label, { color: o.dusk ? LOOK.lit(color) : LOOK.deep(color) })] : []),
  ];
}

// Schematic parts. Each draws between two points, in the wire colour.

/** A resistor's zigzag from a to b (horizontal or vertical), with leads. */
export function resistor(a: P, b: P, name?: string, color: string = INK): SVGElement[] {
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
  const out: SVGElement[] = [polyline(pts, color, 2, { 'stroke-linejoin': 'round' })];
  if (name) out.push(LOOK.ink((x1 + x2) / 2 + (uy ? 11 : 0), (y1 + y2) / 2 + (uy ? 4 : -11), name, { anchor: uy ? 'start' : 'middle' }));
  return out;
}

/** A capacitor from a to b: two plates across the middle. */
export function capacitor(a: P, b: P, name?: string, plate: string = INK): SVGElement[] {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const m1: P = [x1 + ux * (len / 2 - 3), y1 + uy * (len / 2 - 3)];
  const m2: P = [x1 + ux * (len / 2 + 3), y1 + uy * (len / 2 + 3)];
  const across = (p: P): SVGElement => line(p[0] - uy * 9, p[1] + ux * 9, p[0] + uy * 9, p[1] - ux * 9, plate, 3.2);
  const out = [line(x1, y1, m1[0], m1[1], INK, 2), line(m2[0], m2[1], x2, y2, INK, 2), across(m1), across(m2)];
  if (name) out.push(LOOK.ink((x1 + x2) / 2 + (uy ? 15 : 0), (y1 + y2) / 2 + (uy ? 4 : -15), name, { anchor: uy ? 'start' : 'middle' }));
  return out;
}

/** A ground symbol hanging from (x, y). */
export function ground(x: number, y: number): SVGElement[] {
  return [line(x, y, x, y + 6, INK, 2), line(x - 8, y + 6, x + 8, y + 6, INK, 2), line(x - 5, y + 9, x + 5, y + 9, INK, 1.4), line(x - 2, y + 12, x + 2, y + 12, INK, 1.2)];
}

/** A wire through points. */
export const wire = (pts: P[], color: string = INK, width = 2) => polyline(pts, color, width, { 'stroke-linejoin': 'round' });

/** A joint: a dot where wires meet. */
export const dot = (x: number, y: number, color: string = INK) => svg('circle', { cx: x, cy: y, r: 3.4, fill: color });

/** The 555 drawn as a box with its pins: each pin's number by the box and its name inside. */
export function chip(x: number, y: number, w: number, h: number, pins: readonly { n: number; name: string; side: 'l' | 'r' | 't' | 'b'; at: number }[]): SVGElement[] {
  const out: SVGElement[] = [svg('rect', { x, y, width: w, height: h, rx: 4, fill: '#35504a', stroke: INK, 'stroke-width': 1.6 })];
  out.push(LOOK.cream(x + w * 0.64, y + h * 0.56, '555', { anchor: 'middle', as: 'title' }));
  for (const p of pins) {
    const px = p.side === 'l' ? x : p.side === 'r' ? x + w : x + p.at;
    const py = p.side === 't' ? y : p.side === 'b' ? y + h : y + p.at;
    const ix = p.side === 'l' ? px + 5 : p.side === 'r' ? px - 5 : px;
    const iy = p.side === 't' ? py + 15 : p.side === 'b' ? py - 6 : py + 4;
    out.push(LOOK.cream(ix, iy, p.name, { anchor: p.side === 'l' ? 'start' : p.side === 'r' ? 'end' : 'middle', as: 'note' }));
    const nx = p.side === 'l' ? px - 5 : px + (p.side === 'b' ? 13 : 5);
    const ny = p.side === 'b' ? py + 13 : py - 5;
    out.push(LOOK.soft(nx, ny, String(p.n), { anchor: p.side === 'l' ? 'end' : 'start' }));
  }
  return out;
}

/** A loudspeaker at (x, y), facing right, its two leads on the left. */
export function speakerIcon(x: number, y: number): SVGElement[] {
  return [
    svg('rect', { x, y: y - 7, width: 8, height: 14, fill: 'none', stroke: INK, 'stroke-width': 2 }),
    svg('polygon', { points: `${x + 8},${y - 7} ${x + 20},${y - 16} ${x + 20},${y + 16} ${x + 8},${y + 7}`, fill: 'none', stroke: INK, 'stroke-width': 2 }),
  ];
}

/** An amplifier triangle from (x, y) pointing right, `w` wide. */
export function amp(x: number, y: number, w = 26, name?: string): SVGElement[] {
  const out: SVGElement[] = [svg('polygon', { points: `${x},${y - w / 2} ${x + w},${y} ${x},${y + w / 2}`, fill: '#f8fbf1', stroke: INK, 'stroke-width': 2 })];
  if (name) out.push(LOOK.soft(x + w / 2, y + w / 2 + 15, name, { anchor: 'middle' }));
  return out;
}
