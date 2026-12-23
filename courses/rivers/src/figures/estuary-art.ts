// The painting behind the sill figure (estuary.ts): the Sound cut lengthwise
// from the Strait to its head, depths to scale and distances squeezed. Flow
// lines carry the argument. Pale ones leave on top; at the sill a share of
// them, the model's own reflux, turn down and go back in among the ocean's
// teal ones, so the inflow's mixture can be read off the drawing. The inflow
// then runs down the far side of the sill only as deep as its density lets it.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, land, mix, quiet, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import { dart, INK, NIGHT, paintHachures, wash, type Pt } from './look';

export const W = 400;
export const H = 470;
export const SEA = 94;
/** A depth in meters, in the drawing: one unit to the meter. */
export const Y = (z: number) => SEA + z;
export const SILL = { x: 168, depth: 65 } as const;

export interface Sound {
  day: number;
  /** River flow, times the average. */
  river: number;
  /** Tidal current at the sill, 0.3 at neaps to 1 at springs. */
  tide: number;
  /** Share of the outflow carried back in. */
  reflux: number;
  /** Density of the inflow less that of the bottom water, kg/m³. */
  heavier: number;
  /** How far the lines have run. */
  run: number;
}

const ease = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const bumps = wander(41, 34, 0.5);

/** The depth of the bed at `x`, meters: the Strait, the sill, the Main Basin and the shore at the head. */
export function bed(x: number): number {
  const strait = 148 - (148 - SILL.depth) * ease(84, 146, x);
  const basin = SILL.depth + (205 - SILL.depth) * ease(188, 246, x) - 235 * ease(338, 408, x);
  return (x < SILL.x ? strait : basin) + bumps(x) * 3.5 * Math.min(1, Math.abs(x - SILL.x) / 40);
}
const floor = (x: number) => Y(bed(x));

/** The depth of the boundary between the layers, meters: a little deeper with more river. */
export const boundary = (river: number) => 27 + 6 * (river - 1);

/** How deep the inflow runs before it spreads, meters: to the floor if it is the heavier water, and less far down the lighter it is. */
export const settles = (heavier: number) => (heavier >= 0 ? 205 : 205 - 112 * Math.min(1, -heavier / 0.5) ** 0.6);

/** The middle of the inflow at `x`, from the sill inward. */
export function inflowAt(x: number, heavier: number): number {
  const [a, b] = [floor(Math.min(x, 320)) - 13, Y(settles(heavier)) - 11];
  const k = 14;
  const h = Math.max(0, Math.min(1, 0.5 + (b - a) / (2 * k)));
  return b * (1 - h) + a * h - k * h * (1 - h);
}
/** Where the inflow meets the shore at the head. */
const inflowEnd = (heavier: number) => { const deep = Math.min(settles(heavier), 194); let x = 320; while (x < 392 && bed(x) > deep) x += 2; return x - 6; };

// ---- What does not move -------------------------------------------------------------------------

function sky(c: Ctx, day: number) {
  c.fillStyle = ramp(c, 0, 0, 0, SEA, [[0, '#0b3443'], [0.6, '#2c6472'], [1, '#86aca8']]);
  c.fillRect(0, 0, W, SEA + 3);
  // The moon, whose phase sets the tide: day 0 is full, and the lit side is the left while it wanes.
  const [mx, my, r] = [352, 32, 15];
  const a = (day / 29.53) * 2 * Math.PI;
  const lit = (1 + Math.cos(a)) / 2;
  glow(c, mx, my, 54, NIGHT.moon, 0.1 + 0.4 * lit);
  c.fillStyle = '#1b4a5a';
  c.beginPath();
  c.arc(mx, my, r, 0, 7);
  c.fill();
  c.strokeStyle = fade(NIGHT.moon, 0.5);
  c.lineWidth = 0.8;
  c.stroke();
  if (lit > 0.01) {
    c.save();
    c.translate(mx, my);
    if (a % (2 * Math.PI) > Math.PI) c.scale(-1, 1);
    c.beginPath();
    c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, true);
    c.ellipse(0, 0, Math.abs(Math.cos(a)) * r, r, 0, Math.PI / 2, -Math.PI / 2, Math.cos(a) > 0);
    c.fillStyle = '#efeafb';
    c.fill();
    c.restore();
  }
}

