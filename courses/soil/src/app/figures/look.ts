// Dirt's look: a cut face of garden soil, seen close.
//
// - Light ground (paper): the pale green of a seed packet. Charts, bars, anything compared.
// - Dark ground (dusk): deep humus brown. Soil in section, roots, water moving.
// - Material: torn layers. A body of soil is a torn-edged shape (`torn`) with a
//   darker one under it and grains pressed into its face (`grit`). Straight
//   axes and ticks stay straight; only soil, compost and water have torn edges.
// - Lines: soil has no outline, its shadow does the work. Rules 1, data 2.5, roots 1 to 4.
// - Water is blue, lies in films along the edges of grains and shines where it
//   is loose. Air is the pale light in the gaps. Sand gold, silt olive, clay
//   terracotta, organic matter near black, growing things green, roots cream.
//   Those are COL's meanings: never use one of these colors as decoration.
// - A marquee: the face fills the picture, light comes in from above, and the
//   reader treats the soil and watches rain and roots answer. Three numbers at most, below it.
// - Avoid: cream pages, black outlines, speckle behind words, and brown words
//   on brown. Grit goes in soil only, never on the ground of a chart.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../../models/diagram-art/src/look';
import { wander } from '../../../../../models/diagram-art/src/paint';
import { COL } from './kit';

export const LOOK = look({
  paper: ['#eff2dc', '#dae2ba'],
  dusk: ['#40301f', '#1e150d'],
  ink: COL.ink,
  soft: '#575138',
  cream: '#f8f0d8',
  pale: '#d6cba8',
  grain: 0.45,
});

export type Pt = readonly [number, number];

/** Blues that read on the light ground: water in a drawing, and words about it. */
export const WATER = { held: '#9fc0d2', loose: COL.water, word: '#245f8c', shine: '#cdeaf7' } as const;

const tears = new Map<number, (x: number) => number>();

/** A closed outline through `pts`, its corners rounded by `round` (0 to 1) and its edge torn by up to `rough` units. The same seed tears it the same way. */
export function torn(pts: readonly Pt[], seed: number, rough: number, round = 0): Pt[] {
  const n = pts.length;
  const out: Pt[] = [];
  const tear = tears.get(seed) ?? wander(seed, 6);
  tears.set(seed, tear);
  let along = 0;
  const put = (x: number, y: number, nx: number, ny: number, d: number) => {
    along += d;
    const k = tear(along) * rough;
    out.push([x + nx * k, y + ny * k]);
  };
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
    const cut = round / 2;
    const steps = Math.max(1, Math.round((len * (1 - 2 * cut)) / 5));
    for (let j = 0; j < steps; j++) {
      const t = cut + (1 - 2 * cut) * (j / steps);
      put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, nx, ny, len / steps);
    }
    if (!cut) continue;
    // Round the corner at b, from a little before it to a little after.
    const p = [b[0] - (b[0] - a[0]) * cut, b[1] - (b[1] - a[1]) * cut];
    const q = [b[0] + (c[0] - b[0]) * cut, b[1] + (c[1] - b[1]) * cut];
    for (let j = 0; j < 4; j++) {
      const t = j / 4;
      const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      put(u * p[0] + v * b[0] + w * q[0], u * p[1] + v * b[1] + w * q[1], nx, ny, 4);
    }
  }
  return out;
}

/** An outline as an SVG path. */
export const pathOf = (pts: readonly Pt[]): string => `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;

/** One grain: an uneven stone of four to six sides, `r` across from its middle. */
export function grain(x: number, y: number, r: number, rng: () => number): Pt[] {
  const n = 4 + Math.floor(rng() * 3);
  const turn = rng() * 6.3;
  return Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * Math.PI * 2;
    const d = r * (0.75 + rng() * 0.4);
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85] as const;
  });
}

/** Grains pressed into a box of soil, for an SVG figure: sand as stones, silt as specks, clay as fine flecks, in the soil's own shares (percent). One path a color, so it stays light. */
export function grit(x: number, y: number, w: number, h: number, mix: { sand: number; silt: number; clay: number }, seed: number): SVGElement {
  const rng = makeRng(seed);
  const area = (w * h) / 100;
  const of = (share: number, density: number, r0: number, r1: number) => {
    let d = '';
    for (let i = 0; i < (area * share * density) / 100; i++) d += pathOf(grain(x + rng() * w, y + rng() * h, r0 + (r1 - r0) * rng() ** 2, rng));
    return d;
  };
  return svg('g', {},
    svg('path', { d: of(mix.clay, 7, 0.6, 1.1), fill: COL.clay }),
    svg('path', { d: of(mix.silt, 5, 0.8, 1.5), fill: '#a5ae7e' }),
    svg('path', { d: of(mix.sand, 2.6, 1.8, 4.6), fill: '#d9a94a' }));
}
