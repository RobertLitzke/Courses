// Paint for a scene on a canvas: colors mixed from a course's own palette,
// skies with a low light in them, ridges behind ridges, glows, soft puffs and
// a film of grain over everything. No colors of its own: a course passes them.

import { makeRng } from 'didactics/rng';
import type { Ctx } from './stage';

export type Rgb = readonly [number, number, number];

const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** A color `t` of the way from `a` to `b` (both #rrggbb), see-through by `alpha`. */
export function mix(a: string, b: string, t: number, alpha = 1): string {
  const [p, q] = [rgb(a), rgb(b)];
  const v = p.map((x, i) => Math.round(x + (q[i] - x) * Math.max(0, Math.min(1, t))));
  return `rgba(${v.join(',')},${alpha})`;
}

/** A color (#rrggbb) see-through by `alpha`. */
export const fade = (hex: string, alpha: number): string => mix(hex, hex, 0, alpha);

/** Stops along a ramp, each `[at, color]`. */
export type Stops = readonly (readonly [number, string])[];

/** A gradient straight down (or from any point to any other). */
export function ramp(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stops): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(Math.max(0, Math.min(1, at)), color);
  return g;
}

/** A soft round light (or shadow). */
export function glow(c: Ctx, x: number, y: number, r: number, color: string, alpha = 1, squash = 1): void {
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [at, a] of [[0, 1], [0.25, 0.62], [0.5, 0.28], [0.75, 0.08], [1, 0]]) g.addColorStop(at, fade(color, alpha * a));
  c.fillStyle = g;
  c.fillRect(-r, -r, 2 * r, 2 * r);
  c.restore();
}

/** A filled shape through points. */
export function shape(c: Ctx, pts: readonly (readonly [number, number])[], fill: string | CanvasGradient): void {
  trace(c, pts);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

/** Start a path through points. */
export function trace(c: Ctx, pts: readonly (readonly [number, number])[]): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
}

/** Start (or, with `join`, go on with) a path that runs smoothly past points, rounding every corner. */
export function sweep(c: Ctx, pts: readonly (readonly [number, number])[], join = false): void {
  if (join) c.lineTo(...(pts[0] as [number, number]));
  else {
    c.beginPath();
    c.moveTo(...(pts[0] as [number, number]));
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    c.quadraticCurveTo(x, y, (x + pts[i + 1][0]) / 2, (y + pts[i + 1][1]) / 2);
  }
  c.lineTo(...(pts[pts.length - 1] as [number, number]));
}

/** Smooth random rises and falls along x, about -1 to 1: a skyline, a wavering bed, an uneven floor. */
export function wander(seed: number, step = 30, rough = 0.5): (x: number) => number {
  const rng = makeRng(seed);
  const table = Array.from({ length: 256 }, () => rng() * 2 - 1);
  const at = (x: number) => {
    const i = Math.floor(x);
    const k = x - i;
    const a = table[((i % 256) + 256) % 256];
    const b = table[(((i + 1) % 256) + 256) % 256];
    return a + (b - a) * k * k * (3 - 2 * k);
  };
  return (x) => (at(x / step) + rough * at((x / step) * 2.7 + 19) + rough * rough * at((x / step) * 7.1 + 47)) / (1 + rough + rough * rough);
}

/** Ground from a height line down to `bottom`. */
export function land(c: Ctx, x0: number, x1: number, top: (x: number) => number, bottom: number, fill: string | CanvasGradient, step = 2): void {
  const pts: [number, number][] = [[x0, bottom]];
  for (let x = x0; x < x1 + step; x += step) pts.push([Math.min(x, x1), top(Math.min(x, x1))]);
  pts.push([x1, bottom]);
  shape(c, pts, fill);
}

/** Small stars, thinning toward the horizon. */
export function stars(c: Ctx, w: number, h: number, n: number, color: string, seed = 5): void {
  const rng = makeRng(seed);
  for (let i = 0; i < n; i++) {
    const y = h * rng() ** 1.6;
    c.fillStyle = fade(color, (0.25 + 0.6 * rng()) * (1 - y / h));
    c.beginPath();
    c.arc(rng() * w, y, 0.4 + 0.6 * rng() ** 3, 0, 7);
    c.fill();
  }
}

/**
 * Quiet a finished background: a thin wash of one color that draws its lights
 * and darks together, so the part of the picture the reader works with stands
 * clear of it. Lay it inside the background's `still`, before the subject.
 * `rise` is how far down it comes in from nothing, so no edge shows in a sky.
 */
export function quiet(c: Ctx, x: number, y: number, w: number, h: number, color: string, amount = 0.22, rise = 0): void {
  c.fillStyle = rise ? ramp(c, 0, y, 0, y + rise, [[0, fade(color, 0)], [1, fade(color, amount)]]) : fade(color, amount);
  c.fillRect(x, y, w, h);
}

let tile: HTMLCanvasElement | null = null;

/** A film of grain over the scene, as ink takes to paper: paint it last. */
export function grain(c: Ctx, w: number, h: number, strength = 1): void {
  if (!tile) {
    tile = document.createElement('canvas');
    tile.width = tile.height = 160;
    const tc = tile.getContext('2d');
    if (!tc) return;
    const im = tc.createImageData(160, 160);
    const rng = makeRng(77);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = rng() + rng() - 1;
      const s = v > 0 ? 255 : 0;
      im.data[i] = s;
      im.data[i + 1] = s * 0.95;
      im.data[i + 2] = s * 0.85;
      im.data[i + 3] = Math.abs(v) ** 1.5 * (v > 0 ? 34 : 62);
    }
    tc.putImageData(im, 0, 0);
  }
  const k = c.getTransform().a || 1;
  const p = c.createPattern(tile, 'repeat');
  if (!p) return;
  c.save();
  // One grain to a device pixel, lighter where those are coarse.
  c.globalAlpha = strength * Math.min(1, k / 1.7);
  p.setTransform(new DOMMatrix().scale(1 / k));
  c.fillStyle = p;
  c.fillRect(0, 0, w, h);
  c.restore();
}
