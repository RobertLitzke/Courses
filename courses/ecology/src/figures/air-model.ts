// The air of the whole Earth as 18 belts of latitude, for the turning globe of
// lesson 11. Each belt holds an amount of carbon dioxide. Plants on its land
// take some in and give it back with the seasons, chimneys add some, the sea
// and the richer growth of plants take a share away, and winds mix each belt
// with its neighbors. The record is not put in: the waves and the
// rise come out of the flows, whose sizes are set once (below) and then left.
//
// What it leaves out: longitude and height (each belt is one well mixed ring
// of air), the weather, El Niño years, and the small yearly wave of the sea.

export const BELTS = 18;
const WIDE = Math.PI / BELTS;
/** Middle of belt i, degrees north. */
export const middle = (i: number) => -85 + i * 10;
/** The sine-weighted share of the Earth's air over each belt. */
const SHARE = Array.from({ length: BELTS }, (_, i) => (Math.sin(-Math.PI / 2 + (i + 1) * WIDE) - Math.sin(-Math.PI / 2 + i * WIDE)) / 2);
/** Billion tonnes of carbon in one part per million of the whole atmosphere (lesson 11 rounds it to 2.1). */
const PER_PPM = 2.124;

export const FROM = 1958;
export const TO = 2025;
/** Moments kept to a year, and steps worked out to each of them. */
export const KEPT = 48;
const FINE = 10;
const START = 1850;
/** Carbon dioxide before coal, ppm. */
export const BEFORE = 280;

type Table = readonly (readonly [number, number])[];
/** Carbon from coal, oil, gas and cement, billion tonnes a year (Global Carbon Budget, rounded). */
export const FOSSIL: Table = [[1850, 0.05], [1875, 0.19], [1900, 0.53], [1925, 0.98], [1940, 1.3], [1950, 1.63], [1960, 2.57], [1970, 4.07], [1980, 5.32], [1990, 6.2], [2000, 6.95], [2005, 8.1], [2010, 9.1], [2015, 9.7], [2020, 9.6], [2025, 10.4]];
/** Carbon from forests cleared, less what grew back, the same. The least well known of the flows. */
const CLEARED: Table = [[1850, 0.36], [1900, 0.48], [1950, 0.9], [1960, 0.96], [1980, 0.78], [2000, 0.78], [2025, 0.66]];
const read = (d: Table, x: number) => {
  let i = 1;
  while (i < d.length - 1 && d[i][0] < x) i++;
  const [[a, p], [b, q]] = [d[i - 1], d[i]];
  return p + ((q - p) * Math.max(0, Math.min(1, (x - a) / (b - a))));
};

/** What stays of a puff of carbon dioxide after the sea and the land have had their share: four parts and how long each lasts, years. The times are those of Joos and others (2013); the shares are moved a little toward the quick ones, so that 1959 and 2024 both come out right. */
const STAY = [[0.18, Infinity], [0.186, 394.4], [0.272, 36.54], [0.362, 4.304]] as const;

/** Where fuel is burned: mostly between 25 and 55 degrees north. */
const CHIMNEYS = norm((d) => Math.exp(-(((d - 42) / 16) ** 2)) + 0.06 * Math.exp(-(((d + 25) / 15) ** 2)));
/** Where forest is cleared: the tropics. */
const CLEARINGS = norm((d) => Math.exp(-((d / 18) ** 2)));
function norm(f: (deg: number) => number): number[] {
  const v = SHARE.map((_, i) => f(middle(i)));
  const all = v.reduce((a, b) => a + b, 0);
  return v.map((x) => x / all);
}

/**
 * Carbon the plants of each belt take in through a growing season beyond what
 * rot and breathing give off meanwhile, billion tonnes, from south to north.
 * The great northern forests and farms hold most of it.
 */
const SEASON = [0, 0, 0, 0, 0.05, 0.15, 0.15, 0.13, 0, 0, 0.25, 0.4, 0.6, 1.4, 2.8, 2.9, 1.1, 0];
/** Winds: how fast a belt mixes with the next, radians squared a year, slowest across the equator. */
const mixing = (deg: number) => 2.6 - 2.1 * Math.exp(-(((deg - 4) / 13) ** 2));

/** The month (0 to 12) growth is fastest at a latitude, and how long the season lasts, months. */
const peak = (deg: number) => (deg >= 0 ? 6.8 : 0.8);
const long = (deg: number) => 2.7 - 0.017 * Math.min(75, Math.abs(deg));
const around = (m: number) => ((((m + 6) % 12) + 12) % 12) - 6;

/** Shape of a belt's year: what its land gives off less what it takes in, scaled so a season's net uptake is 1. */
function shapeOf(deg: number): number[] {
  const n = KEPT * FINE;
  const at = (i: number) => (12 * i) / n;
  const grow = Array.from({ length: n }, (_, i) => Math.exp(-((around(at(i) - peak(deg)) / long(deg)) ** 2)));
  // Rot and breathing run all year and quicken in the warmth, a little after midsummer.
  const rot = Array.from({ length: n }, (_, i) => 1 + 0.4 * Math.cos((2 * Math.PI * (at(i) - peak(deg) - 0.8)) / 12));
  const k = rot.reduce((a, b) => a + b, 0) / grow.reduce((a, b) => a + b, 0);
  const net = grow.map((g, i) => rot[i] - k * g);
  const taken = net.reduce((a, v) => a + Math.max(0, -v), 0) / n;
  return net.map((v) => v / taken);
}
const YEAR = SHARE.map((_, i) => (SEASON[i] ? shapeOf(middle(i)) : null));

