// A hurricane seen from above, built of puffs: three bands winding in to a
// ring of storms with an eye. `order`, 0 to 1, takes it from loose heaps to a
// tight wheel. Drawn in SVG for an everyday figure, or painted on a canvas,
// where the wheel can turn while the light on it stays put.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { fade, ramp } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { TONES, blend } from './look';

/** The sea, everywhere in these figures: its light tone and its deep one. */
export const SEA = { lit: '#a9c5e6', mid: '#7fa3d0', deep: '#5c7fb4' } as const;

export interface Puff { x: number; y: number; r: number; /** 0 at the rim to 1 at the middle. */ in: number }

/** The puffs of a storm 1 across its half, rim first. Anticlockwise winds: the bands run in that way. */
export function puffs(order: number, seed = 4): Puff[] {
  const rng = makeRng(seed);
  const out: Puff[] = [];
  const eye = order > 0.6 ? 0.045 + 0.035 * order : 0;
  const wind = 1.1 + order * 0.9;
  for (let i = 0; i < 620; i++) {
    const [a, b, c, d] = [rng(), rng(), rng(), rng()];
    const r = 0.14 + 0.86 * a ** 0.85;
    if (d > 1.05 - 0.42 * r ** 1.6) continue;
    // Ragged bands close up as the storm gets going.
    const off = (b + c - 1) * (1.7 - 1.0 * order) * (0.55 + 0.75 * r);
    const at = (i % 3) * ((2 * Math.PI) / 3) - wind * Math.log(r / 0.14) + off;
    out.push({ x: r * Math.cos(at), y: -r * Math.sin(at), r: 0.03 + 0.055 * (1 - r) + 0.036 * c * c, in: 1 - r });
  }
  const core = Math.round(70 + 60 * order);
  for (let i = 0; i < core; i++) {
    const [a, b, c] = [rng(), rng(), rng()];
    const r = eye + 0.05 + (0.1 + 0.2 * order) * Math.sqrt(a);
    out.push({ x: r * Math.cos(b * 6.283), y: -r * Math.sin(b * 6.283), r: Math.min(0.05 + 0.04 * c, eye ? r - eye : 1), in: 1 - r });
  }
  return out.sort((p, q) => p.in - q.in);
}

/** The storm in SVG, `size` across its half, light from the upper right. */
export function wheel(cx: number, cy: number, size: number, order: number): SVGElement {
  const all = puffs(order);
  const lights = ([['#d9cbe8', '#ab98cb'], [TONES.lit, TONES.mid]] as const).map(([lit, mid]) => blend([0.85, 0.1, 0.15, 0.9], [[0, lit], [0.45, lit], [0.75, mid], [1, TONES.shade]]));
  const at = (p: Puff, dx = 0, dy = 0) => ({ cx: (cx + p.x * size + dx).toFixed(1), cy: (cy + p.y * size + dy).toFixed(1), r: (p.r * size).toFixed(1) });
  return svg('g', {}, ...lights.map((l) => l.node),
    svg('g', { fill: '#4a5f9a', opacity: 0.35 }, ...all.filter((p) => p.in < 0.8).map((p) => svg('circle', at(p, -3, 4)))),
    ...all.map((p) => svg('circle', { ...at(p), fill: lights[p.x - p.y < -0.12 ? 0 : 1].fill })));
}

/** The storm's puffs painted flat on a canvas of their own, `size` units to its half, `px` device pixels to a unit. */
export function sprite(list: readonly Puff[], size: number, px: number, only: (p: Puff) => boolean = () => true): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(size * 2.3 * px);
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.scale(px, px);
  c.translate(size * 1.15, size * 1.15);
  for (const p of list) {
    if (!only(p)) continue;
    const [x, y, r] = [p.x * size, p.y * size, p.r * size];
    const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
    for (const [k, color] of [[0, TONES.lit], [0.55, TONES.lit], [0.82, '#ecd3da'], [1, fade('#b79fcd', 0.55)]] as const) g.addColorStop(k, color);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  return canvas;
}

/** Lay a sprite down turned by `turn`, lit from the upper right, over its own shadow. `scratch` is a canvas to work on. */
export function lay(c: Ctx, art: HTMLCanvasElement, scratch: HTMLCanvasElement, x: number, y: number, size: number, turn: number, alpha = 1, shadow = 7): void {
  scratch.width = art.width;
  scratch.height = art.height;
  const s = scratch.getContext('2d');
  if (!s || !art.width) return;
  const n = art.width;
  s.translate(n / 2, n / 2);
  s.rotate(-turn);
  s.drawImage(art, -n / 2, -n / 2);
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'source-atop';
  s.fillStyle = ramp(s, n * 0.82, n * 0.14, n * 0.2, n * 0.84, [[0, fade('#fff3df', 0.55)], [0.42, fade('#f3c6cb', 0.12)], [0.7, fade('#8f78b8', 0.5)], [1, fade('#5b478f', 0.72)]]);
  s.fillRect(0, 0, n, n);
  const half = size * 1.15;
  c.save();
  if (shadow) {
    c.shadowColor = 'rgba(24,18,60,0.55)';
    const k = c.getTransform().a;
    c.shadowOffsetX = -shadow * k;
    c.shadowOffsetY = shadow * 1.2 * k;
    c.shadowBlur = 5 * k;
  }
  c.globalAlpha = alpha;
  c.drawImage(scratch, x - half, y - half, half * 2, half * 2);
  c.restore();
}
