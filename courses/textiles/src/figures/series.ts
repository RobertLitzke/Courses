// Numbers over time: the reader should be able to read off when a quantity rose
// or fell, and lay one against another. An everyday still, drawn from a
// lesson block's options: one or more panels stacked over a shared axis of years, each with one or more
// lines. Used for cotton output, enslaved population, imports by source,
// dye output, fibre production and prices. Every number lives in the
// lesson's JSON, with its source in the caption or a footnote.
//
//   "options": { "from": 1790, "to": 1860, "panels": [
//     { "title": "Cotton grown in the US", "unit": "million bales",
//       "lines": [{ "name": "bales", "color": "gold", "points": [[1790, 0.003], [1860, 4.5]] }] } ] }

import type { Options } from 'didactics/figure';
import { svg } from 'didactics/dom';
import { axes } from '../../../../models/diagram-art/src/axes';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { COL } from './kit';
import { linen, LOOK, woven } from './look';

/** at: where to put the line's name, as [year, value]; the last point if left out. tie: draw a leader from the name down to its line. */
export interface SeriesLine { name: string; color: string; points: [number, number][]; dashed?: boolean; at?: [number, number]; tie?: boolean }
export interface SeriesPanel { title: string; unit: string; lines: SeriesLine[]; max?: number }
export interface SeriesOptions { from: number; to: number; panels: SeriesPanel[]; ticks?: number[] }

export function seriesProblems(o: Options | undefined): string[] {
  const s = o as Partial<SeriesOptions> | undefined;
  if (!s || typeof s.from !== 'number' || typeof s.to !== 'number' || !Array.isArray(s.panels) || !s.panels.length) return ['series needs from, to and panels'];
  return s.panels.flatMap((p, i) => (p.title && p.unit && Array.isArray(p.lines) && p.lines.length && p.lines.every((l) => l.name && l.color in COL && l.points?.length >= 2)
    ? []
    : [`series panel ${i} needs a title, a unit and lines with a palette colour and two or more points`]));
}

const W = 400;
const [X0, X1] = [50, 376];

const nice = (v: number) => {
  const e = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((k) => k * e).find((k) => k >= v)!;
};
const fmt = (v: number) => (Math.round(v * 100) / 100).toLocaleString('en-US');

export function seriesStill(_ctx: unknown, _goal?: string, options?: Options): { node: HTMLElement } {
  const o = options as unknown as SeriesOptions;
  const n = o.panels.length;
  const tall = n > 1 ? 118 : 186;
  const step = tall + 54;
  const H = n * step + 30;
  const { node, svg: s } = LOOK.still(W, H);
  s.append(linen(W, H));
  const ticks = o.ticks ?? Array.from({ length: 5 }, (_, k) => Math.round(o.from + ((o.to - o.from) * k) / 4));
  o.panels.forEach((p, i) => {
    const max = p.max ?? nice(Math.max(...p.lines.flatMap((l) => l.points.map((q) => q[1]))));
    const y = 50 + i * step;
    const a = axes(LOOK, {
      x: X0, y, w: X1 - X0, h: tall,
      across: { from: o.from, to: o.to, marks: i === n - 1 ? ticks.map((t) => [t, String(t)] as const) : [] },
      up: { from: 0, to: max, marks: [0, 0.5, 1].map((f) => [max * f, fmt(max * f)] as const) },
    });
    s.append(...a.ground, LOOK.ink(16, y - 28, p.title, { as: 'title' }), LOOK.soft(16, y - 13, p.unit));
    // The years run down through every panel, so one can be read against the next.
    for (const t of ticks) s.append(svg('line', { x1: a.X(t), y1: y, x2: a.X(t), y2: y + tall, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.13 }));
    if (p.lines.length === 1) alone(s, a, p.lines[0]);
    else p.lines.forEach((l) => s.append(a.curve(l.points, LOOK.deep(COL[l.color as keyof typeof COL]), l.dashed ? 1.8 : 2.4, l.dashed ? '6 4' : '')));
    if (p.lines.length > 1) for (const l of p.lines) {
      const [lx, ly] = l.at ?? l.points.at(-1)!;
      const [tx, ty] = [a.X(lx) - 4 - l.name.length * 3.4, a.Y(ly) - 6];
      const on = a.Y(valueAt(l.points, o.from + ((tx - X0) / (X1 - X0)) * (o.to - o.from)));
      if (l.tie) s.append(svg('path', { d: `M${tx},${ty + 4} V${on}`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }), svg('circle', { cx: tx, cy: on, r: 2.8, fill: LOOK.color.ink }));
      s.append(LOOK.ink(a.X(lx) - 4, a.Y(ly) - 6, l.name, { anchor: 'end', color: LOOK.deep(COL[l.color as keyof typeof COL]), edge: '#f4f6f2' }));
    }
  });
  return { node };
}

/** The value on a line at any time, straight from point to point. */
function valueAt(pts: SeriesLine['points'], t: number): number {
  const i = Math.max(1, pts.findIndex(([x]) => x >= t));
  const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
  return y0 + ((y1 - y0) * (t - x0)) / (x1 - x0);
}

/** One measure by itself: cloth up to its line (a plain tint for people), with its first, greatest and last values read off. */
function alone(s: SVGSVGElement, a: ReturnType<typeof axes>, l: SeriesLine): void {
  const color = COL[l.color as keyof typeof COL];
  const cloth = woven(color, 3.4);
  const pts = l.points;
  const area = pathOf([[a.X(pts[0][0]), a.Y(0)], ...pts.map(([x, y]) => [a.X(x), a.Y(y)] as const), [a.X(pts.at(-1)![0]), a.Y(0)]], true);
  const people = l.color === 'enslaved';
  s.append(cloth.defs, svg('path', { d: area, fill: people ? color : cloth.url, opacity: people ? 0.3 : 0.5 }), a.curve(pts, LOOK.deep(color)));
  const top = pts.reduce((m, q) => (q[1] > m[1] ? q : m));
  const [first, last] = [pts[0], pts.at(-1)!];
  const span = (a.X(last[0]) - a.X(first[0])) / (last[0] - first[0]);
  for (const q of new Set([first, top, last])) {
    // The name of a value stands clear of the line over its whole width.
    const near = q !== last && a.X(last[0]) - a.X(q[0]) < 34;
    const way = q === first ? 1 : q === last || near ? -1 : 0;
    const over = [0, 10, 20, 32].map((d) => a.Y(valueAt(pts, Math.max(first[0], Math.min(last[0], q[0] + (way * d) / span)))));
    const high = q === first && q === top;
    s.append(a.dot(q[0], q[1], LOOK.deep(color)));
    if (q === last && a.X(q[0]) - a.X(top[0]) < 34 && top !== last) continue;
    s.append(LOOK.ink(a.X(q[0]) + way * (near ? 1 : 4), high ? Math.max(...over) + 18 : Math.min(...over) - 9, fmt(q[1]), { anchor: way > 0 ? 'start' : way < 0 ? 'end' : 'middle', edge: '#f4f6f2' }));
  }
}

export const seriesFigure = Object.assign(seriesStill, { options: seriesProblems, each: true as const });
