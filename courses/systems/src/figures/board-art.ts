// An architecture drawing on paper: machines as blocks, square-cornered roads
// between them, each as wide as the traffic it carries, and the names beside
// them. For a board whose words, widths and parts follow the reader's
// choices, and for stills. What is running, with requests moving through it,
// is liveDiagram (diagram.ts) instead. Draw it 400 wide.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block } from 'sysdiagram/block';
import type { Kind } from 'sysdiagram/model';
import { DIAGRAM } from './diagram';
import { COL, tint, type ColorKey } from './kit';
import { deep, LOOK, TONE } from './look';

export type Anchor = 'start' | 'middle' | 'end';
export type Side = 'below' | 'above' | 'left' | 'right';

export interface Spot {
  id: string;
  /** What it is drawn as: a drum for `store`, a ring for `lb`, two blocks for `client`, a block for the rest. */
  kind: Kind;
  /** The middle of its front. */
  x: number;
  y: number;
  /** Its front, 46 by 30 unless given. */
  w?: number;
  h?: number;
  name: string;
  /** Quieter lines under the name. */
  sub?: string | readonly string[];
  /** A color for the quieter lines, when they say something is wrong or good. */
  tone?: ColorKey;
  /** Where its words go. Default below. */
  words?: Side;
  /** What it is made of, when not steel. */
  made?: ColorKey;
  /** Windows, each lit (1) or dark (0). */
  windows?: readonly number[];
  /** Not in this design: a faint outline of itself. */
  faded?: boolean;
  /** Several of these: copies stand behind it. */
  stack?: boolean;
}

export interface Way {
  from: string;
  to: string;
  color?: ColorKey;
  /** How much it carries, 0 to 1: the width of the road. */
  weight?: number;
  /** Its corners, when it is not straight, or not one bend half way across. */
  via?: readonly (readonly [number, number])[];
  /** Words, and where they stand. */
  text?: string;
  at?: readonly [x: number, y: number, anchor?: Anchor];
  dashed?: boolean;
  faded?: boolean;
}

/** Where a road from the middle of a part toward (tx, ty) leaves its walls. A roof or a line of words adds nothing: roads stop short of the block. */
function door(s: Spot, tx: number, ty: number): [number, number] {
  const [hw, hh] = [(s.w ?? 46) / 2, (s.h ?? 30) / 2];
  const [dx, dy] = [tx - s.x, ty - s.y];
  if (Math.abs(dy) < hh && Math.abs(dx) > hw) return [s.x + Math.sign(dx) * (hw + (dx > 0 ? 9 : 3)), ty];
  return [tx, s.y + Math.sign(dy) * (hh + (dy < 0 ? 10 : 6))];
}

/** Every road's middle line, from door to door. */
function lineOf(a: Spot, b: Spot, w: Way): [number, number][] {
  const mid = (a.x + b.x) / 2;
  const via = w.via ?? (Math.abs(a.x - b.x) < 1 || Math.abs(a.y - b.y) < 1 ? [] : [[mid, a.y], [mid, b.y]] as const);
  const [p, q] = via.length ? [via[0], via[via.length - 1]] : [[b.x, b.y], [a.x, a.y]];
  return [door(a, p[0], p[1]), ...via.map(([x, y]): [number, number] => [x, y]), door(b, q[0], q[1])];
}

