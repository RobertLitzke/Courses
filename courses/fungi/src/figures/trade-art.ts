// The painted soil window of lesson 9: what lies in the soil, the threads, the
// cords and the light moving in them. The growing is in ./trade-sim, the light
// in ./trade-shader.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, sweep } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { CORD, CRUMB, PACE, TICK, OPEN, type Net, type Stone } from './trade-sim';

export const W = 400;
export const H = 424;
/** Where the soil begins, under the fallen leaves. */
export const TOP = 54;
/** Phosphorus on the dark ground: COL.nitrogen, lit. */
export const LIT_BLUE = '#7fb2ff';
export const ROOTS = [{ x: 104, y: 122, dir: 2.3 }, { x: 206, y: 146, dir: 1.57 }, { x: 306, y: 116, dir: 0.8 }] as const;
export const STONES: readonly Stone[] = [{ x: 40, y: 342, rx: 27, ry: 18 }, { x: 262, y: 304, rx: 22, ry: 15 }, { x: 372, y: 214, rx: 19, ry: 24 }];

type P = readonly [number, number];

/** A tapering root along points, bark-brown, round. */
function root(c: Ctx, pts: readonly P[], from: number, to: number): void {
  const n = 40;
  const at = (t: number): P => {
    const k = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(k));
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const f = k - i;
    return [0, 1].map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * f + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * f * f + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * f ** 3)) as unknown as P;
  };
  c.lineCap = 'round';
  for (const [color, scale, off] of [['#1c0f12', 1.25, 0.12], ['#6b4634', 1, 0], ['#8a5e45', 0.66, -0.1], ['#b98a68', 0.24, -0.2]] as const) {
    c.strokeStyle = color;
    for (let i = 0; i < n; i++) {
      const w = from + (to - from) * (i / n) ** 0.7;
      const [a, b] = [at(i / n), at((i + 1) / n)];
      c.lineWidth = w * scale;
      c.beginPath(); c.moveTo(a[0] + w * off, a[1] + w * off); c.lineTo(b[0] + w * off, b[1] + w * off); c.stroke();
    }
  }
}

/** The things that stay put: leaves on top, the tree's root with its sheathed tips, and stones. */
export function paintThings(c: Ctx): void {
  const rng = makeRng(12);
  // Air over the forest floor, then its fallen leaves.
  c.fillStyle = ramp(c, 0, 0, 0, TOP, [[0, '#1a0f17'], [0.75, '#2a1a22'], [1, 'rgba(42,26,34,0)']]);
  c.fillRect(0, 0, W, TOP);
  for (let i = 0; i < 120; i++) {
    const [x, y, a, l] = [rng() * W, TOP - 9 + (i / 120) * 13 + rng() * 5, (rng() - 0.5) * 1.1, 9 + rng() * 15];
    c.save();
    c.translate(x, y); c.rotate(a);
    c.fillStyle = mix(['#b0713c', '#8d4f33', '#c79350', '#70443a'][Math.floor(rng() * 4)], '#2a1820', 0.05 + 0.4 * rng());
    c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.42, l, 0); c.quadraticCurveTo(0, l * 0.34, -l, 0); c.fill();
    c.strokeStyle = 'rgba(20,10,14,0.5)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-l, 0); c.lineTo(l, 0); c.stroke();
    c.restore();
  }
  for (const s of STONES) {
    c.save();
    c.translate(s.x, s.y); c.rotate((s.x % 7) / 10 - 0.3);
    c.fillStyle = 'rgba(12,6,9,0.6)'; c.beginPath(); c.ellipse(1.5, 3, s.rx + 2, s.ry + 2, 0, 0, 7); c.fill();
    const g = c.createRadialGradient(-s.rx * 0.35, -s.ry * 0.5, 1, 0, 0, s.rx * 1.1);
    for (const [k, col] of [[0, '#b7a6a4'], [0.55, '#80706f'], [1, '#453a3d']] as const) g.addColorStop(k, col);
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, s.rx, s.ry, 0, 0, 7); c.fill();
    c.clip();
    for (let i = 0; i < 60; i++) { c.fillStyle = rng() < 0.5 ? 'rgba(30,20,24,0.35)' : 'rgba(255,240,230,0.2)'; c.fillRect((rng() - 0.5) * 2 * s.rx, (rng() - 0.5) * 2 * s.ry, 1 + rng() * 1.6, 1 + rng()); }
    c.restore();
  }
  const [l, m, r] = ROOTS;
  root(c, [[196, 74], [168, 84], [140, 92], [l.x + 8, l.y - 10]], 8, 4);
  root(c, [[222, 82], [250, 88], [280, 94], [r.x - 7, r.y - 9]], 8, 4);
  root(c, [[238, -6], [222, 30], [206, 70], [212, 106], [m.x, m.y - 12]], 21, 5);
  for (const t of ROOTS) paintTip(c, t.x, t.y, t.dir);
}

