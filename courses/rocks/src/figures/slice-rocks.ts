// The rocks of slice.ts, grown on a grid: which crystal each point of the
// slice belongs to, with that crystal's own direction worked out from the
// mineral's indices (slice-optics.ts), and the marks a real slice shows:
// twin stripes, cleavage, cracks, and edges that thin to a wedge. The shapes
// are invented; the optics are not.

import { makeRng } from 'didactics/rng';
import { section, type Vec } from './slice-optics';

export interface Mineral {
  name: string;
  /** Refractive indices along the crystal's three optical directions, smallest first where it has three. */
  n: Vec;
  /** What 0.03 mm lets through of the slow and the fast vibration, red, green and blue. */
  slow: Vec;
  fast: Vec;
  /** The most it can split light, from `n`. */
  most: number;
}
const mineral = (name: string, n: Vec, slow: Vec = [0.97, 0.97, 0.95], fast: Vec = slow): Mineral => ({ name, n, slow, fast, most: Math.max(...n) - Math.min(...n) });

/** Indices rounded from Deer, Howie and Zussman, An Introduction to the Rock-Forming Minerals. */
export const MINERALS = {
  quartz: mineral('quartz', [1.544, 1.544, 1.553], [0.99, 0.99, 0.98]),
  plagioclase: mineral('plagioclase', [1.560, 1.564, 1.569], [0.96, 0.96, 0.94]),
  potash: mineral('potassium feldspar', [1.518, 1.522, 1.525], [0.9, 0.87, 0.83]),
  olivine: mineral('olivine', [1.653, 1.670, 1.689], [0.93, 0.95, 0.86]),
  augite: mineral('augite', [1.688, 1.694, 1.713], [0.82, 0.74, 0.62], [0.8, 0.78, 0.64]),
  diopside: mineral('diopside', [1.670, 1.677, 1.699], [0.62, 0.83, 0.6], [0.68, 0.85, 0.58]),
  enstatite: mineral('enstatite', [1.662, 1.665, 1.671], [0.88, 0.87, 0.8], [0.92, 0.85, 0.78]),
  biotite: mineral('biotite', [1.585, 1.634, 1.635], [0.3, 0.13, 0.04], [0.85, 0.7, 0.42]),
  muscovite: mineral('muscovite', [1.556, 1.588, 1.593], [0.98, 0.98, 0.96]),
  garnet: mineral('garnet', [1.74, 1.74, 1.74], [0.94, 0.68, 0.66]),
  glass: mineral('glass', [1.6, 1.6, 1.6], [0.5, 0.36, 0.24]),
  ore: mineral('iron ore', [2.4, 2.4, 2.4], [0, 0, 0]),
} as const;
export type Key = keyof typeof MINERALS;
export const KEYS = Object.keys(MINERALS) as Key[];

/** One crystal, or one set of its twins: a mineral lying one way. */
export interface Crystal { kind: Key; split: number; slow: number; x: number; y: number; long: number; seed: number; twin: number }

export interface Slice {
  size: number;
  crystals: Crystal[];
  /** Four to a point: the crystal, how clear it is (0 a crack to 1), how thick it is there (an edge thins to a wedge), and how far its direction strays, radians. */
  map: Float32Array;
}

type Rng = () => number;
/** Any direction in space, as three axes at right angles. */
function tumble(rng: Rng): [Vec, Vec, Vec] {
  const [a, b, c] = [rng(), rng() * 2 * Math.PI, rng() * 2 * Math.PI];
  const [x, y, z, w] = [Math.sqrt(1 - a) * Math.sin(b), Math.sqrt(1 - a) * Math.cos(b), Math.sqrt(a) * Math.sin(c), Math.sqrt(a) * Math.cos(c)];
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
  ];
}

