// The painted sky of the `sounding` figure: a heap of cloud at its true
// height in a late-afternoon sky, the ground that heats it, the warm lid, and
// the bubbles of air on their way up. No numbers are worked out here.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { NIGHT, lobes, wind, type Pt } from './look';

export interface Sky {
  w: number;
  h: number;
  ground: number;
  /** Where the cloud's middle stands. */
  cx: number;
}

/** The bands of the sky, darkest overhead, with the light low on the right. */
export function backdrop(c: Ctx, s: Sky): void {
  c.fillStyle = ramp(c, 0, 0, 0, s.ground, [[0, '#28215a'], [0.34, '#4a3478'], [0.62, '#85508a'], [0.84, '#b56580'], [1, '#d5806f']]);
  c.fillRect(0, 0, s.w, s.ground);
  // Broad strokes of paint, a shade off the sky behind them.
  const tints = ['#6d4b95', '#51397f', '#a4608f', '#8a4f86', '#cf7d84', '#e59a83'];
  tints.forEach((color, i) => {
    const y = s.ground * (0.14 + i * 0.145);
    const [up, low] = [wander(20 + i, 150), wander(50 + i, 120)];
    const top: Pt[] = Array.from({ length: 21 }, (_, k) => [k * 20, y + up(k * 20) * 11]);
    const bottom: Pt[] = Array.from({ length: 21 }, (_, k) => [400 - k * 20, y + 21 + low(400 - k * 20) * 11]);
    sweep(c, top);
    sweep(c, bottom, true);
    c.closePath();
    c.fillStyle = ramp(c, 0, 0, s.w, 0, [[0, fade(color, 0.12)], [0.5, fade(color, 0.3)], [1, fade(color, 0.42)]]);
    c.fill();
  });
  // The chart's side is kept darker and plainer, so its curves read.
  c.fillStyle = ramp(c, 0, 0, 235, 0, [[0, fade('#2c2158', 0.62)], [0.75, fade('#2c2158', 0.42)], [1, fade('#2c2158', 0)]]);
  c.fillRect(0, 0, 235, s.ground);
}

/** The Sun, higher and stronger the warmer the ground (`heat` 0 to 1), and the light it throws along the horizon. */
export function sunlight(c: Ctx, s: Sky, heat: number): void {
  const y = s.ground - 4 - heat * 62;
  glow(c, 388, y, 120, '#ffb27c', 0.35 + 0.4 * heat);
  c.fillStyle = mix('#ffb98a', '#fff0c4', heat);
  c.beginPath();
  c.arc(386, y, 10, 0, 7);
  c.fill();
}

/** Wheat country: flat, because heights are measured from it, and glowing where the Sun has warmed it. */
export function field(c: Ctx, s: Sky, heat: number): void {
  const far = wander(9, 70);
  c.fillStyle = '#5c3b69';
  c.beginPath();
  c.moveTo(0, s.ground + 1);
  for (let x = 0; x <= s.w; x += 6) c.lineTo(x, s.ground - 2.5 - far(x) * 2.5);
  c.lineTo(s.w, s.ground + 1);
  c.fill();
  c.fillStyle = ramp(c, 0, s.ground, 0, s.h, [[0, '#4b3158'], [1, '#2b1f3f']]);
  c.fillRect(0, s.ground, s.w, s.h - s.ground);
  // The warm field under the cloud, its rows running off to a point.
  c.save();
  c.beginPath();
  c.moveTo(s.cx - 62, s.ground);
  c.lineTo(s.cx + 62, s.ground);
  c.lineTo(s.cx + 96, s.h);
  c.lineTo(s.cx - 96, s.h);
  c.clip();
  c.fillStyle = ramp(c, 0, s.ground, 0, s.h, [[0, mix('#8a5a5c', '#f6a25e', heat)], [1, mix('#4b3350', '#a35b4d', heat)]]);
  c.fillRect(0, s.ground, s.w, s.h - s.ground);
  c.strokeStyle = fade('#3a2547', 0.35);
  c.lineWidth = 1.4;
  for (let i = -8; i <= 8; i++) {
    c.beginPath();
    c.moveTo(s.cx + i * 7.5, s.ground);
    c.lineTo(s.cx + i * 12.5, s.h);
    c.stroke();
  }
  c.restore();
  glow(c, s.cx, s.ground, 85, NIGHT.parcel, 0.12 + 0.45 * heat, 0.22);
}

