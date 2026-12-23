// Pieces that several everyday figures share, in the course's gouache: the
// ground, a stroke of moving air, a tower that leans, its anvil and its rain,
// a bolt, and a pointer to a level. No numbers are worked out here.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { glowLine, pathOf } from '../../../../../models/diagram-art/src/lines';
import { COL } from './kit';
import { INK, NIGHT, TONES, blend, heap, wind, type Pt } from './look';

/** The ground, from `y` down, in the course's plum. */
export const earth = (w: number, y: number, h: number, x = 0): SVGElement => svg('rect', { x, y, width: w, height: h - y, fill: COL.ground });

/** Points along a bend from `a` to `b`, pulled toward `c`. */
export const bend = (a: Pt, c: Pt, b: Pt, n = 18): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
  const k = i / n;
  return [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * c[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * c[1] + k * k * b[1]] as const;
});

/** Moving air along `pts`, its tip on the last of them: a brush stroke with a thin edge of the ground. */
export function flow(pts: readonly Pt[], color: string, wide = 5, edge = '#ffffff'): SVGElement {
  const tip = wide * 1.95;
  const [x, y] = pts[pts.length - 1];
  const back = [...pts];
  while (back.length > 2 && Math.hypot(back[back.length - 1][0] - x, back[back.length - 1][1] - y) < tip) back.pop();
  const [p, q] = [back[back.length - 2], back[back.length - 1]];
  if (back.length === pts.length || back.length === 2) {
    // Too few points to trim: stop short along the last step.
    const len = Math.hypot(x - p[0], y - p[1]) || 1;
    const k = Math.max(0.15, 1 - tip / len);
    back[back.length - 1] = [p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k];
  } else {
    const len = Math.hypot(x - q[0], y - q[1]) || 1;
    if (len > tip) back.push([x - ((x - q[0]) / len) * tip, y - ((y - q[1]) / len) * tip]);
  }
  return svg('path', { d: wind(back, wide), fill: color, stroke: edge, 'stroke-width': 1, 'stroke-opacity': 0.75, 'stroke-linejoin': 'round' });
}

/** A straight stroke of air. */
export const gust = (x1: number, y1: number, x2: number, y2: number, color: string, wide = 5, edge = '#ffffff'): SVGElement =>
  flow([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8] as const), color, wide, edge);

/** The flat top of a storm, spread from `left` to `right` under the level `y`, standing on a stem `half` wide either side of `cx`. */
export function anvil(cx: number, y: number, left: number, right: number, half: number, deep = 22, opacity = 1): SVGElement {
  const ice = blend([0, 0, 0, 1], [[0, '#fffdfa'], [0.4, '#dfe6f8'], [1, '#b9b4dc', 0]]);
  const x = (v: number) => v.toFixed(1);
  return svg('g', { opacity },
    ice.node,
    svg('path', {
      d: `M${x(left)},${y + 5} C${x(left + (cx - left) * 0.45)},${y - 3} ${x(cx - half * 0.5)},${y - 5} ${x(cx + (right - cx) * 0.4)},${y - 3} Q${x(cx + (right - cx) * 0.75)},${y - 2} ${x(right)},${y + 2} C${x(right - (right - cx) * 0.25)},${y + deep * 0.5} ${x(cx + half + (right - cx) * 0.12)},${y + deep * 0.7} ${x(cx + half)},${y + deep * 1.4} L${x(cx - half)},${y + deep * 1.4} C${x(cx - half - 3)},${y + deep * 0.75} ${x(left + (cx - left) * 0.4)},${y + deep * 0.5} ${x(left)},${y + 5} Z`,
      fill: ice.fill,
    }),
    ...[0.2, 0.46, 0.7].map((k, i) => svg('path', { d: `M${x(cx + (right - cx) * (k - 0.1))},${y + 3 + i} q${x((right - cx) * 0.13)},0 ${x((right - cx) * 0.24)},${2 + i * 0.6}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0.8 })));
}

/** A tower on a flat base at `base`, its top carried `lean` units downwind. */
export function tower(cx: number, base: number, depth: number, half: number, lean = 0, seed = 6): SVGElement {
  const body = heap(cx, base, depth, half, seed);
  if (!lean) return body;
  const k = lean / Math.max(1, depth);
  return svg('g', { transform: `matrix(1 0 ${(-k).toFixed(4)} 1 ${(k * base).toFixed(2)} 0)` }, body);
}

/** Rain or ice falling from `y0` to `y1` between `x0` and `x1`, pushed `slant` sideways on the way. */
export function rainfall(x0: number, x1: number, y0: number, y1: number, o: { slant?: number; step?: number; color?: string; opacity?: number } = {}): SVGElement {
  const g = svg('g', { opacity: o.opacity ?? 0.8 });
  for (let x = x0, i = 0; x <= x1; x += o.step ?? 7, i++) {
    if (y1 - y0 > 3) g.append(line(x, y0, x + (o.slant ?? -4), y1, o.color ?? COL.blue, 1.5, { 'stroke-dasharray': '7 5', 'stroke-dashoffset': (i * 5) % 12, 'stroke-linecap': 'round' }));
  }
  return g;
}

/** Lightning: a bright thread in its own glow. `dark` for the dark ground. */
export const bolt = (pts: readonly Pt[], dark = true, width = 2.2): SVGElement =>
  dark ? glowLine(pathOf(pts), '#fff0b8', width) : svg('g', { fill: 'none', 'stroke-linejoin': 'round' },
    svg('path', { d: pathOf(pts), stroke: '#7a4b12', 'stroke-width': width + 2 }), svg('path', { d: pathOf(pts), stroke: NIGHT.sun, 'stroke-width': width }));

/** A level right across a drawing. */
export const level = (x1: number, x2: number, y: number, color: string, dash = '6 4'): SVGElement => line(x1, y, x2, y, color, 1.2, { 'stroke-dasharray': dash });

/** Low sun on the right of a dark sky: a soft warm light along the horizon. */
export function dusklight(w: number, ground: number): SVGElement[] {
  const g = blend([0, 0, 0, 1], [[0, '#d9826f', 0], [1, '#e9966f', 0.55]]);
  return [g.node, svg('rect', { x: 0, y: ground - 90, width: w, height: 90, fill: g.fill })];
}

/** A house with its warm window, `s` high, standing at `x`, `y`: something to compare a cloud or the sea with. */
export const house = (x: number, y: number, s = 20): SVGElement => svg('g', {},
  svg('rect', { x: x - s * 0.55, y: y - s * 0.62, width: s * 1.1, height: s * 0.62, fill: TONES.lit, stroke: INK.ink, 'stroke-width': 1.1 }),
  svg('path', { d: `M${x - s * 0.75},${y - s * 0.6} L${x},${y - s * 1.1} L${x + s * 0.75},${y - s * 0.6}Z`, fill: COL.warm, stroke: INK.ink, 'stroke-width': 1.1, 'stroke-linejoin': 'round' }),
  svg('rect', { x: x - s * 0.12, y: y - s * 0.4, width: s * 0.26, height: s * 0.4, fill: COL.ground }));
