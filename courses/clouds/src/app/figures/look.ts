// The look of the Clouds course: gouache skies.
//
// - DAY, the light ground (pale high-altitude blue down to peach), is for
//   charts, maps, instruments and cross-sections with a scale on them.
// - DUSK, the dark one (indigo down to plum), is for whole skies and for
//   anything where light or glow is the point: storms, haloes, ice, night.
// - Material: opaque paint in broad soft bands. A cloud is three tones,
//   cream where the light falls, rose between, violet in the shade, its base
//   cut flat. The light comes from the upper right in every figure.
// - Moving air is one brush stroke that swells toward its head (`wind`).
//   Measured curves are plain even lines, 2.5 wide. Guides are 1 wide, dashed.
// - Colors mean what COL says: orange the rising air, violet the air around
//   it, teal the dew point, blue ice and rain, gold the Sun. On DUSK use their
//   lighter twins in NIGHT, over a thin dark edge.
// - A marquee is one tall sky, true to its height scale, with the chart
//   painted in the same air, so a level on the chart is a level in the sky.
// - Avoid outlines round clouds, more than one cloud shape doing the talking,
//   scenery above the horizon line, and words on a cloud's lit side.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../../models/diagram-art/src/look';
import { fade } from '../../../../../models/diagram-art/src/paint';

/** The inks as colors, for lines (LOOK.ink and the rest are words in them). */
export const INK = { ink: '#2a2547', soft: '#5b4f78', cream: '#fdf0dc', pale: '#ddcfea' } as const;

export const LOOK = look({ paper: ['#d6e3f8', '#fee3d8'], dusk: ['#2c2458', '#87527e'], ...INK, grain: 0.5 });

/** The palette's hues as they read on the dark ground. */
export const NIGHT = { parcel: '#ff9d66', env: '#d2b8fa', dew: '#62d3d6', ice: '#b4d8ff', rain: '#9cc0f2', sun: '#ffd28a' } as const;

/** A cloud's three tones, light to shade, and the darkest, along its base. */
export const TONES = { lit: '#fff6ea', mid: '#f3cfcd', shade: '#b39ccb', deep: '#6a5796' } as const;

export type Pt = readonly [number, number];
export type Lobe = readonly [x: number, y: number, r: number];

/**
 * The bulges of a heap cloud on a flat base at `base`, `depth` tall and
 * `half` wide either side of `cx`, back to front. They stay put as `depth`
 * grows, so a cloud on a slider swells instead of flickering.
 */
export function lobes(cx: number, base: number, depth: number, half: number, seed = 1): Lobe[] {
  const rng = makeRng(seed);
  const out: Lobe[] = [];
  const size = Math.max(0.45, Math.min(1, half / 40));
  for (let h = 0; h < 320; h += 9) {
    // Wander and widen a little on the way up: a tower is not a column.
    const [lean, bulge] = [(rng() - 0.5) * 0.3, 0.84 + rng() * 0.32];
    for (let i = 0; i < 4; i++) {
      const [a, b, c] = [rng(), rng(), rng()];
      if (h >= depth - 3) continue;
      const p = h / depth;
      const dome = p < 0.6 ? 1 - 0.2 * p : (1 - 0.2 * p) * Math.sqrt(Math.max(0, 1 - ((p - 0.6) / 0.46) ** 2));
      // A few big swellings among many small ones.
      const r = Math.min((9 + 17 * b ** 1.8) * size, depth - h);
      const reach = Math.max(0, half * dome * bulge - Math.max(r * 0.85, 12 * size));
      out.push([cx + half * lean * Math.min(1, depth / 90) + ((i + 0.2 + a * 0.6) / 2 - 1) * reach, base - h + (c - 0.5) * 8, r]);
    }
  }
  return out.sort((p, q) => p[1] - p[2] * 0.5 - (q[1] - q[2] * 0.5));
}

let made = 0;