/** The lid: a layer of warmer air, as thick a stroke as it is strong. */
export function lid(c: Ctx, y: number, deltaC: number, x0: number, x1: number): void {
  if (!deltaC) return;
  const t = 3 + deltaC * 1.9;
  c.fillStyle = ramp(c, 0, y - t * 1.7, 0, y + t * 0.7, [[0, fade('#f1c9e4', 0)], [0.55, fade('#f1c9e4', 0.18 + deltaC * 0.07)], [0.86, fade('#f1c9e4', 0.24 + deltaC * 0.09)], [1, fade('#f1c9e4', 0)]]);
  c.fillRect(x0, y - t * 1.7, x1 - x0, t * 2.4);
}

export interface Heap {
  base: number;
  top: number;
  /** How far the top has spread into an anvil of ice, 0 to 1. */
  ice: number;
  /** Where water in the cloud starts to be ice, as a height in the drawing. */
  frost: number;
}

/** The cloud on a clear sheet of its own (its shading paints only over what is there). */
export function cloud(c: Ctx, s: Sky, k: Heap): void {
  const depth = k.base - k.top;
  const half = 27 + Math.min(33, depth * 0.17);
  c.save();
  c.beginPath();
  c.rect(0, 0, s.w, k.base);
  c.clip();
  const all = lobes(s.cx, k.base, depth, half, 6);
  // The whole mass in its shade first, then each bulge over it: a crisp lit
  // edge on the upper right, melting into the mass at the lower left.
  c.fillStyle = ramp(c, s.cx - half, 0, s.cx + half, 0, [[0, '#7a66a8'], [1, '#b487ad']]);
  for (const [x, y, r] of all) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  for (const [x, y, r] of all) {
    const side = Math.max(0, Math.min(1, 0.44 + (x - s.cx) / (half * 1.45)));
    const [lit, mid] = [mixed('#c3a3d4', '#fff3df', side * 1.45), mixed('#9c80bb', '#f7b9a8', side * 1.3)];
    c.fillStyle = ramp(c, x + r * 0.62, y - r * 0.78, x - r * 0.5, y + r * 0.7, [[0, lit], [0.28, lit], [0.52, mid], [1, fade('#8f78b2', 0)]]);
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  c.globalCompositeOperation = 'source-atop';
  // Shade gathers toward the base, deeper under a tall cloud.
  const reach = Math.min(80, 8 + depth * 0.55);
  c.fillStyle = ramp(c, 0, k.base - reach, 0, k.base, [[0, fade('#5a478a', 0)], [1, fade('#4b3b78', 0.42 + Math.min(0.36, depth / 420))]]);
  c.fillRect(0, k.base - reach, s.w, reach);
  // The frozen part loses its hard edges and its warmth.
  if (k.frost > k.top) {
    c.fillStyle = ramp(c, 0, k.top, 0, k.frost + 16, [[0, fade('#dcebff', 0.55)], [0.7, fade('#cfe2ff', 0.3)], [1, fade('#cfe2ff', 0)]]);
    c.fillRect(0, k.top - 12, s.w, k.frost + 28 - k.top);
  }
  c.globalCompositeOperation = 'source-over';
  c.restore();
  if (k.ice > 0) anvil(c, s, k);
}

function anvil(c: Ctx, s: Sky, k: Heap): void {
  const [left, right] = [s.cx - 40 - 30 * k.ice, s.cx + 60 + 110 * k.ice];
  const y = k.top;
  const deep = 16 + 16 * k.ice;
  const body: Pt[] = [[left, y + 7], [left + 22, y + 1], [s.cx - 14, y - 4], [s.cx + 18, y - 3], [right - 40, y - 1], [right, y + 2], [right - 24, y + 9], [s.cx + 84, y + deep * 0.62], [s.cx + 46, y + deep], [s.cx + 34, y + deep + 14], [s.cx - 32, y + deep + 14], [s.cx - 40, y + deep * 0.8], [left + 12, y + 13], [left, y + 7]];
  sweep(c, body);
  c.closePath();
  c.fillStyle = ramp(c, 0, y - 5, 0, y + deep + 14, [[0, '#fbf6f4'], [0.3, '#dfe6fa'], [0.62, '#aeb0dd'], [1, fade('#9a8dc4', 0)]]);
  c.fill();
  // Fibers of falling ice, drawn out downwind.
  const rng = makeRng(31);
  for (let i = 0; i < 34; i++) {
    const x = left + 16 + rng() * (right - left - 30);
    const y0 = y + 2 + rng() * 5;
    const long = 16 + rng() * 34;
    c.strokeStyle = fade(rng() < 0.6 ? '#ffffff' : '#8f9fd6', 0.3 + rng() * 0.3);
    c.lineWidth = 0.7 + rng() * 1.3;
    c.beginPath();
    c.moveTo(x, y0);
    c.quadraticCurveTo(x + long * 0.5, y0 + 1, x + long, y0 + 3 + rng() * 5);
    c.stroke();
  }
}

/** Rain from a cloud that has made ice, slanting off the wind; `run` moves it down. */
export function rain(c: Ctx, s: Sky, base: number, amount: number, run: number): void {
  if (amount <= 0) return;
  const deep = s.ground - base;
  shape(c, [[s.cx - 40, base - 1], [s.cx + 40, base - 1], [s.cx + 24, s.ground], [s.cx - 44, s.ground]],
    ramp(c, 0, base, 0, s.ground, [[0, fade('#5f6fae', 0.5 * amount)], [1, fade('#5f6fae', 0.18 * amount)]]));
  c.strokeStyle = fade(NIGHT.rain, 0.75 * amount);
  c.lineWidth = 1.1;
  const rng = makeRng(12);
  for (let i = 0; i < 54; i++) {
    const x = s.cx - 38 + rng() * 74;
    const k = (rng() + run * (0.9 + 0.3 * rng())) % 1;
    const y = base + k * (deep - 7);
    c.beginPath();
    c.moveTo(x - k * 10, y);
    c.lineTo(x - k * 10 - 1.6, y + 7);
    c.stroke();
  }
}

/** Warm air on its way up: strokes that climb from the field to where the air stops. `veiled` paints the ones inside the cloud, to be laid faintly over it; without it, those below its base. */
export function updraft(c: Ctx, s: Sky, top: number, base: number | null, heat: number, run: number, veiled = false): void {
  const climb = s.ground - top;
  for (let i = 0; i < 6; i++) {
    const lane = [-0.62, 0.55, -0.1, 0.9, -0.95, 0.25][i];
    const k = (i / 6 + run * 0.32) % 1;
    const long = Math.min(34, 12 + climb * 0.16);
    const x0 = s.cx + lane * 28;
    const pts: Pt[] = Array.from({ length: 9 }, (_, j) => {
      const up = Math.max(0, k * (climb + 6) - long * (1 - j / 8));
      const y = s.ground - 3 - up;
      return [x0 + Math.sin(up / 15 + i * 2) * 3.2, y];
    });
    if (k * climb < 12) continue;
    if (veiled !== (base !== null && pts[8][1] < base)) continue;
    const shown = (veiled ? 0.5 : 1) * Math.min(1, (1 - k) * 7, k * 6);
    const path = new Path2D(wind(pts, 4 + heat * 2, 2.6));
    if (!veiled) {
      c.strokeStyle = fade('#4a2a58', 0.55 * shown);
      c.lineWidth = 2;
      c.stroke(path);
    }
    c.fillStyle = fade(NIGHT.parcel, shown);
    c.fill(path);
  }
}

/** The one bubble the chart follows: clear below the base, a puff above it, ice near the top of a storm. */
export function bubble(c: Ctx, x: number, y: number, kind: 'air' | 'cloud' | 'ice', r: number): void {
  glow(c, x, y, r * 2.6, kind === 'ice' ? NIGHT.ice : NIGHT.parcel, 0.55);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = kind === 'air' ? fade(NIGHT.parcel, 0.3) : kind === 'cloud' ? '#fff3e2' : '#dcebff';
  c.fill();
  c.lineWidth = 2.2;
  c.strokeStyle = NIGHT.parcel;
  c.stroke();
}

/** `mix` as #rrggbb, for a color that is mixed again. */
function mixed(a: string, b: string, t: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, '0')).join('')}`;
}