function hills(c: Ctx) {
  // The Olympics and the far shore: two flat washes, the snow a third.
  const ridge: Pt[] = [[-10, 78], [12, 71], [26, 74], [44, 63], [54, 67], [70, 55], [79, 60], [92, 50], [101, 56], [112, 53], [124, 62], [138, 57], [152, 66], [170, 63], [188, 72], [214, 70], [236, 76], [270, 73], [310, 78], [360, 74], [410, 79]];
  shape(c, [...ridge, [410, SEA], [-10, SEA]], '#5a8b95');
  // Snow on every summit, down its lit side farther than its dark one.
  ridge.forEach(([x, y], i) => {
    const [l, n] = [ridge[i - 1], ridge[i + 1]];
    if (!l || !n || l[1] < y || n[1] < y || y > 66) return;
    const at = (p: Pt, k: number): Pt => [x + (p[0] - x) * k, y + (p[1] - y) * k];
    const [a, b] = [at(l, 0.95), at(n, 0.7)];
    shape(c, [[x, y], b, [b[0] - 3, b[1] - 0.5], [x + 1, y + 8], [x - 2, y + 5], [a[0] + 3, a[1] + 1.5], a], fade('#e4f0ea', 0.8));
  });
  const shore = wander(5, 40, 0.4);
  const rng = makeRng(14);
  land(c, 0, W, (x) => 85 - shore(x) * 3, SEA + 2, '#2d5f66');
  c.fillStyle = '#2d5f66';
  for (let x = 0; x < W; x += 3.5 + rng() * 3) { const h = 4 + rng() * 5; const y = 86 - shore(x) * 3; shape(c, [[x - 1.7, y], [x, y - h], [x + 1.7, y]], '#2d5f66'); }
  quiet(c, 0, 40, W, SEA - 40, '#7fa5a4', 0.22, 40);
}

/** Depth tints every 50 meters, as a chart has them, under the layer that floats. */
function water(c: Ctx, river: number) {
  c.fillStyle = ramp(c, 0, SEA, 0, Y(boundary(river)), [[0, mix('#5fb1c0', '#a5dcea', river / 3)], [1, mix('#3f98a9', '#7fc4d6', river / 3)]]);
  c.fillRect(0, SEA, W, 260);
  const steps = [['#227586', boundary(river)], ['#1b6576', 50], ['#165467', 100], ['#114558', 150], ['#0d384a', 200]] as const;
  steps.forEach(([color, z], i) => {
    const w = wander(60 + i, 46, 0.4);
    const top: Pt[] = [];
    for (let x = -6; x <= W + 6; x += 6) top.push([x, Y(z) + w(x) * (i ? 2.4 : 1.4)]);
    wash(c, top, [[-6, Y(240)], [W + 6, Y(240)]], color, i ? '#08202c' : '#eafaf6');
  });
  // Pigment settled unevenly, as a wash dries.
  const spot = makeRng(71);
  for (let i = 0; i < 26; i++) glow(c, spot() * W, SEA + spot() * 215, 26 + spot() * 44, i % 2 ? '#bfeae6' : '#06222e', 0.05 + spot() * 0.05, 0.45);
}

function rock(c: Ctx, river: number) {
  land(c, 0, W, floor, H, ramp(c, 0, Y(60), 0, Y(232), [[0, '#48605f'], [0.45, '#2c464d'], [1, '#0b2c39']]), 2);
  paintHachures(c, floor, 3, W, fade('#d8e6d8', 0.42), 5, 12);
  c.beginPath();
  for (let x = 0; x <= W; x += 2) (x ? c.lineTo : c.moveTo).call(c, x, floor(x));
  c.strokeStyle = '#dbe8d6';
  c.lineWidth = 1.3;
  c.stroke();
  // The rivers, coming down the shore at the head: as wide as they are strong.
  const wide = 1.6 + river * 2.6;
  const up: Pt[] = [];
  const down: Pt[] = [];
  for (let x = 384; x <= W + 4; x += 2) { const y = Math.min(SEA + 3, floor(x)) - 0.5; up.push([x, y - wide]); down.push([x, y + 1]); }
  wash(c, up, down, NIGHT.water, '#ffffff');
}