/** A gradient to fill with: its element, to put in the drawing, and its `url(#…)`. `at` is x1, y1, x2, y2, as shares of the shape or, with `inUnits`, in the drawing's own units. */
export function blend(at: readonly [number, number, number, number], stops: readonly (readonly [number, string, number?])[], inUnits = false): { node: SVGElement; fill: string } {
  const id = `blend${++made}`;
  const [x1, y1, x2, y2] = at;
  return {
    fill: `url(#${id})`,
    node: svg('linearGradient', { id, x1, y1, x2, y2, gradientUnits: inUnits ? 'userSpaceOnUse' : 'objectBoundingBox' }, ...stops.map(([k, color, alpha]) => svg('stop', { offset: k, 'stop-color': color, 'stop-opacity': alpha ?? 1 }))),
  };
}

/** A heap for the light ground, cut flat at `base`: the mass in its shade, then each bulge with a crisp lit edge that melts into the mass. */
export function heap(cx: number, base: number, depth: number, half: number, seed = 1): SVGElement {
  const all = lobes(cx, base, depth, half, seed);
  // Three lights: the far side of the cloud, its middle, and the side toward the Sun.
  const lights = ([['#cfbfe2', '#a995cb'], ['#f8e3e2', '#d9b6cf'], [TONES.lit, TONES.mid]] as const).map(([lit, mid]) =>
    blend([0.82, 0.1, 0.24, 0.86], [[0, lit], [0.34, lit], [0.58, mid], [1, TONES.shade, 0]]));
  const id = `heap${++made}`;
  const round = ([x, y, r]: Lobe, fill?: string) => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), ...(fill ? { fill } : {}) });
  return svg('g', {},
    svg('clipPath', { id }, svg('rect', { x: cx - half * 3, y: base - depth - 40, width: half * 6, height: depth + 40 })),
    ...lights.map((l) => l.node),
    svg('g', { 'clip-path': `url(#${id})` },
      svg('g', { fill: '#a08cc4' }, ...all.map((l) => round(l))),
      ...all.map((l) => round(l, lights[l[0] < cx - half * 0.3 ? 0 : l[0] < cx + half * 0.12 ? 1 : 2].fill))));
}

/** The outline of a brush stroke along `pts`, thin where it starts and `wide` by its end, with a head there: moving air. */
export function wind(pts: readonly Pt[], wide = 5, head = 2.6): string {
  const n = pts.length;
  const side = (s: 1 | -1) => pts.slice(0, n - 1).map(([x, y], i) => {
    const [p, q] = [pts[Math.max(0, i - 1)], pts[i + 1]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const w = (0.18 + 0.82 * Math.sqrt(i / Math.max(1, n - 2))) * wide * 0.5 * s;
    return [x - ((q[1] - p[1]) / len) * w, y + ((q[0] - p[0]) / len) * w] as const;
  });
  const [a, b] = [pts[n - 2], pts[n - 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const h = wide * head * 0.5;
  const tip = [b[0] + ux * h * 1.5, b[1] + uy * h * 1.5] as const;
  const poly = [...side(1), [a[0] - uy * h, a[1] + ux * h] as const, tip, [a[0] + uy * h, a[1] - ux * h] as const, ...side(-1).reverse()];
  return `M${poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
}

/** A few broad, soft bands of paint across a light drawing, behind everything. */
export function bands(w: number, h: number, colors: readonly string[] = ['#ffffff', '#f6c9cf'], strength = 0.34): SVGElement {
  return svg('g', { 'aria-hidden': 'true' }, ...colors.map((color, i) => {
    const y = h * (0.2 + 0.34 * i);
    const t = h * 0.085;
    const d = `M0,${y} C${w * 0.3},${y - t * (i % 2 ? 1.2 : 0.2)} ${w * 0.6},${y + t * 0.6} ${w},${y - t * 0.4} V${y + t} C${w * 0.7},${y + t * 1.9} ${w * 0.35},${y + t * 0.7} 0,${y + t * 1.5} Z`;
    return svg('path', { d, fill: fade(color, strength * (i ? 0.55 : 1)) });
  }));
}
