// The painted country behind and in front of the bluebird: hills, two depths
// of pines, bushes and grass, each a picture of its own that holds up at every
// zoom. Lengths are meters, x right and y down from the lens's axis, and every
// painter lays the same strokes whichever part (`box`) it is asked for, so a
// closer picture is the same tree with its needles showing.

import { wander } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { makeRng } from 'didactics/rng';
import type { Card, Spark } from './bokeh-gl';

export type Box = Card['box'];
type Tones = readonly [shade: string, mid: string, lit: string, rim: string];

const near = (b: Box, x: number, y: number, r: number) => x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r;

export type Painter = (c: Ctx, box: Box, k: number) => void;

/** A picture of the part `box` of the world, `wide` pixels across; each call of `next` paints one more of its `parts`, and says whether any are left. */
export function card(box: Box, wide: number, parts: readonly Painter[]): { card: Card; next: () => boolean } {
  const canvas = document.createElement('canvas');
  const k = wide / (box[2] - box[0]);
  canvas.width = wide;
  canvas.height = Math.round((box[3] - box[1]) * k);
  const c = canvas.getContext('2d');
  if (c) {
    c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }
  let i = 0;
  return { card: { canvas, box }, next: () => { const part = parts[i++]; if (c && part) { c.save(); part(c, box, k); c.restore(); } return i < parts.length; } };
}

/** Sky, and hills in the morning haze: three thousand meters off. */
export function hills(c: Ctx, b: Box): void {
  const g = c.createLinearGradient(0, -190, 0, 60);
  for (const [at, s] of [[0, '#86aecb'], [0.32, '#bcd0d2'], [0.55, '#f0dfb6'], [0.75, '#f7d694'], [1, '#e9b768']] as const) g.addColorStop(at, s);
  c.fillStyle = g;
  c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  const ridge = (base: number, tall: number, seed: number, wave: number, top: string, foot: string) => {
    const w = wander(seed, wave, 0.55);
    const f = c.createLinearGradient(0, base - tall, 0, base + 70);
    f.addColorStop(0, top); f.addColorStop(1, foot);
    c.fillStyle = f;
    c.beginPath(); c.moveTo(b[0], b[3]);
    for (let x = b[0]; x <= b[2] + 1; x += 1) c.lineTo(x, base - w(x) * tall);
    c.lineTo(b[2], b[3]); c.closePath(); c.fill();
  };
  ridge(-66, 26, 9, 95, '#93a7ac', '#ecd3a0');
  ridge(-34, 20, 4, 70, '#a69f7e', '#f2d08c');
  ridge(4, 9, 14, 40, '#c9ab69', '#d9a551');
  // Dark timber in the folds of the nearer hill.
  const rng = makeRng(8);
  for (let i = 0; i < 520; i++) {
    const [x, y] = [b[0] + rng() * (b[2] - b[0]), -30 + rng() ** 1.5 * 60];
    c.fillStyle = `rgba(104,104,70,${0.12 + rng() * 0.22})`;
    c.beginPath(); c.moveTo(x - 1.6, y + 3); c.lineTo(x, y - 4 - rng() * 4); c.lineTo(x + 1.6, y + 3); c.fill();
  }
}

export interface Tree { x: number; base: number; tall: number; seed: number; lean?: number }

