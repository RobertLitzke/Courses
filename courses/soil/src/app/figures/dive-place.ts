// The one place in the soil that the dive goes down to, in µm from the point
// it ends at: a pore beside a fine root, crossed by two root hairs. The shader
// (dive-ground.ts) and the creatures (dive-life.ts) both read it from here.

import { makeRng } from 'didactics/rng';
import { SIZE } from '../../core/rhizosphere';

/** The fine root: its middle line is x = ROOT.x + a slow sway, and it runs from `from` to `to`. */
export const ROOT = { x: -430, half: SIZE.root.wide / 2, from: -46_000, to: 44_000 } as const;
export const rootAt = (y: number): number => ROOT.x + 26 * Math.sin(y / 900) + 1600 * Math.sin(y / 9000) - 1600 * Math.sin(y / 9000) * Math.exp(-(y * y) / 4e6);

export interface Hair { y: number; slope: number; sway: number; k: number; turn: number }
/** The hairs that cross the pore, as y over x. The dive ends just above the first. */
export const HAIRS: readonly Hair[] = [
  { y: -12.4, slope: 0.12, sway: 11, k: 1 / 74, turn: 0.35 },
  { y: -118, slope: -0.13, sway: 13, k: 1 / 96, turn: 2 },
];
export const HAIR_HALF = SIZE.hair.wide / 2;
export const HAIR_END = 640;
export const hairY = (h: Hair, x: number): number => h.y + h.slope * x + h.sway * Math.sin(x * h.k + h.turn);
export const hairLean = (h: Hair, x: number): number => h.slope + h.sway * h.k * Math.cos(x * h.k + h.turn);

/** How far (x, y) is from the wall of the nearest of those hairs, and the way to it. */
export function toHair(x: number, y: number): { d: number; up: 1 | -1; hair: Hair } {
  let best = { d: 1e9, up: 1 as 1 | -1, hair: HAIRS[0] };
  for (const h of HAIRS) {
    const off = (y - hairY(h, x)) / Math.hypot(1, hairLean(h, x));
    const d = Math.abs(off) - HAIR_HALF;
    if (d < best.d) best = { d, up: off > 0 ? 1 : -1, hair: h };
  }
  return best;
}

export const PORE = { x: 34, y: -14, w: 292, h: 172 } as const;
/** How far inside the pore's wall, in µm; less than nothing in the solid. */
export function inPore(x: number, y: number): number {
  const [u, v] = [(x - PORE.x) / PORE.w, (y - PORE.y) / PORE.h];
  const a = Math.atan2(v, u);
  return (1 + 0.13 * Math.sin(3 * a + 1) + 0.08 * Math.sin(7 * a + 2.4) + 0.04 * Math.sin(12 * a) - Math.hypot(u, v)) * PORE.h;
}

/** The bubble of air in the pore: how far outside it. */
export const AIR = { x: -52, y: 98, w: 84, h: 47 } as const;
export const outsideAir = (x: number, y: number): number => (Math.hypot((x - AIR.x) / AIR.w, (y - AIR.y) / AIR.h) - 1) * AIR.h;

/** The track the nematode swims, down through the pore, as x over y. */
export const TRACK = { x: 148, sway: 34, k: 1 / 82, from: -2100, to: 2100 } as const;
export const trackX = (y: number): number => TRACK.x + TRACK.sway * Math.sin(y * TRACK.k + 0.6);

/** The fungal thread that is given a name, `s` µm along it; the others are the shader's own. */
export const THREAD = { x: 60, y: 66, turn: -1.1 } as const;
export function threadAt(s: number): [number, number] {
  const [y, c, n] = [24 * Math.sin(s / 100) + 9 * Math.sin(s / 23), Math.cos(THREAD.turn), Math.sin(THREAD.turn)];
  return [THREAD.x + c * s - n * y, THREAD.y + n * s + c * y];
}

/** The earthworm's burrow, as y over x. */
export const BURROW = { y: -62_000, sway: 13_000, k: 1 / 36_000, half: SIZE.worm.wide / 2 + 900 } as const;
export const burrowY = (x: number): number => BURROW.y + BURROW.sway * Math.sin(x * BURROW.k + 2.2);

/** The top of the soil, and where the plant stands on it. */
export const CROWN = -5000;
export const SURFACE = 82_000;

/** One length of root: from (x, y) `r` thick each side to the next. */
export type Length = readonly [x1: number, y1: number, r1: number, x2: number, y2: number, r2: number];

/** The plant's bigger roots, grown from a seed down and out through the spadeful. */
export function rootLengths(): Length[] {
  const rng = makeRng(23);
  const out: Length[] = [];
  const grow = (x: number, y: number, a: number, r: number, n: number, step: number, deep: number) => {
    for (let i = 0; i < n; i++) {
      const [x2, y2] = [x + Math.cos(a) * step, y + Math.sin(a) * step];
      const r2 = Math.max(170, r * 0.86);
      out.push([x, y, r, x2, y2, r2]);
      if (deep > 0 && i > 0 && rng() < 0.75) grow(x2, y2, a + (rng() < 0.5 ? -1 : 1) * (0.7 + rng() * 0.5), r2 * 0.45, 3, step * 0.8, deep - 1);
      [x, y, r] = [x2, y2, r2];
      a += (rng() - 0.5) * 0.55 + (-Math.PI / 2 - a) * 0.1;
    }
  };
  // The one the dive follows comes off this side.
  out.push([-5000, 84_000, 1900, -9000, 63_000, 1300], [-9000, 63_000, 1100, rootAt(ROOT.to), ROOT.to, 300]);
  grow(-5000, 84_000, -2.05, 2300, 8, 21_000, 1);
  grow(-3000, 82_000, -0.5, 1500, 6, 20_000, 1);
  grow(-7000, 82_000, -2.7, 1400, 5, 19_000, 1);
  return out;
}