/** A short root tip in its sheath of fungus: plump, forked, felted. */
function paintTip(c: Ctx, x: number, y: number, dir: number): void {
  c.save();
  c.translate(x - Math.cos(dir) * 12, y - Math.sin(dir) * 12); c.rotate(dir);
  c.lineCap = 'round';
  const arms: P[][] = [[[0, 0], [7, -1], [14, -6]], [[3, 0], [9, 3], [15, 5]], [[-4, 0], [-1, 7], [3, 11]], [[-5, 0], [-2, -7], [1, -12]]];
  for (const [color, w, off] of [['#24130f', 9.6, 0.8], ['#c79a5c', 7.6, 0], ['#ecca8e', 4.4, -0.8], ['#fff0cf', 1.5, -1.6]] as const) {
    c.strokeStyle = color; c.lineWidth = w;
    for (const a of arms) { sweep(c, a.map(([p, q]) => [p + off * 0.4, q + off] as const)); c.stroke(); }
  }
  c.restore();
}

/** A crumb of rotting leaf, rich in phosphorus: dark flakes with blue in them once threads are at it. */
export function paintCrumb(c: Ctx, x: number, y: number, lit: number, seed: number): void {
  const rng = makeRng(seed);
  c.save();
  c.translate(x, y);
  if (lit > 0) glow(c, 0, 0, 32, '#3f86ff', 0.75 * lit);
  for (let i = 0; i < 16; i++) {
    const [a, d, l] = [rng() * 6.28, Math.sqrt(rng()) * (CRUMB - 4), 3 + rng() * 4.4];
    c.save();
    c.translate(Math.cos(a) * d, Math.sin(a) * d * 0.85); c.rotate(rng() * 6.28);
    c.fillStyle = 'rgba(12,6,10,0.7)'; c.beginPath(); c.ellipse(0.6, 1.2, l, l * 0.62, 0, 0, 7); c.fill();
    c.fillStyle = mix('#6f6078', LIT_BLUE, 0.12 + 0.55 * lit * rng());
    c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * 0.2, -l * 0.75, l, -l * 0.1); c.quadraticCurveTo(l * 0.2, l * 0.7, -l, 0); c.fill();
    c.strokeStyle = fade('#dcebff', 0.35 + 0.4 * lit); c.lineWidth = 0.6; c.beginPath(); c.moveTo(-l * 0.8, 0); c.lineTo(l * 0.8, 0); c.stroke();
    c.restore();
  }
  c.restore();
}

/** How far along the cords each node is from the root, for the light that moves in them. */
export function distances(n: Net): Map<number, number> {
  const far = new Map<number, number>(n.roots.map((r) => [r, 0]));
  const queue = [...n.roots];
  for (let h = 0; h < queue.length && h < 6000; h++) {
    const m = queue[h];
    for (const s of n.near[m]) {
      if (!n.alive[s] || n.wide[s] < CORD * 0.7) continue;
      const k = n.a[s] === m ? n.b[s] : n.a[s];
      const d = far.get(m)! + n.len[s];
      if (d < (far.get(k) ?? Infinity) - 0.01) { far.set(k, d); queue.push(k); }
    }
  }
  return far;
}

