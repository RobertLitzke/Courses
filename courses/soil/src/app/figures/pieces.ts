// Drawn pieces that several of Dirt's SVG figures share, all in the torn-layer
// material of look.ts: a lump of soil, a grain wrapped in water, a leaf.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { blend } from '../../../../../models/diagram-art/src/tone';
import { wander } from '../../../../../models/diagram-art/src/paint';
import { grain, pathOf, torn, type Pt } from './look';

export const f1 = (n: number): string => n.toFixed(1);

/** Sand, silt, clay and organic matter as they look pressed into a face of soil. */
export const SPECK = { sand: '#d9a94a', silt: '#a5ae7e', clay: '#c8683f', humus: '#24170d' } as const;
/** A loam with little organic matter, and one rich in it. */
export const BODY = { poor: '#8d6841', loam: '#6f5338', rich: '#523a25', humus: '#3b2a1a' } as const;

/** Points round an oval. */
const oval = (x: number, y: number, rx: number, ry: number, n: number): Pt[] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as const;
});

/** A lump of soil: a darker torn layer under a lit one, with grains pressed into its face (`grains` for each 100 square units). */
export function lump(x: number, y: number, rx: number, ry: number, seed: number, o: { body?: string; grains?: number; humus?: number } = {}): SVGElement {
  const body = o.body ?? BODY.loam;
  const rng = makeRng(seed);
  const n = Math.max(7, Math.round(Math.sqrt(rx * ry) / 2.2));
  const pts = torn(oval(x, y, rx, ry, n).map(([a, b]): Pt => [a + (rng() - 0.5) * rx * 0.16, b + (rng() - 0.5) * ry * 0.16]), seed, Math.min(2.4, rx * 0.12), 0.5);
  const face = pts.map(([a, b]): Pt => [x + (a - x) * 0.94 - 0.4, y + (b - y) * 0.92 - 1.3]);
  const specks: Record<string, string> = {};
  const count = Math.round((rx * ry * 0.0314 * (o.grains ?? 5)));
  for (let i = 0; i < count; i++) {
    const a = rng() * 6.283;
    const d = Math.sqrt(rng()) * 0.8;
    const k = rng();
    const kind = k < 0.36 ? 'sand' : k < 0.72 ? 'silt' : k < 0.72 + 0.28 * (o.humus ?? 0.3) ? 'humus' : 'clay';
    const r = kind === 'sand' ? 1 + 1.7 * rng() ** 2 : kind === 'humus' ? 0.9 + rng() : 0.6 + rng() * 0.5;
    specks[SPECK[kind]] = (specks[SPECK[kind]] ?? '') + pathOf(grain(x + Math.cos(a) * d * rx, y - 1.3 + Math.sin(a) * d * ry, r, rng));
  }
  return svg('g', {},
    svg('path', { d: pathOf(pts), fill: blend(body, '#1b110a', 0.45) }),
    svg('path', { d: pathOf(face), fill: body }),
    ...Object.entries(specks).map(([fill, d]) => svg('path', { d, fill })));
}

/** A layer of soil or compost across a box: torn along its top and bottom, straight down its sides. */
export function layer(x: number, y: number, w: number, h: number, seed: number, rough = 1.6): string {
  const n = Math.max(4, Math.round(w / 6));
  const edge = (y0: number, s: number): Pt[] => {
    const f = wander(s, 11);
    return Array.from({ length: n + 1 }, (_, i): Pt => [x + (w * i) / n, y0 + rough * f(i * 6)]);
  };
  return pathOf([...edge(y, seed), ...edge(y + h, seed + 1).reverse()]);
}

/** A leaf from its stalk at (x, y) to a tip `long` away at `turn` degrees, half as wide as `wide`. */
export function leafPath(x: number, y: number, long: number, wide: number, turn: number): string {
  const a = (turn * Math.PI) / 180;
  const at = (u: number, v: number) => `${f1(x + Math.cos(a) * u - Math.sin(a) * v)},${f1(y + Math.sin(a) * u + Math.cos(a) * v)}`;
  return `M${at(0, 0)}C${at(long * 0.25, -wide)} ${at(long * 0.72, -wide * 0.95)} ${at(long, 0)}C${at(long * 0.72, wide * 0.95)} ${at(long * 0.25, wide)} ${at(0, 0)}Z`;
}