/** The machines, roads and words of a board. */
export function boardParts(spots: readonly Spot[], ways: readonly Way[]): SVGElement[] {
  const by = new Map(spots.map((s) => [s.id, s]));
  const roads: SVGElement[] = [];
  const said: SVGElement[] = [];
  for (const w of ways) {
    const [a, b] = [by.get(w.from), by.get(w.to)];
    if (!a || !b) continue;
    const pts = lineOf(a, b, w);
    const wide = 2 + 12 * Math.max(0, Math.min(1, w.weight ?? 0));
    const hue = COL[w.color ?? 'soft'];
    const head = 7 + wide * 0.62;
    const [x, y] = pts[pts.length - 1];
    const [px, py] = pts[pts.length - 2];
    const turn = (Math.atan2(y - py, x - px) * 180) / Math.PI;
    const long = Math.max(7, head * 0.95);
    const back: [number, number] = [x - Math.sign(Math.round(x - px)) * long, y - Math.sign(Math.round(y - py)) * long];
    const d = `M${[...pts.slice(0, -1), back].map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}`;
    const look: Record<string, number> = w.faded ? { opacity: 0.28 } : {};
    roads.push(svg('g', look,
      svg('path', { d, fill: 'none', stroke: hue, 'stroke-width': w.faded ? 2 : wide.toFixed(1), 'stroke-opacity': wide > 5 ? 0.62 : 0.9, 'stroke-linejoin': 'miter', ...(w.dashed || w.faded ? { 'stroke-dasharray': '6 4' } : {}) }),
      svg('path', { d: `M0,0L${-long},${-head}V${head}Z`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`, fill: hue })));
    if (w.text && !w.faded) {
      const at = w.at ?? [(pts[0][0] + pts[1][0]) / 2, pts[0][1] - wide / 2 - 6, 'middle'];
      said.push(LOOK.ink(at[0], at[1], w.text, { anchor: at[2] ?? 'middle', color: deep(w.color ?? 'soft'), edge: '#e4ecf3' }));
    }
  }
  const machines: SVGElement[] = [];
  for (const s of spots) {
    const [w, h] = [s.w ?? 46, s.h ?? 30];
    const steel = s.made ? COL[s.made] : undefined;
    const one = (dx: number, dy: number, windows: readonly number[]) => {
      const b = block(s.kind, w, h, windows.length, DIAGRAM, steel);
      b.light(windows);
      b.node.setAttribute('transform', `translate(${s.x + dx} ${s.y + dy})`);
      return b.node;
    };
    machines.push(svg('g', s.faded ? { opacity: 0.32 } : {}, ...(s.stack ? [one(10, -10, []), one(5, -5, [])] : []), one(0, 0, s.windows ?? [])));
    const lines = s.sub === undefined ? [] : typeof s.sub === 'string' ? [s.sub] : s.sub;
    const side = s.words ?? 'below';
    const anchor: Anchor = side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle';
    const x = side === 'left' ? s.x - w / 2 - 8 : side === 'right' ? s.x + w / 2 + (s.stack ? 21 : 14) : s.x;
    const y = side === 'below' ? s.y + h / 2 + 18 : side === 'above' ? s.y - h / 2 - 14 - lines.length * 14 - (s.stack ? 10 : 0) : s.y + 5 - lines.length * 7;
    const o = { anchor, edge: '#e4ecf3' };
    said.push(svg('g', s.faded ? { opacity: 0.6 } : {}, LOOK.ink(x, y, s.name, { ...o, ...(s.made ? { color: deep(s.made) } : {}) }),
      ...lines.map((t, i) => LOOK.soft(x, y + 14 * (i + 1), t, { ...o, ...(s.tone ? { color: deep(s.tone) } : {}) }))));
  }
  return [...roads, ...machines, ...said];
}

/** Draw a board into `g`, replacing what was there, with `more` drawn over it. */
export const board = (g: SVGElement, spots: readonly Spot[], ways: readonly Way[], ...more: SVGElement[]): void => redraw(g, ...boardParts(spots, ways), ...more);

/** A square of a color and what it means, for a row of them under a drawing. */
export const key = (x: number, y: number, words: string, fill: string, o: { size?: number; stroke?: string } = {}): SVGElement[] => {
  const k = o.size ?? 11;
  return [svg('rect', { x, y: y - k + 1, width: k, height: k, fill, ...(o.stroke ? { stroke: o.stroke, 'stroke-width': 1.3 } : {}) }), LOOK.soft(x + k + 5, y, words)];
};

/** A white panel for a small chart or a list to stand on. */
export const panel = (x: number, y: number, w: number, h: number): SVGElement => svg('rect', { x, y, width: w, height: h, fill: '#ffffff', opacity: 0.42 });

/** A bar with its value written after it, or inside its end when there is no room. */
export function bar(x: number, y: number, w: number, h: number, hue: ColorKey, words: string, end: number): SVGElement[] {
  const inside = x + w + 8 + words.length * 7 > end;
  return [
    svg('rect', { x, y, width: Math.max(1.5, w).toFixed(1), height: h, fill: COL[hue] }),
    LOOK.ink(inside ? x + w - 6 : x + w + 6, y + h / 2 + 4.5, words, { anchor: inside ? 'end' : 'start', color: inside ? '#ffffff' : deep(hue) }),
  ];
}
export { COL, deep, LOOK, tint, TONE };