const GAP = 54;
const TAIL = 20;
const across = (w: number) => 0.55 + 4.3 * w ** 0.5;

/** What only changes with the days: slits, crumbs and the fine threads. */
export function paintFine(c: Ctx, n: Net): void {
  const { x, y, a, b, wide, life, alive, vigor } = n;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const s of n.slits) paintSlit(c, s, Math.min(1, (OPEN - (n.day - s.day)) / 8));
  n.crumbs.forEach((k) => paintCrumb(c, k.x, k.y, k.found === null ? 0 : (k.served ? 1 : 0.25) * Math.min(1, (n.day - k.found) / 4), Math.round(k.x * 7 + k.y)));
  const line = (i: number) => { c.moveTo(x[a[i]], y[a[i]]); c.lineTo(x[b[i]], y[b[i]]); };
  const SHADES = 10;
  const fine: number[][] = Array.from({ length: (SHADES + 1) * 3 }, () => []);
  for (let i = 0; i < a.length; i++) {
    if (!alive[i] || wide[i] > CORD * 0.7) continue;
    const k = Math.min(1, 0.1 + 0.62 * life[i] * (0.6 + 0.4 * vigor[i]) + 5 * wide[i]);
    fine[Math.round(k * SHADES) * 3 + (wide[i] > 0.03 ? 2 : vigor[i] > 0.8 ? 1 : 0)].push(i);
  }
  fine.forEach((list, j) => {
    if (!list.length) return;
    const k = Math.floor(j / 3) / SHADES;
    c.beginPath(); list.forEach(line);
    c.strokeStyle = mix('#c9a06a', '#fff0d6', k, 0.08 + 0.86 * k);
    c.lineWidth = [0.62, 0.95, 1.5][j % 3];
    c.stroke();
  });
}

