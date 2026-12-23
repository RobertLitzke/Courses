// The mycelium grower: hyphal tips that extend, branch, fuse and die back on
// a tray of soil, spending food as they go and gaining it from the blocks of
// wood they reach. Used by lesson 3.
//
// The model is deliberately simple. Tips do not know where the wood is: each
// goes roughly the way it was going, leans away from threads already there
// and branches now and then, side branches slower and shorter than the lead. A tip that meets another thread joins it. Each
// step costs food. A tip that reaches a block ties it to the colony; the path
// home thickens into a cord, the block pays for a new fan of tips from its
// own edge, and threads that lead nowhere fade. With nothing left to spend,
// growth stops.

import { makeRng, type Rng } from 'didactics/rng';

export interface Food { x: number; y: number; r: number }

export interface Segment {
  x1: number; y1: number; x2: number; y2: number;
  /** The day it was laid down. */
  day: number;
  /** The segment it grew from (-1 for the first). */
  parent: number;
  /** The day it became part of a way home from food, and how many such ways run through it. */
  fed: number | null;
  load: number;
  /** Set on the last segment of a thread that is still growing or stopped with nowhere to go. */
  tip: boolean;
  /** 1 for a leading thread, less for side branches, which are finer, slower and shorter. */
  vigor: number;
}

export interface Growth {
  segments: Segment[];
  /** The day each block was reached. */
  found: (number | null)[];
  /** Food left to spend at the end of each day, as a share of what the first block held. */
  store: number[];
  /** The day the food ran out for good, if it did. */
  starved: number | null;
}

export interface GrowOptions {
  /** Where the colony starts, in drawing units. */
  x: number; y: number;
  /** The tray, in drawing units: left, top, right, bottom. */
  tray: readonly [number, number, number, number];
  food: readonly Food[];
  days: number;
  /** Food the colony starts with, counted in steps of growth. */
  reserve?: number;
  seed?: number;
}

/** Steps a day, and how far a leading tip goes in one: 10 units a day. */
const PACE = 2;
const STEP = 5;
const MAX_TIPS = 260;
/** Chance a day-half that a tip branches. */
const BRANCH = 0.34;
const CELL = 5;
/** What one fresh block pays in, as a share of the first block's food, and over how many days. */
const BLOCK = 0.6;
const PAY_DAYS = 10;

interface Tip { at: number; dir: number; rng: Rng; seed: number; kids: number; fan: number; own: number; vigor: number; age: number }

