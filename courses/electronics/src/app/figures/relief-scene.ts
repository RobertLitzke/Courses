// The amplifier as a landscape, for amp-relief.ts: the schematic laid out on a
// board, every wire lifted to the height of its voltage. Plan units: x right,
// z toward the viewer, as the schematic runs right and down; `lay` flattens
// the heights to nothing, and from straight above it is the schematic again.

import type { Moment } from './amp-sim';
import { SUPPLY } from './amp-sim';
import { LIT_VOLTS } from './look';
import { KIND, Quads, type Corner } from './relief-gl';

export const W = 400;
export const H = 372;
/** Plan units to a volt. */
const TALL = 0.292;
/** The board's corners. */
export const EDGE = [-0.5, -0.45, 4.62, 3.5] as const;
/** How long a record of the past each side of the transistor trails, and how far apart its points are. */
export const PAST = { x: 1.9, long: 2.5, n: 84 } as const;

/** x, z and which voltage: a place on the plan at the height of that node, or part way between two. */
type Pt = readonly [x: number, z: number, volts: number];
export type P3 = readonly [x: number, volts: number, z: number];

export interface View { turn: number; pitch: number; lay: number }
export const RELIEF: View = { turn: 10, pitch: 29, lay: 1 };
export const ABOVE: View = { turn: 0, pitch: 90, lay: 0 };

/** Where a point falls on the stage, and how near it is (1 at the middle of the board, less when nearer). */
export function project(v: View, [x, volts, z]: P3): [number, number, number] {
  const a = (v.turn * Math.PI) / 180;
  const p = (v.pitch * Math.PI) / 180;
  const [dx, dz] = [x - 2.06, z - 1.52];
  const y = volts * TALL * v.lay;
  const [x1, z1] = [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
  const w = 1 - (z1 * Math.cos(p) + y * Math.sin(p)) / 11;
  const size = 69;
  return [W / 2 + 4 * v.lay + (size * x1) / w, 186 + 78 * v.lay - (size * (y * Math.cos(p) - z1 * Math.sin(p))) / w, w];
}

const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
const STOPS = LIT_VOLTS.map(rgb);
export function tint(volts: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, volts / SUPPLY)) * 2;
  const [a, b] = t < 1 ? [STOPS[0], STOPS[1]] : [STOPS[1], STOPS[2]];
  const k = t < 1 ? t : t - 1;
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as [number, number, number];
}

/** A resistor down the plan at `x` from z0 to z1: straight ends, and the schematic's zigzag between, which in relief is a switchback road. */
function road(x: number, z0: number, z1: number, v0: number, v1: number): Pt[] {
  const body = 0.72;
  const lead = (z1 - z0 - body) / 2;
  const teeth = Array.from({ length: 6 }, (_, k): [number, number] => [x + (k % 2 ? -0.15 : 0.15), z0 + lead + (body * (k + 0.75)) / 6.5]);
  const flat: [number, number][] = [[x, z0], [x, z0 + lead], ...teeth, [x, z1 - lead], [x, z1]];
  const at = [0];
  flat.forEach(([a, b], k) => k && at.push(at[k - 1] + Math.hypot(a - flat[k - 1][0], b - flat[k - 1][1])));
  const [from, to] = [at[1], at[at.length - 2]];
  return flat.map(([a, b], k) => [a, b, v0 + (v1 - v0) * Math.max(0, Math.min(1, (at[k] - from) / (to - from)))]);
}

const RAIL = 4.45;
/** The bar of the transistor: the gate at the foot of the fall. */
const BAR = 1.5;

/** Every run of wire for a moment, in the order the current takes them. */
export function runs(m: Moment): { main: Pt[]; side: Pt[]; base: Pt[] } {
  return {
    main: [
      [RAIL, 0, SUPPLY], ...road(1.9, 0, 0.98, SUPPLY, m.c), [1.9, 1.12, m.c], [BAR, 1.38, m.c],
      [BAR, 1.62, m.e], [1.9, 1.88, m.e], ...road(1.9, 2.02, 3, m.e, 0), [RAIL, 3, 0],
    ],
    side: [[RAIL, 0, SUPPLY], [0, 0, SUPPLY], [0, 0.3, SUPPLY], ...road(0, 0.3, 1.3, SUPPLY, m.b), [0, 1.5, m.b], ...road(0, 1.75, 2.75, m.b, 0), [0, 3, 0], [RAIL, 3, 0]],
    base: [[0, 1.5, m.b], [BAR - 0.05, 1.5, m.b]],
  };
}
/** The point in `main` where the fall begins. */
const FALL = 13;

