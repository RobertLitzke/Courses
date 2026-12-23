// The volts ladder: a column from ground at its foot to the supply at its
// top, in the colors of the voltages, with levels marked on it. Beside a
// divider it shows the output as a height, and what each resistor takes as a
// share of the whole.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { INK, LOOK, volt } from './look';

export interface Level {
  volts: number;
  /** Written to the left of the column, level with the mark, above or below its line. */
  name?: string;
  side?: 'above' | 'below';
  /** A dashed line: something to aim for, or to compare with. */
  dashed?: boolean;
}

/** A column with its left edge at `x`, from `top` volts at y `y` down to 0 V, `h` tall. Its numbers need 26 units to its right. */
export function ladder(o: { x: number; y: number; h: number; top: number; marks: number[]; name?: string }) {
  const w = 13;
  const Y = (v: number) => o.y + o.h * (1 - v / o.top);
  const levels = svg('g');
  const steps = 24;
  const node = svg('g', { class: 'ladder' },
    ...Array.from({ length: steps }, (_, k) => svg('rect', { x: o.x, y: o.y + (o.h * k) / steps, width: w, height: o.h / steps + 0.4, fill: volt(o.top * (1 - (k + 0.5) / steps), o.top) })),
    svg('rect', { x: o.x, y: o.y, width: w, height: o.h, fill: 'none', stroke: INK, 'stroke-width': 1.3 }),
    ...o.marks.flatMap((v) => [
      svg('path', { d: `M${o.x + w},${Y(v)} h4`, stroke: INK, 'stroke-width': 1.3 }),
      LOOK.soft(o.x + w + 7, Y(v) + 4, `${v}`),
    ]),
    LOOK.soft(o.x + w / 2, o.y - 8, o.name ?? 'volts', { anchor: 'middle' }),
    levels);
  return {
    node,
    Y,
    show(list: Level[]) {
      redraw(levels, ...list.flatMap((l) => {
        const y = Y(l.volts);
        const reach = l.name ? 8 : 5;
        return [
          svg('path', { d: `M${o.x - reach},${y.toFixed(1)} H${o.x + w}`, fill: 'none', stroke: INK, 'stroke-width': l.dashed ? 1.5 : 2.6, ...(l.dashed ? { 'stroke-dasharray': '4 3' } : {}) }),
          ...(l.name ? [LOOK.ink(o.x - reach - 3, y + (l.side === 'above' ? -3 : l.side === 'below' ? 12 : 4), l.name, { anchor: 'end' })] : []),
        ];
      }));
    },
  };
}
