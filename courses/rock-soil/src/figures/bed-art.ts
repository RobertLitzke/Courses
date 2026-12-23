// The painting behind the garden bed (till.ts): the ground cut open under a
// dim winter sky, as in Dirt. Loam over dense till, or gravel; the water that
// stands on the till; a raised bed; and plants whose roots pale where they
// drown. Depths are true to one scale, PX units to a centimeter.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { grain, torn, type Pt } from './look';

export const W = 400;
export const H = 336;
export const GROUND = 166;
export const PX = 1.3;
/** The bed's two sides. */
const [LEFT, RIGHT] = [36, 204];

export interface Scene {
  /** Depth of the till, cm, or null for gravel all the way. */
  till: number | null;
  /** Centimeters of water standing on it. */
  water: number;
  bed: number;
  /** Depth of the root zone from the top of the bed, and how much of it holds air. */
  zone: number;
  airy: number;
  rain: number;
  run: number;
}

/** Grains scattered over a box, `n` of them, lit a little on top. */
function press(c: Ctx, x: number, y: number, w: number, h: number, n: number, r0: number, r1: number, colors: readonly string[], seed: number) {
  const rng = makeRng(seed);
  for (let i = 0; i < n; i++) {
    const r = r0 + (r1 - r0) * rng() ** 2.4;
    const [px, py] = [x + rng() * w, y + r + rng() * Math.max(1, h - 2 * r)];
    const color = colors[Math.floor(rng() * colors.length)];
    const pts = grain(px, py, r, rng);
    shape(c, pts.map(([a, b]) => [a + 0.8, b + 1.6] as Pt), 'rgba(12,7,3,0.5)');
    shape(c, pts, r > 3 ? ramp(c, px, py - r, px, py + r, [[0, mix(color, '#fff0d0', 0.35)], [1, mix(color, '#1c1209', 0.3)]]) : color);
  }
}

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#2c2f22'], [1, '#6d7350']]);
  c.fillRect(0, 0, W, GROUND + 4);
  glow(c, 90, 30, 170, '#dfe3ae', 0.28);
}

function face(c: Ctx, till: number | null) {
  const loam = till ?? 0;
  if (till === null) {
    c.fillStyle = ramp(c, 0, GROUND, 0, H, [[0, '#4d3c28'], [1, '#2c2116']]);
    c.fillRect(0, GROUND, W, H);
    press(c, -4, GROUND + 14, W + 8, H - GROUND - 10, 640, 3, 9, ['#8d8069', '#6f665c', '#a4957a', '#7f6d50'], 5);
  } else {
    c.fillStyle = ramp(c, 0, GROUND + loam * PX, 0, H, [[0, '#5f5a4c'], [1, '#3b372e']]);
    c.fillRect(0, GROUND + loam * PX - 6, W, H);
    press(c, -4, GROUND + loam * PX + 2, W + 8, H - GROUND - loam * PX, 150, 1.5, 11, ['#8a8475', '#48433a', '#a59c88', '#6e675a'], 6);
    const slice = torn([[-6, GROUND - 1], [W + 6, GROUND - 1], [W + 6, GROUND + loam * PX], [-6, GROUND + loam * PX]], 4, 2.2);
    shape(c, slice.map(([x, y]) => [x, y + 3] as Pt), 'rgba(12,7,3,0.55)');
    shape(c, slice, ramp(c, 0, GROUND, 0, GROUND + loam * PX, [[0, '#6b4c2f'], [1, '#7c5c3a']]));
    press(c, 0, GROUND + 10, W, loam * PX - 14, Math.round(loam * 4.4), 0.8, 3.4, ['#a98549', '#4a3320', '#8d9068', '#b98f45'], 7);
  }
  // Topsoil, dark with humus.
  const top = torn([[-6, GROUND - 1], [W + 6, GROUND - 1], [W + 6, GROUND + 15], [-6, GROUND + 15]], 9, 2.4);
  shape(c, top, '#2f2013');
  press(c, 0, GROUND, W, 14, 90, 0.7, 2.2, ['#6b4a2c', '#8b6a3a', '#14100a'], 8);
}

