// The cut bed of the rain marquee: 30 cm of soil under a shower, and a lens on
// its pores. Grains are drawn at two scales: pressed into the bed's face, and
// some thirty times larger in the lens, where the room between them is the
// point. Sand's gaps are wide, a loam's gather between crumbs, and clay's are
// films between plates.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, sweep, trace, wander } from '../../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../../models/diagram-art/src/stage';
import type { Mix } from '../../core/soil';
import { grain, torn, WATER, type Pt } from './look';

export const BED_W = 400;
export const BED_H = 330;
export const TOP = 96;
/** 30 cm of soil. */
export const DEEP = 180;
export const LENS = { x: 322, y: 200, r: 58 };

export interface Shower {
  soil: number;
  mix: Mix;
  body: string;
  /** mm an hour. */
  rate: number;
  /** How far the wet front has got, in units of the drawing. */
  front: number;
  pooled: number;
  ksat: number;
}

interface Chip { pts: Pt[]; fill: string }
const faces = new Map<number, Chip[]>();

/** Grains and crumbs of the bed's face, in the soil's own shares. */
function face(s: Shower): Chip[] {
  const kept = faces.get(s.soil);
  if (kept) return kept;
  const rng = makeRng(50 + s.soil);
  const spot = (): Pt => [rng() * BED_W, TOP + 5 + rng() * (DEEP + 46)];
  const out: Chip[] = [];
  // Torn clods under everything: big and flat in clay, small and round in loam.
  const [n, rx, ry] = [[0, 0, 0], [150, 13, 9], [70, 30, 12]][s.soil];
  for (let i = 0; i < n; i++) {
    const [x, y] = spot();
    const pts = Array.from({ length: 7 }, (_, k): Pt => [x + Math.cos((k / 7) * 6.283) * rx * (0.8 + rng() * 0.5), y + Math.sin((k / 7) * 6.283) * ry * (0.8 + rng() * 0.5)]);
    out.push({ pts: torn(pts, 300 + i, 1.4, 0.4), fill: mix(s.body, rng() < 0.5 ? '#1b110a' : '#f3d9a8', 0.08 + rng() * 0.12) });
  }
  const put = (count: number, r0: number, r1: number, fill: () => string) => { for (let i = 0; i < count; i++) out.push({ pts: grain(...spot(), r0 + (r1 - r0) * rng() ** 2, rng), fill: fill() }); };
  put(s.mix.clay * 14, 0.7, 1.3, () => '#c8683f');
  put(s.mix.silt * 11, 0.8, 1.6, () => '#a3a877');
  put(s.mix.sand * 15, 1.3, 4, () => mix('#b98431', '#ecc67a', rng()));
  put(60, 1.2, 3, () => '#24170d');
  faces.set(s.soil, out);
  return out;
}

