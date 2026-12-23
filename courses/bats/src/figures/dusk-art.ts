// The painting behind Dusk at Green Lake (green-lake.ts): the lake from its
// shore as the light goes, with bats in three places, along the tops of the
// firs, low over the water, and high in the sky. Nothing else moves but the
// insects coming off the lake.

import { makeRng } from 'didactics/rng';
import { fade, glow, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { bat } from './approach-art';
import type { Flyer, Where } from './green-lake';
import { NIGHT } from './look';

export const W = 400;
export const H = 318;
/** The far shore, the foot of the scene, and the rows of the record under it. */
export const SHORE = 134;
export const FOOT = 212;
export const ROW = (i: number) => 236 + i * 16.5;
/** Where a minute after sunset stands on the record. */
export const TX = (m: number) => 178 + ((m + 10) / 80) * 210;

/** Where each kind flies: high sky, along the far tree tops, low over the near water; and how big it looks. */
const LANE: Record<Where, { y: readonly [number, number]; k: number; speed: number }> = {
  sky: { y: [44, 58], k: 0.62, speed: 0.36 },
  trees: { y: [88, 116], k: 0.5, speed: 0.3 },
  water: { y: [156, 194], k: 0.42, speed: 0.34 },
};

function lake(c: Ctx, light: number, snow: boolean) {
  const at = (day: string, night: string) => blend(night, day, light);
  c.fillStyle = ramp(c, 0, 0, 0, SHORE, [[0, at('#6d6aa8', '#120b2a')], [0.55, at('#d8929c', '#251848')], [1, at('#ffd7a3', '#3d2a60')]]);
  c.fillRect(0, 0, W, SHORE + 1);
  if (light > 0.02) glow(c, 292, SHORE, 170, '#ffc98a', 0.55 * light, 0.5);
  // The far bank, then firs in front of it.
  const bank = wander(6, 90, 0.4);
  c.fillStyle = at('#8a6590', '#1d1239');
  c.beginPath();
  c.moveTo(0, SHORE);
  for (let x = 0; x <= W; x += 4) c.lineTo(x, SHORE - 16 - bank(x) * 9);
  c.lineTo(W, SHORE);
  c.fill();
  const rng = makeRng(17);
  c.fillStyle = at('#33304f', '#0f0922');
  for (let x = -6; x < W + 8; x += 9 + rng() * 9) {
    const h = 20 + rng() * 21;
    const w = h * 0.23;
    c.beginPath();
    c.moveTo(x, SHORE - h);
    for (const s of [1, -1]) {
      for (let q = 1; q <= 5; q++) {
        const step = s === 1 ? q : 6 - q;
        const y = SHORE - h + (h * step) / 5.2;
        const out = (w * step) / 5;
        if (s === 1) { c.lineTo(x + out, y); c.lineTo(x + out * 0.55, y); } else { c.lineTo(x - out * 0.55, y); c.lineTo(x - out, y); }
      }
    }
    c.closePath();
    c.fill();
  }
  c.fillRect(0, SHORE - 5, W, 6);
  // The lake: the sky again, darker, broken into strokes.
  c.fillStyle = ramp(c, 0, SHORE, 0, FOOT, [[0, at('#c98a8f', '#2a1d4c')], [0.3, at('#7d6a9c', '#1c1338')], [1, at('#4a4a7c', '#120b2a')]]);
  c.fillRect(0, SHORE, W, FOOT - SHORE);
  for (let i = 0; i < 60; i++) {
    const u = rng();
    const y = SHORE + 3 + u * u * (FOOT - SHORE - 4);
    c.fillStyle = fade(i % 2 ? at('#ffdcb0', '#8d76bd') : at('#4f4a80', '#0c0720'), 0.14 + 0.16 * u);
    c.fillRect(rng() * W - 20, y, 14 + u * 46, 0.8 + u * 1.1);
  }
  if (snow) { c.fillStyle = fade('#dfe6ff', 0.1 + 0.2 * light); c.fillRect(0, SHORE - 2, W, 2.4); }
  c.fillStyle = ramp(c, 0, FOOT, 0, H, [[0, '#120a26'], [1, '#1c1238']]);
  c.fillRect(0, FOOT, W, H - FOOT);
  c.fillStyle = fade(NIGHT.call, 0.45);
  c.fillRect(0, FOOT, W, 1);
}

export interface Dusk {
  minute: number;
  month: number;
  light: number;
  /** 0 to 1. */
  hatch: number;
  clock: number;
  out: readonly (Flyer & { count: number })[];
  all: readonly Flyer[];
}

export function paintDusk(c: Ctx, s: Stage, d: Dusk): void {
  s.still(c, 'lake', (q) => lake(q, d.light, d.month === 3), { key: `${d.minute} ${d.month === 3}` });
  c.save();
  c.beginPath();
  c.rect(0, 0, W, FOOT);
  c.clip();
  // Midges and caddisflies over the water, each dancing on its own spot.
  const bugs = Math.round(46 * d.hatch);
  c.fillStyle = fade(NIGHT.moth, 0.9);
  for (let i = 0; i < bugs; i++) {
    c.beginPath();
    c.arc(((i * 97 + 13) % W) + 4 * Math.sin(d.clock * 1.6 + i), 146 + ((i * 53) % 60) + 3 * Math.cos(d.clock * 2.1 + i * 2), 1.5, 0, 7);
    c.fill();
  }
  for (const b of d.out) {
    const lane = LANE[b.where];
    for (let k = 0; k < b.count; k++) {
      const seed = b.name.length * 31 + k * 2.4;
      const swing = d.clock * lane.speed + seed;
      const across = Math.asin(0.97 * Math.sin(swing)) / Math.asin(0.97);
      const x = b.where === 'sky' ? 262 + 104 * across : W / 2 + (W / 2 - 26) * across;
      const y = lane.y[0] + ((seed * 7) % Math.max(1, lane.y[1] - lane.y[0])) + 3 * Math.sin(d.clock * 1.3 + seed);
      const size = lane.k * (b.name === 'Big brown' ? 1.12 : 1);
      c.save();
      c.translate(x, y);
      if (Math.cos(swing) < 0) c.scale(-1, 1);
      if (d.light < 0.5) glow(c, -8, 0, 20, '#cdb4ff', 0.16);
      bat(c, 0, 0, size, d.clock * 9 + seed, 0.4);
      c.restore();
    }
  }
  c.restore();
  // The record: a line for each kind, from when it first showed to now.
  d.all.forEach((b, i) => {
    const y = ROW(i) - 4;
    c.fillStyle = fade('#cdbfe8', 0.22);
    c.fillRect(TX(-10), y - 0.4, 210, 0.8);
    if (b.n[d.month] > 0 && d.minute >= b.from) {
      c.fillStyle = NIGHT.call;
      c.beginPath();
      c.roundRect(TX(b.from), y - 4, Math.max(4, TX(d.minute) - TX(b.from)), 8, 4);
      c.fill();
    }
  });
  c.fillStyle = fade('#ffcf9a', 0.8);
  c.fillRect(TX(0) - 0.6, FOOT + 6, 1.2, H - FOOT - 20);
  c.fillStyle = '#fff3da';
  c.fillRect(TX(d.minute) - 0.9, FOOT + 6, 1.8, H - FOOT - 20);
}