const fract = (v: number) => v - Math.floor(v);
/** Random numbers laid out on a square, 256 by 256, for `hash` to look up: far quicker than working them out. */
const DICE = (() => { const rng = makeRng(8); return Float32Array.from({ length: 65536 }, () => rng()); })();
const hash = (x: number, y: number, s: number) => DICE[((x + s * 57) & 255) | (((y + s * 131) & 255) << 8)];
/** Smooth noise, 0 to 1, its bumps one unit apart. */
export function noise(x: number, y: number, s = 0): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  let u = x - i;
  let v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const a = hash(i, j, s);
  const b = hash(i + 1, j, s);
  const c = hash(i, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + hash(i + 1, j + 1, s)) * u * v;
}
/** How far a point is from the nearest crack of an angular network, 0 to about 1, its pieces one unit across. */
function shards(x: number, y: number, s: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  let a = 9;
  let b = 9;
  let ai = 0;
  let bi = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
    const h = hash(i + p, j + q, s);
    const dx = i + p + 0.12 + 0.76 * h - x;
    const dy = j + q + 0.12 + 0.76 * hash(i + p, j + q, s + 1) - y;
    const d = dx * dx + dy * dy;
    if (d < a) { b = a; bi = ai; a = d; ai = h; } else if (d < b) { b = d; bi = h; }
  }
  // About half of the joins never cracked.
  return fract((ai + bi) * 7.3) < 0.45 ? 1 : Math.sqrt(b) - Math.sqrt(a);
}
const step = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export interface Seed { x: number; y: number; kind: Key; pull?: number }
/** A crystal with flat sides: `half` long and `wide` across, its ends cut back by `cut`, corners rounded by `round`, cut from the crystal the way that splits light by at least `show` of the most it can. */
export interface Lath { x: number; y: number; half: number; wide: number; long: number; kind: Key; cut?: number; round?: number; show?: number }
export interface Plan { seeds: Seed[]; laths: Lath[]; warp: number; spin?: number }

