// The tide model of lesson 9, harmonic, as the tide tables are: each
// constituent is a cosine at its own speed, with its astronomical argument
// from the mean longitudes of the Sun (h) and Moon (s) and the mean Sun's hour
// angle (T). Amplitudes are Seattle's (approximate); the phase lags are chosen
// so the model's lows look like Seattle's (an inequality mostly in the lows,
// summer's lowest lows near midday), not taken from NOAA's table.

const RAD = Math.PI / 180;

// ---- The model --------------------------------------------------------------------------------

/** Seattle's latitude, degrees north. */
export const SEATTLE_LAT = 47.6;

export type Name = 'M2' | 'S2' | 'K1' | 'O1' | 'P1';

export interface Constituent {
  name: Name;
  /** Hours from one crest to the next. */
  period: number;
  /** Seattle's amplitude in metres (about). */
  seattle: number;
  /** What it stands for, in a few words. */
  what: string;
}

export const CONSTITUENTS: readonly Constituent[] = [
  { name: 'M2', period: 12.4206, seattle: 1.07, what: "the Moon's twice-daily wave" },
  { name: 'S2', period: 12, seattle: 0.26, what: "the Sun's twice-daily wave" },
  { name: 'K1', period: 23.9345, seattle: 0.83, what: 'a daily wave from the tilt of Moon and Sun' },
  { name: 'O1', period: 25.8193, seattle: 0.46, what: "a daily wave from the Moon's tilt" },
  { name: 'P1', period: 24.0659, seattle: 0.26, what: "a daily wave from the Sun's tilt" },
];

export type Amps = Partial<Record<Name, number>>;

/** Seattle's four main constituents, in metres. */
export const SEATTLE: Required<Pick<Amps, 'M2' | 'S2' | 'K1' | 'O1'>> = { M2: 1.07, S2: 0.26, K1: 0.83, O1: 0.46 };

// Mean longitudes at the model's hour 0, 1 January 2026 at local midnight (sun time).
const S0 = 67.96;
const H0 = 280.66;
/** Phase lags of the model (degrees): twice-daily and daily waves. */
const G2 = 180;
const G1 = 0;

/** The astronomical argument of each constituent, degrees, `t` hours from the model's start. */
function argument(name: Name, t: number): number {
  const T = 15 * t + 180;
  const s = S0 + 0.5490165 * t;
  const h = H0 + 0.0410686 * t;
  switch (name) {
    case 'M2': return 2 * T - 2 * s + 2 * h - G2;
    case 'S2': return 2 * T - G2 - 25;
    case 'K1': return T + h + 90 - G1;
    case 'O1': return T - 2 * s + h - 90 - G1 + 15;
    case 'P1': return T - h - 90 - G1 + 3;
  }
}

/** The tide in metres above mean sea level, `t` hours after the model's start (sun time). */
export function tideAt(t: number, amps: Amps): number {
  let sum = 0;
  for (const c of CONSTITUENTS) {
    const a = amps[c.name];
    if (a) sum += a * Math.cos(argument(c.name, t) * RAD);
  }
  return sum;
}

/** One constituent alone, metres. */
export const waveAt = (name: Name, t: number, amp: number) => amp * Math.cos(argument(name, t) * RAD);

/** Every low (and high) in a run of hours, found by stepping `step` hours: [hour, metres]. */
export function turns(amps: Amps, from: number, to: number, step = 0.1): { lows: [number, number][]; highs: [number, number][] } {
  const lows: [number, number][] = [];
  const highs: [number, number][] = [];
  let a = tideAt(from - step, amps);
  let b = tideAt(from, amps);
  for (let t = from + step; t <= to + 1e-9; t += step) {
    const c = tideAt(t, amps);
    if (b < a && b <= c) lows.push([t - step, b]);
    if (b > a && b >= c) highs.push([t - step, b]);
    a = b;
    b = c;
  }
  return { lows, highs };
}

