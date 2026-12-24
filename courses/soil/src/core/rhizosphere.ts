// The feeding round a root, for lesson 3's dive: sugar leaks from the root's
// surface, bacteria eat it and take nitrogen up to grow, grazers (protozoa and
// nematodes) eat bacteria and give most of that nitrogen back, and the root
// takes it. Pure TypeScript, no DOM; and the true sizes, speeds and zoom the
// dive is drawn with.
//
// One line of water from the root's surface outward, in cells of 10 µm. Sugar
// and ammonium spread by diffusion; bacteria drift up the sugar (chemotaxis)
// and grazers up the bacteria. Everything is carbon or nitrogen in µg per cm³
// of water, distance in µm, time in hours.
//
// Left out: fungi, dead plant matter, air and drying, and who eats the grazers.

/** Cells of the line, and their width in µm. */
export const CELLS = 24;
export const STEP = 10;

/** Carbon to one of nitrogen in the body, and the share of eaten carbon burned: the numbers of the lesson's note on the microbial loop. */
export const CN = { bacteria: 5, grazer: 10 } as const;
export const BURNED = 0.5;
/** Carbon in one soil bacterium, µg (100 femtograms). */
export const CELL_C = 1e-7;

/** The share of the nitrogen in its food a grazer gives back. */
export const givesBack = (): number => 1 - ((1 - BURNED) * CN.bacteria) / CN.grazer;

const RATE = {
  /** Sugar carbon leaving the root, µg per cm² of surface an hour. */
  leak: 0.62,
  /** Fastest growth of the bacteria an hour, and the sugar and ammonium at which it is halved. */
  grow: 0.25, halfSugar: 3, halfNitrogen: 0.05,
  /** Sugar carbon that ends in the cell. */
  yield: 0.4,
  /** Bacteria that die uneaten, an hour, and the share of their nitrogen that comes free soon; the rest stays in what is left of them. */
  die: 0.01, frees: 0.3,
  /** What a grazer eats of its own weight an hour at best, the bacteria at which that is halved, and those in pores too small to enter. */
  graze: 0.22, halfPrey: 160, hidden: 12,
  grazerDies: 0.04,
  /** Ammonium that rotting organic matter frees all through the soil, µg/cm³ an hour. */
  soil: 0.25,
  /** The share of their nitrogen that growing bacteria pull from organic matter themselves, which a root cannot do. */
  mined: 0.6,
  /** The root's uptake: µm an hour of water cleared. */
  uptake: 9000,
} as const;
/** Spreading, µm² an hour. Sugar and ammonium in water between grains; bacteria mostly stuck, a few swimming; grazers creeping. */
const SPREAD = { sugar: 1e5, nitrogen: 3e5, bacteria: 60, grazers: 300 } as const;
/** Drift up a gradient, µm² an hour for each e-fold. */
const TAXIS = { bacteria: 140, grazers: 380 } as const;

export interface Pore {
  sugar: Float64Array;
  /** Carbon in bacteria and in grazers. */
  bacteria: Float64Array;
  grazers: Float64Array;
  nitrogen: Float64Array;
  hours: number;
  /** Nitrogen the root is taking, µg per cm² an hour. */
  taken: number;
  /** Nitrogen the grazers are giving back, the same units over the whole line. */
  returned: number;
}

export interface Care { sugar: boolean; grazers: boolean }

const cells = (v: number) => new Float64Array(CELLS).fill(v);

/** Diffusion with sources and uptake, one implicit step: a·new[i-1] + b·new[i] + c·new[i+1] = d. */
function solve(a: Float64Array, b: Float64Array, c: Float64Array, d: Float64Array): void {
  for (let i = 1; i < CELLS; i++) {
    const m = a[i] / b[i - 1];
    b[i] -= m * c[i - 1];
    d[i] -= m * d[i - 1];
  }
  d[CELLS - 1] /= b[CELLS - 1];
  for (let i = CELLS - 2; i >= 0; i--) d[i] = (d[i] - c[i] * d[i + 1]) / b[i];
}

