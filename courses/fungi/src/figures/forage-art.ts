// The painted tray for lesson 3's searching mycelium: dark soil seen from
// straight above, wood blocks, threads that fade or thicken into cords, and
// food moving home along them. The growing itself is in ./mycelium.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { LIT_FOOD, LOOK, PALE_THREAD, spores } from './look';
import { cord, strength, type Food, type Growth } from './mycelium';

export type Tray = readonly [number, number, number, number];

/** The table edge, the tray and its soil: painted once. */
export function paintSoil(c: Ctx, w: number, h: number, [x0, y0, x1, y1]: Tray): void {
  c.fillStyle = ramp(c, 0, 0, 0, h, [[0, '#21121d'], [1, '#2d1826']]);
  c.fillRect(0, 0, w, h);
  const box = (d: number, r: number) => { c.beginPath(); c.roundRect(x0 - d, y0 - d, x1 - x0 + 2 * d, y1 - y0 + 2 * d, r); };
  box(4, 9); c.fillStyle = '#6a4a58'; c.fill();
  box(0, 6); c.fillStyle = ramp(c, 0, y0, 0, y1, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]); c.fill();
  c.save();
  box(0, 6); c.clip();
  glow(c, (x0 + x1) / 2, (y0 + y1) / 2, 230, '#6b4351', 0.32, 0.6);
  // Crumbs of soil: a few soft clods, then fine grit, darker toward the edges.
  const rng = makeRng(31);
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 3 + rng() * 8];
    c.fillStyle = fade(rng() < 0.5 ? '#1c0e18' : '#6a4452', 0.13);
    c.beginPath(); c.ellipse(x, y, r, r * 0.7, rng() * 3, 0, 7); c.fill();
  }
  const dot = (color: string, size: number, tone: number, seed: number) => {
    c.fillStyle = color;
    for (const [x, y] of spores([x0, y0, x1 - x0, y1 - y0], () => tone, 5, seed)) c.fillRect(x, y, size, size);
  };
  dot(fade('#150a12', 0.5), 1.3, 0.32, 8);
  dot(fade('#c99fa0', 0.2), 1, 0.22, 9);
  // The rim's shadow on the soil.
  c.fillStyle = ramp(c, 0, y0, 0, y0 + 12, [[0, fade('#0e060c', 0.55)], [1, fade('#0e060c', 0)]]);
  c.fillRect(x0, y0, x1 - x0, 12);
  c.restore();
}

/** One block of wood from above, `in` (0 to 1) of it taken over by the fungus. */
function paintBlock(c: Ctx, b: Food, taken: number, seed: number): void {
  const [w, h] = [b.r * 2 + 2, b.r * 1.45];
  const [x, y] = [b.x - w / 2, b.y - h / 2];
  if (taken > 0) glow(c, b.x, b.y, 46, LIT_FOOD, 0.5 * taken);
  c.fillStyle = fade('#12080f', 0.5);
  c.beginPath(); c.roundRect(x + 1, y + 4, w + 2, h + 5, 4); c.fill();
  c.fillStyle = '#5a3a2a';
  c.beginPath(); c.roundRect(x, y + 1, w, h + 4, 3); c.fill();
  c.fillStyle = ramp(c, x, y, x, y + h, [[0, '#cf9c66'], [1, '#ab7748']]);
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill();
  c.save();
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.clip();
  const rng = makeRng(seed);
  c.lineWidth = 0.9;
  c.strokeStyle = fade(COL.lignin, 0.55);
  for (let i = 1; i < 6; i++) {
    const gy = y + (h * i) / 6;
    c.beginPath(); c.moveTo(x, gy); c.quadraticCurveTo(b.x, gy + (rng() - 0.5) * 6, x + w, gy + (rng() - 0.5) * 3); c.stroke();
  }
  // The fungus over it: a felt of short threads, spreading in from the edge.
  if (taken > 0) {
    c.fillStyle = fade(PALE_THREAD, 0.3 * taken); c.fillRect(x, y, w, h);
    c.strokeStyle = fade('#fff3df', 0.85);
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = 0; i < 70 * taken; i++) {
      const [tx, ty, a] = [x + rng() * w, y + rng() * h, rng() * 6.3];
      c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 4, ty + Math.sin(a) * 4, tx + Math.cos(a + 0.7) * 8, ty + Math.sin(a + 0.7) * 8);
    }
    c.stroke();
  }
  c.restore();
}