export function paintShower(c: Ctx, art: Stage, s: Shower, run: number): void {
  art.still(c, 'sky', (b) => {
    b.fillStyle = ramp(b, 0, 0, 0, TOP, [[0, '#2f3a2a'], [1, '#8b9455']]);
    b.fillRect(0, 0, BED_W, TOP + 10);
    glow(b, 90, TOP, 150, '#f3e9a6', 0.42, 0.42);
  });
  art.still(c, 'bed', (b) => {
    b.save();
    const edge = wander(4, 9);
    trace(b, [...Array.from({ length: 81 }, (_, i): Pt => [i * 5, TOP + edge(i * 5) * 1.5]), [BED_W, BED_H], [0, BED_H]]);
    b.closePath();
    b.clip();
    b.fillStyle = s.body;
    b.fillRect(0, TOP - 4, BED_W, BED_H);
    for (const g of face(s)) { trace(b, g.pts); b.closePath(); b.fillStyle = g.fill; b.fill(); }
    b.restore();
  }, { key: s.soil, box: [0, TOP - 4, BED_W, BED_H - TOP + 4] });

  // Dry soil below the front is paler; wet soil above it darker and blue, with an uneven lower edge.
  const y = TOP + s.front;
  const wave = wander(12 + s.soil, 24);
  const rough = [5, 4, 2.5][s.soil];
  const line: Pt[] = Array.from({ length: 41 }, (_, i) => [i * 10, y + wave(i * 10) * rough]);
  c.beginPath();
  sweep(c, line);
  c.lineTo(BED_W, BED_H); c.lineTo(0, BED_H); c.closePath();
  c.fillStyle = 'rgba(228, 205, 160, 0.24)';
  c.fill();
  c.beginPath();
  sweep(c, line);
  c.lineTo(BED_W, TOP - 1); c.lineTo(0, TOP - 1); c.closePath();
  c.fillStyle = ramp(c, 0, TOP, 0, y + 4, [[0, 'rgba(20, 52, 84, 0.62)'], [1, 'rgba(28, 78, 122, 0.5)']]);
  c.fill();
  c.beginPath();
  sweep(c, line);
  c.strokeStyle = WATER.shine; c.lineWidth = 1.6; c.stroke();

  shower(c, s, run);
  puddle(c, s);
  lens(c, art, s, run);
  c.fillStyle = ramp(c, 0, 268, 0, 284, [[0, fade('#1e150d', 0)], [1, fade('#1e150d', 0.97)]]);
  c.fillRect(0, 268, BED_W, BED_H - 268);
}

/** More drops for a harder rain, each big enough to follow. */
function shower(c: Ctx, s: Shower, run: number): void {
  c.lineCap = 'round';
  const n = Math.round(4 + s.rate * 0.75);
  const fall = TOP + 6;
  for (let i = 0; i < n; i++) {
    const x = ((i * 137.5) % 420) - 4;
    const y = (((i * 0.618 + ((i * i * 0.137) % 0.4)) % 1) * fall + run * 330) % fall - 8;
    c.strokeStyle = fade('#b9dff2', 0.5 + 0.4 * ((i * 7) % 5) / 4);
    c.lineWidth = 1.5 + (s.rate / 60) * 0.7;
    c.beginPath(); c.moveTo(x + 2.4, y); c.lineTo(x, Math.min(TOP, y + 11 + s.rate / 12)); c.stroke();
  }
}

/** What stands on top or runs off, one unit of drawing for each 2.5 mm. */
function puddle(c: Ctx, s: Shower): void {
  if (s.pooled < 0.5) return;
  const deep = 3 + s.pooled * 0.4;
  const wave = wander(6, 50);
  const line: Pt[] = Array.from({ length: 41 }, (_, i) => [i * 10, TOP + 2 - deep + wave(i * 10) * 0.8]);
  c.beginPath();
  sweep(c, line); c.lineTo(BED_W, TOP + 2); c.lineTo(0, TOP + 2); c.closePath();
  c.fillStyle = ramp(c, 0, TOP - deep, 0, TOP + 2, [[0, fade('#7db9dc', 0.88)], [1, fade(WATER.loose, 0.95)]]);
  c.fill();
  c.beginPath();
  sweep(c, line);
  c.strokeStyle = WATER.shine; c.lineWidth = 1.3; c.stroke();
}

// ---- The lens --------------------------------------------------------------------

