// The course's everyday drawings: a chart on pale ledger green, and a ledger
// of bars. Money is solid. Tax is engraved, and the closer its lines, the
// larger the share it takes: twice the rate is twice the ink.

import { svg } from 'didactics/dom';
import { axes as plain, type Mark } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { k } from './kit';
import { engrave, INK, LOOK } from './look';

const { ink, soft } = LOOK;
/** The left and right edges words and bars keep to, in a drawing 400 wide. */
export const LEFT = 12;
export const RIGHT = 388;

export interface ChartOptions {
  x: number; y: number; w: number; h: number;
  xmin: number; xmax: number; ymin: number; ymax: number;
  xticks?: readonly number[]; yticks?: readonly number[];
  xfmt?: (v: number) => string; yfmt?: (v: number) => string;
  /** What it measures across, under the axis. */
  xlabel?: string;
  /** What it measures up: the chart's title, over it from the left edge. */
  ylabel?: string;
}

/** A chart's ground and the ways to draw on it. Lines are held inside the box. */
export function chart(o: ChartOptions) {
  const marks = (ts: readonly number[] = [], f?: (v: number) => string): Mark[] => ts.map((v) => (f ? [v, f(v)] : [v, String(v)]));
  const a = plain(LOOK, {
    x: o.x, y: o.y, w: o.w, h: o.h,
    across: { from: o.xmin, to: o.xmax, marks: marks(o.xticks, o.xfmt), name: o.xlabel },
    up: { from: o.ymin, to: o.ymax, marks: marks(o.yticks, o.yfmt) },
  });
  const lid = o.ymax + ((o.ymax - o.ymin) * 2) / o.h;
  const held = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [x, Math.max(o.ymin, Math.min(lid, y))]);
  return {
    X: a.X, Y: a.Y, dot: a.dot,
    parts: [...a.ground, ...(o.ylabel ? [ink(LEFT, o.y - 11, o.ylabel)] : [])],
    path: (pts: readonly Pt[], color: string, width = 2.4, dash = '') => a.curve(held(pts), color, width, dash),
    /** A thin dashed line up from the axis to a value: the one being read. */
    drop: (x: number, y: number, color: string) => rule(a.X(x), a.Y(o.ymin), a.X(x), a.Y(Math.min(lid, y)), color),
    /** A dashed line across the chart's whole height, for a date or a limit. */
    post: (x: number, color: string = INK) => rule(a.X(x), o.y, a.X(x), o.y + o.h, color),
    /** Runs of equal rate, engraved from the axis up: the area is the tax. */
    inked: (runs: readonly (readonly [from: number, to: number, rate: number])[], color: string, base: (x: number) => number = () => 0) =>
      runs.filter(([p, q, r]) => q > p && r > base(p)).map(([p, q, r]) => engrave(a.X(p), a.Y(r), a.X(q) - a.X(p), a.Y(base(p)) - a.Y(r), color, Math.min(0.8, r * 1.6), 0.8)),
  };
}

export const rule = (x1: number, y1: number, x2: number, y2: number, color: string = INK, dash = '3 3', width = 1.1): SVGElement =>
  svg('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': width, ...(dash ? { 'stroke-dasharray': dash } : {}) });

/** Values taken every `step` from 0, as runs of equal rate. */
export function runsOf(pts: readonly (readonly [number, number])[], step: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const [x, r] of pts) {
    const last = out[out.length - 1];
    if (last && Math.abs(last[2] - r) < 0.002 && last[1] >= x) last[1] = x + step;
    else out.push([x, x + step, r]);
  }
  return out;
}

/** The same runs as a line that goes up in steps. */
export const stepsOf = (runs: readonly (readonly [number, number, number])[]): Pt[] => runs.flatMap(([a, b, r]): Pt[] => [[a, r], [b, r]]);

/** A name, and after it quieter words. */
export function named(x: number, y: number, name: string, after = '', color?: string): SVGElement {
  const t = ink(x, y, name, { edge: LOOK.paper[0], ...(color ? { color } : {}) });
  if (after) {
    const s = svg('tspan', { dx: 7, fill: LOOK.color.soft });
    s.textContent = after;
    s.setAttribute('style', 'font-weight:500');
    t.append(s);
  }
  return t;
}

