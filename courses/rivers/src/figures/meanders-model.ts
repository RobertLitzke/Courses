// The model behind lesson 5's migrating meander: a channel whose banks move at
// a rate set by the bend just upstream (after Howard and Knutson, 1984), with
// neck cutoffs that leave oxbow lakes.

import { makeRng } from 'didactics/rng';

const W = 400;

// ---- A meander migrating across its floodplain ----------------------------------------------------

/** What holds the banks, and how fast each lets the river move (bare banks = 1). */
export const BANKS = [
  { name: 'Forest roots', rate: 0.5 },
  { name: 'Bare banks', rate: 1 },
  { name: 'Riprap', rate: 0 },
] as const;

/** One state of the channel: its centreline, and the oxbow lakes it has left. */
export interface Channel {
  x: number[];
  y: number[];
  oxbows: { x: number[]; y: number[]; year: number }[];
}

/** How far a bank moves in a year for a given bend, in drawing units (bare banks). */
export const GAIN = { k: 3, reach: 3 };

/** Channel width in the model, in drawing units (drawn 5 wide, for about 50 metres). */
export const WIDTH = 3.5;
const DS = WIDTH * 0.5;
export const TOP = 26;
export const BOTTOM = 256;

/** The starting wiggle's height and length, in drawing units. */
export const START = { amp: 5, wave: 75 };

/** The starting channel: nearly straight, with gentle wiggles a few widths high. */
export function startChannel(): Channel {
  const rng = makeRng(31);
  const x: number[] = [];
  const y: number[] = [];
  for (let px = -300; px <= W + 40; px += DS) {
    x.push(px);
    y.push(141 + START.amp * (1 + 0.5 * Math.sin((2 * Math.PI * px) / 330)) * Math.sin((2 * Math.PI * px) / START.wave + 0.6) + (rng() - 0.5) * 0.6);
  }
  return { x, y, oxbows: [] };
}

/** Signed curvature at each node (1/units), positive turning left. */
export function curvature(x: number[], y: number[]): number[] {
  const n = x.length;
  const c = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const ax = x[i] - x[i - 1];
    const ay = y[i] - y[i - 1];
    const bx = x[i + 1] - x[i];
    const by = y[i + 1] - y[i];
    const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    c[i] = turn / (0.5 * (Math.hypot(ax, ay) + Math.hypot(bx, by)));
  }
  return c;
}

/**
 * One year of migration, after Howard and Knutson (1984): each stretch of bank
 * moves outward at a rate set by the curvature just upstream of it (a weighted
 * sum, so erosion peaks downstream of each bend's apex), times the banks'
 * strength. Then the line is respaced, and any neck narrower than a channel
 * width is cut off, leaving an oxbow.
 */
