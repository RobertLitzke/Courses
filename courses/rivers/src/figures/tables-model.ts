// The numbers behind the tide-table figures (tables.ts): a made-up but
// realistic week of Seattle tides built the way NOAA builds a prediction (a
// sum of regular waves, lesson 9), a beach to lay them on, and the currents
// they drive.

// ---------------------------------------------------------------------------
// The model tide: Seattle's six largest constituents, sizes from NOAA's
// harmonic constants (rounded), phases chosen so the week below looks like a
// late-May week there. Heights in feet above the model's own MLLW.

export interface Constituent { name: string; /** degrees an hour */ speed: number; /** ft */ amp: number; /** degrees */ phase: number }

export const CONSTITUENTS: readonly Constituent[] = [
  { name: 'M2', speed: 28.9841042, amp: 3.51, phase: 48 },
  { name: 'S2', speed: 30.0, amp: 0.85, phase: 305 },
  { name: 'N2', speed: 28.4397295, amp: 0.69, phase: 275 },
  { name: 'K1', speed: 15.0410686, amp: 2.72, phase: 92 },
  { name: 'O1', speed: 13.9430356, amp: 1.51, phase: 178 },
  { name: 'P1', speed: 14.9589314, amp: 0.85, phase: 162 },
];

/** Mean water level above the model's MLLW, ft: set so a year's lower lows average zero (tested). */
export const Z0 = 6.17;
/** Model hour of 00:00 on the week's first day. */
const START = 24 * 9 + 6.75;
export const DAYS = ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday'] as const;
export const SHORT = DAYS.map((d) => d.slice(0, 3));
/** Saturday, the day of the twelfths and the current figures. */
export const SATURDAY = 3;

const RAD = Math.PI / 180;
/** The model's sea level, without the datum, at a model hour. */
const wave = (t: number) => CONSTITUENTS.reduce((s, c) => s + c.amp * Math.cos((c.speed * t - c.phase) * RAD), 0);

/** Tide height in feet above MLLW, `hour` hours after 00:00 on the week's Wednesday. */
export const tideFt = (hour: number) => Z0 + wave(START + hour);

/** Rate of rise, ft an hour. */
export const riseRate = (hour: number) => (tideFt(hour + 0.01) - tideFt(hour - 0.01)) / 0.02;

export interface Turn { hour: number; ft: number; kind: 'H' | 'L' }

/** The highs and lows between two hours, as a tide table lists them, found to the minute. */
export function turns(from: number, to: number, f: (h: number) => number = tideFt): Turn[] {
  const out: Turn[] = [];
  const dt = 1 / 60;
  let a = f(from - dt);
  let b = f(from);
  for (let h = from; h < to; h += dt) {
    const c = f(h + dt);
    if (b > a && b >= c) out.push({ hour: h, ft: b, kind: 'H' });
    else if (b < a && b <= c) out.push({ hour: h, ft: b, kind: 'L' });
    a = b;
    b = c;
  }
  return out;
}

/** The turns on day `d` of the week (hours from that day's midnight). */
export const dayTurns = (d: number): Turn[] => turns(24 * d, 24 * d + 24).map((x) => ({ ...x, hour: x.hour - 24 * d }));

/** Where a model year's lower lows average, ft (the datum's definition); about zero. */
export function meanLowerLow(days = 365): number {
  const lows: number[] = [];
  const f = (h: number) => Z0 + wave(h);
  const tl = turns(0, 24 * days, f).filter((x) => x.kind === 'L');
  // Group lows by tidal day (24.84 h) and keep the lower of each.
  const by = new Map<number, number>();
  for (const l of tl) {
    const k = Math.floor(l.hour / 24.8412);
    by.set(k, Math.min(by.get(k) ?? Infinity, l.ft));
  }
  for (const v of by.values()) lows.push(v);
  return lows.reduce((s, v) => s + v, 0) / lows.length;
}

/** The rule of twelfths: the fall (or rise) in each sixth of the time between turns is 1, 2, 3, 3, 2, 1 twelfths of the range. */
const CUM = [0, 1, 3, 6, 9, 11, 12];
/** Twelfths of the change done after `i` sixths of the time. */
export const twelfthsDone = (i: number) => CUM[i];

/** The rule of twelfths' height at `hour`, between turn `a` and the next turn `b`. */
export function twelfths(a: Turn, b: Turn, hour: number): number {
  const s = Math.max(0, Math.min(6, ((hour - a.hour) / (b.hour - a.hour)) * 6));
  const i = Math.min(5, Math.floor(s));
  const frac = (CUM[i] + (CUM[i + 1] - CUM[i]) * (s - i)) / 12;
  return a.ft + (b.ft - a.ft) * frac;
}