type P = readonly [number, number];
const mid = (a: P, b: P, k = 0.5): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** What a colony's drawing needs worked out once: smoothed lines for its cords, and the ways food goes home. */
export interface Plan {
  /** For each segment: the middle of it, that point evened out along the thread, the way across it, and how many steps from home it is. */
  at: { raw: P; even: P; across: P; deep: number }[];
  ways: { from: number; path: number[] }[];
}

export function plan(g: Growth, food: readonly Food[]): Plan {
  const segs = g.segments;
  const at: Plan['at'] = [];
  segs.forEach((s, i) => {
    let [x, y, n] = [0, 0, 0];
    for (let j = i; j >= 0 && n < 5; j = segs[j].parent, n++) { x += (segs[j].x1 + segs[j].x2) / 2; y += (segs[j].y1 + segs[j].y2) / 2; }
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1;
    at[i] = { raw: [(s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2], even: [x / n, y / n], across: [-(s.y2 - s.y1) / len, (s.x2 - s.x1) / len], deep: s.parent < 0 ? 0 : at[s.parent].deep + 1 };
  });
  const ways = food.flatMap((b, k) => {
    const day = g.found[k];
    if (day === null) return [];
    const path: number[] = [];
    for (let i = segs.findIndex((s) => s.fed === day && s.day === day && Math.hypot(s.x2 - b.x, s.y2 - b.y) < b.r); i >= 0; i = segs[i].parent) path.push(i);
    return [{ from: day, path }];
  });
  return { at, ways };
}

export interface Scene { day: number; growth: Growth; start: Food; food: readonly Food[]; plan: Plan; /** How far the food has moved, in drawing units. */ run: number }

export function paintColony(c: Ctx, s: Scene): void {
  const { day, growth: g, plan: { at, ways } } = s;
  const segs = g.segments;
  const grown = (i: number) => Math.min(1, Math.max(0.1, (day - segs[i].day) * 2 + 1));
  const end = (i: number): P => mid([segs[i].x1, segs[i].y1], [segs[i].x2, segs[i].y2], grown(i));
  // Smooth threads: each piece runs from the middle of the one before to its own middle.
  const piece = (i: number) => {
    const n = segs[i];
    const p = n.parent >= 0 ? segs[n.parent] : null;
    const to = n.tip || grown(i) < 1 ? end(i) : at[i].raw;
    if (p && Math.hypot(p.x2 - n.x1, p.y2 - n.y1) < 1) { c.moveTo(...at[n.parent].raw); c.quadraticCurveTo(n.x1, n.y1, ...to); } else { c.moveTo(n.x1, n.y1); c.lineTo(...to); }
  };
  const SHADES = 8;
  const batches: number[][] = Array.from({ length: (SHADES + 1) * 2 }, () => []);
  const cords: number[] = [];
  const ends: number[] = [];
  for (let i = 0; i < segs.length; i++) {
    const n = segs[i];
    if (n.day > day + 0.5) break;
    if (n.fed !== null && n.fed <= day) cords.push(i);
    else batches[Math.round(strength(n, day, g) * SHADES) * 2 + (n.vigor > 0.8 ? 1 : 0)].push(i);
    if (day - n.day < 0.5 && (g.starved === null || day < g.starved)) ends.push(i);
  }
  c.lineCap = 'round';
  c.lineJoin = 'round';
  batches.forEach((list, j) => {
    if (!list.length) return;
    const k = Math.floor(j / 2) / SHADES;
    c.beginPath();
    list.forEach(piece);
    c.strokeStyle = mix(COL.hypha, PALE_THREAD, k, (j % 2 ? 0.1 : 0.06) + (j % 2 ? 0.85 : 0.62) * k);
    c.lineWidth = j % 2 ? 0.7 + 0.6 * k : 0.5 + 0.25 * k;
    c.stroke();
  });
  // Growing tips, faintly lit.
  c.fillStyle = fade('#fff6e2', 0.9);
  c.beginPath();
  for (const i of ends) { const [x, y] = end(i); const r = 0.5 + 0.55 * segs[i].vigor; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }
  c.fill();

  // Cords: a shadow, the bundle, then the strands that wind along it.
  const wide = (i: number) => 1.1 + cord(segs[i], day) * (1.5 + Math.min(4, segs[i].load) * 0.8);
  const point = (i: number, off = 0): P => { const [x, y] = mid(at[i].raw, at[i].even, cord(segs[i], day)); return [x + at[i].across[0] * off, y + at[i].across[1] * off]; };
  const run = (i: number, strand = -1) => {
    const n = segs[i];
    const off = (j: number) => (strand < 0 ? 0 : wide(j) * 0.36 * Math.sin(at[j].deep * 0.42 + strand * 2.1));
    if (n.parent >= 0 && segs[n.parent].fed !== null) c.moveTo(...point(n.parent, off(n.parent))); else c.moveTo(n.x1, n.y1);
    c.lineTo(...point(i, off(i)));
    if (n.fed === n.day) { const b = s.food.find((f) => Math.hypot(f.x - n.x2, f.y - n.y2) < f.r); if (b) c.lineTo(b.x, b.y); }
  };
  const pass = (color: string, plus: number) => {
    c.strokeStyle = color;
    for (let w = 1; w <= 7; w++) {
      const list = cords.filter((i) => Math.round(wide(i)) === w);
      if (!list.length) continue;
      c.beginPath(); list.forEach((i) => run(i)); c.lineWidth = w + plus; c.stroke();
    }
  };
  pass(fade(LIT_FOOD, 0.1), 9);
  pass(fade('#140910', 0.5), 2);
  pass(COL.hypha, 0);
  for (const [k, tone] of ['#fff1da', PALE_THREAD, '#dcbd8e'].entries()) {
    c.beginPath(); cords.forEach((i) => run(i, k)); c.strokeStyle = tone; c.lineWidth = 0.95; c.stroke();
  }
  s.food.forEach((b, k) => { const d = g.found[k]; paintBlock(c, b, d === null || day < d ? 0 : Math.min(1, 0.15 + (day - d) / 7), 50 + k); });
  paintBlock(c, s.start, 1, 49);
  // Food on its way home: parcels well apart, each with a tail along the cord behind it.
  c.lineCap = 'round';
  for (const { from, path } of ways) {
    const long = (path.length - 1) * 5;
    const place = (d: number): P => { const i = Math.min(path.length - 2, Math.floor(d / 5)); return mid(point(path[i]), point(path[i + 1]), d / 5 - i); };
    for (let d = s.run % 64; d < Math.min((day - from) * 40, long); d += 64) {
      for (const [tail, w, a] of [[22, 2.6, 0.45], [12, 4.4, 1]] as const) {
        c.beginPath(); c.moveTo(...place(Math.max(0, d - tail)));
        for (let q = Math.max(0, d - tail) + 2; q < d; q += 2) c.lineTo(...place(q));
        c.lineTo(...place(d));
        c.strokeStyle = fade('#ffe2a6', a); c.lineWidth = w; c.stroke();
      }
      const [x, y] = place(d);
      glow(c, x, y, 11, LIT_FOOD, 0.8);
    }
  }
}
