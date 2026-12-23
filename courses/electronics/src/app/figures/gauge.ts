// A scale of amps, each step the same number of times over: where a current
// falls against a limit or a window is the question in several figures.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL } from './kit';
import { deep, INK, LOOK } from './look';

export interface GaugeOptions {
  x0: number; x1: number; y: number;
  /** Amps at the two ends, and those marked, each with its words. */
  from: number; to: number;
  marks: readonly (readonly [number, string])[];
  unit: string;
  /** A stretch of the scale that is tinted: green where to be, red where not. */
  zone: { from: number; to: number; key: 'good' | 'power' };
}

export function gauge(o: GaugeOptions) {
  const X = (a: number) => o.x0 + (Math.log(Math.min(o.to, Math.max(o.from, a)) / o.from) / Math.log(o.to / o.from)) * (o.x1 - o.x0);
  const live = svg('g');
  const tick = (a: number, color: string) => svg('path', { d: `M${X(a)},${o.y - 11} v22`, stroke: color, 'stroke-width': 2, 'stroke-dasharray': '4 3' });
  const node = svg('g', { class: 'gauge' },
    svg('rect', { x: X(o.zone.from), y: o.y - 9, width: X(o.zone.to) - X(o.zone.from), height: 18, fill: COL[o.zone.key], 'fill-opacity': 0.26 }),
    svg('path', { d: `M${o.x0},${o.y} H${o.x1}`, stroke: INK, 'stroke-width': 1.4 }),
    ...o.marks.flatMap(([a, text]) => [svg('path', { d: `M${X(a)},${o.y - 4} v8`, stroke: INK, 'stroke-width': 1.3 }), LOOK.soft(X(a), o.y + 23, text, { anchor: 'middle' })]),
    ...[o.zone.from, o.zone.to].filter((a) => a > o.from && a < o.to).map((a) => tick(a, deep(o.zone.key))),
    LOOK.soft(o.x1 + 4, o.y + 4, o.unit),
    live);
  return {
    node, X,
    /** The current, and anything else to draw with it. */
    show(amps: number, words: string, ...more: SVGElement[]) {
      const x = X(amps);
      const near = x - o.x0 < 40 ? 'start' : o.x1 - x < 40 ? 'end' : 'middle';
      redraw(live,
        LOOK.ink(x + (near === 'middle' ? 0 : near === 'start' ? -6 : 6), o.y - 24, words, { anchor: near }),
        svg('path', { d: `M${x.toFixed(1)},${o.y - 4} l-6,-13 h12 Z`, fill: COL.current, stroke: INK, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }),
        ...more);
    },
  };
}