function boards(c: Ctx, bed: number) {
  const y = GROUND - bed * PX;
  shape(c, torn([[LEFT, y + 2], [RIGHT, y + 2], [RIGHT, GROUND + 3], [LEFT, GROUND + 3]], 5, 1.6), '#4a3220');
  press(c, LEFT + 6, y + 6, RIGHT - LEFT - 12, bed * PX - 6, bed * 5, 0.8, 3, ['#1b120a', '#8a6536', '#6b4a2c', '#a98549'], 11);
  for (const x of [LEFT - 7, RIGHT - 1]) {
    c.fillStyle = ramp(c, x, 0, x + 8, 0, [[0, '#b98d5c'], [1, '#7b5836']]);
    c.fillRect(x, y - 3, 8, bed * PX + 10);
    c.strokeStyle = 'rgba(20,12,6,0.5)'; c.lineWidth = 1;
    for (let k = 15; k < bed; k += 15) { c.beginPath(); c.moveTo(x, y - 3 + k * PX); c.lineTo(x + 8, y - 3 + k * PX); c.stroke(); }
  }
}

function water(c: Ctx, till: number, deep: number, run: number) {
  const [y0, y1] = [GROUND + (till - deep) * PX, GROUND + till * PX];
  const wave: Pt[] = Array.from({ length: 41 }, (_, i) => [i * 10, y0 + Math.sin(i * 0.9 + run * 3) * 1.1]);
  shape(c, [...wave, [W, y1], [0, y1]], ramp(c, 0, y0, 0, y1, [[0, fade('#5fa7d6', 0.72)], [1, fade('#1f5a8a', 0.82)]]));
  c.strokeStyle = '#d6efff'; c.lineWidth = 1.6;
  c.beginPath(); wave.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}

/** Three plants and their roots: cream where there is air, dim and red where they drown. */
function plants(c: Ctx, o: Scene) {
  const top = GROUND - o.bed * PX;
  const wet = top + o.airy * PX;
  const rng = makeRng(3);
  const drowned = o.zone - o.airy > 2;
  c.lineCap = 'round';
  for (const x of [70, 120, 170]) {
    for (let i = 0; i < 7; i++) {
      const lean = (i - 3) * 7.5 + (rng() - 0.5) * 5;
      const long = o.zone * PX * (0.62 + 0.36 * rng());
      const path = Array.from({ length: 13 }, (_, k): Pt => [x + lean * (k / 12) ** 0.7 + Math.sin(k * 1.3 + i) * 1.6, top + 1 + (long * k) / 12]);
      for (let k = 1; k < 13; k++) {
        const under = path[k][1] > wet + 1;
        c.strokeStyle = under ? '#c9604c' : '#f3e6c4';
        c.lineWidth = 2.6 - k * 0.14;
        c.beginPath(); c.moveTo(...(path[k - 1] as [number, number])); c.lineTo(...(path[k] as [number, number])); c.stroke();
      }
    }
    // Leaves: they droop and yellow when the roots have no air.
    for (const [a, len] of [[-1.15, 27], [-0.62, 34], [-0.1, 36], [0.42, 34], [0.98, 28]] as const) {
      const droop = drowned ? 1.35 : 1;
      const [tx, ty] = [x + Math.sin(a * droop) * len, top - Math.cos(a * droop) * len * (drowned ? 0.72 : 1)];
      const [nx, ny] = [Math.cos(a) * 6, Math.sin(a) * 6];
      c.fillStyle = ramp(c, x, top, tx, ty, drowned ? [[0, '#6d7d37'], [1, '#c9b95a']] : [[0, '#4d7f33'], [1, '#a5d070']]);
      c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo((x + tx) / 2 - nx, (top + ty) / 2 - ny, tx, ty); c.quadraticCurveTo((x + tx) / 2 + nx, (top + ty) / 2 + ny, x, top); c.fill();
    }
  }
}

export function paintBed(c: Ctx, s: Stage, o: Scene): void {
  s.still(c, 'sky', sky, { box: [0, 0, W, GROUND + 4] });
  s.still(c, 'face', (k) => face(k, o.till), { key: `${o.till}`, box: [0, GROUND - 6, W, H - GROUND + 6] });
  if (o.bed) s.still(c, 'bed', (k) => boards(k, o.bed), { key: o.bed, box: [LEFT - 10, GROUND - 66, RIGHT - LEFT + 24, 80] });
  if (o.till !== null && o.water > 0) water(c, o.till, o.water, o.run);
  plants(c, o);
  // Rain: more streaks in a wetter month, all at one speed.
  const n = Math.round(o.rain / 7);
  c.strokeStyle = fade('#cfe6f6', 0.75); c.lineWidth = 1.5;
  for (let i = 0; i < n; i++) {
    const [x, k] = [8 + ((i * 0.7549) % 1) * 196, ((i * 0.618 + o.run * 2) % 1)];
    const y = 46 + k * (GROUND - o.bed * PX - 62);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2.5, y + 12); c.stroke();
  }
  // Shade behind the chart of the year.
  c.fillStyle = fade('#17110a', 0.62);
  c.fillRect(206, 0, W - 206, 112);
}