export interface KeyItem { text: string; color: string; dash?: boolean; box?: boolean; lines?: boolean }

/** A key: a short line, block or patch of engraving, and its words, each at its own x. */
export const key = (y: number, items: readonly (readonly [x: number, item: KeyItem])[]): SVGElement[] => items.flatMap(([x, it]) => [
  it.lines ? engrave(x, y - 10, 16, 11, it.color, 0.4)
    : it.box ? svg('rect', { x, y: y - 10, width: 16, height: 11, fill: it.color })
      : rule(x, y - 4, x + 18, y - 4, it.color, it.dash ? '4 3' : '', it.dash ? 1.4 : 2.4),
  soft(x + 23, y, it.text),
]);

export interface Slip {
  value: number;
  color: string;
  /** Tax: engraved by this share. Left out, it is money and solid. */
  rate?: number;
}

export interface Row {
  name: string;
  sub?: string;
  slips: readonly Slip[];
  /** What is written at the end of the bar. */
  say: string;
  color?: string;
  /** Left out until the guess is in, when only some rows are. */
  hide?: boolean;
  /** Written on the first, solid part. */
  inside?: string;
}

export const TALL = 22;

/** One bar of slips end to end from x. Engraved parts have an outline, so a light tax still has an edge. */
export function bar(x: number, y: number, h: number, slips: readonly Slip[], scale: number): SVGElement[] {
  let at = x;
  return slips.flatMap((s) => {
    const w = Math.max(0, s.value * scale);
    const here = at;
    at += w;
    if (w < 0.3) return [];
    if (s.rate === undefined) return [svg('rect', { x: here, y, width: w, height: h, fill: s.color })];
    return [
      svg('rect', { x: here, y, width: w, height: h, fill: '#ffffff', opacity: 0.45 }),
      ...(s.rate > 0 ? [engrave(here, y, w, h, s.color, Math.min(0.85, s.rate * 2))] : []),
      svg('rect', { x: here, y, width: w, height: h, fill: 'none', stroke: LOOK.deep(s.color), 'stroke-width': 1 }),
    ];
  });
}

/**
 * Named bars on one scale, the name over each and the amount at its end.
 * Before the guess is in (`open` false) the bars are left out.
 */
export function rows(list: readonly Row[], o: { top: number; max: number; step?: number; wide?: number; open?: boolean; scale?: boolean; money?: (v: number) => string }): SVGElement[] {
  const { top, max, step = 50, wide = 292, open = true, scale = true, money = k } = o;
  const out: SVGElement[] = [];
  const per = wide / max;
  list.forEach((r, i) => {
    const y = top + i * step;
    out.push(named(LEFT, y, r.name, r.sub));
    if (!open || r.hide) {
      out.push(svg('rect', { x: LEFT, y: y + 7, width: wide, height: TALL, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.1, 'stroke-dasharray': '4 4' }), ink(LEFT + 10, y + 23, '?', { as: 'title' }));
      return;
    }
    out.push(...bar(LEFT, y + 7, TALL, r.slips, per));
    const full = r.slips.reduce((s, q) => s + Math.max(0, q.value), 0) * per;
    if (r.inside) out.push(ink(LEFT + 8, y + 22.5, r.inside, { color: '#ffffff' }));
    if (r.say) out.push(ink(LEFT + full + 7, y + 22.5, r.say, { ...(r.color ? { color: LOOK.deep(r.color) } : {}), edge: LOOK.paper[0] }));
  });
  if (scale) {
    const y = top + (list.length - 1) * step + TALL + 14;
    out.push(rule(LEFT, y, LEFT + wide, y, INK, '', 1.1));
    for (const f of [0, 0.5, 1]) out.push(rule(LEFT + f * wide, y, LEFT + f * wide, y + 5, INK, '', 1.1), soft(LEFT + f * wide, y + 18, open ? money(f * max) : f ? '' : '$0', { anchor: f ? 'middle' : 'start' }));
  }
  return out;
}