// ---- The flow lines -----------------------------------------------------------------------------

interface Route { pts: Pt[]; at: number[]; long: number }
const route = (pts: Pt[]): Route => {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, long: at[at.length - 1] };
};
const on = (r: Route, d: number): Pt => {
  let [lo, hi] = [0, r.at.length - 1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.at[m] <= d) lo = m; else hi = m; }
  const k = Math.max(0, Math.min(1, (d - r.at[lo]) / (r.at[hi] - r.at[lo] || 1)));
  return [r.pts[lo][0] + (r.pts[hi][0] - r.pts[lo][0]) * k, r.pts[lo][1] + (r.pts[hi][1] - r.pts[lo][1]) * k];
};

const rng = makeRng(312);
const OUT = Array.from({ length: 54 }, (_, i) => ({ start: (i + rng() * 0.7) / 54, lane: ((i * 0.382) % 1), turn: rng(), when: (i * 0.618) % 1 }));
const SEAWATER = Array.from({ length: 54 }, (_, i) => ({ start: (i + rng() * 0.7) / 54, lane: ((i * 0.382) % 1), when: (i * 0.618) % 1 }));
const LOOP = 560;

/** From the sill inward: along the inflow, `lane` its place in the band. */
const inward = (from: number, lane: number, s: Sound): Pt[] => {
  const pts: Pt[] = [];
  const end = inflowEnd(s.heavier);
  for (let x = from; x <= end; x += 5) pts.push([x, inflowAt(x, s.heavier) + (lane - 0.5) * (9 + 11 * ease(200, 300, x))]);
  return pts;
};

let known = '';
let lines: { out: Route; back: Route; k: number }[] = [];
let ocean: { r: Route; k: number }[] = [];
function lay(s: Sound) {
  const key = `${s.river} ${s.reflux.toFixed(3)} ${s.heavier.toFixed(3)}`;
  if (key === known) return;
  known = key;
  const thick = boundary(s.river);
  lines = OUT.map((p) => {
    const y = (x: number) => SEA + 5 + p.lane * (thick - 9) + Math.sin(x / 31 + p.lane * 9) * 1.2;
    const turn = 176 + p.turn * 26;
    const before: Pt[] = [];
    for (let x = 386; x > turn; x -= 5) before.push([x, y(x)]);
    const after: Pt[] = [];
    for (let x = turn; x >= -10; x -= 5) after.push([x, y(x)]);
    // Turned over: round to the left and down, and away with the inflow.
    const y1 = inflowAt(turn + 6, s.heavier) + (p.lane - 0.5) * 9;
    const y0 = y(turn);
    const round: Pt[] = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [turn - Math.sin(a) * (11 + 8 * p.turn), y0 + ((y1 - y0) * (1 - Math.cos(a))) / 2]; });
    return { out: route([...before, ...after]), back: route([...before, ...round, ...inward(turn + 6, p.lane, s)]), k: ease(-0.03, 0.03, s.reflux - p.when) };
  });
  ocean = SEAWATER.map((p) => {
    const pts: Pt[] = [];
    for (let x = -10; x < 168; x += 5) {
      const free = Y(boundary(s.river) + 14 + p.lane * (128 - boundary(s.river)));
      const over = inflowAt(168, s.heavier) + (p.lane - 0.5) * 11;
      const y = free + (over - free) * ease(30, 146, x);
      pts.push([x, Math.min(y, floor(x) - 4)]);
    }
    return { r: route([...pts, ...inward(168, p.lane, s)]), k: ease(-0.03, 0.03, 1 - s.reflux - p.when) };
  });
}

function strand(c: Ctx, r: Route, d: number, color: string, alpha: number) {
  if (alpha < 0.03 || d > r.long) return;
  const fadeIn = Math.min(1, d / 24) * Math.min(1, (r.long - d) / 26);
  dart(c, [24, 20, 16, 12, 8, 4, 0].map((k) => on(r, Math.max(0, d - k))), color, alpha * fadeIn, 1.9);
}