/** The solid pieces the lens shows, and a way down between them for the water. */
const INSIDE: ((rng: () => number) => { solids: Chip[]; ways: Pt[][]; wide: number })[] = [
  (rng) => ({
    solids: [[-40, -34, 17], [-4, -40, 18], [36, -34, 18], [-56, 0, 16], [-19, -4, 18], [20, -2, 17], [55, 2, 16], [-38, 34, 18], [1, 34, 17], [38, 36, 18], [-18, 60, 14], [22, 62, 14]]
      .map(([x, y, r]) => ({ pts: Array.from({ length: 11 }, (_, i): Pt => { const a = (i / 11) * 6.283; const d = r * (0.93 + rng() * 0.14); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }), fill: mix('#c08a28', '#ecc67a', 0.2 + rng() * 0.6) })),
    ways: [[[-22, -60], [-24, -28], [-38, -14], [-37, 12], [-17, 20], [-18, 44], [2, 62]], [[16, -60], [16, -26], [1, -14], [1, 12], [20, 22], [20, 44], [2, 62]]],
    wide: 5,
  }),
  (rng) => ({
    solids: [[-34, -34, 26], [30, -36, 27], [-46, 24, 24], [4, 14, 24], [50, 18, 22], [-20, 58, 20], [30, 58, 20]].flatMap(([x, y, r], j) => {
      const crumb: Chip = { pts: torn(Array.from({ length: 8 }, (_, i): Pt => [x + Math.cos((i / 8) * 6.283) * r, y + Math.sin((i / 8) * 6.283) * r]), 80 + j, 1.8, 0.5), fill: mix('#6f5338', '#4b3322', rng() * 0.5) };
      const bits = Array.from({ length: 26 }, (_, i): Chip => { const a = rng() * 6.283; const d = Math.sqrt(rng()) * r * 0.78; return { pts: grain(x + Math.cos(a) * d, y + Math.sin(a) * d, i < 9 ? 2 + rng() * 2.6 : 1.2 + rng(), rng), fill: i < 9 ? mix('#c08a28', '#ecc67a', rng()) : i < 18 ? '#a3a877' : '#c8683f' }; });
      return [crumb, ...bits];
    }),
    ways: [[[-2, -62], [-3, -28], [-14, -6], [-23, 12], [-20, 36], [4, 44], [6, 64]], [[56, -30], [30, -6], [29, 16], [32, 34], [54, 48]]],
    wide: 3,
  }),
  (rng) => ({
    solids: Array.from({ length: 17 }, (_, j) => Array.from({ length: 4 }, (__, i): Chip => {
      const x = -66 + i * 40 + (j % 2) * 19 + rng() * 5;
      const y = -62 + j * 7.6;
      const w = 35 + rng() * 5;
      return { pts: torn([[x, y], [x + w, y + 1.4], [x + w - 2, y + 6.4], [x + 2, y + 6]], 60 + j * 5 + i, 0.5), fill: mix('#b0502c', '#7a3a22', rng() * 0.8) };
    })).flat(),
    ways: [[[-8, -62], [-10, -40], [10, -32], [9, -16], [-9, -9]]],
    wide: 1.1,
  }),
];

function lens(c: Ctx, art: Stage, s: Shower, run: number): void {
  const { x, y, r } = LENS;
  const made = INSIDE[s.soil](makeRng(17 + s.soil));
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  art.still(c, 'lens', (b) => {
    b.save();
    b.beginPath(); b.arc(x, y, r, 0, 7); b.clip();
    b.fillStyle = s.soil === 2 ? '#3f86b8' : '#d5e2d2'; b.fillRect(x - r, y - r, 2 * r, 2 * r);
    b.translate(x, y);
    b.lineJoin = 'round';
    if (s.soil < 2) for (const g of made.solids) { trace(b, g.pts); b.closePath(); b.strokeStyle = WATER.loose; b.lineWidth = s.soil ? 4.4 : 3.4; b.stroke(); }
    for (const g of made.solids) { trace(b, g.pts); b.closePath(); b.fillStyle = g.fill; b.fill(); }
    b.restore();
  }, { key: s.soil, box: [x - r, y - r, 2 * r, 2 * r] });
  c.translate(x, y);
  c.lineCap = c.lineJoin = 'round';
  for (const [i, way] of made.ways.entries()) {
    c.setLineDash([9, 30]);
    c.lineDashOffset = -(run * [44, 22, 4][s.soil] + i * 17);
    c.beginPath(); sweep(c, way);
    c.strokeStyle = WATER.loose; c.lineWidth = made.wide + 1.6; c.stroke();
    c.strokeStyle = WATER.shine; c.lineWidth = Math.max(0.8, made.wide * 0.4); c.stroke();
  }
  c.restore();
  c.setLineDash([]);
  c.strokeStyle = '#1e150d'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.strokeStyle = '#f8f0d8'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