export function stepChannel(ch: Channel, rate: number, year: number): Channel {
  let { x, y } = ch;
  const oxbows = ch.oxbows.slice();
  if (rate > 0) {
    const n = x.length;
    const c = curvature(x, y).map((v) => v * WIDTH);
    let sm = c;
    for (let pass = 0; pass < 3; pass++) sm = sm.map((v, i) => (i > 0 && i < n - 1 ? (sm[i - 1] + 2 * v + sm[i + 1]) / 4 : v));
    const decay = Math.exp(-DS / (GAIN.reach * WIDTH));
    const nx = x.slice();
    const ny = y.slice();
    for (let i = 2; i < n - 2; i++) {
      let sum = 0;
      let wsum = 0;
      let wgt = 1;
      for (let j = 0; j < 40 && i - j >= 0; j++) {
        sum += sm[i - j] * wgt;
        wsum += wgt;
        wgt *= decay;
      }
      const r1 = -1 * sm[i] + 2.5 * (sum / wsum);
      const tx = x[i + 1] - x[i - 1];
      const ty = y[i + 1] - y[i - 1];
      const len = Math.hypot(tx, ty) || 1;
      // Outward is to the right of the direction of travel when turning left.
      const m = Math.max(-0.8, Math.min(0.8, GAIN.k * rate * r1));
      nx[i] = x[i] + (ty / len) * m;
      ny[i] = Math.max(TOP - 60, Math.min(BOTTOM + 60, y[i] - (tx / len) * m));
    }
    // A light smoothing of the line, which stands for the banks' resistance to sharp kinks.
    x = nx.map((v, i) => (i > 0 && i < n - 1 ? v + 0.1 * rate * (nx[i - 1] - 2 * v + nx[i + 1]) : v));
    y = ny.map((v, i) => (i > 0 && i < n - 1 ? v + 0.1 * rate * (ny[i - 1] - 2 * v + ny[i + 1]) : v));
    // Respace: split long steps, drop short ones.
    const rx = [x[0]];
    const ry = [y[0]];
    for (let i = 1; i < x.length; i++) {
      const d = Math.hypot(x[i] - rx[rx.length - 1], y[i] - ry[ry.length - 1]);
      if (d < DS * 0.5 && i < x.length - 1) continue;
      if (d > DS * 1.5) {
        rx.push((x[i] + rx[rx.length - 1]) / 2);
        ry.push((y[i] + ry[ry.length - 1]) / 2);
      }
      rx.push(x[i]);
      ry.push(y[i]);
    }
    x = rx;
    y = ry;
    // Neck cutoffs: the first pair of points far apart along the channel but closer than a width and a quarter across.
    const near = WIDTH * 1.25;
    const gap = Math.ceil((6 * WIDTH) / DS);
    let cut = true;
    while (cut) {
      cut = false;
      const grid = new Map<string, number[]>();
      const key = (cx: number, cy: number) => `${cx},${cy}`;
      x.forEach((v, i) => {
        const k = key(Math.floor(v / near), Math.floor(y[i] / near));
        const b = grid.get(k);
        if (b) b.push(i);
        else grid.set(k, [i]);
      });
      search: for (let i = 0; i < x.length; i++) {
        const cx = Math.floor(x[i] / near);
        const cy = Math.floor(y[i] / near);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          for (const j of grid.get(key(cx + dx, cy + dy)) ?? []) {
            if (j < i + gap || Math.hypot(x[i] - x[j], y[i] - y[j]) >= near) continue;
            oxbows.push({ x: x.slice(i, j + 1), y: y.slice(i, j + 1), year });
            x = [...x.slice(0, i + 1), ...x.slice(j)];
            y = [...y.slice(0, i + 1), ...y.slice(j)];
            cut = true;
            break search;
          }
        }
      }
    }
  }
  return { x, y, oxbows };
}

/** Channel length over valley length, between the drawing's edges. */
export function sinuosity(ch: Channel): number {
  let len = 0;
  let first = -1;
  let last = -1;
  for (let i = 1; i < ch.x.length; i++) {
    if (ch.x[i - 1] < 0 || ch.x[i] > W) continue;
    if (first < 0) first = i - 1;
    last = i;
    len += Math.hypot(ch.x[i] - ch.x[i - 1], ch.y[i] - ch.y[i - 1]);
  }
  return first < 0 ? 1 : len / Math.max(1, ch.x[last] - ch.x[first]);
}

export const YEARS = 400;

/** The oxbows inside the drawing that have not yet filled in (younger than `age` years at `year`). */
export const visibleOxbows = (ch: Channel, year: number, age = 160) =>
  ch.oxbows.filter((o) => year - o.year < age && o.x.some((v, i) => v > 10 && v < W - 10 && o.y[i] > TOP && o.y[i] < BOTTOM));

/** The river after `years` years with banks of the given kind, every year kept. */
export function history(bank: number, years = YEARS): Channel[] {
  const out = [startChannel()];
  for (let yr = 1; yr <= years; yr++) out.push(stepChannel(out[yr - 1], BANKS[bank].rate, yr));
  return out;
}