/** A ponderosa: plated trunk, boughs that lift at their ends, long needles in brushes. */
function pine(c: Ctx, b: Box, k: number, t: Tree, tones: Tones, trunk: Tones): void {
  const rng = makeRng(t.seed);
  const spread = t.tall * 0.24;
  if (t.x + spread * 1.4 < b[0] || t.x - spread * 1.4 > b[2]) return;
  const lean = (t.lean ?? 0) * t.tall;
  const at = (u: number): [number, number] => [t.x + lean * u + Math.sin(u * 5 + t.seed) * 0.05, t.base - t.tall * u];
  const thick = (u: number) => t.tall * 0.021 * (1 - u * 0.92);
  // The trunk, plate by plate, lit from the right.
  for (const [w, s, dx] of [[1, trunk[0], 0], [0.72, trunk[1], 0.12], [0.24, trunk[2], 0.3]] as const) {
    c.fillStyle = s;
    c.beginPath();
    for (let i = 0; i <= 14; i++) { const [x, y] = at(i / 14); const r = thick(i / 14); const v = x + dx * r - (w * r); if (i) c.lineTo(v, y); else c.moveTo(v, y); }
    for (let i = 14; i >= 0; i--) { const [x, y] = at(i / 14); const r = thick(i / 14); c.lineTo(x + dx * r + w * r, y); }
    c.fill();
  }
  if (k > 60) {
    const plate = makeRng(t.seed + 500);
    for (let i = 0; i < 380; i++) {
      const u = plate() * 0.8;
      const [x, y] = at(u);
      const r = thick(u);
      const v = plate() * 1.8 - 0.9;
      const [w, h, tone] = [r * (0.12 + plate() * 0.24), r * (0.3 + plate() * 0.9), plate()];
      if (!near(b, x, y, 0.3)) continue;
      c.fillStyle = tone < 0.42 ? trunk[0] : v > 0.1 ? trunk[tone > 0.8 ? 3 : 2] : trunk[1];
      c.globalAlpha = 0.55;
      c.fillRect(x + v * r - w / 2, y, w, h);
    }
    c.globalAlpha = 1;
  }
  const boughs = Math.round(t.tall * 7.5);
  const order: [number, number, number][] = [];
  for (let i = 0; i < boughs; i++) order.push([0.13 + 0.87 * ((i + rng()) / boughs), rng(), rng()]);
  order.sort((p, q) => p[1] - q[1]); // the ones on the far side first
  const fine = k > 230 ? 2 : k > 90 ? 1 : 0;
  for (const [u, turn, r1] of order) {
    const side = r1 < 0.5 ? -1 : 1;
    const long = spread * (0.35 + 0.75 * (1 - u) ** 0.75) * (0.5 + rng() * 0.62) * (0.45 + 0.55 * Math.abs(r1 * 2 - 1) ** 0.35);
    const lift = -0.55 + (1 - u) * 0.75 + (rng() - 0.5) * 0.35; // up near the top, drooping below
    const [x0, y0] = at(u);
    const end: [number, number] = [x0 + side * long, y0 + lift * long * 0.62];
    const ctl: [number, number] = [x0 + side * long * 0.55, y0 + lift * long * 0.62 + long * 0.16];
    const seed = rng();
    if (long < 0.14 || !near(b, (x0 + end[0]) / 2, (y0 + end[1]) / 2, long / 2 + 0.4)) continue;
    const own = makeRng(Math.floor(seed * 1e9));
    c.strokeStyle = trunk[0];
    c.lineWidth = Math.max(0.7 / k, 0.012 + long * 0.012);
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(...ctl, ...end); c.stroke();
    const brushes = Math.max(3, Math.round(long / 0.115));
    for (let i = 1; i <= brushes; i++) {
      const v = 0.12 + 0.88 * (i / brushes);
      const m = 1 - v;
      const jx = (own() - 0.5) * 0.13;
      const jy = (own() - 0.5) * 0.24;
      brush(c, k, m * m * x0 + 2 * m * v * ctl[0] + v * v * end[0] + jx, m * m * y0 + 2 * m * v * ctl[1] + v * v * end[1] + jy, side, 0.12 + own() * 0.07, tones, turn, makeRng(Math.floor(own() * 1e9)), fine, b);
    }
  }
}