function eddies(c: Ctx, s: Sound) {
  // Stirring over the sill, as strong as the cube of the current.
  const force = s.tide ** 3;
  const mid = (Y(boundary(s.river)) + floor(SILL.x)) / 2;
  glow(c, SILL.x, mid, 46, '#c4ecef', 0.05 + 0.36 * force, 0.72);
  c.lineCap = 'round';
  [[150, 4, 1], [170, -9, -1], [188, 6, 1], [160, -17, 1], [181, 17, -1]].forEach(([x, dy, way], i) => {
    const r = (3 + 10 * force) * (1 - i * 0.1);
    const spin = way * s.run * 0.035 + i * 1.7;
    c.strokeStyle = fade('#f0fbf6', 0.12 + 0.6 * force);
    c.lineWidth = 0.8 + 0.6 * force;
    c.beginPath();
    for (let k = 0; k <= 26; k++) {
      const t = k / 26;
      const a = spin + way * t * 8.4;
      (k ? c.lineTo : c.moveTo).call(c, x + Math.cos(a) * r * t, mid + dy + Math.sin(a) * r * t * 0.86);
    }
    c.stroke();
  });
}

/** The inflow as a band of wash: deep teal when it is mostly ocean, paler the more of the outflow is mixed into it. */
function inflow(c: Ctx, s: Sound) {
  const end = inflowEnd(s.heavier) + 12;
  const up: Pt[] = [];
  const down: Pt[] = [];
  for (let x = 120; x <= end; x += 6) {
    const half = 8 + 8 * ease(200, 300, x);
    const y = inflowAt(Math.max(x, 160), s.heavier);
    up.push([x, y - half]);
    down.push([x, y + half + 3]);
  }
  const tone = (alpha: number) => mix(NIGHT.salt, '#8fc9d8', (s.reflux - 0.35) / 0.35, alpha);
  wash(c, up, down, ramp(c, 130, 0, 215, 0, [[0, tone(0)], [1, tone(0.4)]]));
  wash(c, up.slice(12), down.slice(12), ramp(c, 190, 0, 260, 0, [[0, tone(0)], [1, tone(0.12)]]));
  if (s.heavier < 0) return;
  // The new water fills the floor and lifts the old.
  const k = Math.min(1, s.heavier / 0.06);
  for (let i = 0; i < 5; i++) {
    const x = 258 + i * 20;
    const y = Y(166) - ((s.run * 0.12 + i * 7) % 16);
    dart(c, [[x, y + 12], [x, y + 6], [x, y]], INK.cream, 0.5 * k, 1.4);
    c.beginPath();
    c.moveTo(x - 3, y + 3);
    c.lineTo(x, y - 0.5);
    c.lineTo(x + 3, y + 3);
    c.stroke();
  }
}

export function paintSound(c: Ctx, art: Stage, s: Sound): void {
  art.still(c, 'sky', (k) => { sky(k, s.day); hills(k); }, { key: Math.round(s.day * 2), box: [0, 0, W, SEA + 2] });
  art.still(c, 'water', (k) => water(k, s.river), { key: s.river, box: [0, SEA, W, 216] });
  inflow(c, s);
  lay(s);
  for (const [i, l] of lines.entries()) {
    const d = (OUT[i].start * LOOP + s.run) % LOOP;
    strand(c, l.out, d, '#ffffff', 1 - l.k);
    strand(c, l.back, d, '#ffffff', l.k);
  }
  for (const [i, l] of ocean.entries()) strand(c, l.r, (SEAWATER[i].start * LOOP + s.run) % LOOP, '#6ff5e2', l.k);
  eddies(c, s);
  art.still(c, 'rock', (k) => rock(k, s.river), { key: s.river, box: [0, SEA - 34, W, H - SEA + 34] });
  c.strokeStyle = '#f4fbf4';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(0, SEA);
  c.lineTo(378, SEA);
  c.stroke();
}