/** The longest gap between one low and the next, hours: about 12.4 when every day has two lows. */
export function longestGap(lows: readonly [number, number][]): number {
  let gap = 0;
  for (let i = 1; i < lows.length; i++) gap = Math.max(gap, lows[i][0] - lows[i - 1][0]);
  return gap;
}

/** Whether some day in the run has only one low (a gap of more than 18 hours between lows). */
export const hasSingleLowDay = (amps: Amps, from: number, to: number) => longestGap(turns(amps, from, to, 0.2).lows) > 18;

/** The form number (K1 + O1) / (M2 + S2), and what it makes of the tide. */
export function formNumber(amps: Amps): { F: number; kind: string } {
  const F = ((amps.K1 ?? 0) + (amps.O1 ?? 0)) / Math.max(1e-9, (amps.M2 ?? 0) + (amps.S2 ?? 0));
  const kind = F < 0.25 ? 'twice a day, highs and lows nearly equal'
    : F < 1.5 ? 'mixed, mainly twice a day'
    : F < 3 ? 'mixed, mainly once a day'
    : 'once a day';
  return { F, kind };
}

/** Days until two waves of these periods (hours) fall back into step. */
export const beatDays = (a: number, b: number) => 1 / Math.abs(1 / a - 1 / b) / 24;

/**
 * Newton's picture: the water's height at latitude `lat` under a bulge tilted
 * by the Moon's declination `dec`, the Moon `hour` degrees past the meridian.
 * Relative units: cos²θ − 1/3, from −1/3 (the thin waist) to 2/3 (the top of a bulge).
 */
export function equilibrium(lat: number, dec: number, hour: number): number {
  const c = Math.sin(lat * RAD) * Math.sin(dec * RAD) + Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.cos(hour * RAD);
  return c * c - 1 / 3;
}

/** The two high waters of a lunar day in Newton's picture: under the near bulge and under the far one. */
export const twoHighs = (lat: number, dec: number): [number, number] => [equilibrium(lat, dec, 0), equilibrium(lat, dec, 180)];

/** Sunrise and sunset, hours of sun time, on day `d` of the year at latitude `lat`. */
export function daylight(d: number, lat = SEATTLE_LAT): [number, number] {
  const dec = 23.44 * Math.sin((2 * Math.PI * (d - 80)) / 365.25);
  const x = -Math.tan(lat * RAD) * Math.tan(dec * RAD) + Math.sin(-0.83 * RAD) / (Math.cos(lat * RAD) * Math.cos(dec * RAD));
  const half = Math.acos(Math.max(-1, Math.min(1, x))) / RAD / 15;
  return [12 - half, 12 + half];
}

const ALL: Amps = Object.fromEntries(CONSTITUENTS.map((c) => [c.name, c.seattle]));

/**
 * A year of the model with all five constituents: each day's lowest low, as
 * [day, hour of the day in sun time, metres above the year's mean lower low
 * water]. Mean lower low water is the zero of Seattle's tide tables.
 */
export function yearOfLows(amps: Amps = ALL): { day: number; hour: number; height: number }[] {
  const { lows } = turns(amps, 0, 365 * 24, 0.1);
  const byDay = new Map<number, [number, number]>();
  for (const l of lows) {
    const d = Math.floor(l[0] / 24);
    const was = byDay.get(d);
    if (!was || l[1] < was[1]) byDay.set(d, l);
  }
  // Mean lower low water: the mean of the lower of each pair of lows.
  let sum = 0;
  let n = 0;
  for (let i = 0; i + 1 < lows.length; i += 2) {
    sum += Math.min(lows[i][1], lows[i + 1][1]);
    n++;
  }
  const mllw = sum / n;
  return [...byDay.entries()].filter(([d]) => d < 365).map(([d, l]) => ({ day: d, hour: l[0] - d * 24, height: l[1] - mllw }));
}