/** One brush of needles, dark behind and lit from the upper right. */
function brush(c: Ctx, k: number, x: number, y: number, side: number, r: number, tones: Tones, turn: number, rng: () => number, fine: number, b: Box): void {
  const n = [7, 15, 30][fine];
  const w = Math.max([1.15, 0.95, 1.1][fine] / k, 0.0034);
  const face = side > 0 ? -0.35 : Math.PI + 0.35;
  if (!near(b, x, y, r)) return;
  for (const [tone, share, dx, dy] of [[0, 1, 0, 0.018], [1, 0.8, 0.006, 0], [turn > 0.4 ? 2 : 1, 0.55, 0.014, -0.012], [3, (turn > 0.62 ? 0.26 : 0.08) * (fine ? 1 : 0.4), 0.018, -0.02]] as const) {
    c.strokeStyle = tones[tone];
    c.lineWidth = w * (tone === 0 ? 1.7 : 1);
    c.beginPath();
    for (let i = 0; i < n * share; i++) {
      const a = face + (rng() + rng() - 1) * 1.75;
      const l = r * (0.6 + rng() * 0.5);
      const [cx, cy] = [x + dx, y + dy];
      c.moveTo(cx + Math.cos(a) * l * 0.08, cy + Math.sin(a) * l * 0.08);
      c.quadraticCurveTo(cx + Math.cos(a) * l * 0.6, cy + Math.sin(a) * l * 0.6, cx + Math.cos(a) * l, cy + Math.sin(a) * l + l * 0.1);
    }
    c.stroke();
  }
}

const NEAR_PINE: Tones = ['#0a1a18', '#16332b', '#3a6038', '#c4b75c'];
const NEAR_BARK: Tones = ['#1d1313', '#4a2c22', '#94603f', '#e0a86c'];
const FAR_PINE: Tones = ['#16302c', '#274a3f', '#4f6e48', '#ccb963'];
const FAR_BARK: Tones = ['#2a2422', '#51402f', '#86684a', '#cda673'];

/** Young pines sixty meters behind the bird, with a gap behind its face. */
const NEAR_TREES: readonly Tree[] = [
  { x: -5.2, base: 2.6, tall: 6.4, seed: 3 }, { x: 5.4, base: 2.6, tall: 7, seed: 5 }, { x: -2.9, base: 2.5, tall: 5.4, seed: 8 }, { x: 3.2, base: 2.5, tall: 4.7, seed: 13 },
  { x: -0.72, base: 2.6, tall: 6.2, seed: 21, lean: 0.01 }, { x: 1.5, base: 2.4, tall: 3.9, seed: 34 }, { x: 0.62, base: 2.7, tall: 2.5, seed: 55 }, { x: -1.9, base: 2.8, tall: 2.9, seed: 56 }, { x: 4.3, base: 2.8, tall: 2.7, seed: 57 },
];
const stand = (trees: readonly Tree[], from: number, tones: Tones, bark: Tones): Painter => (c, b, k) => { for (const t of trees.slice(from, from + 12)) pine(c, b, k, t, tones, bark); };
export const pines: readonly Painter[] = [stand(NEAR_TREES.slice(0, 5), 0, NEAR_PINE, NEAR_BARK), stand(NEAR_TREES, 5, NEAR_PINE, NEAR_BARK), (c, b, k) => {
  meadow(c, b, k, 2.1, 91, ['#3e4a2a', '#7d7a3c', '#c2a552', '#f0d488']);
}];
const FAR_TREES: readonly Tree[] = (() => {
  const rng = makeRng(61);
  return Array.from({ length: 17 }, (_, i) => ({ x: -10.4 + i * 1.32 + (rng() - 0.5) * 0.7, base: 3.4, tall: 6.6 + rng() * 3.6, seed: 100 + i }))
    .concat(Array.from({ length: 19 }, (_, i) => ({ x: -10.2 + i * 1.14 + (rng() - 0.5) * 0.5, base: 3.4, tall: 3.3 + rng() * 1.7, seed: 200 + i })));
})();
export const farPines: readonly Painter[] = [...[0, 12, 24].map((i) => stand(FAR_TREES, i, FAR_PINE, FAR_BARK)), (c, b) => {
  // Air between here and there, on the trees alone, and mist among the trunks.
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(150,166,140,0.24)';
  c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  c.globalCompositeOperation = 'source-over';
  const g = c.createLinearGradient(0, 0.6, 0, 3.6);
  g.addColorStop(0, 'rgba(244,208,136,0)'); g.addColorStop(1, 'rgba(214,176,108,0.5)');
  c.fillStyle = g;
  c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
}];