/** A clock time from hours after midnight: 7.5 → "07:30". */
export function clock(h: number): string {
  const m = Math.round(((h % 24) + 24) % 24 * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** The fastest fall on Saturday's big ebb, ft an hour (a negative number). */
export function fastestFall(day = SATURDAY): { hour: number; rate: number } {
  const tl = dayTurns(day);
  const i = tl.findIndex((x, k) => x.kind === 'H' && tl[k + 1]?.kind === 'L' && x.ft - tl[k + 1].ft > 8);
  let best = { hour: tl[i].hour, rate: 0 };
  for (let h = tl[i].hour; h <= tl[i + 1].hour; h += 1 / 60) {
    const r = riseRate(24 * day + h);
    if (r < best.rate) best = { hour: h, rate: r };
  }
  return best;
}

// ---------------------------------------------------------------------------
// A model beach, from the top of the beach out to deep water: a steep upper
// beach of gravel, then a wide, nearly flat low-tide terrace.

export const PROFILE: readonly (readonly [number, number])[] = [[0, 16], [4, 12.5], [28, 3], [148, -3], [200, -12]];

/** Beach height in feet above MLLW at `x` metres from the foot of the bluff. */
export function beachFt(x: number): number {
  const pts = PROFILE;
  if (x <= 0) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

/** Where the water's edge stands, metres out, for a tide of `ft`. */
export function edgeAt(ft: number): number {
  let lo = 0;
  let hi = 200;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (beachFt(m) > ft) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** The average higher high at Seattle, ft above MLLW (NOAA, rounded). */
export const MHHW = 11.4;

// ---------------------------------------------------------------------------
// A current table: the current in a fast pass and in a wide inlet, made in
// the model from the same tide. Each follows the tide's rate of rise, turned
// to knots and delayed: in the pass slack comes over an hour after the turn of
// the tide outside (lesson 11), in the inlet sooner.

export interface Channel { name: string; /** knots per (ft an hour) */ k: number; /** hours slack lags the tide's turn */ lag: number; flood: string; ebb: string }

export const CHANNELS: readonly Channel[] = [
  { name: 'Deception Pass', k: 2.2, lag: 1.25, flood: 'east into Skagit Bay', ebb: 'west into Rosario Strait' },
  { name: 'A wide inlet', k: 0.85, lag: 0.5, flood: 'into the Sound', ebb: 'out to the Strait' },
];

/** Current in knots in a channel, positive for flood, at `hour` after Wednesday's midnight. */
export const currentKn = (c: Channel, hour: number) => c.k * riseRate(hour - c.lag);

export interface CurrentEvent { hour: number; kind: 'slack' | 'flood' | 'ebb'; kn: number }

/** A current table for one day: each slack, and the greatest flood and ebb between them. */
export function currentTable(c: Channel, day: number): CurrentEvent[] {
  const u = (h: number) => currentKn(c, 24 * day + h);
  const out: CurrentEvent[] = [];
  const dt = 1 / 60;
  let a = u(-dt);
  let b = u(0);
  for (let h = 0; h < 24; h += dt) {
    const n = u(h + dt);
    if ((b <= 0 && n > 0) || (b >= 0 && n < 0)) out.push({ hour: h + dt * (Math.abs(b) / (Math.abs(b) + Math.abs(n))), kind: 'slack', kn: 0 });
    else if (b > 0 && b > a && b >= n) out.push({ hour: h, kind: 'flood', kn: b });
    else if (b < 0 && b < a && b <= n) out.push({ hour: h, kind: 'ebb', kn: b });
    a = b;
    b = n;
  }
  return out;
}

/** How long the current runs slower than `under` knots around the slack nearest `hour`: [from, to] in hours. */
export function slackWindow(c: Channel, day: number, hour: number, under = 1): [number, number] {
  const ev = currentTable(c, day).filter((e) => e.kind === 'slack');
  const s = ev.reduce((best, e) => (Math.abs(e.hour - hour) < Math.abs(best.hour - hour) ? e : best), ev[0]).hour;
  const u = (h: number) => Math.abs(currentKn(c, 24 * day + h));
  let from = s;
  let to = s;
  while (u(from - 1 / 120) < under && from > s - 6) from -= 1 / 120;
  while (u(to + 1 / 120) < under && to < s + 6) to += 1 / 120;
  return [from, to];
}

// ---------------------------------------------------------------------------
// The week: which day suits a walk at noon.

/** The height at noon on each day of the week, ft. */
export const noonHeights = () => DAYS.map((_, d) => tideFt(24 * d + 12));

/** The day whose noon tide is lowest: the answer to the week's question. */
export const bestNoon = () => {
  const n = noonHeights();
  return n.indexOf(Math.min(...n));
};

/** The day with the week's lowest low, whatever its hour. */
export const lowestLowDay = () => {
  const lows = DAYS.map((_, d) => Math.min(...dayTurns(d).filter((x) => x.kind === 'L').map((x) => x.ft)));
  return lows.indexOf(Math.min(...lows));
};

/** Hours of the day the water stands below `ft`, as [from, to] pairs. */
export function below(day: number, ft: number): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null;
  for (let h = 0; h <= 24; h += 1 / 60) {
    const under = tideFt(24 * day + h) < ft;
    if (under && start === null) start = h;
    if (!under && start !== null) {
      out.push([start, h]);
      start = null;
    }
  }
  if (start !== null) out.push([start, 24]);
  return out;
}