const [A, B, C] = [cells(0), cells(0), cells(0)];
/** `v` after `dt`: spread, plus `made`, less `lost` times itself; `root` is uptake at the surface. The far end is closed, halfway to the next root. */
function diffuse(v: Float64Array, spread: number, dt: number, made: (i: number) => number, lost: (i: number) => number, root = 0): void {
  const k = (spread * dt) / (STEP * STEP);
  for (let i = 0; i < CELLS; i++) {
    const [l, r] = [i ? k : 0, i < CELLS - 1 ? k : 0];
    A[i] = -l;
    C[i] = -r;
    B[i] = 1 + l + r + lost(i) * dt + (i ? 0 : (root * dt) / STEP);
    v[i] += made(i) * dt;
  }
  solve(A, B, C, v);
}

/** Living things creep along the line: spread, and drift toward more of `lure`. Nothing leaves at either end. */
function creep(v: Float64Array, spread: number, taxis: number, lure: Float64Array, half: number, dt: number): void {
  let from = 0;
  for (let i = 0; i < CELLS; i++) {
    let out = 0;
    if (i < CELLS - 1) {
      const pull = (taxis * Math.log((lure[i + 1] + half) / (lure[i] + half))) / STEP;
      out = ((spread * (v[i] - v[i + 1])) / STEP + (pull > 0 ? pull * v[i] : pull * v[i + 1])) * (dt / STEP);
    }
    const here = v[i];
    v[i] = Math.max(0, here + from - out);
    from = out;
  }
}

/** One step of `dt` hours (0.1 or less). */
export function step(p: Pore, care: Care, dt: number): void {
  const { sugar: s, bacteria: b, grazers: g, nitrogen: n } = p;
  const grown = cells(0);
  const freed = cells(0);
  const ate = cells(0);
  const taking = cells(0);
  let back = 0;
  for (let i = 0; i < CELLS; i++) {
    // Short of nitrogen they grow slowly, but go on burning sugar.
    const fed = s[i] / (RATE.halfSugar + s[i]);
    ate[i] = (RATE.grow * fed * b[i]) / RATE.yield;
    const free = n[i] / (RATE.halfNitrogen + n[i]);
    grown[i] = RATE.grow * fed * (RATE.mined + (1 - RATE.mined) * free) * b[i];
    taking[i] = (RATE.grow * fed * (1 - RATE.mined) * free * b[i]) / CN.bacteria;
    const prey = Math.max(0, b[i] - RATE.hidden);
    const eaten = (RATE.graze * prey * g[i]) / (RATE.halfPrey + prey);
    const [died, lost] = [RATE.die * b[i], RATE.grazerDies * g[i]];
    b[i] += (grown[i] - eaten - died) * dt;
    g[i] += ((1 - BURNED) * eaten - lost) * dt;
    const given = (eaten / CN.bacteria) * givesBack();
    freed[i] = given + (RATE.frees * died) / CN.bacteria + lost / CN.grazer;
    back += given * STEP * 1e-4;
  }
  creep(b, SPREAD.bacteria, TAXIS.bacteria, s, RATE.halfSugar, dt);
  creep(g, SPREAD.grazers, TAXIS.grazers, b, 20, dt);
  // Uptake is taken in proportion to what is there now, so nothing goes below zero.
  diffuse(s, SPREAD.sugar, dt, (i) => (i || !care.sugar ? 0 : RATE.leak / (STEP * 1e-4)), (i) => ate[i] / Math.max(1e-9, s[i]));
  diffuse(n, SPREAD.nitrogen, dt, (i) => freed[i] + RATE.soil, (i) => taking[i] / Math.max(1e-9, n[i]), RATE.uptake);
  p.taken = RATE.uptake * n[0] * 1e-4;
  p.returned = back;
  p.hours += dt;
}

export function run(p: Pore, care: Care, hours: number): void {
  for (let left = hours; left > 1e-9; left -= 0.1) step(p, care, Math.min(0.1, left));
}

