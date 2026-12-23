// Washington seen from the south, from Seattle to the Columbia Basin
// (notrees.ts): cloud banked against the Cascades, rain as thick as the
// yearly total, and what grows on the ground under it. Heights are stretched.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { crest, hill, LOOK } from './look';

export const W = 400;
export const H = 354;
const FOOT = 190;
const KM = 260;

export const km2x = (km: number) => 34 + (km / KM) * 352;
const x2km = (x: number) => Math.max(0, Math.min(KM, ((x - 34) / 352) * KM));
/** Meters above the sea, as a height on the drawing. */
export const rise = (m: number) => FOOT - 8 - m * 0.078;

export interface Crossing {
  key: string;
  rain: (km: number) => number;
  height: (km: number) => number;
  /** 0 wet conifers, 1 pine and fir, 2 bunchgrass, 3 sagebrush. */
  zone: (km: number) => number;
}

const SOIL = ['#3d5a34', '#7d8a4c', '#cdb96f', '#bcb493'];

export function paintCrossing(c: Ctx, art: Stage, s: Crossing): void {
  art.still(c, 'sky', sky);
  art.still(c, 'land', (g) => ground(g, s), { key: s.key, box: [0, 24, W, H - 24] });
}

function sky(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, FOOT, [[0, '#a5c0c6'], [0.55, '#d9e3d0'], [1, '#f3e9c4']]);
  c.fillRect(0, 0, W, FOOT + 4);
  c.fillStyle = ramp(c, 150, 0, W, 0, [[0, 'rgba(250,236,190,0)'], [1, 'rgba(250,236,190,0.6)']]);
  c.fillRect(0, 0, W, FOOT);
  const far = (base: number, up: number, roll: number, seed: number) => { const w = crest(0, roll, 26, seed); return (x: number) => base - up * Math.exp(-(((x - 168) / 74) ** 2)) + w(x); };
  hill(c, W, far(150, 62, 11, 8), 110, '#7d9893', 0.5);
  hill(c, W, far(166, 62, 8, 44), 90, '#66867a', 0.36);
}

function ground(c: Ctx, s: Crossing): void {
  const rough = wander(26, 13, 0.6);
  const top = (x: number) => rise(s.height(x2km(x))) + rough(x) * (1 + s.height(x2km(x)) * 0.004);
  const rng = makeRng(90);
  // Rain falls as thick as the year's total; cloud hangs where it falls.
  c.lineCap = 'round';
  for (let i = 0; i < 620; i++) {
    const x = rng() * W;
    const cm = s.rain(x2km(x));
    const [y, len] = [56 + rng() * (top(x) - 62), 7 + rng() * 6];
    if (rng() * 330 > cm - 14) continue;
    c.strokeStyle = fade('#3f7390', 0.34);
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 2.6, y + len);
    c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const x = rng() * W;
    const cm = s.rain(x2km(x));
    if (rng() * 170 > cm - 34) continue;
    const r = 9 + Math.min(1, cm / 260) * 15 * (0.6 + rng() * 0.6);
    glow(c, x, 48 + rng() * 13 - r * 0.15, r * 1.7, rng() < 0.55 ? '#f4f5ea' : '#94aab0', 0.62, 0.5);
  }
  // The ground, colored by what it can grow, darker as it goes down.
  for (let x = 0; x < W; x += 2) {
    const z = s.zone(x2km(x));
    c.fillStyle = SOIL[z];
    c.fillRect(x, top(x), 2.4, FOOT + 24 - top(x));
  }
  c.fillStyle = ramp(c, 0, 100, 0, FOOT + 14, [[0, 'rgba(24,32,26,0)'], [0.55, 'rgba(24,32,26,0.12)'], [1, 'rgba(24,32,26,0.6)']]);
  land(c, 0, W, top, FOOT + 24, c.fillStyle);
  // Snow on the pass.
  c.fillStyle = 'rgba(246,248,242,0.75)';
  for (let x = 0; x < W; x += 2) if (s.height(x2km(x)) > 780) c.fillRect(x, top(x) + 1, 2.4, 3 + (s.height(x2km(x)) - 780) * 0.03 + rough(x * 3) * 2);
  // What grows: spruce and fir close set, pine with room, tufts, then sage.
  const plants: { x: number; y: number; z: number; k: number }[] = [];
  for (let row = 0; row < 4; row++) for (let x = rng() * 5; x < W; x += [5, 9.5, 5.5, 9][s.zone(x2km(x))] * (0.8 + rng() * 0.5)) plants.push({ x, y: top(x) + 1 + row * 9 + rng() * 5, z: s.zone(x2km(x)), k: (0.8 + rng() * 0.4) * (0.78 + row * 0.13) });
  plants.sort((p, q) => p.y - q.y);
  for (const { x, y, z, k } of plants) {
    if (y > FOOT) continue;
    if (z === 0) {
      const h = 23 * k;
      const tone = mix('#1d3f2a', '#4b7a4a', rng());
      for (const [a, b, w] of [[0.1, 0.55, 0.26], [0.35, 0.8, 0.19], [0.6, 1.04, 0.12]] as const) shape(c, [[x - h * w, y - h * a], [x, y - h * b], [x + h * w, y - h * a]], tone);
    } else if (z === 1) {
      const h = 21 * k;
      c.fillStyle = '#7a4d2c';
      c.fillRect(x - 0.9, y - h * 0.6, 1.8, h * 0.6);
      c.fillStyle = mix('#4a6e34', '#86a055', rng());
      c.beginPath();
      c.ellipse(x, y - h * 0.72, h * 0.19, h * 0.3, 0, 0, 7);
      c.fill();
    } else if (z === 2) {
      c.strokeStyle = mix('#a08a3c', '#ecdc9c', rng());
      c.lineWidth = 0.9;
      c.beginPath();
      for (const d of [-3, -1.2, 1.2, 3]) { c.moveTo(x, y); c.quadraticCurveTo(x + d * 0.3, y - 4 * k, x + d, y - 6.4 * k); }
      c.stroke();
    } else {
      c.fillStyle = mix('#7e8a72', '#a9b397', rng());
      c.beginPath();
      c.ellipse(x - 1.6 * k, y - 2.2 * k, 2.9 * k, 2.2 * k, 0, 0, 7);
      c.ellipse(x + 1.7 * k, y - 2.7 * k, 2.7 * k, 2.5 * k, 0, 0, 7);
      c.fill();
    }
  }
  const w = wander(3, 90, 0.4);
  land(c, 0, W, (x) => FOOT + w(x) * 1.6, H, ramp(c, 0, FOOT, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]));
}
