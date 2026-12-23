// The look of this bridge's figures. A bridge has none of its own: a figure
// about what lives on the shore takes Ecology's (its lichen-gray page, filled
// hills under a firm line), and one about the coast lifting takes Geology's
// (its dusk, `dryBrush`). The values are copied from those two courses'
// look.ts, so a change there is made here too.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import type { axes } from '../../../../models/diagram-art/src/axes';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, sweep } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';

export const LOOK = look({
  paper: ['#f0f3e6', '#dce3cd'], ink: '#1f2a28', soft: '#50605a',
  dusk: ['#232a45', '#74392e'], cream: '#fdeed4', pale: '#dfcbb8', grain: 0.45,
});

type Points = readonly (readonly [number, number])[];

/** What grows on a band of rock, pressed into a box of it: barnacles as pale rings, mussels as dark ovals, lichen and dead shells as a rough crust. */
export function crust(x: number, y: number, w: number, h: number, kind: 'barnacle' | 'mussel' | 'lichen' | 'dead', seed = 1): SVGElement {
  if (h < 1) return svg('g');
  const rng = makeRng(seed);
  const n = Math.round((w * h) / (kind === 'mussel' ? 34 : kind === 'lichen' ? 40 : 26));
  const [base, mark, line] = { barnacle: ['#c9bd98', '#fbf6e4', '#8b7f5d'], mussel: ['#343a57', '#5d668f', '#1e2238'], lichen: ['#4a4f49', '#2a2e2a', 'none'], dead: ['#f3efe4', '#ffffff', '#c5bda9'] }[kind];
  let d = '';
  for (let i = 0; i < n; i++) {
    const [px, py, r] = [x + 3 + rng() * (w - 6), y + Math.min(h / 2, 2.4) + rng() * Math.max(0, h - 4.8), (kind === 'mussel' ? 3 : 2) * (0.6 + rng() * 0.6)];
    const [rx, ry] = kind === 'mussel' ? [r * 0.62, r] : [r, r * 0.9];
    d += `M${(px - rx).toFixed(1)},${py.toFixed(1)}a${rx.toFixed(1)},${ry.toFixed(1)} 0 1 0 ${(2 * rx).toFixed(1)},0a${rx.toFixed(1)},${ry.toFixed(1)} 0 1 0 ${(-2 * rx).toFixed(1)},0`;
  }
  return svg('g', {}, svg('rect', { x, y, width: w, height: h, fill: base }), svg('path', { d, fill: mark, stroke: line, 'stroke-width': 0.8 }));
}

/**
 * A marsh's surface through the years: mud filled in under its line, marsh
 * grass standing wherever it lies high enough (`low`), thicker above `high`.
 */
export function mudscape(a: ReturnType<typeof axes>, pts: Points, foot: number, low: number, high: number): SVGElement[] {
  if (pts.length < 2) return [];
  let grass = '';
  let last = -9;
  for (const [x, z] of pts) {
    const [px, py] = [a.X(x), a.Y(z)];
    if (z < low || px - last < (z > high ? 4.4 : 7)) continue;
    last = px;
    const tall = z > high ? 9 : 7;
    grass += `M${px.toFixed(1)},${py.toFixed(1)}l-2,-${tall - 2}M${px.toFixed(1)},${py.toFixed(1)}l0.6,-${tall}M${px.toFixed(1)},${py.toFixed(1)}l2.6,-${tall - 3}`;
  }
  return [
    a.between(pts, pts.map(([x]) => [x, foot] as const), COL.mud, 0.62),
    svg('path', { d: grass || 'M0,0', stroke: LOOK.deep(COL.marsh), 'stroke-width': 1.5, 'stroke-linecap': 'round', fill: 'none' }),
    a.curve(pts, '#5f4a2e'),
  ];
}

/** The hairs of one stroke of a dry brush along a bed's edge: how far in, how thick, how strong, where the paint skips. */
function hairs(seed: number): { off: number; width: number; alpha: number; dash: number[]; start: number }[] {
  const rng = makeRng(seed * 31 + 7);
  return [0.5, 1.9, 3.4].map((off, i) => ({
    off, width: 1.3 - i * 0.3, alpha: 0.6 - i * 0.16, start: rng() * 90,
    dash: Array.from({ length: 6 }, (_, k) => (k % 2 ? 2 + rng() * (5 + i * 9) : (46 - i * 13) * (0.35 + rng()))),
  }));
}

/** The same brush on a canvas, along a line that is a bed's upper edge. `light` is the #rrggbb of the paint. */
export function dryBrush(c: Ctx, top: Points, light: string, seed = 1, brush = 1): void {
  c.save();
  c.strokeStyle = light;
  for (const h of hairs(seed)) {
    sweep(c, top.map(([x, y]) => [x, y + h.off] as const));
    c.setLineDash(h.dash);
    c.lineDashOffset = h.start;
    c.lineWidth = h.width;
    c.strokeStyle = fade(light, h.alpha * brush);
    c.stroke();
  }
  c.restore();
}