/** Where the reader takes hold of the base, and where the two records leave the transistor. */
export const hold = (m: Moment): P3 => [0.78, m.b, 1.5];
export const COLLECTOR_Z = 1.05;
export const EMITTER_Z = 1.95;

const between = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export interface Shot {
  view: View;
  now: Moment;
  /** The collector's and emitter's voltage `k` points back along the record, and whether the collector was against either end. */
  past: (k: number) => { c: number; e: number; flat: boolean };
  /** How far along each current's marks have gone, plan units, and how strong the main one is against a milliamp. */
  gone: { main: number; side: number };
  rush: number;
}

/** Lay out everything the painter draws, back to front. */
export function layOut(q: Quads, s: Shot): void {
  q.count = 0;
  const { view: v } = s;
  const spot = (x: number, volts: number, z: number, u: number, w: number, own?: number): Corner => {
    const p = project(v, [x, volts, z]);
    return [p[0] / W, p[1] / H, p[2], u, w, own];
  };
  const near = (a: Pt, b: Pt) => project(v, [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2])[2];

  // ---- The board, and the reflections it holds ----
  const [x0, z0, x1, z1] = EDGE;
  const slab = (ax: number, az: number, bx: number, bz: number, light: number) => {
    const thick = -0.34;
    q.add(899, KIND.plain, [0.05 * light, 0.2 * light, 0.15 * light, 1], 0, [spot(ax, 0, az, 0, 0), spot(bx, 0, bz, 0, 0), spot(ax, thick, az, 0, 0), spot(bx, thick, bz, 0, 0)]);
  };
  if (v.lay > 0) {
    slab(x0, z1, x1, z1, 1.25);
    if (v.turn < 0) slab(x1, z1, x1, z0, 0.8); else slab(x0, z0, x0, z1, 0.8);
  }
  q.add(900, KIND.board, [1, 1, 1, 1], 0, [spot(x0, 0, z0, x0, z0), spot(x1, 0, z0, x1, z0), spot(x0, 0, z1, x0, z1), spot(x1, 0, z1, x1, z1)]);

  /** One stretch of wire: its light on the board, its wall, and the wire itself. */
  const stretch = (a: Pt, b: Pt, o: { wide?: number; wall?: number; wire?: number; spill?: number; lap?: number } = {}) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(dx, dz) || 1e-6;
    const parts = Math.max(1, Math.ceil(long / 0.3));
    const [nx, nz] = [-dz / long, dx / long];
    const facet = 0.86 + 0.26 * Math.abs(nx * 0.5 + nz * 0.86) * 0.9;
    for (let k = 0; k < parts; k++) {
      const [p, r] = [between(a, b, k / parts), between(a, b, (k + 1) / parts)];
      const deep = near(p, r);
      const mid = (p[2] + r[2]) / 2;
      const c = tint(mid);
      const spill = (o.spill ?? 1) * 0.2;
      if (spill > 0) {
        const wide = 0.5;
        q.add(800, KIND.spill, [...c, spill], 0, [spot(p[0] + nx * wide, 0, p[1] + nz * wide, 1, 0), spot(r[0] + nx * wide, 0, r[1] + nz * wide, 1, 0), spot(p[0] - nx * wide, 0, p[1] - nz * wide, -1, 0), spot(r[0] - nx * wide, 0, r[1] - nz * wide, -1, 0)]);
      }
      const wall = (o.wall ?? 1) * v.lay;
      if (wall > 0.01 && Math.max(p[2], r[2]) > 0.02) {
        const halo = 0.7;
        const [f, g] = [p[2], r[2]];
        q.add(deep, KIND.wall, [facet, 0, 0, wall], 0, [spot(p[0], f + halo, p[1], 0, f + halo, f), spot(r[0], g + halo, r[1], 0, g + halo, g), spot(p[0], 0, p[1], 0, 0, f), spot(r[0], 0, r[1], 0, 0, g)]);
        const down = Math.min(mid, 2.2);
        if (mid > 0.4) q.add(850, KIND.wall, [facet * 0.8, 0, 0, wall * 0.3], 99, [spot(p[0], 0, p[1], 0, 0), spot(r[0], 0, r[1], 0, 0), spot(p[0], -down, p[1], 0, down), spot(r[0], -down, r[1], 0, down)]);
      }
      if (o.wire === 0) continue;
      const half = o.wide ?? 0.052;
      const lap = o.lap ?? half * 0.6;
      const [lx, lz] = [(dx / long) * lap, (dz / long) * lap];
      const [e0, e1] = [k ? 0 : 1, k < parts - 1 ? 0 : 1];
      const slope = (r[2] - p[2]) / (long / parts);
      const [pv, rv] = [p[2] - slope * lap * e0, r[2] + slope * lap * e1];
      // Seen nearly edge on, a wire keeps a least width on the screen.
      const [q0, q1]: [P3, P3] = [[p[0] - lx * e0, pv, p[1] - lz * e0], [r[0] + lx * e1, rv, r[1] + lz * e1]];
      const [a0, a1] = [project(v, q0), project(v, q1)];
      const run = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1;
      const [ux, uy] = [-(a1[1] - a0[1]) / run, (a1[0] - a0[0]) / run];
      const least = (o.wide ?? 0.052) < 0.04 ? 1.5 : 2.1;
      const side = (at: P3, c0: readonly number[], u: number): Corner => {
        const e = project(v, [at[0] + nx * half * u, at[1], at[2] + nz * half * u]);
        const off = (e[0] - c0[0]) * ux + (e[1] - c0[1]) * uy;
        const short = Math.abs(off) < least ? least * (off < 0 ? -1 : 1) : 0;
        return short ? [(c0[0] + ux * short) / W, (c0[1] + uy * short) / H, c0[2], u, 0] : [e[0] / W, e[1] / H, e[2], u, 0];
      };
      q.add(deep - 0.004, KIND.wire, [...c, o.wire ?? 1], 0, [side(q0, a0, 1), side(q1, a1, 1), side(q0, a0, -1), side(q1, a1, -1)]);
    }
  };

  const { main, side, base } = runs(s.now);
  /** A path's wires; the zigzag of a resistor rides on one straight wall down its middle. */
  const lay = (path: Pt[], from: number, to: number, roads: number[], skip = 0) => {
    for (let k = from; k <= to; k++) {
      const road = roads.find((r) => k > r && k <= r + 7);
      if (k !== skip) stretch(path[k - 1], path[k], road === undefined ? {} : { wall: 0, spill: 0 });
    }
    for (const r of roads) stretch(path[r], path[r + 7], { wire: 0 });
  };
  lay(main, 2, main.length - 1, [2, main.length - 10], FALL);
  lay(side, 2, side.length - 2, [4, 14]);
  stretch(side[0], side[1], { wall: 0.5 });
  stretch([0, 3, 0], [1.9, 3, 0]);
  stretch(base[0], base[1]);

  // ---- The transistor: its printed ring, the bar, the arrow on its emitter ----
  for (let k = 0; k < 44; k++) {
    const [a, b] = [(k / 44) * 2 * Math.PI, ((k + 1) / 44) * 2 * Math.PI];
    const on = (t: number, r: number, u: number) => spot(1.66 + r * Math.cos(t), 0, 1.5 + r * Math.sin(t), u, 0);
    q.add(700, KIND.plain, [0.95, 0.95, 0.9, 0.62], 0, [on(a, 0.53, 1), on(b, 0.53, 1), on(a, 0.49, -1), on(b, 0.49, -1)]);
  }
  stretch([BAR - 0.05, 1.2, s.now.b], [BAR - 0.05, 1.8, s.now.b], { wide: 0.085, lap: 0, spill: 0 });
  {
    const [ex, ez] = [1.74, 1.776];
    const [ux, uz] = [0.838, 0.545];
    const up = s.now.e + 0.03;
    q.add(near([ex, ez, 0], [ex, ez, 0]) - 0.02, KIND.plain, [0.97, 0.96, 0.9, 1], 0, [
      spot(ex + ux * 0.13, up, ez + uz * 0.13, 0, 0), spot(ex + ux * 0.13, up, ez + uz * 0.13, 0, 0),
      spot(ex - ux * 0.07 - uz * 0.12, up, ez - uz * 0.07 + ux * 0.12, 0, 0), spot(ex - ux * 0.07 + uz * 0.12, up, ez - uz * 0.07 - ux * 0.12, 0, 0)]);
  }
  // The fall from collector to emitter: a sheet that always faces the viewer, as bright as its current.
  {
    const [a, b] = [main[FALL - 1], main[FALL]];
    const [p, r] = [project(v, [a[0], a[2], a[1]]), project(v, [b[0], b[2], b[1]])];
    const half = 9;
    const [dx, dy] = [r[0] - p[0], r[1] - p[1]];
    const long = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / long) * half, (dx / long) * half];
    const drop = (a[2] - b[2]) * TALL;
    const deep = near(a, b) - 0.02;
    const at = (o: typeof p, u: number, along: number): Corner => [(o[0] + nx * u) / W, (o[1] + ny * u) / H, 1, u, along];
    q.add(deep, KIND.fall, [1, 0.78, 0.3, 1], Math.min(1.25, 0.12 + s.rush), [at(p, 1, 0), at(r, 1, drop), at(p, -1, 0), at(r, -1, drop)]);
  }

  // ---- The records: where the collector and the emitter have been, running back into the past ----
  for (const [z, of] of [[COLLECTOR_Z, 'c'], [EMITTER_Z, 'e']] as const) {
    let a: Pt = [PAST.x, z, s.past(0)[of]];
    for (let k = 1; k <= PAST.n; k++) {
      const b: Pt = [PAST.x + (PAST.long * k) / PAST.n, z, s.past(k)[of]];
      const fade = v.lay * Math.min(1, (1 - k / PAST.n) * 5) * (1 - 0.3 * (k / PAST.n));
      stretch(a, b, { wide: 0.03, wall: 0.92 * fade, wire: fade, spill: 0.5 * fade, lap: 0 });
      // Where the collector can go no further it is lit, and the two ends of its room are dashed: the supply, and the emitter under it.
      if (of === 'c' && v.lay > 0) {
        const then = s.past(k);
        const deep = near(a, b) - 0.01;
        const bar = (p: Pt, r: Pt, half: number, color: readonly [number, number, number], alpha: number) => {
          const [f, g] = [project(v, [p[0], p[2], p[1]]), project(v, [r[0], r[2], r[1]])];
          const at = (o: typeof f, up: number): Corner => [o[0] / W, (o[1] + up * half) / H, 1, up, 0];
          q.add(deep, KIND.plain, [...color, alpha], 0, [at(f, 1), at(g, 1), at(f, -1), at(g, -1)]);
        };
        if (then.flat) bar(a, b, 2.6, [1, 0.97, 0.86], fade);
        else if (k % 4 < 2) for (const level of [SUPPLY, then.e]) bar([a[0], z, level], [b[0], z, level], 0.9, [0.95, 0.95, 0.88], fade * 0.75);
      }
      a = b;
    }
  }

  // ---- Current ----
  for (const [path, gone, small] of [[main, s.gone.main, 1], [side, s.gone.side, 0.8]] as const) {
    // Measured on the plan, so the marks keep their places while the heights change; the fall counts for more than it covers.
    const at = [0];
    path.forEach((p, k) => k && at.push(at[k - 1] + (path === main && k === FALL ? 0.7 : Math.hypot(p[0] - path[k - 1][0], p[1] - path[k - 1][1]))));
    const long = at[at.length - 1];
    const gap = 0.62;
    let k = 1;
    for (let d = ((gone % gap) + gap) % gap; d < long; d += gap) {
      while (at[k] < d) k++;
      const here = between(path[k - 1], path[k], (d - at[k - 1]) / (at[k] - at[k - 1]));
      const start = Math.max(at[k - 1], d - 0.3);
      const back = between(path[k - 1], path[k], (start - at[k - 1]) / (at[k] - at[k - 1]));
      const [p, r] = [project(v, [here[0], here[2] + 0.12, here[1]]), project(v, [back[0], back[2] + 0.12, back[1]])];
      const half = (6.2 * small) / p[2];
      let [dx, dy] = [p[0] - r[0], p[1] - r[1]];
      const len = Math.hypot(dx, dy);
      [dx, dy] = len > 0.5 ? [dx / len, dy / len] : [1, 0];
      const trail = Math.max(half * 2.4, len);
      const whole = trail + half;
      const c = (f: number, u: number, side1: number): Corner => [(p[0] + dx * f - dy * half * side1) / W, (p[1] + dy * f + dx * half * side1) / H, 1, u, side1];
      // u runs 0 to 1 from tail to front, with the head at 0.8: `extra` is how many half-widths that is, to keep the head round.
      const scale = whole / 0.8 / half;
      q.add(near(here, here) - 0.05, KIND.mark, [1, 0.85, 0.36, Math.min(1, Math.min(d, long - d) * 5)], scale, [c(-whole, 0, 1), c(whole * 0.25, 1, 1), c(-whole, 0, -1), c(whole * 0.25, 1, -1)]);
    }
  }
}
