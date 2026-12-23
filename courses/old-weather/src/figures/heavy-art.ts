// The painting behind the heavy-water figure (shadow-stone.ts): damp air off
// the sea climbing a range at dusk, as in Clouds. The stream of air is as wide
// as the vapor still in it and pales from purple as the heavy water leaves; it
// rains out into heaps of cloud on the windward slope.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, sweep, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';

export const W = 400;
export const H = 344;
/** Sea level, and drawing units to a meter of height. */
export const GROUND = 226;
export const UP = 128 / 3500;
const FOOT = 74;
/** Where the crest stands. */
export const PEAK = 214;
const END = 372;

const rough = wander(21, 26, 0.6);
/** The height of the land, 0 to 1 of the range, at a place across the drawing. */
const rise = (x: number): number => {
  const k = x < PEAK ? (x - FOOT) / (PEAK - FOOT) : (END - x) / (END - PEAK);
  if (k <= 0) return 0;
  return Math.max(0, k ** 1.25 + 0.06 * rough(x) * Math.sin(Math.PI * k));
};
/** The line of the land for a range `m` meters high. */
export const land = (x: number, m: number): number => GROUND - rise(x) * m * UP - (x > FOOT - 14 ? Math.min(3, (x - FOOT + 14) / 6) : 0);
/** The middle of the stream of air: level off the sea, up over the crest, down the lee. */
export const air = (x: number, m: number): number => {
  const over = 0.25 * rise(x - 26) + 0.5 * rise(x) + 0.25 * rise(x + 26);
  return GROUND - 34 - over * m * UP - (over > 0.02 ? 8 * over : 0);
};

export interface Scene {
  height: number;
  /** Share of the vapor left, and how much of the heaviness, 0 to 1, at a place across the drawing. */
  left: (x: number) => number;
  heavy: (x: number) => number;
  /** Meters above the sea where it freezes. */
  frost: number;
  run: number;
}

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#241d4e'], [0.5, '#4b3a72'], [1, '#c17f86']]);
  c.fillRect(0, 0, W, H);
  stars(c, W, 80, 22, '#fff1da', 9);
  glow(c, 372, 206, 170, '#ffce9a', 0.5, 0.6);
}

function range(c: Ctx, m: number, frost: number) {
  const top = Array.from({ length: 121 }, (_, i) => [60 + i * 2.84, land(60 + i * 2.84, m)] as const);
  shape(c, [...top, [W, GROUND + 14], [58, GROUND + 14]], ramp(c, 80, 0, 380, 0, [[0, '#4a3f63'], [0.44, '#5b4a6c'], [0.52, '#94707c'], [1, '#c39a8c']]));
  c.save();
  c.beginPath();
  top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineTo(W, GROUND + 14); c.lineTo(58, GROUND + 14); c.closePath(); c.clip();
  // Spurs running down from the crest, and snow above the freezing level.
  const rng = makeRng(4);
  for (let i = 0; i < 16; i++) {
    const x = PEAK + (rng() - 0.5) * 210;
    const y = land(x, m);
    const out = x < PEAK ? -1 : 1;
    shape(c, [[x, y], [x + out * (14 + rng() * 20), y + 60], [x + out * 4, y + 60]], fade(out < 0 ? '#2f284d' : '#6e4f68', 0.3));
  }
  const line = GROUND - frost * UP;
  c.fillStyle = '#f4eefa';
  c.beginPath();
  c.moveTo(60, 0);
  for (let x = 60; x <= W; x += 4) c.lineTo(x, Math.min(line + 5 * rough(x * 2.3), land(x, m) + 15 + 5 * rough(x * 3)));
  c.lineTo(W, 0); c.closePath(); c.fill();
  c.restore();
}

/** Heaps of cloud between the cloud base and the crest, thicker the more has condensed. */
function clouds(c: Ctx, m: number) {
  const rng = makeRng(12);
  const puffs: [number, number, number][] = [];
  for (let i = 0; i < 90; i++) {
    const x = 92 + rng() * (PEAK - 70);
    const [a, b] = [rng(), rng()];
    const h = (GROUND - land(x, m)) / UP;
    const share = Math.min(1, Math.max(0, (h - 420) / 1100));
    if (share <= 0) continue;
    puffs.push([x, land(x, m) - 3 - a * 26 * share, (4 + 9 * b) * Math.sqrt(share)]);
  }
  puffs.sort((p, q) => p[1] - q[1]);
  for (const [x, y, r] of puffs) {
    c.fillStyle = '#8b78b4';
    c.beginPath(); c.arc(x, y + 1.5, r, 0, 7); c.fill();
  }
  for (const [x, y, r] of puffs) {
    const g = c.createRadialGradient(x + r * 0.45, y - r * 0.5, 0, x, y, r);
    g.addColorStop(0, '#fff4e6'); g.addColorStop(0.5, fade('#ecc9d0', 0.9)); g.addColorStop(1, fade('#a28fc4', 0));
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
}

export function paintRange(c: Ctx, s: Stage, o: Scene): void {
  const { height: m } = o;
  s.still(c, 'sky', sky);
  // The sea, which the vapor comes from.
  c.fillStyle = ramp(c, 0, GROUND, 0, GROUND + 14, [[0, '#6f92c4'], [1, '#2d3d74']]);
  c.fillRect(0, GROUND, 66, 14);
  s.still(c, 'range', (k) => { range(k, m, o.frost); clouds(k, m); }, { key: `${m}/${o.frost}` });
  // The stream of air.
  const xs = Array.from({ length: 51 }, (_, i) => -4 + i * 8.2);
  const wide = (x: number) => 2 + 22 * o.left(x);
  const tint = c.createLinearGradient(0, 0, W, 0);
  for (let i = 0; i <= 16; i++) tint.addColorStop(i / 16, mix('#d9ecff', '#9a5fe0', o.heavy((i / 16) * W), 0.88));
  sweep(c, xs.map((x) => [x, air(x, m) - wide(x) / 2] as const));
  sweep(c, xs.map((x) => [x, air(x, m) + wide(x) / 2] as const).reverse(), true);
  c.closePath();
  c.fillStyle = tint;
  c.fill();
  c.strokeStyle = fade('#ffffff', 0.5);
  c.lineWidth = 1;
  c.stroke();
  // Marks riding on it, one speed, big enough to follow.
  for (let i = 0; i < 4; i++) {
    const x = ((i * 106 + o.run) % 424) - 12;
    const y = air(x, m);
    const a = Math.atan2(air(x + 4, m) - air(x - 4, m), 8);
    c.save();
    c.translate(x, y); c.rotate(a);
    c.fillStyle = ramp(c, -34, 0, -6, 0, [[0, fade('#ffffff', 0)], [1, fade('#ffffff', 0.75)]]);
    c.beginPath(); c.moveTo(-34, 0); c.lineTo(-6, -3.6); c.lineTo(-6, 3.6); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.strokeStyle = '#3a2d62'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-7, -5); c.lineTo(3, -5); c.lineTo(9, 0); c.lineTo(3, 5); c.lineTo(-7, 5); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  // The dark board the scale is read on.
  c.fillStyle = '#231b48';
  c.fillRect(0, GROUND + 13, W, H);
}

/** Drops falling from (x, y), `n` of them over `w` units, as strokes of light. */
export function drops(c: Ctx, x: number, y: number, w: number, n: number, len: number, color: string): void {
  c.strokeStyle = color;
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const [px, py] = [x + (i * w) / n, y + (i % 3) * 5];
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - len * 0.25, py + len); c.stroke();
  }
}