export function grow(o: GrowOptions): Growth {
  const [x0, y0, x1, y1] = o.tray;
  const full = o.reserve ?? 1800;
  const segs: Segment[] = [];
  const found: (number | null)[] = o.food.map(() => null);
  const ways = o.food.map(() => 0);
  const store = [1];
  let left = full;
  let starved: number | null = null;
  let tips: Tip[] = [];
  const cols = Math.ceil((x1 - x0) / CELL) + 1;
  /** The last thread through each little square of the tray, and which thread laid it. */
  const grid = new Map<number, number>();
  const owner: number[] = [];
  let threads = 0;
  const square = (x: number, y: number) => Math.floor((y - y0) / CELL) * cols + Math.floor((x - x0) / CELL);
  const crowd = (x: number, y: number) => {
    let n = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (grid.has(square(x + i * CELL, y + j * CELL))) n++;
    return n + (x < x0 + 8 || x > x1 - 8 || y < y0 + 8 || y > y1 - 8 ? 6 : 0);
  };
  const lay = (from: number, xa: number, ya: number, dir: number, day: number, own: number, vigor: number): number => {
    const s: Segment = { x1: xa, y1: ya, x2: xa + Math.cos(dir) * STEP * vigor, y2: ya + Math.sin(dir) * STEP * vigor, day, parent: from, fed: null, load: 0, tip: true, vigor };
    if (from >= 0) segs[from].tip = false;
    segs.push(s);
    owner.push(own);
    return segs.length - 1;
  };
  const fan = (x: number, y: number, r: number, n: number, day: number, from: number, which: number) => {
    for (let k = 0; k < n; k++) {
      const seed = (o.seed ?? 7) * 1009 + which * 131 + k * 17;
      const rng = makeRng(seed);
      const dir = ((k + rng() * 0.6) / n) * Math.PI * 2;
      const own = ++threads;
      const vigor = 0.86 + rng() * 0.2;
      tips.push({ at: lay(from, x + Math.cos(dir) * r, y + Math.sin(dir) * r, dir, day, own, vigor), dir, rng, seed, kids: 0, fan: which, own, vigor, age: 0 });
    }
  };
  fan(o.x, o.y, 8, 14, 0, -1, 0);

  for (let step = 1; step <= o.days * PACE; step++) {
    const day = step / PACE;
    found.forEach((d, k) => {
      if (d === null) return;
      if (day > d && day <= d + PAY_DAYS) left += (full * BLOCK) / (PAY_DAYS * PACE);
      // The fungus takes a day or two to move into the wood, then searches from there as well.
      if (day === d + 1.5) fan(o.food[k].x, o.food[k].y, 10, 13, day, segs.findIndex((s) => s.fed === d && Math.hypot(s.x2 - o.food[k].x, s.y2 - o.food[k].y) < o.food[k].r + STEP), k + 1);
    });
    const next: Tip[] = [];
    for (const t of tips) {
      if (left <= 0) { next.push(t); continue; }
      const s = segs[t.at];
      // Lean away from the more crowded side.
      const look = (a: number) => crowd(s.x2 + Math.cos(t.dir + a) * 14, s.y2 + Math.sin(t.dir + a) * 14);
      const push = Math.max(-0.3, Math.min(0.3, (look(-0.7) - look(0.7)) * 0.09));
      t.dir += push + (t.rng() - 0.5) * 0.55;
      const i = lay(t.at, s.x2, s.y2, t.dir, day, t.own, t.vigor);
      t.age++;
      const n = segs[i];
      left -= t.vigor;
      if (n.x2 < x0 + 3 || n.y2 < y0 + 3 || n.x2 > x1 - 3 || n.y2 > y1 - 3) continue;
      const k = o.food.findIndex((f) => Math.hypot(n.x2 - f.x, n.y2 - f.y) < f.r);
      if (k >= 0 && t.fan !== k + 1) {
        if (found[k] === null) found[k] = day;
        // The first few threads in become its ways home.
        if (ways[k] < 3) {
          ways[k]++;
          for (let j = i; j >= 0; j = segs[j].parent) { segs[j].fed ??= day; segs[j].load++; }
        }
        n.tip = false;
        continue;
      }
      // Meeting another thread, a tip joins it.
      const here = square(n.x2, n.y2);
      const other = grid.get(here);
      if (other !== undefined && owner[other] !== t.own && t.rng() < 0.7) { n.tip = false; continue; }
      grid.set(here, i);
      t.at = i;
      // Once wood is found, the old fans are fed less and less.
      if (found.some((d, b) => d !== null && b + 1 !== t.fan && day - d > 1) && t.rng() < 0.07) continue;
      // A weak side branch soon stops.
      if (t.vigor < 0.7 && t.age > 5 + t.vigor * 16 && t.rng() < 0.25) continue;
      next.push(t);
      if (next.length < MAX_TIPS && t.rng() < BRANCH) {
        const side = t.rng() < 0.5 ? -1 : 1;
        const own = ++threads;
        const seed = (t.seed * 31 + ++t.kids * 977) % 2147483647;
        next.push({ at: i, dir: t.dir + side * (0.55 + t.rng() * 0.5), rng: makeRng(seed), seed, kids: 0, fan: t.fan, own, vigor: Math.max(0.42, t.vigor * (0.5 + t.rng() * 0.5)), age: 0 });
      }
    }
    tips = next;
    const more = found.some((d) => d !== null && day < d + PAY_DAYS);
    if (left <= 0 && !more) starved ??= day;
    if (step % PACE === 0) store.push(Math.max(0, left / full));
  }
  return { segments: segs, found, store, starved };
}

/** How visible a thread is on `day`: ways home stay, and searching threads fade once the colony has wood to turn to, or nothing left. */
export function strength(s: Segment, day: number, g: Growth): number {
  if (s.fed !== null && day >= s.fed) return 1;
  const first = Math.min(...g.found.map((d) => d ?? Infinity), g.starved ?? Infinity);
  if (day <= first) return 0.85;
  return Math.max(0.09, 0.85 - Math.max(0, day - Math.max(first, s.day) - 2) * 0.075);
}

/** How thick a way home has grown by `day`, 0 to 1. */
export const cord = (s: Segment, day: number): number => (s.fed === null || day < s.fed ? 0 : Math.min(1, (day - s.fed) / 6));
