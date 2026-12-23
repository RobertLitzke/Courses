// Glacier Bay seen from above its mouth (glacier.ts), looking up the bay: a
// long water between two shores, each stretch of shore under whatever has
// grown on it since the ice left, and the ice itself filling the rest. The far
// end is drawn as large as the eye needs, not in true perspective.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, sweep, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { LOOK, MIST } from './look';

export const BAY = { w: 400, h: 356, sky: 62, feet: 244, km: 106 };
const { w: W } = BAY;

/** Where a place `km` up the bay lies: the middle of the water, half its width, and how near it looks (1 at the mouth). */
export function place(km: number): { x: number; y: number; half: number; near: number } {
  const k = km / BAY.km;
  const near = 1 - 0.8 * k ** 0.8;
  return { x: 200 + 58 * Math.sin(k * 5) * (0.35 + 0.65 * near), y: BAY.sky + 12 + (BAY.feet - BAY.sky - 20) * (1 - k ** 0.82), half: 7 + 76 * near ** 1.5, near };
}

/** The stage of plant life on each shore: 0 bare till to 4 old forest, -1 under ice. */
export type StageOf = (km: number) => number;

const GROUND = ['#b9b09c', '#aeb07f', '#86a158', '#5f8a47', '#3c653a'] as const;
const STEPS = 84;

export function paintBay(c: Ctx, art: Stage, s: { key: string; ice: number; stage: StageOf }): void {
  art.still(c, 'bay', (g) => bay(g, s), { key: s.key });
}

function bay(c: Ctx, s: { ice: number; stage: StageOf }): void {
  c.fillStyle = ramp(c, 0, 0, 0, BAY.sky + 14, [[0, '#a9c0bd'], [0.6, '#d5dfcd'], [1, '#f3ecc9']]);
  c.fillRect(0, 0, W, BAY.sky + 20);
  glow(c, 262, BAY.sky - 4, 130, '#fff2c6', 0.8, 0.5);
  // The Fairweather Range, always white.
  for (const [seed, high, far, color] of [[5, 34, 0.5, '#8fa6a8'], [9, 22, 0.25, '#7c9695']] as const) {
    const w = wander(seed, 34, 0.55);
    const top = (x: number) => BAY.sky + 6 - (0.55 + 0.45 * w(x)) * high * (0.55 + 0.45 * Math.abs(Math.cos(x / 95 + seed)));
    land(c, 0, W, top, BAY.sky + 24, mix(color, MIST, far));
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    for (let x = 0; x <= W; x += 3) c.lineTo(x, top(x) + 3 + 5 * Math.abs(w(x * 2.6 + 40)));
    c.lineTo(W, 0);
    c.closePath();
    c.clip();
    land(c, 0, W, top, BAY.sky + 24, 'rgba(248,250,246,0.92)');
    c.restore();
  }
  // The water, all the way up.
  const far = place(BAY.km);
  c.fillStyle = ramp(c, 0, far.y, 0, BAY.feet, [[0, '#c4d9d6'], [0.5, '#86b0b8'], [1, '#4f8595']]);
  c.fillRect(0, far.y - 5, W, BAY.feet - far.y + 14);

  for (let i = STEPS; i >= 0; i--) {
    const km = (i / STEPS) * BAY.km;
    if (km > s.ice) icy(c, km, i);
    else shores(c, km, i, s.stage(Math.max(0.01, km)));
  }
  if (s.ice < BAY.km - 1) cliff(c, s.ice);
  // Light on the open water.
  const rng = makeRng(3);
  for (let i = 0; i < 70; i++) {
    const p = place(rng() ** 1.3 * Math.min(s.ice, BAY.km));
    if (s.ice < 3) break;
    c.fillStyle = fade('#eef5ea', 0.1 + 0.25 * rng());
    c.fillRect(p.x + (rng() - 0.5) * p.half * 1.5, p.y + rng() * 3, 3 + 12 * p.near * rng(), 0.7);
  }
  // Bergs near the front.
  if (s.ice > 4 && s.ice < BAY.km - 2) for (let i = 0; i < 9; i++) {
    const p = place(Math.max(0, s.ice - 2 - i * 1.6));
    const size = (2 + 3 * rng()) * (0.35 + p.near);
    const x = p.x + (rng() - 0.5) * p.half * 1.3;
    c.fillStyle = '#eef6f6';
    c.beginPath();
    c.moveTo(x - size, p.y + 4);
    c.lineTo(x - size * 0.4, p.y + 4 - size * 0.9);
    c.lineTo(x + size * 0.5, p.y + 4 - size * 0.5);
    c.lineTo(x + size, p.y + 4);
    c.fill();
  }
  const edge = wander(21, 90, 0.3);
  land(c, 0, W, (x) => BAY.feet + 1 + edge(x) * 3, BAY.h, ramp(c, 0, BAY.feet - 6, 0, BAY.h, [[0, LOOK.dusk[0]], [0.3, '#223029'], [1, LOOK.dusk[1]]]));
}

