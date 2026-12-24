// The bokeh figure's scene, put together: which picture stands at which
// distance and how close a copy of it the zoom needs, the points of light, and
// what a finger on the picture is touching. The optics are core/bokeh.ts, the
// painting bokeh-bird.ts and bokeh-woods.ts, the lens bokeh-gl.ts.

import { LAYERS, blurAt, discLight, scaleAt, type Layer, type Lens } from '../../core/bokeh';
import { P950 } from '../../core/camera';
import { DROPS, birdParts } from './bokeh-bird';
import type { Card, Sheet, Spark } from './bokeh-gl';
import { blades, bushDew, bushes, card, dew, farPines, gaps, hills, pines, type Painter } from './bokeh-woods';

/** The frame's height over its width. */
export const TALL = P950.sensor.h / P950.sensor.w;
/** Where the bird grips the branch, meters from the lens's axis. */
const FEET = [-0.03, 0.036] as const;
/** The bird's eye, and the width of its head, as painted. */
export const EYE = [FEET[0] + 0.0232, FEET[1] - 0.0886] as const;
export const HEAD_MM = 30;

const GRASS = blades(5, 150, 0.2, 0.17, (x) => 0.1 - 0.075 * Math.max(0, (Math.abs(x + 0.02) - 0.04) / 0.16) ** 1.3 + 0.012 * Math.sin(x * 70));
const REEDS = blades(9, 64, 0.11, 0.095, (x) => 0.07 - 0.075 * Math.max(0, (Math.abs(x - 0.01) - 0.03) / 0.08) ** 1.2);

/** For each distance, its painters, a frame's work each, half widths of the pictures kept of it (widest first), and their pixels across. */
const PAINT: Record<Layer['id'], { draw: readonly Painter[] | (() => readonly Painter[]); half: readonly number[]; px: number }> = {
  sky: { draw: [hills], half: [270], px: 1100 },
  far: { draw: farPines, half: [10.4, 3.9, 1.55], px: 1240 },
  pines: { draw: pines, half: [5.9, 2.3, 0.95], px: 1240 },
  brush: { draw: [bushes], half: [1.55, 0.6], px: 1300 },
  bird: { draw: () => birdParts().map((part) => (c) => { c.translate(...FEET); c.scale(0.001, 0.001); part(c); }), half: [0.23], px: 1500 },
  grass: { draw: [GRASS.draw], half: [0.23], px: 1200 },
  reeds: { draw: [REEDS.draw], half: [0.125], px: 1000 },
};
const SPARKS: Record<Layer['id'], readonly Spark[]> = {
  sky: [],
  far: gaps(),
  pines: [],
  brush: dew(bushDew(), 1e-5, 3, 0.002),
  bird: dew(DROPS.map(([x, y]) => [FEET[0] + x / 1000, FEET[1] + y / 1000] as const), 1.6e-6, 5),
  grass: dew(GRASS.tips, 1.6e-7, 6, 0.0008),
  reeds: dew(REEDS.tips, 1.8e-6, 7, 0.0008),
};
const GAIN: Partial<Record<Layer['id'], number>> = { sky: 1.1 };

export interface Scene {
  /** Paint a frame's worth of the pictures this view needs and has not got; true if it had to. */
  ready: (l: Lens) => boolean;
  /** Paint a frame's worth more ahead of need; false when there are none left. */
  ahead: () => boolean;
  sheets: (l: Lens) => Sheet[];
  /** The nearest thing at a place in the picture, in frame widths from its middle. */
  touch: (l: Lens, x: number, y: number) => Layer;
}

export function makeScene(): Scene {
  const cards = new Map<string, Card>();
  /** Pictures with some of their parts still to paint. */
  const begun = new Map<string, ReturnType<typeof card>>();
  const make = (id: Layer['id'], i: number) => {
    const p = PAINT[id];
    const h = p.half[i];
    const key = `${id}${i}`;
    const at = begun.get(key) ?? card([-h, -h * TALL, h, h * TALL], p.px, typeof p.draw === 'function' ? p.draw() : p.draw);
    if (at.next()) begun.set(key, at);
    else { begun.delete(key); cards.set(key, at.card); }
  };
  /** Which picture of a layer the view calls for: the closest that still fills the frame and its blur. */
  const which = (l: Lens, layer: Layer): number | null => {
    const d = l.stand + layer.behind;
    if (d < 0.5) return null;
    const need = (0.5 + blurAt(l, d) * 0.5) / scaleAt(l, d);
    const { half } = PAINT[layer.id];
    for (let i = half.length - 1; i > 0; i--) if (half[i] >= need) return i;
    return 0;
  };
  return {
    ready(l) {
      for (const layer of LAYERS) {
        const i = which(l, layer);
        if (i !== null && !cards.has(`${layer.id}${i}`)) { make(layer.id, i); return true; }
      }
      return false;
    },
    ahead() {
      for (const { id } of LAYERS) for (let i = 0; i < PAINT[id].half.length; i++) if (!cards.has(`${id}${i}`)) { make(id, i); return true; }
      return false;
    },
    sheets: (l) => LAYERS.flatMap((layer) => {
      const i = which(l, layer);
      if (i === null) return [];
      const d = l.stand + layer.behind;
      return [{ card: cards.get(`${layer.id}${i}`) ?? null, sparks: SPARKS[layer.id], scale: scaleAt(l, d), blur: blurAt(l, d), light: (size: number) => discLight(l, d, size), gain: GAIN[layer.id] }];
    }),
    touch(l, x, y) {
      for (const layer of [...LAYERS].reverse()) {
        const i = which(l, layer);
        const k = i === null ? null : cards.get(`${layer.id}${i}`);
        if (!k) continue;
        const m = scaleAt(l, l.stand + layer.behind);
        const [u, v] = [(x / m - k.box[0]) / (k.box[2] - k.box[0]), (y / m - k.box[1]) / (k.box[3] - k.box[1])];
        const c = k.canvas.getContext('2d');
        if (!c || u < 0 || u > 1 || v < 0 || v > 1) continue;
        // A fingertip is wider than a twig: look a little round the point.
        const r = Math.max(1, Math.round((0.012 / m / (k.box[2] - k.box[0])) * k.canvas.width));
        const { data } = c.getImageData(Math.round(u * k.canvas.width) - r, Math.round(v * k.canvas.height) - r, 2 * r + 1, 2 * r + 1);
        let sum = 0;
        for (let j = 3; j < data.length; j += 4) sum += data[j];
        if (sum / (data.length / 4) > (layer.id === 'grass' || layer.id === 'reeds' ? 90 : 110)) return layer;
      }
      return LAYERS[0];
    },
  };
}