/** Grow a plan into a slice `size` points across; places in the plan run from -1 to 1. */
export function grow(plan: Plan, size: number, seed: number): Slice {
  const work = growing(plan, size, seed);
  for (;;) { const k = work.next(); if (k.done) return k.value; }
}
/** The same a little at a time, so that a page can draw and answer a finger between the pieces. */
export function* growing(plan: Plan, size: number, seed: number): Generator<void, Slice> {
  const rng = makeRng(seed);
  const crystals: Crystal[] = [];
  const add = (kind: Key, x: number, y: number, long: number, least = 0): number => {
    const m = MINERALS[kind];
    let cut = section(m.n, tumble(rng));
    while (cut.split < m.most * least) cut = section(m.n, tumble(rng));
    const at = crystals.length;
    const c: Crystal = { kind, ...cut, x, y, long, seed: Math.floor(rng() * 256) / 256, twin: 0 };
    if (kind === 'biotite' || kind === 'muscovite') Object.assign(c, section(m.n, [[-Math.sin(long), Math.cos(long), 0], [Math.cos(long), Math.sin(long), 0], [0, 0, 1]]));
    crystals.push(c);
    if (kind === 'plagioclase') {
      // Albite twins: alternate layers lean the same amount either side of the length of the crystal.
      const lean = 0.18 + rng() * 0.4;
      c.split = m.most * (0.62 + 0.38 * rng());
      c.slow = long + Math.PI / 2 + lean;
      c.twin = 1;
      crystals.push({ ...c, twin: 0, slow: long + Math.PI / 2 - lean, split: c.split * (0.86 + 0.14 * rng()) });
    }
    return at;
  };
  const map = new Float32Array(size * size * 4);
  const owner = new Int16Array(size * size).fill(-1);
  const edge = new Float32Array(size * size);
  const px = 2 / size;

  // The ground of the rock: every point goes to the seed nearest it, by way of a warp that bends the edges.
  const own = plan.seeds.map((s) => add(s.kind, s.x, s.y, rng() * Math.PI));
  const cells = 26;
  const bins: number[][] = Array.from({ length: cells * cells }, () => []);
  const bin = (v: number) => Math.max(0, Math.min(cells - 1, Math.floor((v + 1.1) / 2.2 * cells)));
  plan.seeds.forEach((s, i) => bins[bin(s.y) * cells + bin(s.x)].push(i));
  const reach = Math.max(2, Math.ceil(2.6 / Math.sqrt(plan.seeds.length) / (2.2 / cells)));
  // The seeds near each bin, gathered once.
  const near = bins.map((_, b) => {
    const [bx, by, out] = [b % cells, Math.floor(b / cells), [] as number[]];
    for (let j = Math.max(0, by - reach); j <= Math.min(cells - 1, by + reach); j++) for (let i = Math.max(0, bx - reach); i <= Math.min(cells - 1, bx + reach); i++) out.push(...bins[j * cells + i]);
    return out;
  });
  const inside = (x: number, y: number) => x * x + y * y < 1.02;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    if (!i && j % 8 === 0) yield;
    const x = (i + 0.5) * px - 1;
    const y = (j + 0.5) * px - 1;
    if (!inside(x, y)) continue;
    const w = plan.warp;
    const u = x + w * (noise(x * 7, y * 7, 1) - 0.5) + w * 0.3 * (noise(x * 23, y * 23, 3) - 0.5);
    const v = y + w * (noise(x * 7, y * 7, 2) - 0.5) + w * 0.3 * (noise(x * 23, y * 23, 4) - 0.5);
    let a = 9;
    let b = 9;
    let who = 0;
    let next = 0;
    for (const k of near[bin(v) * cells + bin(u)]) {
      const s = plan.seeds[k];
      const d = (u - s.x) ** 2 + (v - s.y) ** 2 - (s.pull ?? 0);
      if (d < a) { b = a; next = who; a = d; who = k; } else if (d < b) { b = d; next = k; }
    }
    const p = j * size + i;
    owner[p] = own[who];
    const s = plan.seeds[who];
    const t = plan.seeds[next];
    const dx = s.x - t.x;
    const dy = s.y - t.y;
    // Glass has no grains, so nothing parts one patch of it from the next.
    edge[p] = s.kind === 'glass' && t.kind === 'glass' ? 1 : (b - a) / 2 / Math.max(0.02, Math.sqrt(dx * dx + dy * dy));
  }

  // Crystals with faces of their own, over the ground.
  for (const l of plan.laths) {
    yield;
    const id = add(l.kind, l.x, l.y, l.long, l.show);
    const [co, si] = [Math.cos(l.long), Math.sin(l.long)];
    const r = Math.hypot(l.half, l.wide) + 0.02;
    const [x0, x1, y0, y1] = [l.x - r, l.x + r, l.y - r, l.y + r].map((v) => Math.max(0, Math.min(size - 1, Math.round((v + 1) / px))));
    const sheets = l.kind === 'biotite' || l.kind === 'muscovite';
    const tilt = (rng() - 0.5) * 0.7;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const x = (i + 0.5) * px - 1;
      const y = (j + 0.5) * px - 1;
      if (!inside(x, y)) continue;
      const wob = plan.warp * (noise(x * 24, y * 24, id) - 0.5);
      const v = -(x - l.x) * si + (y - l.y) * co + wob * 0.05;
      const u = (x - l.x) * co + (y - l.y) * si + wob * 0.2 + (sheets ? 0.05 * (noise(v * 90, 0, id) - 0.5) : 0);
      const ends = l.half - Math.abs(u + v * tilt) - (l.cut ?? 0) * Math.abs(v);
      const sides = l.wide - Math.abs(v);
      let d = Math.min(ends, sides);
      const q = l.round ?? 0;
      if (q && ends < q && sides < q) d = q - Math.hypot(q - ends, q - sides);
      if (d > 0) { owner[j * size + i] = id; edge[j * size + i] = d; }
    }
  }

  for (let p = 0; p < size * size; p++) {
    if (p % (size * 8) === 0) yield;
    if (owner[p] < 0) continue;
    marks(crystals, owner[p], ((p % size) + 0.5) * px - 1, (Math.floor(p / size) + 0.5) * px - 1, edge[p], map, p * 4);
  }
  return { size, crystals, map };
}