/** One stretch of both shores, with what grows on it. */
function shores(c: Ctx, km: number, i: number, stage: number): void {
  const p = place(km);
  const hill = wander(300 + Math.floor(i / 7), 46, 0.4);
  const air = (1 - p.near) * 0.62;
  const color = GROUND[Math.max(0, stage)];
  const rng = makeRng(1000 + i * 17);
  for (const side of [-1, 1]) {
    const bank = p.x + side * p.half;
    const out = (x: number) => Math.max(0, (x - bank) * side);
    const rise = (x: number) => Math.min(1, out(x) / (30 + 60 * p.near)) ** 0.8 * (9 + 27 * p.near) * (0.8 + 0.3 * hill(x));
    const top = (x: number) => p.y + 4 - rise(x);
    const [x0, x1] = side < 0 ? [0, Math.max(0, bank)] : [Math.min(W, bank), W];
    if (x1 - x0 < 1) continue;
    const high = p.y - 30 * p.near;
    land(c, x0, x1, top, p.y + 22 * p.near + 8, ramp(c, 0, high, 0, p.y + 16, [[0, mix(color, MIST, air)], [1, mix(color, MIST, Math.min(1, air + 0.2))]]));
    c.strokeStyle = fade('#2d3a2b', i % 7 ? 0.02 : 0.1 * p.near + 0.05);
    c.lineWidth = 5 * p.near + 0.6;
    c.beginPath();
    for (let x = x0; x <= x1; x += 3) c.lineTo(x, top(x) + 1);
    c.stroke();
    grow(c, rng, stage, x0, x1, top, p, air);
    // A pale strand at the water.
    c.fillStyle = mix('#d8d0ba', MIST, air);
    c.beginPath();
    c.ellipse(bank + side * 2 * p.near, p.y + 5 + 2 * p.near, 5 * p.near + 1, 1.7 * p.near + 0.4, 0, 0, 7);
    c.fill();
  }
}

function grow(c: Ctx, rng: () => number, stage: number, x0: number, x1: number, top: (x: number) => number, p: { y: number; near: number }, air: number): void {
  const n = Math.round(((x1 - x0) / (4 + 9 * p.near)) * [0.3, 0.6, 0.95, 1, 1.2][Math.max(0, stage)] + rng());
  const spots = Array.from({ length: n }, () => {
    const x = x0 + rng() * (x1 - x0);
    return [x, top(x) + rng() ** 1.4 * 12 * p.near + 1, rng()] as const;
  }).sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of spots) {
    const k = p.near * (0.75 + 0.5 * r) + 0.1;
    if (stage <= 0) {
      c.fillStyle = mix(r < 0.5 ? '#8f877a' : '#d3cbb8', MIST, air);
      c.beginPath();
      c.ellipse(x, y, 2.8 * k, 1.7 * k, 0, 0, 7);
    } else if (stage === 1) {
      // Fireweed and mats of Dryas.
      c.fillStyle = mix(r < 0.3 ? '#b55b8f' : r < 0.65 ? '#7f9048' : '#dfe0b9', MIST, air);
      c.beginPath();
      c.ellipse(x, y, (r < 0.3 ? 1.2 : 4.4) * k, (r < 0.3 ? 3 : 1.4) * k, 0, 0, 7);
    } else if (stage === 2 || (stage === 3 && r < 0.42)) {
      c.fillStyle = mix(r < 0.2 ? '#a6bd62' : '#728f3d', MIST, air);
      c.beginPath();
      c.ellipse(x, y - 2 * k, 5.6 * k, 3.9 * k, 0, 0, 7);
    } else {
      const h = (stage === 3 ? 12 : 21) * k;
      c.fillStyle = mix(stage === 3 ? '#3c6b38' : blend('#21432a', '#3b6440', r), MIST, air);
      c.beginPath();
      c.moveTo(x, y - h);
      c.lineTo(x + h * 0.21, y);
      c.lineTo(x - h * 0.21, y);
      c.closePath();
    }
    c.fill();
  }
}

/** One stretch still under the ice, from hill to hill. */
function icy(c: Ctx, km: number, i: number): void {
  const p = place(km);
  const swell = wander(700 + Math.floor(i / 5), 70, 0.5);
  const thick = 10 + 34 * p.near;
  const top = (x: number) => p.y - thick * (0.86 + 0.12 * swell(x));
  land(c, 0, W, top, p.y + 14, ramp(c, 0, p.y - thick, 0, p.y + 8, [[0, mix('#f4f8f5', MIST, 0.1)], [0.5, '#dfeaec'], [1, '#bcd3da']]));
  c.strokeStyle = 'rgba(112,150,166,0.4)';
  c.lineWidth = 0.5 + 0.7 * p.near;
  const rng = makeRng(80 + i);
  for (let k = 0; k < 3; k++) {
    const x = rng() * W;
    sweep(c, [[x, top(x) + 2], [x + 14 * p.near, top(x) + 4 * p.near + 2], [x + 40 * p.near, top(x) + 3 * p.near + 2]]);
    c.stroke();
  }
}

/** The face of the glacier where it meets the water: a blue wall, split by crevasses. */
function cliff(c: Ctx, km: number): void {
  const p = place(km);
  const high = 13 + 32 * p.near;
  const half = km < 3 ? W : p.half + 12 + 30 * p.near;
  const jag = wander(44, 9, 0.7);
  const split = wander(45, 5, 0.8);
  const step = Math.max(0.8, 2.2 * p.near);
  for (let x = Math.max(0, p.x - half); x < Math.min(W, p.x + half); x += step) {
    // It thins away at each side, where the ice rests on the land.
    const out = Math.abs(x - p.x) / half;
    const k = km < 3 ? 1 : Math.sqrt(Math.max(0, 1 - out ** 7));
    const top = p.y + 5 - high * k * (0.9 + 0.1 * jag(x));
    const tone = 0.5 + 0.5 * split(x * 3);
    c.fillStyle = ramp(c, 0, top, 0, p.y + 6, [[0, mix('#f6fbfa', '#cfe6ea', tone)], [0.35, mix('#c4e0e7', '#8fc0cf', tone)], [1, mix('#7db1c3', '#4b8ba3', tone)]]);
    c.fillRect(x, top, step + 0.4, p.y + 5 - top);
  }
}