/** Where the line comes to rest after 90 days, cell by cell: what `grow` below ends at, kept here because working it out would hold up the page. A test checks it. */
const REST = {
  sugar: [5.569, 5.017, 4.522, 4.079, 3.682, 3.326, 3.007, 2.722, 2.467, 2.241, 2.039, 1.861, 1.704, 1.566, 1.445, 1.34, 1.25, 1.174, 1.11, 1.058, 1.017, 0.9868, 0.9668, 0.9569],
  bacteria: [166.7, 148.7, 136.1, 126.8, 119.4, 113.3, 108, 103.3, 98.92, 94.89, 91.13, 87.62, 84.35, 81.32, 78.54, 76.01, 73.74, 71.73, 70, 68.55, 67.38, 66.5, 65.91, 65.61],
  grazers: [205.9, 181.7, 164, 150.3, 138.9, 129.1, 120.2, 112.2, 104.7, 97.8, 91.38, 85.44, 79.98, 75.01, 70.51, 66.49, 62.94, 59.85, 57.23, 55.05, 53.32, 52.02, 51.16, 50.73],
  nitrogen: [0.03621, 0.04587, 0.05456, 0.06241, 0.06953, 0.076, 0.08188, 0.08722, 0.09207, 0.09647, 0.1004, 0.104, 0.1072, 0.1101, 0.1127, 0.1149, 0.1169, 0.1186, 0.12, 0.1212, 0.1221, 0.1228, 0.1232, 0.1235],
} as const;
/** `days` from a thin, even start, with sugar leaking and grazers there. */
export function grow(days: number): Pore {
  const p: Pore = { sugar: cells(1), bacteria: cells(60), grazers: cells(15), nitrogen: cells(0.1), hours: 0, taken: 0, returned: 0 };
  run(p, { sugar: true, grazers: true }, 24 * days);
  return p;
}
let settled: Pore | null = null;
/** The water round a root that has been leaking for months, grazers and all. */
export function settle(): Pore {
  if (!settled) {
    const [sugar, bacteria, grazers, nitrogen] = [REST.sugar, REST.bacteria, REST.grazers, REST.nitrogen].map((v) => Float64Array.from(v));
    settled = { sugar, bacteria, grazers, nitrogen, hours: 0, taken: 0, returned: 0 };
    step(settled, { sugar: true, grazers: true }, 0.1);
    settled.hours = 0;
  }
  return copy(settled);
}
export const copy = (p: Pore): Pore => ({ ...p, sugar: p.sugar.slice(), bacteria: p.bacteria.slice(), grazers: p.grazers.slice(), nitrogen: p.nitrogen.slice() });

/** Take the grazers out, or let a few back in from the soil around. */
export function setGrazers(p: Pore, there: boolean): void {
  p.grazers.fill(there ? 6 : 0);
}

/** A value between the cells, `d` µm from the root's surface. */
export function valueAt(v: Float64Array, d: number): number {
  const x = Math.max(0, Math.min(CELLS - 1, d / STEP - 0.5));
  const i = Math.min(CELLS - 2, Math.floor(x));
  return v[i] + (v[i + 1] - v[i]) * (x - i);
}
export const total = (v: Float64Array): number => v.reduce((a, x) => a + x, 0);
/** Bacteria in a cubic µm of water, `d` µm out. */
export const crowd = (p: Pore, d: number): number => valueAt(p.bacteria, d) / CELL_C / 1e12;

// ---- True sizes and speeds ---------------------------------------------------------

/** Everything the dive draws, in µm: how wide, and how long where that differs. */
export const SIZE = {
  worm: { wide: 5000, long: 100_000 },
  nematode: { wide: 24, long: 620 },
  root: { wide: 360 },
  hair: { wide: 12 },
  thread: { wide: 4 },
  amoeba: { wide: 34 },
  flagellate: { wide: 7, long: 11 },
  bacterium: { wide: 0.8, long: 2 },
  sand: { wide: 420 },
  silt: { wide: 45 },
  clay: { wide: 1.5 },
} as const;

/** How fast they go, µm a second. */
export const SPEED = { worm: 2000, nematode: 150, amoeba: 1, flagellate: 40, bacterium: 20 } as const;

/** The widest view, a spadeful cut open, and the closest, µm across. */
export const WIDEST = 240_000;
export const CLOSEST = 12;

/** How long a thing of `um` is on a picture `w` units across that shows `view` µm. */
export const drawn = (um: number, view: number, w: number): number => (um * w) / view;

/** The round length for a scale bar: the longest of 1, 2 or 5 times a power of ten that is under `share` of the view. */
export function barFor(view: number, share = 0.28): number {
  const most = view * share;
  const ten = 10 ** Math.floor(Math.log10(most));
  return [5, 2, 1].map((k) => k * ten).find((v) => v <= most * 1.0001) ?? ten;
}
/** A length in words: 240 mm, 1.2 mm, 300 µm. */
export function lengthOf(um: number): string {
  if (um >= 10_000) return `${Math.round(um / 1000)} mm`;
  if (um >= 1000) return `${Number((um / 1000).toPrecision(2))} mm`;
  return `${um >= 10 ? Math.round(um) : Number(um.toPrecision(2))} µm`;
}
