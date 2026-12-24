// The shape of the mouth and throat for the mouth figure, cut down the middle,
// in centimeters: x forward from the back wall of the throat, y down from the
// roof of the mouth. The tongue is one soft body the reader moves. What is
// drawn is what is measured: the open width is taken along lines across the
// way through, and the sound is worked out from those widths (tract-sound.ts).

import type { Tube } from './tract-sound';

export type P = readonly [number, number];
/** The middle of the tongue, the gap between the lips (cm), and how far they are pushed out and rounded (0 to 1). */
export interface Pose { x: number; y: number; open: number; round: number }

/** Mouth at rest: a tube of nearly one width. */
export const REST: Pose = { x: 4.4, y: 4, open: 1.25, round: 0.25 };
const TONGUE = 2.05;
/** The narrowest the figure lets the tongue make the way through: closer than this, breath hisses. */
const NARROW = 0.26;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** How far the jaw has swung down, radians about the hinge. */
export const HINGE: P = [0.6, -1.6];
export const jawOf = (p: Pose) => clamp((p.open - 0.55) * 0.085 + Math.max(0, p.y - 3.6) * 0.035, 0, 0.21);
export const swing = ([x, y]: P, a: number): P => {
  const [dx, dy, c, s] = [x - HINGE[0], y - HINGE[1], Math.cos(a), Math.sin(a)];
  return [HINGE[0] + dx * c - dy * s, HINGE[1] + dx * s + dy * c];
};

/** The fixed side, folds to front teeth: the back of the throat, the soft palate shut against it, the hard palate. */
export const WALL: readonly P[] = [
  [0.55, 10.1], [0.5, 9.3], [0.18, 8.4], [0, 7.2], [-0.04, 5.8], [0, 4.4], [0.1, 3.4], [0.34, 2.55], [0.8, 1.8], [1.42, 1.2], [2.15, 0.72], [3, 0.34], [3.9, 0.1], [4.8, 0], [5.7, 0.06], [6.5, 0.3], [7.15, 0.7], [7.6, 1.2], [7.85, 1.75],
];

/** Lines across the way through: where each starts, and the way it points, away from the wall. */
const LINES = 36;
const across = (() => {
  // The middle of the way through at rest, from the folds up and round to the teeth.
  const mid: P[] = [[1.25, 9.9], [1.15, 8.1], [1.0, 6.4], [1.0, 4.8], [1.2, 3.5], [1.7, 2.45], [2.6, 1.7], [3.7, 1.25], [4.9, 1.15], [6.1, 1.35], [7.1, 1.75], [7.95, 2.15]];
  const at: P[] = [];
  const run = mid.slice(1).map((q, i) => Math.hypot(q[0] - mid[i][0], q[1] - mid[i][1]));
  const long = run.reduce((a, b) => a + b, 0);
  for (let k = 0; k < LINES; k++) {
    let d = (long * k) / (LINES - 1);
    let i = 0;
    while (i < run.length - 1 && d > run[i]) d -= run[i++];
    const f = d / run[i];
    at.push([mid[i][0] + (mid[i + 1][0] - mid[i][0]) * f, mid[i][1] + (mid[i + 1][1] - mid[i][1]) * f]);
  }
  return at.map((q, k) => {
    const [a, b] = [at[Math.max(0, k - 2)], at[Math.min(LINES - 1, k + 2)]];
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const way: P = [-(b[1] - a[1]) / n, (b[0] - a[0]) / n];
    // Back along the line to the wall.
    let from: P = q;
    let near = Infinity;
    for (let i = 0; i < WALL.length - 1; i++) {
      const [p, r] = [WALL[i], WALL[i + 1]];
      const [ex, ey] = [r[0] - p[0], r[1] - p[1]];
      const det = -way[0] * ey + way[1] * ex;
      const [wx, wy] = [p[0] - q[0], p[1] - q[1]];
      const t = (-wx * ey + wy * ex) / det;
      const u = (way[0] * wy - way[1] * wx) / det;
      if (u >= -0.02 && u <= 1.02 && Math.abs(t) < Math.abs(near) && t < 0.3) { near = t; from = [q[0] + way[0] * t, q[1] + way[1] * t]; }
    }
    return { from, way };
  });
})();

/** How far a point is outside a rod from a to b, its radius going from ra to rb. */
const rod = (x: number, y: number, a: P, b: P, ra: number, rb: number) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k) - ra - (rb - ra) * k;
};
const soft = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); };

export interface Tract {
  /** The two sides of the way through, folds to lips, point for point. */
  wall: P[];
  flesh: P[];
  tube: Tube;
  /** The jaw's swing, and the tongue's tip. */
  jaw: number;
  tip: P;
}

