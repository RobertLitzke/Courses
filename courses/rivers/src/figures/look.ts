// The look of Rivers and the Salish Sea: a hydrographic chart, tinted by hand.
//
// 1. Light ground, a chart sheet with only a breath of tide green (Rob: any deeper reads as water): charts, maps, plans, hillsides.
//    Dark ground, winter Sound teal: anything seen from the side, under water.
// 2. The material is the chart's depth tints. Water is laid in flat steps of
//    wash, each darker than the one above it, and each step ends on a true value
//    (so many meters, so much flow). The wash dries darker along its own edge.
// 3. Land is plain and quiet: a firm shoreline, and short hachures hanging from it.
// 4. Moving water is fine lines with a darker head. Their number or length is the amount.
// 5. Lines: 2.4 for the thing measured, 1.2 for shores and axes, 0.8 for grid and hachures.
//    Dashed means a comparison: how it was, or what it is measured against.
// 6. Colors as in COL. Fresh water is the lighter, bluer wash and salt the darker.
//    Orange is a current, violet the moon and its tide. On the dark ground use NIGHT's
//    lighter versions of the same hues.
// 7. A marquee here is a slice through real water at its true depths, with one small chart
//    lying in the seabed under it, sharing its colors. The sky says when, and nothing more.
// 8. Avoid: glossy waves, foam and spray, bubbles, brown land, more than three tints a panel
//    that carry no value, and any wash over a line the reader has to read.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, sweep } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';

/** The inks as colors, for lines and marks; LOOK.ink and the rest are the same colors as words. */
export const INK = { ink: '#12313a', soft: '#42606a', cream: '#f0f7ec', pale: '#aed0cf' } as const;

export const LOOK = look({ ...INK, paper: ['#f6faf5', '#e8f1ec'], dusk: ['#0f4657', '#072632'], grain: 0.42 });

/** COL's hues, lightened to read on the dark ground. */
export const NIGHT = { water: '#9fd8ec', salt: '#3cc4bd', flow: '#ff9f72', moon: '#c3b2f2', land: '#33484d' } as const;

export type Pt = readonly [number, number];
let made = 0;
const join = (pts: readonly Pt[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');

/**
 * The water under a line, in depth tints: `steps` are the heights in the
 * drawing where the wash darkens (give them true values, such as the chart's
 * grid), `base` its floor. The line itself is drawn last, 2.4 wide.
 */
export function tints(pts: readonly Pt[], base: number, steps: readonly number[], color: string = COL.water): SVGElement {
  const id = `tints-${++made}`;
  const area = `M${pts[0][0]},${base} L${join(pts)} L${pts[pts.length - 1][0]},${base} Z`;
  const [x0, x1] = [pts[0][0], pts[pts.length - 1][0]];
  const top = Math.min(...pts.map((p) => p[1]));
  return svg('g', {},
    svg('clipPath', { id }, svg('path', { d: area })),
    svg('g', { 'clip-path': `url(#${id})` },
      svg('path', { d: area, fill: color, opacity: 0.2 }),
      ...steps.filter((y) => y < base && y > top - 60).map((y) => svg('rect', { x: x0, y, width: x1 - x0, height: base - y, fill: color, opacity: 0.13 })),
      svg('path', { d: `M${join(pts)}`, fill: 'none', stroke: color, 'stroke-width': 9, opacity: 0.2 })),
    svg('path', { d: `M${join(pts)}`, fill: 'none', stroke: color, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
}

/** Hachures: short strokes hanging from a shoreline, longer where the ground is steep. */
export function hachures(top: (x: number) => number, x0: number, x1: number, o: { color?: string; every?: number; long?: number } = {}): SVGElement {
  let d = '';
  let i = 0;
  for (let x = x0; x <= x1; x += o.every ?? 6) d += hatch(top, x, (o.long ?? 9) * (i++ % 2 ? 0.6 : 1));
  return svg('path', { d, fill: 'none', stroke: o.color ?? INK.ink, 'stroke-width': 0.8, 'stroke-linecap': 'round', opacity: 0.4 });
}
const hatch = (top: (x: number) => number, x: number, long: number) => {
  const slope = top(x + 2) - top(x - 2);
  const len = long * (0.6 + Math.min(1, Math.abs(slope) / 4) * 0.7);
  return `M${x.toFixed(1)},${(top(x) + 1.5).toFixed(1)}l${(Math.max(-1, Math.min(1, slope / 4)) * len * 0.45).toFixed(1)},${len.toFixed(1)}`;
};

/** The same hachures on a painted scene. */
export function paintHachures(c: Ctx, top: (x: number) => number, x0: number, x1: number, color: string, every = 6, long = 10): void {
  let d = '';
  let i = 0;
  for (let x = x0; x <= x1; x += every) d += hatch(top, x, long * (i++ % 2 ? 0.6 : 1));
  c.strokeStyle = color;
  c.lineWidth = 0.8;
  c.lineCap = 'round';
  c.stroke(new Path2D(d));
}

/** One step of painted wash between an upper and a lower edge, dried darker (or lighter, by `rim`) along the upper one. */
export function wash(c: Ctx, upper: readonly Pt[], lower: readonly Pt[], fill: string | CanvasGradient, rim?: string): void {
  sweep(c, upper);
  sweep(c, [...lower].reverse(), true);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (!rim) return;
  c.save();
  c.clip();
  for (const [w, a] of [[9, 0.1], [4.5, 0.16], [1.4, 0.5]] as const) {
    sweep(c, upper);
    c.strokeStyle = fade(rim, a);
    c.lineWidth = w;
    c.stroke();
  }
  c.restore();
}

/** One painted flow line, from its faint tail to its head, along points a few units apart. */
export function dart(c: Ctx, pts: readonly Pt[], color: string, alpha = 1, width = 1.6): void {
  const n = pts.length - 1;
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const k = (i + 1) / n;
    c.strokeStyle = fade(color, alpha * k * k);
    c.lineWidth = width * (0.45 + 0.55 * k);
    c.beginPath();
    c.moveTo(pts[i][0], pts[i][1]);
    c.lineTo(pts[i + 1][0], pts[i + 1][1]);
    c.stroke();
  }
}