/** Dry meadow grass from `top` down. */
function meadow(c: Ctx, b: Box, k: number, top: number, seed: number, tones: Tones): void {
  if (b[3] < top - 0.4) return;
  const g = c.createLinearGradient(0, top, 0, top + 2.4);
  g.addColorStop(0, tones[2]); g.addColorStop(0.35, tones[1]); g.addColorStop(1, tones[0]);
  const w = wander(seed, 1.7);
  c.fillStyle = g;
  c.beginPath(); c.moveTo(b[0], b[3]);
  for (let x = b[0]; x <= b[2] + 0.05; x += 0.05) c.lineTo(x, top + w(x) * 0.12);
  c.lineTo(b[2], b[3]); c.fill();
  const rng = makeRng(seed);
  for (let i = 0; i < 5200; i++) {
    const x = b[0] + rng() * (b[2] - b[0]);
    const y = top + 0.08 + rng() ** 1.4 * 2.2;
    const l = 0.12 + rng() * 0.22;
    c.strokeStyle = tones[Math.min(3, Math.floor(rng() * 2.6 + (rng() < 0.4 ? 1.2 : 0)))];
    c.globalAlpha = 0.6;
    c.lineWidth = Math.max(1 / k, 0.01);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rng() - 0.45) * l * 0.5, y - l); c.stroke();
  }
  c.globalAlpha = 1;
}

/** Bushes in new leaf, fourteen meters behind. */
const BUSH_LINE = wander(17, 0.5, 0.6);
const bushTop = (x: number) => 0.16 + BUSH_LINE(x) * 0.11 - 0.2 * Math.max(0, Math.abs(x) - 0.35) ** 0.8;
export function bushes(c: Ctx, b: Box, k: number): void {
  const rng = makeRng(29);
  const half = 1.7;
  const stem = (x: number, y: number, tall: number, bend: number) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + bend * 0.2, y - tall * 0.6, x + bend, y - tall); c.stroke(); };
  c.fillStyle = '#1d2a1b';
  c.beginPath(); c.moveTo(b[0], b[3]);
  for (let x = b[0]; x < b[2] + 0.01; x += 0.01) c.lineTo(x, bushTop(x) + 0.1);
  c.lineTo(b[2], b[3]); c.fill();
  for (let i = 0; i < 260; i++) { const x = (rng() * 2 - 1) * half; const tall = 0.16 + rng() * 0.24; const bend = (rng() - 0.5) * 0.12; c.strokeStyle = rng() < 0.5 ? '#4a3327' : '#6f4c33'; c.lineWidth = 0.005; stem(x, bushTop(x) + 0.22, tall, bend); }
  const tones = ['#20351f', '#33522a', '#587a35', '#7f9443', '#c6bd68'];
  const leaves: [number, number, number][] = [];
  for (let i = 0; i < 9000; i++) { const x = (rng() * 2 - 1) * half; leaves.push([x, bushTop(x) - 0.05 + rng() ** 1.5 * 1.1 + rng() * 0.05, rng()]); }
  leaves.sort((p, q) => q[1] - p[1]);
  for (const [x, y, s] of leaves) {
    const a = s * 40;
    if (!near(b, x, y, 0.05)) continue;
    const depth = y - bushTop(x);
    // Clumps: lit on their upper right, dark in between.
    const clump = Math.sin(x * 23 + Math.sin(y * 17) * 1.4) * Math.cos(y * 21 + x * 6);
    const l = 1.9 + clump * 1.5 - depth * 2.4 + ((s * 97) % 1) * 1.5;
    const [w, h] = [0.013 + ((s * 13) % 1) * 0.01, 0.006 + ((s * 29) % 1) * 0.005];
    c.save();
    c.translate(x, y); c.rotate(a);
    c.fillStyle = tones[Math.max(0, Math.min(4, Math.round(l)))];
    c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -h * 1.7, w, 0); c.quadraticCurveTo(0, h * 1.7, -w, 0); c.fill();
    if (k > 700) { c.strokeStyle = 'rgba(236,232,170,0.35)'; c.lineWidth = 0.001; c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.stroke(); }
    c.restore();
  }
}