/** What moves from frame to frame, over the fine threads: tips, cords and the light in them. `run` is how far the light has gone. */
export function paintNet(c: Ctx, n: Net, far: Map<number, number>, run: number): void {
  const { x, y, a, b, wide, alive } = n;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const line = (i: number) => { c.moveTo(x[a[i]], y[a[i]]); c.lineTo(x[b[i]], y[b[i]]); };
  const cords: number[] = [];
  for (let i = 0; i < a.length; i++) if (alive[i] && wide[i] > CORD * 0.7) cords.push(i);
  // Growing tips.
  c.beginPath();
  for (const t of n.tips) {
    const l = t.run + n.part * PACE * TICK * t.vigor;
    c.moveTo(x[t.at], y[t.at]); c.lineTo(x[t.at] + Math.cos(t.dir) * l, y[t.at] + Math.sin(t.dir) * l);
  }
  c.strokeStyle = fade('#fff3dc', 0.85); c.lineWidth = 0.9; c.stroke();
  c.beginPath();
  for (const t of n.tips) {
    const l = t.run + n.part * PACE * TICK * t.vigor;
    const [px, py] = [x[t.at] + Math.cos(t.dir) * l, y[t.at] + Math.sin(t.dir) * l];
    c.moveTo(px + 1.2, py); c.arc(px, py, 0.7 + 0.5 * t.vigor, 0, 7);
  }
  c.fillStyle = '#fffaf0'; c.fill();
  // Cords: a dark edge, the bundle, and strands winding in it.
  const pass = (color: string, plus: number, times = 1) => {
    c.strokeStyle = color;
    for (let w = 2; w <= 18; w++) {
      const list = cords.filter((i) => Math.round(across(wide[i]) * 2) === w);
      if (!list.length) continue;
      c.beginPath(); list.forEach(line); c.lineWidth = (w / 2) * times + plus; c.stroke();
    }
  };
  pass('rgba(20,8,10,0.55)', 1.8);
  pass('#6e4528', 0);
  const side = new Map<number, P>();
  const lane = (i: number, off: number): [P, P] => {
    // Which way is away from the root, and to one side of it.
    const out = (far.get(a[i]) ?? 0) < (far.get(b[i]) ?? 0);
    const [p, q] = out ? [a[i], b[i]] : [b[i], a[i]];
    const l = Math.hypot(x[q] - x[p], y[q] - y[p]) || 1;
    const nx = -(y[q] - y[p]) / l; const ny = (x[q] - x[p]) / l;
    const s0 = side.get(p) ?? [nx, ny];
    const w = across(wide[i]) * off;
    side.set(q, [nx, ny]);
    return [[x[p] + s0[0] * w, y[p] + s0[1] * w], [x[q] + nx * w, y[q] + ny * w]];
  };
  cords.sort((i, j) => Math.min(far.get(a[i]) ?? 0, far.get(b[i]) ?? 0) - Math.min(far.get(a[j]) ?? 0, far.get(b[j]) ?? 0));
  for (const [k, tone] of ['#e6c79a', '#c49e6c', '#96703f'].entries()) {
    c.beginPath();
    for (const i of cords) {
      const [d0, d1] = [far.get(a[i]) ?? 0, far.get(b[i]) ?? 0].sort((p, q) => p - q);
      const wave = (d: number) => 0.36 * Math.sin(d * 0.16 + k * 2.1);
      const [p] = lane(i, wave(d0));
      const [, q] = lane(i, wave(d1));
      c.moveTo(...(p as [number, number])); c.lineTo(...(q as [number, number]));
    }
    c.strokeStyle = tone; c.lineWidth = 0.85; c.stroke();
  }
  // Sugar goes out from the root on one side of a cord, phosphorus comes home on the other.
  for (const [color, core, off, way] of [['#ffa81c', '#ffd766', 0.27, 1], ['#4f93ff', '#c4dcff', -0.27, -1]] as const) {
    const bins: [P, P][][] = [[], [], [], [], []];
    const heads: [number, number, number][] = [];
    for (const i of cords) {
      const [da, db] = [far.get(a[i]), far.get(b[i])];
      if (da === undefined || db === undefined) continue;
      const d = Math.min(da, db);
      const behind = (((run * way - d - n.len[i] / 2) * way) % GAP + GAP) % GAP;
      const [p, q] = lane(i, off);
      if (behind < TAIL) bins[Math.min(4, Math.floor((1 - behind / TAIL) * 5))].push([p, q]);
      const head = ((run * way - d) % GAP + GAP) % GAP;
      if (head < n.len[i]) { const f = head / n.len[i]; heads.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, across(wide[i])]); }
    }
    bins.forEach((list, k) => {
      c.beginPath();
      for (const [p, q] of list) { c.moveTo(...(p as [number, number])); c.lineTo(...(q as [number, number])); }
      c.strokeStyle = fade(k > 3 ? core : color, 0.25 + 0.19 * k); c.lineWidth = 1.5 + 0.36 * k; c.stroke();
    });
    for (const [px, py, w] of heads) { glow(c, px, py, 6 + w * 0.9, color, 0.75); c.fillStyle = core; c.beginPath(); c.arc(px, py, 1.2 + w * 0.12, 0, 7); c.fill(); }
  }
}

function paintSlit(c: Ctx, s: { x0: number; y0: number; x1: number; y1: number }, open: number): void {
  const l = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) || 1;
  const [nx, ny] = [(-(s.y1 - s.y0) / l) * 2.6 * open, ((s.x1 - s.x0) / l) * 2.6 * open];
  c.lineWidth = 0; c.fillStyle = `rgba(6,2,5,${0.9 * open})`;
  c.beginPath(); c.moveTo(s.x0 + nx, s.y0 + ny); c.lineTo(s.x1 + nx, s.y1 + ny); c.lineTo(s.x1 - nx, s.y1 - ny); c.lineTo(s.x0 - nx, s.y0 - ny); c.fill();
  c.strokeStyle = `rgba(214,170,150,${0.5 * open})`; c.lineWidth = 0.7;
  c.beginPath(); c.moveTo(s.x0 + nx, s.y0 + ny); c.lineTo(s.x1 + nx, s.y1 + ny); c.stroke();
}
