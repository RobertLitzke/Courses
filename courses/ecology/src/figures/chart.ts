// Charts and small pieces in Ecology's look, on diagram-art's axes: the
// ridge, the key and wrapped notes that most everyday figures share.

import { svg } from 'didactics/dom';
import { axes, type AxesOptions } from '../../../../models/diagram-art/src/axes';
import { pathOf, type Pt } from '../../../../models/diagram-art/src/lines';
import type { InkStyle } from '../../../../models/diagram-art/src/look';
import { LOOK, ridge } from './look';

export type { Pt };
export const deep = LOOK.deep;

/** The course's chart: diagram-art's axes, and a population as a filled hill. */
export function chart(o: AxesOptions) {
  const a = axes(LOOK, o);
  const box = { X: a.X, Y: a.Y, o: { y: o.y, h: o.h } } as unknown as Parameters<typeof ridge>[0];
  return {
    ...a,
    ridge: (pts: readonly Pt[], color: string, k: { width?: number; fill?: number } = {}) => ridge(box, pts, color, k),
    /** A level or a moment across the whole panel. */
    level: (v: number, color: string, dash = '4 3') => rule(o.x, a.Y(v), o.x + o.w, a.Y(v), color, 1.2, dash),
    moment: (v: number, color: string, dash = '3 3') => rule(a.X(v), o.y, a.X(v), o.y + o.h, color, 1.2, dash),
  };
}

export const rule = (x1: number, y1: number, x2: number, y2: number, color: string, width = 1.2, dash = '') =>
  svg('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': width, 'stroke-linecap': dash ? 'butt' : 'round', ...(dash ? { 'stroke-dasharray': dash } : {}) });

export const path = (d: string, fill: string, extra: Record<string, string | number> = {}) => svg('path', { d, fill, ...extra });

export const block = (x: number, y: number, width: number, height: number, fill: string, extra: Record<string, string | number> = {}) =>
  svg('rect', { x, y, width: Math.max(0, width), height: Math.max(0, height), fill, ...extra });

export const spot = (cx: number, cy: number, r: number, fill: string, extra: Record<string, string | number> = {}) => svg('circle', { cx, cy, r, fill, ...extra });

/** A thin open line through points. */
export const thread = (pts: readonly Pt[], stroke: string, width = 1.3, extra: Record<string, string | number> = {}) =>
  svg('path', { d: pathOf(pts), fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });

export interface KeyItem { text: string; color: string; as?: 'line' | 'dash' | 'dot' | 'patch' }

/** A key in a row from (x, y); `dark` on the dark ground. */
export function key(x: number, y: number, items: readonly KeyItem[], o: { dark?: boolean; gap?: number } = {}): SVGElement[] {
  let at = x;
  return items.flatMap((it) => {
    const as = it.as ?? 'line';
    const wide = as === 'dot' ? 10 : 15;
    const mark = as === 'dot' ? spot(at + 5, y - 4, 4, it.color) : as === 'patch' ? block(at, y - 10, 13, 11, it.color, { rx: 2 }) : rule(at, y - 4, at + 14, y - 4, it.color, 2.6, as === 'dash' ? '4 3' : '');
    const say = (o.dark ? LOOK.pale : LOOK.soft)(at + wide + 5, y, it.text);
    at += wide + 5 + it.text.length * 6.8 + (o.gap ?? 14);
    return [mark, say];
  });
}

/** Quiet words over several lines of about `chars` letters, from (x, y) down. */
export function para(x: number, y: number, text: string, chars: number, o: InkStyle & { dark?: boolean; step?: number } = {}): SVGElement[] {
  const { dark, step = 15, ...ink } = o;
  const lines: string[] = [];
  for (const w of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${w}`.length <= chars) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  return lines.map((l, i) => (dark ? LOOK.pale : LOOK.soft)(x, y + i * step, l, ink));
}

/** Heights for words that stand level with things at `ys`, moved just far enough apart to be read. */
export function apart(ys: readonly number[], gap = 15): number[] {
  const order = ys.map((y, i) => [y, i] as const).sort((a, b) => a[0] - b[0]);
  const out = [...ys];
  for (let k = 0; k < 40; k++) for (let i = 1; i < order.length; i++) {
    const [a, b] = [order[i - 1][1], order[i][1]];
    const near = gap - (out[b] - out[a]);
    if (near > 0.1) {
      out[a] -= near / 2;
      out[b] += near / 2;
    }
  }
  return out;
}

/** A flow from one place to another, `width` thick, with a head. */
export function flow(x1: number, y1: number, x2: number, y2: number, width: number, color: string, extra: Record<string, string | number> = {}): SVGElement {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
  const head = Math.min(len * 0.6, 7 + width * 0.8);
  const at = (d: number, s: number): Pt => [x1 + ux * d - uy * s, y1 + uy * d + ux * s];
  const [w, h] = [width / 2, width / 2 + 3.6];
  return path(pathOf([at(0, w), at(len - head, w), at(len - head, h), at(len, 0), at(len - head, -h), at(len - head, -w), at(0, -w)], true), color, extra);
}
