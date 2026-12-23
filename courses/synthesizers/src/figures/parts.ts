// Small pieces several of the course's everyday figures share, in its look
// (look.ts): flat bars over faint slots, a chart's floor and a run of points.

import { svg } from 'didactics/dom';
import { pathOf, type Pt } from '../../../../models/diagram-art/src/lines';
import { TONE } from './look';

/** `n` points of a curve, x going from 0 to 1. */
export const run = (at: (x: number) => Pt, n = 240): string => pathOf(Array.from({ length: n + 1 }, (_, i) => at(i / n)));

/** A flat bar with square feet, over the faint slot it could fill. `share` is 0 to 1. */
export const bar = (x: number, foot: number, w: number, tall: number, share: number, fill: string): SVGElement => {
  const h = Math.max(0, Math.min(1, share)) * tall;
  return svg('g', {},
    svg('rect', { x: x.toFixed(1), y: foot - tall, width: w.toFixed(1), height: tall, fill: TONE.soft, opacity: 0.09 }),
    ...(h > 0 ? [svg('rect', { x: x.toFixed(1), y: (foot - h).toFixed(1), width: w.toFixed(1), height: h.toFixed(1), fill })] : []));
};

/** A thin printed line. */
export const rule = (x1: number, y1: number, x2: number, y2: number, stroke: string = TONE.ink, width = 1.4, dash = '', opacity = 1): SVGElement =>
  svg('path', { d: `M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}`, fill: 'none', stroke, 'stroke-width': width, opacity, ...(dash ? { 'stroke-dasharray': dash } : {}) });

/** A line printed on the panel through a path, with nothing glowing. */
export const ink = (d: string, stroke: string, width = 2.4, dash = '', opacity = 1): SVGElement =>
  svg('path', { d, fill: 'none', stroke, 'stroke-width': width, opacity, 'stroke-linejoin': 'round', 'stroke-linecap': dash ? 'butt' : 'round', ...(dash ? { 'stroke-dasharray': dash } : {}) });