export interface Air {
  /** Carbon dioxide at a latitude and a moment (1958 to 2025), ppm. */
  at: (deg: number, t: number) => number;
  /** All belts at a moment, south to north, ppm. */
  belts: (t: number, into?: Float32Array<ArrayBuffer>) => Float32Array<ArrayBuffer>;
  /** The whole world's average at a moment, ppm. */
  world: (t: number) => number;
  /** Burn fuel from moment `t` on, or stop. What came before stands. */
  burn: (t: number, on: boolean) => void;
}

interface State { c: Float64Array; stay: number[] }

export function makeAir(burning = true): Air {
  const count = (TO - FROM) * KEPT + 1;
  const c = new Float32Array(count * BELTS);
  /** The amounts in the sinks' four parts, kept with the belts so the run can be taken up again anywhere. */
  const stays = new Float64Array(count * STAY.length);
  const dt = 1 / (KEPT * FINE);
  const edges = Array.from({ length: BELTS + 1 }, (_, i) => mixing(-90 + i * 10) * Math.cos(((-90 + i * 10) * Math.PI) / 180) / WIDE);
  const flow = new Float64Array(BELTS + 1);

  /** One step on from year `y`, `k` steps into it. */
  const step = (s: State, y: number, k: number, on: boolean) => {
    const t = y + k * dt;
    const fossil = on ? read(FOSSIL, t) : 0;
    const cleared = read(CLEARED, t);
    let left = 0;
    STAY.forEach(([part, years], i) => {
      const gone = s.stay[i] / years;
      left += gone;
      s.stay[i] += (part * (fossil + cleared) - gone) * dt;
    });
      const all = s.stay.reduce((a, b) => a + b, 0) / PER_PPM;
    // Richer air and longer summers have made the seasons' swing larger.
    const vigor = 0.86 + 0.0013 * (all - 36);
    for (let i = 1; i < BELTS; i++) flow[i] = edges[i] * (s.c[i] - s.c[i - 1]);
    for (let i = 0; i < BELTS; i++) {
      const season = YEAR[i] ? SEASON[i] * vigor * YEAR[i]![k] : 0;
      const added = (fossil * CHIMNEYS[i] + cleared * CLEARINGS[i] + season) / SHARE[i] - left;
      s.c[i] += ((flow[i + 1] - flow[i]) / (2 * SHARE[i]) + added / PER_PPM) * dt;
    }
  };
  /** Run from a kept moment to the end. */
  const run = (from: number, s: State, on: boolean) => {
    for (let n = from; n < count; n++) {
      c.set(s.c, n * BELTS);
      stays.set(s.stay, n * STAY.length);
      const y = FROM + Math.floor(n / KEPT);
      for (let k = 0; k < FINE; k++) step(s, y, (n % KEPT) * FINE + k, on);
    }
  };
  const s: State = { c: new Float64Array(BELTS).fill(BEFORE), stay: [0, 0, 0, 0] };
  for (let y = START; y < FROM; y++) for (let k = 0; k < KEPT * FINE; k++) step(s, y, k, true);
  run(0, s, burning);

  const spot = (t: number): [number, number] => {
    const p = Math.max(0, Math.min(count - 1.001, (t - FROM) * KEPT));
    return [Math.floor(p), p % 1];
  };
  const belts = (t: number, into = new Float32Array(BELTS)) => {
    const [n, f] = spot(t);
    for (let i = 0; i < BELTS; i++) into[i] = c[n * BELTS + i] * (1 - f) + c[(n + 1) * BELTS + i] * f;
    return into;
  };
  return {
    belts,
    at(deg, t) {
      const [n, f] = spot(t);
      const x = Math.max(0, Math.min(BELTS - 1.001, (deg + 85) / 10));
      const [i, g] = [Math.floor(x), x % 1];
      const v = (m: number) => c[m * BELTS + i] * (1 - g) + c[m * BELTS + i + 1] * g;
      return v(n) * (1 - f) + v(n + 1) * f;
    },
    world: (t) => belts(t).reduce((a, v, i) => a + v * SHARE[i], 0),
    burn(t, on) {
      const n = spot(t)[0];
      run(n, { c: Float64Array.from(c.subarray(n * BELTS, (n + 1) * BELTS)), stay: [...stays.subarray(n * STAY.length, (n + 1) * STAY.length)] }, on);
    },
  };
}

/** A place's year: its average, the size of its wave once the year's own rise is taken out, and the month (0 to 12) it is highest and lowest. */
export function yearAt(air: Air, deg: number, year: number): { mean: number; swing: number; highAt: number; lowAt: number } {
  const rise = air.at(deg, year + 1) - air.at(deg, year);
  const v = Array.from({ length: KEPT }, (_, i) => air.at(deg, year + i / KEPT) - rise * (i / KEPT - 0.5));
  const [high, low] = [Math.max(...v), Math.min(...v)];
  return { mean: v.reduce((a, b) => a + b, 0) / KEPT, swing: high - low, highAt: (12 * v.indexOf(high)) / KEPT, lowAt: (12 * v.indexOf(low)) / KEPT };
}