/** Bunchgrass between you and the bird: `tall` of it above the bottom edge `foot`. Its tips, for the dew, come back. */
export function blades(seed: number, count: number, half: number, foot: number, top: (x: number) => number): { draw: (c: Ctx) => void; tips: [number, number][] } {
  const rng = makeRng(seed);
  const all = Array.from({ length: count }, () => {
    const x = (rng() * 2 - 1) * half * 1.1;
    const tip = top(x) + rng() ** 0.8 * (foot - top(x)) * 0.8;
    const bend = (rng() - 0.42) * (foot - tip) * 0.75;
    return { x, tip, bend, w: 0.0011 + rng() * 0.0014, tone: rng(), seed: rng() };
  }).sort((p, q) => p.tip - q.tip);
  return {
    tips: all.filter((_, i) => i % 3 === 0).map((g) => [g.x + g.bend, g.tip]),
    draw: (c) => {
      for (const g of all) {
        const [dark, lit] = g.tone < 0.34 ? ['#24391f', '#7f9a45'] : g.tone < 0.7 ? ['#3f4f24', '#c0b858'] : ['#5b4a24', '#ecc978'];
        const f = c.createLinearGradient(0, foot, 0, g.tip);
        f.addColorStop(0, dark); f.addColorStop(1, lit);
        c.fillStyle = f;
        const [tx, ty] = [g.x + g.bend, g.tip];
        const my = foot + (g.tip - foot) * 0.62;
        c.beginPath(); c.moveTo(g.x - g.w, foot); c.quadraticCurveTo(g.x - g.w * 0.8, my, tx, ty); c.quadraticCurveTo(g.x + g.w * 1.4, my, g.x + g.w, foot); c.fill();
        c.strokeStyle = 'rgba(255,240,180,0.35)'; c.lineWidth = g.w * 0.3;
        c.beginPath(); c.moveTo(g.x + g.w, foot); c.quadraticCurveTo(g.x + g.w * 1.3, my, tx, ty); c.stroke();
        // Every so often a head of seed.
        if (g.seed > 0.82) for (let i = 0; i < 9; i++) {
          const s = i % 2 ? 1 : -1;
          c.fillStyle = i % 3 ? '#d8b56a' : '#f6dfa0';
          c.beginPath(); c.ellipse(tx + s * 0.0016, ty + i * 0.0032 - 0.006, 0.0011, 0.0032, s * 0.5, 0, 7); c.fill();
        }
      }
    },
  };
}

// ---- Points of light -----------------------------------------------------------

const GOLD: Spark['color'][] = [[1, 0.55, 0.13], [1, 0.66, 0.22], [1, 0.76, 0.36], [1, 0.42, 0.08], [0.95, 0.86, 0.6]];

/** Bright gaps where the low sun comes through the far pines: thick everywhere, a few of them strong. */
export function gaps(): Spark[] {
  const rng = makeRng(77);
  return Array.from({ length: 1500 }, () => {
    const [x, y] = [(rng() * 2 - 1) * 9.6, 1.4 - rng() ** 1.15 * 5];
    const p = 0.00036 * (0.12 + 2.4 * rng() ** 5);
    const g = GOLD[Math.floor(rng() * GOLD.length)];
    return { x, y, size: 0.012, color: [g[0] * p, g[1] * p, g[2] * p] as const };
  });
}

/** Dew: small suns on the ends of leaves and grass. */
export function dew(at: readonly (readonly [number, number])[], power: number, seed: number, size = 0.0012): Spark[] {
  const rng = makeRng(seed);
  return at.map(([x, y]) => {
    const p = power * (0.3 + 1.5 * rng() ** 3);
    const cool = rng() < 0.3;
    return { x, y, size, color: [p * (cool ? 0.72 : 1), p * 0.86, p * (cool ? 1 : 0.55)] as const };
  });
}
export const bushDew = (): [number, number][] => {
  const rng = makeRng(43);
  return Array.from({ length: 190 }, () => { const x = (rng() * 2 - 1) * 1.6; return [x, bushTop(x) - 0.03 + rng() ** 1.3 * 0.5]; });
};
