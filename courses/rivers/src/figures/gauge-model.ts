// The numbers behind the creek-gauging figures (gauge.ts).

/** Cubic feet a second in one cubic metre a second. */
export const CFS = 35.315;

// ---------------------------------------------------------------------------
// Speed down through the depth: the log profile over a rough bed.

/** ln(depth / roughness length) for the model bed: set so the average is 0.8 of the surface speed. */
export const LOGD = 5;

/** Speed at height `z` above the bed, as a fraction of the depth (0 to 1), relative to the surface speed. */
export const profileSpeed = (z: number) => Math.max(0, (LOGD + Math.log(Math.max(z, Math.exp(-LOGD)))) / LOGD);

/** The average of the profile over the whole depth, relative to the surface speed. */
export function profileMean(n = 2000): number {
  let s = 0;
  for (let i = 0; i < n; i++) s += profileSpeed((i + 0.5) / n);
  return s / n;
}

// ---------------------------------------------------------------------------
// A creek's discharge, panel by panel (the midsection method). Six points
// half a metre apart across a 3 m creek; the speed at each grows with its
// depth (as d^(2/3), Manning's rule), scaled so the deepest point's average
// speed is 0.8 of the orange's.

export const WIDTH = 3;
export const PANEL = 0.5;
export const STATIONS = [0.25, 0.75, 1.25, 1.75, 2.25, 2.75];
/** A summer measurement, cm: shallow at the banks, deepest just right of the middle. */
export const SUMMER_CM = [6, 16, 30, 34, 20, 8];
/** The orange's time over 10 m in summer, s. */
export const SUMMER_S = 25;

export interface Section { q: number[]; v: number[]; area: number; total: number; quick: number; middle: number }

/** Discharge through each panel (m³/s) from depths `d` (m) at the stations and the orange's surface speed (m/s). */
export function section(d: readonly number[], surface: number): Section {
  const dmax = Math.max(...d, 1e-6);
  const v = d.map((x) => 0.8 * surface * Math.pow(x / dmax, 2 / 3));
  const q = d.map((x, i) => PANEL * x * v[i]);
  const total = q.reduce((a, b) => a + b, 0);
  const area = d.reduce((a, b) => a + PANEL * b, 0);
  const meanDepth = area / WIDTH;
  return { q, v, area, total, quick: 0.8 * surface * WIDTH * meanDepth, middle: total ? (q[2] + q[3]) / total : 0 };
}

// ---------------------------------------------------------------------------
// A rating curve: discharge from stage, Q = C (h − e)^b, where e is the
// stage at which the water stops flowing over the gravel bar below the gauge.

export interface Rating { C: number; e: number; b: number }

/** A model river gauge, about the size of a big Puget Sound river. */
export const RIVER: Rating = { C: 120, e: 2, b: 1.9 };
/** The same gauge after a flood has built up the gravel bar that controls it. */
export const SHIFTED: Rating = { C: 120, e: 2.6, b: 1.9 };
/** A model city creek. */
export const CREEK: Rating = { C: 5, e: 0.5, b: 2.5 };

/** Discharge in cfs at stage `h` ft. */
export const rate = (r: Rating, h: number) => (h <= r.e ? 0 : r.C * Math.pow(h - r.e, r.b));
/** Stage in ft for a discharge in cfs. */
export const stageFor = (r: Rating, q: number) => r.e + Math.pow(Math.max(0, q) / r.C, 1 / r.b);

/** Field measurements, as a hydrographer's visits would leave them: stage ft, cfs. */
export const MEASURED: readonly [number, number][] = [[3.1, 140], [3.7, 330], [4.4, 610], [5.2, 1180], [6.6, 2150], [7.9, 3510], [9.8, 6200], [12.4, 10800], [15.8, 17900]];
export const MEASURED_AFTER: readonly [number, number][] = [[4.0, 240], [6.1, 1400], [8.3, 3300]];

// ---------------------------------------------------------------------------
// A storm going by: rain over three days, and the flow at a gauge on a
// small city creek and on a big river. Each basin is a cascade of linear
// reservoirs (Nash's unit hydrograph): the water from the far parts of a big
// basin takes many hours to arrive.

export interface Basin { name: string; /** km² */ area: number; /** share of rain that runs off */ runoff: number; /** reservoirs */ n: number; /** hours each */ k: number; /** cfs between storms */ base: number; rating: Rating }

export const BASINS: readonly Basin[] = [
  { name: 'City creek', area: 30, runoff: 0.12, n: 2, k: 0.7, base: 6, rating: CREEK },
  { name: 'Big river', area: 1500, runoff: 0.5, n: 3, k: 5, base: 1200, rating: RIVER },
];

/** Hours on the chart: 00:00 Monday to 00:00 Thursday. */
export const HOURS = 72;
/** Rain over the basin, mm an hour, at hour `h`: a front on Monday night, then the heaviest rain on Tuesday evening. */
export const rainAt = (h: number) => 6 * Math.exp(-(((h - 44) / 6) ** 2)) + 2.5 * Math.exp(-(((h - 33) / 3) ** 2));

/** Flow at the gauge in cfs, hour by hour from 0 to HOURS. */
export function hydrograph(b: Basin, step = 0.25): number[] {
  const n = Math.round(HOURS / step) + 1;
  // Nash kernel: t^(n-1) e^(-t/k) / (k^n (n-1)!), in 1/h.
  const fact = [1, 1, 2, 6, 24][b.n - 1];
  const kern = Array.from({ length: n }, (_, i) => {
    const tt = i * step;
    return (Math.pow(tt, b.n - 1) * Math.exp(-tt / b.k)) / (Math.pow(b.k, b.n) * fact);
  });
  const rain = Array.from({ length: n }, (_, i) => rainAt(i * step));
  return Array.from({ length: n }, (_, i) => {
    let s = 0;
    for (let j = 0; j <= i; j++) s += rain[j] * kern[i - j] * step;
    // mm/h over km² → m³/s: × 1000 / 3600.
    return b.base + (b.runoff * s * b.area * 1000) / 3600 * CFS;
  });
}

/** The hour of the peak flow. */
export function peakHour(b: Basin): number {
  const q = hydrograph(b);
  return (q.indexOf(Math.max(...q)) * HOURS) / (q.length - 1);
}