/** The marks inside a crystal at a point `d` from its edge, written to the map. */
function marks(crystals: Crystal[], id: number, x: number, y: number, d: number, out: Float32Array, to: number): void {
  const c = crystals[id];
  const s = c.seed * 256;
  const co = Math.cos(c.long);
  const si = Math.sin(c.long);
  const u = (x - c.x) * co + (y - c.y) * si;
  const v = -(x - c.x) * si + (y - c.y) * co;
  let clear = 0.35 + 0.65 * step(0, 0.007, d);
  let wedge = 0.25 + 0.75 * step(0, 0.012 + 0.03 * c.seed, d);
  let stray = 0;
  /** Lines `gap` apart along the crystal, broken here and there: cleavage. */
  const lines = (at: number, along: number, gap: number, dark: number) => {
    const k = at / gap + 0.3 * noise(along * 9, at * 20, s);
    const off = Math.abs(fract(k) - 0.5) * gap;
    const there = noise(along * 7 + Math.floor(k) * 3.7, Math.floor(k), s) > 0.42 ? 1 : 0;
    clear *= 1 - dark * there * (1 - step(0.001, 0.0042, off));
  };
  /** An angular network of fractures, `scale` pieces to the half width, each a hairline that thins the slice beside it. */
  const cracks = (scale: number, dark: number) => {
    const bend = 0.5 * noise(x * scale * 3, y * scale * 3, s);
    const off = shards(x * scale + bend, y * scale - bend, s) / scale;
    clear *= 1 - dark * (1 - step(0.0015, 0.0055, off));
    wedge *= 1 - 0.4 * (1 - step(0.003, 0.012, off));
  };
  switch (c.kind) {
    case 'plagioclase': {
      const wide = 0.011 + 0.018 * c.seed;
      const k = v / wide + 0.6 * noise(v * 40, 0, s);
      // Thick layers and thin ones by turns, some of them stopping short.
      const thin = 0.22 + 0.5 * hash(Math.floor(k), 3, s);
      if (fract(k) < thin && noise(u * 5, Math.floor(k) * 5.1, s) > 0.26) id += 1;
      stray = 0.14 * (noise(u * 6, v * 6, s) - 0.5) + 0.9 * Math.max(0, 0.02 - d);
      break;
    }
    case 'potash': {
      // Microcline's tartan: two sets of twins at right angles, each a spindle that fades in and out.
      stray = 0.42 * (step(0.38, 0.62, noise(u * 58, v * 6, s)) + step(0.38, 0.62, noise(u * 6, v * 58, s + 1)) - 1);
      clear *= 0.9 + 0.1 * noise(x * 60, y * 60, s);
      break;
    }
    case 'quartz': stray = 0.3 * (noise(u * 3, v * 1.4, s) - 0.5); break;
    case 'olivine': cracks(7, 0.75); break;
    case 'garnet': cracks(9, 0.55); break;
    case 'augite':
    case 'diopside':
      lines(v, u, 0.021, 0.5);
      if (c.seed > 0.45) lines(u * 0.98 + v * 0.17, v, 0.024, 0.45);
      stray = 0.22 * (step(0.02, 0.05, d) - 0.5);
      wedge *= 0.88 + 0.12 * step(0.01, 0.06, d);
      break;
    case 'enstatite': lines(v, u, 0.017, 0.42); break;
    case 'biotite': lines(v, u, 0.01, 0.42); stray = 0.12 * (noise(u * 26, v * 60, s) - 0.5); wedge *= 0.86 + 0.2 * noise(u * 30, v * 60, s); break;
    case 'muscovite': lines(v, u, 0.011, 0.3); wedge *= 0.93 + 0.07 * noise(u * 14, v * 60, s); break;
  }
  out[to] = id;
  out[to + 1] = clear;
  out[to + 2] = wedge;
  out[to + 3] = stray;
}
