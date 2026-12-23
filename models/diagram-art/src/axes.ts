// The ground of a chart the reader reasons with: a faint panel, level lines,
// a firm floor, and names in the course's own voices. It works out where data
// goes; the drawing on top is the figure's. For a chart with nothing live in
// it, use Didactics' `charts` from the lesson's JSON instead.

import { svg } from 'didactics/dom';
import { look } from './look';
import { pathOf, type Pt } from './lines';

/** A mark on an axis: a value, shown as itself or as `[value, 'words']`. */
export type Mark = number | readonly [value: number, words: string];

export interface Axis {
  from: number;
  to: number;
  marks: readonly Mark[];
  /** What it measures, with the unit, such as `flow, m³/s`. */
  name?: string;
  /** Equal steps are equal times over. Say so in the caption. */
  log?: boolean;
}

export interface AxesOptions {
  /** The panel, inside its marks and names. */
  x: number; y: number; w: number; h: number;
  across: Axis;
  up: Axis;
  /** On the course's dark ground. */
  dusk?: boolean;
}

export function axes(L: ReturnType<typeof look>, o: AxesOptions) {
  const share = (a: Axis, v: number) => (a.log ? Math.log(v / a.from) / Math.log(a.to / a.from) : (v - a.from) / (a.to - a.from));
  const X = (v: number) => o.x + share(o.across, v) * o.w;
  const Y = (v: number) => o.y + (1 - share(o.up, v)) * o.h;
  const floor = o.y + o.h;
  const [say, quiet, line] = o.dusk ? [L.cream, L.pale, L.color.cream] : [L.ink, L.soft, L.color.ink];
  const read = (m: Mark): readonly [number, string] => (typeof m === 'number' ? [m, m.toLocaleString('en-US').replace('-', '−')] : m);
  const rule = (x1: number, y1: number, x2: number, y2: number, width: number, opacity = 1) => svg('line', { x1, y1, x2, y2, stroke: line, 'stroke-width': width, opacity });
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]) => [X(a), Y(b)]);
  return {
    X, Y,
    /** Everything under the data: append it once. */
    ground: [
      svg('rect', { x: o.x, y: o.y, width: o.w, height: o.h, fill: o.dusk ? '#000000' : '#ffffff', opacity: o.dusk ? 0.16 : 0.4 }),
      ...o.up.marks.map(read).flatMap(([v, t]) => [rule(o.x, Y(v), o.x + o.w, Y(v), 0.8, 0.18), quiet(o.x - 6, Y(v) + 4, t, { anchor: 'end' })]),
      ...o.across.marks.map(read).flatMap(([v, t]) => [rule(X(v), floor, X(v), floor + 5, 1.2), quiet(X(v), floor + 18, t, { anchor: 'middle' })]),
      rule(o.x, floor, o.x + o.w, floor, 1.3),
      ...(o.up.name ? [say(o.x, o.y - 8, o.up.name)] : []),
      ...(o.across.name ? [quiet(o.x + o.w, floor + 34, o.across.name, { anchor: 'end' })] : []),
    ] as SVGElement[],
    /** A run of data points as a line; `dash` for what it is compared with. */
    curve: (pts: readonly Pt[], color: string, width = 2.4, dash = '') =>
      svg('path', { d: pathOf(at(pts)), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(dash ? { 'stroke-dasharray': dash } : {}) }),
    /** The space between two runs of data points, tinted. */
    between: (top: readonly Pt[], low: readonly Pt[], color: string, alpha = 0.18) =>
      svg('path', { d: pathOf([...at(top), ...at(low).reverse()], true), fill: color, 'fill-opacity': alpha }),
    /** A reading: a ringed dot at a data point. */
    dot: (a: number, b: number, color: string, r = 4.4) => svg('circle', { cx: X(a).toFixed(1), cy: Y(b).toFixed(1), r, fill: color, stroke: o.dusk ? L.dusk[0] : '#ffffff', 'stroke-width': 1.4 }),
  };
}
