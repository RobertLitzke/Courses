// Small pieces the everyday figures of lessons 1 to 9 share, in the course's
// look (look.ts): a rule, a chart's panel, a section of ground, conifers,
// contour lines and a legend's key.

import { svg } from 'didactics/dom';
import { hachures, INK, LOOK, type Pt } from './look';

type Extra = Record<string, string | number>;
const n = (v: number) => v.toFixed(1);

/** Points as a path. */
export const thread = (pts: readonly Pt[], closed = false) => (pts.length ? `M${pts.map(([x, y]) => `${n(x)},${n(y)}`).join('L')}${closed ? 'Z' : ''}` : 'M0,0');

/** A line along points: 2.4 for the thing measured, 1.2 for shores. */
export const run = (pts: readonly Pt[], color: string = INK.ink, width = 2.4, o: Extra = {}): SVGElement =>
  svg('path', { d: thread(pts), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...o });

/** A straight rule; pass `stroke-dasharray` for a comparison. */
export const rule = (x1: number, y1: number, x2: number, y2: number, color: string = INK.ink, width = 1.2, o: Extra = {}): SVGElement =>
  svg('path', { d: `M${n(x1)},${n(y1)}L${n(x2)},${n(y2)}`, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'butt', ...o });

export const DASH = { 'stroke-dasharray': '5 3' } as const;

/** A flat patch of wash. */
export const patch = (pts: readonly Pt[], fill: string, opacity = 1, o: Extra = {}): SVGElement => svg('path', { d: thread(pts, true), fill, opacity, ...o });

/** A box of wash. */
export const box = (x: number, y: number, w: number, h: number, fill: string, o: Extra = {}): SVGElement =>
  svg('rect', { x: n(x), y: n(y), width: n(Math.max(0, w)), height: n(Math.max(0, h)), fill, ...o });

/** The faint panel a chart's data stands on. */
export const panel = (x: number, y: number, w: number, h: number, dusk = false): SVGElement => box(x, y, w, h, dusk ? '#000000' : '#ffffff', { opacity: dusk ? 0.16 : 0.45 });

/** Land in section: a quiet fill down to `base`, a firm edge, hachures under it. */
export function soil(top: (x: number) => number, x0: number, x1: number, base: number, o: { fill?: string; opacity?: number; every?: number; hatch?: boolean } = {}): SVGElement[] {
  const edge: Pt[] = [];
  for (let x = x0; x < x1; x += 4) edge.push([x, top(x)]);
  edge.push([x1, top(x1)]);
  return [
    patch([...edge, [x1, base], [x0, base]], o.fill ?? '#cfd8c6', o.opacity ?? 1),
    ...(o.hatch === false ? [] : [hachures(top, x0 + 3, x1 - 3, { every: o.every ?? 7, long: 9 })]),
    run(edge, INK.ink, 1.2),
  ];
}

/** A conifer as a chart might mark one: a trunk and three tiers. */
export const conifer = (x: number, y: number, h: number, color: string): SVGElement => {
  const w = h * 0.24;
  const tier = (a: number, b: number, k: number) => `M${n(x - w * k)},${n(y - h * a)}L${n(x)},${n(y - h * b)}L${n(x + w * k)},${n(y - h * a)}Z`;
  return svg('g', {}, rule(x, y, x, y - h * 0.3, INK.ink, 1.6), svg('path', { d: tier(0.16, 0.62, 1) + tier(0.4, 0.82, 0.78) + tier(0.62, 1, 0.55), fill: color }));
};

/** A key: a swatch and its words. */
export const key = (x: number, y: number, words: string, color: string, o: { dash?: boolean; line?: boolean; dusk?: boolean; stroke?: string } = {}): SVGElement[] => [
  o.line || o.dash ? rule(x, y - 4, x + 18, y - 4, color, 2.2, o.dash ? { 'stroke-dasharray': '4 3' } : {}) : box(x + 4, y - 10, 11, 11, color, o.stroke ? { stroke: o.stroke, 'stroke-width': 0.8 } : {}),
  (o.dusk ? LOOK.pale : LOOK.soft)(x + 23, y, words),
];

/** Contour lines of a grid of heights at `levels`, as one path; `at(i, j)` gives a cell's place in the drawing. */
export function contours(nx: number, ny: number, z: (i: number, j: number) => number, levels: readonly number[], at: (i: number, j: number) => readonly number[]): string {
  const grid = Array.from({ length: ny }, (_, j) => Array.from({ length: nx }, (_, i) => z(i, j)));
  const d: string[] = [];
  for (const v of levels) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
    const cut: Pt[] = [];
    for (let k = 0; k < 4; k++) {
      const [a, b] = [c[k], c[(k + 1) % 4]];
      const [za, zb] = [grid[a[1]][a[0]], grid[b[1]][b[0]]];
      if (za < v === zb < v) continue;
      const t = (v - za) / (zb - za);
      const [x, y] = at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
      cut.push([x, y]);
    }
    for (let k = 0; k + 1 < cut.length; k += 2) d.push(thread([cut[k], cut[k + 1]]));
  }
  return d.join('');
}