/** The way through for a pose. */
export function tract(p: Pose): Tract {
  const jaw = jawOf(p);
  const high = clamp((4.2 - p.y) / 1.8, 0, 1);
  const front = clamp((p.x - 3) / 2.4, 0, 1);
  const tip = swing([7.2 + front * 0.1 - p.round * 0.35, 2.75 - high * front * 0.35], jaw);
  const root: P = [2.75 + (p.x - 3.9) * 0.4, 8.7];
  const [ja, jb] = [swing([7.35, 3.05], jaw), swing([4.6, 5.2], jaw)];
  const flesh = (x: number, y: number) => {
    const body = Math.hypot(x - p.x, y - p.y) - TONGUE;
    const blade = rod(x, y, [p.x, p.y], tip, TONGUE * 0.9, 0.36);
    const low = rod(x, y, [p.x, p.y], root, TONGUE * 0.88, 1.12);
    const neck = rod(x, y, root, [2.85, 11.4], 1.12, 0.95);
    return soft(soft(soft(body, blade, 0.5), soft(low, neck, 0.6), 0.5), rod(x, y, ja, jb, 0.4, 1), 0.7);
  };
  const wall: P[] = [];
  const inner: P[] = [];
  const width: number[] = [];
  across.forEach(({ from, way }) => {
    let d = 0.04;
    for (let i = 0; i < 26; i++) { const g = flesh(from[0] + way[0] * d, from[1] + way[1] * d); if (g < 0.004) break; d += g * 0.92; }
    d = Math.min(d, 4.2);
    wall.push(from);
    inner.push([from[0] + way[0] * d, from[1] + way[1] * d]);
    width.push(d);
  });
  // From the teeth out through the lips, which close down on the opening the reader sets.
  const out = 8.35 + 0.55 + p.round * 0.75;
  const ajar = swing([7.95, 2.3], jaw)[1] - 1.75;
  const LIP = 5;
  for (let k = 1; k <= LIP; k++) {
    const f = k / LIP;
    const e = f * f * (3 - 2 * f);
    const x = 7.95 + (out - 7.95) * f;
    const h = Math.max(0.3, ajar) * (1 - e) + p.open * e;
    const top = 1.75 + 0.12 * e;
    wall.push([x, top]);
    inner.push([x + 0.05 * e, top + h]);
    width.push(h);
  }
  // From width to area: the throat and mouth are about as wide across as a rounded slot (area = k × width^1.5), the lips an oval.
  const n = width.length;
  const area = width.map((d, i) => {
    const f = i / (LINES - 1);
    const slot = Math.max(0.12, (f < 0.08 ? 1.3 : f < 0.5 ? 1.75 : 1.75 + 0.35 * (f - 0.5)) * d ** 1.5);
    if (i < LINES) return slot;
    const e = (i - LINES + 1) / LIP;
    const oval = (Math.PI / 4) * d * (3.6 * (1 - p.round) + 0.95 * p.round);
    return slot * (1 - e) + oval * e;
  });
  const mid = wall.map((a, i): P => [(a[0] + inner[i][0]) / 2, (a[1] + inner[i][1]) / 2]);
  const length: number[] = [];
  const mean: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    length.push(Math.hypot(mid[i + 1][0] - mid[i][0], mid[i + 1][1] - mid[i][1]));
    mean.push((area[i] + area[i + 1]) / 2);
  }
  return { wall, flesh: inner, tube: { length, area: mean }, jaw, tip };
}

/** The nearest pose a mouth can take: the tongue slides along the roof and the back of the throat, and never quite shuts them. */
export function reach(p: Pose): Pose {
  let [x, y] = [clamp(p.x, 2.2, 5.6), clamp(p.y, 2, 5.7)];
  for (let k = 0; k < 6; k++) {
    for (let i = 0; i < WALL.length - 1; i++) {
      const [a, b] = [WALL[i], WALL[i + 1]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
      const [ex, ey] = [x - a[0] - dx * u, y - a[1] - dy * u];
      const d = Math.hypot(ex, ey);
      const short = TONGUE + NARROW - d;
      if (short > 0) { x += (ex / d) * short; y += (ey / d) * short; }
    }
  }
  return { x, y, open: clamp(p.open, 0.35, 2.1), round: clamp(p.round, 0, 1) };
}

/** Average vowels of 33 men, in Hz (Peterson and Barney, 1952), and the vowel of an even tube. */
export const SAID: readonly { name: string; as: string; f1: number; f2: number }[] = [
  { name: 'ee', as: 'heed', f1: 270, f2: 2290 },
  { name: 'ih', as: 'hid', f1: 390, f2: 1990 },
  { name: 'eh', as: 'head', f1: 530, f2: 1840 },
  { name: 'a', as: 'had', f1: 660, f2: 1720 },
  { name: 'ah', as: 'father', f1: 730, f2: 1090 },
  { name: 'aw', as: 'law', f1: 570, f2: 840 },
  { name: 'oo', as: 'who', f1: 300, f2: 870 },
  { name: 'uh', as: 'about', f1: 500, f2: 1500 },
];

/** The vowel two peaks are nearest, by ratio, and how far off it they are (0.2 is about a fifth). */
export function heard(f1: number, f2: number): { name: string; as: string; off: number } {
  return SAID.map((v) => ({ name: v.name, as: v.as, off: Math.hypot(Math.log(f1 / v.f1), Math.log(f2 / v.f2) * 1.2) })).reduce((a, b) => (b.off < a.off ? b : a));
}
