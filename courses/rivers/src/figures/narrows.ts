// Lesson 11, Why Deception Pass runs at eight knots: two basins joined by a
// narrows. The tide rises and falls on the outer side; the inner basin can
// only fill through the gap, so its level lags, and the current in the gap
// follows the difference between the two levels.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { length } from 'didactics/units';
import { axes } from '../../../../models/diagram-art/src/axes';
import { smooth } from '../../../../models/diagram-art/src/lines';
import { COL, figure, guessFirst, player, slider } from './kit';
import { hachures, INK, LOOK, tints, type Pt } from './look';
import { box, DASH, key, rule } from './pieces';

const G = 9.81;
/** One knot, in metres a second. */
export const KNOT = 0.5144;
/** The semidiurnal tide's period, in hours (the Moon's M2). */
export const PERIOD = 12.42;

/** The model's pass and basin, set so a big tide gives Deception Pass's eight knots. */
export const PASS = {
  /** Depth of the gap, m. */
  depth: 25,
  /** Area of the inner basin, m² (about 100 km², the size of Skagit Bay). */
  basin: 100e6,
  /** Losses at the entrance, the exit and on the bed, as a multiple of v²/2g. */
  loss: 1.3,
};

/** Speed of water pushed through a gap by a level difference `dh` (m), in m/s: v²/2g ≈ dh, less what friction takes. Positive runs from the high side. */
export function headSpeed(dh: number, loss = PASS.loss): number {
  return Math.sign(dh) * Math.sqrt((2 * G * Math.abs(dh)) / loss);
}

export interface NarrowsRun {
  /** Hours from outer low water, one tide. */
  hours: number[];
  outer: number[];
  inner: number[];
  /** Current in the gap, m/s; positive is the flood, into the inner basin. */
  speed: number[];
  /** Outer high water, h (half a period). */
  high: number;
  /** The slack after outer high water, h. */
  slack: number;
  /** The slack after outer low water, h. */
  slackLow: number;
  /** Fastest flood, m/s. */
  peak: number;
  /** Range in the inner basin, m. */
  innerRange: number;
  /** Largest difference in level across the gap, m. */
  head: number;
  /** Water that runs through on one flood, m³. */
  volume: number;
}

/**
 * One tide through a narrows: the outer level is a plain sine of `range` (m),
 * the inner basin fills only through a gap `width` m wide, and the current is
 * the head speed of the level difference. Run for a few tides first so the
 * one returned has settled.
 */
export function narrowsTide(range: number, width: number, steps = 600): NarrowsRun {
  const a = range / 2;
  const T = PERIOD * 3600;
  const w = (2 * Math.PI) / T;
  const outerAt = (t: number) => -a * Math.cos(w * t);
  const area = width * PASS.depth;
  const rate = (t: number, h: number) => (headSpeed(outerAt(t) - h) * area) / PASS.basin;
  const sub = 8;
  const dt = T / steps / sub;
  let h = -a;
  const hours: number[] = [];
  const outer: number[] = [];
  const inner: number[] = [];
  const speed: number[] = [];
  for (let cycle = 0; cycle < 5; cycle++) {
    for (let i = 0; i < steps; i++) {
      for (let k = 0; k < sub; k++) {
        const t = (i * sub + k) * dt;
        const k1 = rate(t, h);
        const k2 = rate(t + dt / 2, h + (k1 * dt) / 2);
        const k3 = rate(t + dt / 2, h + (k2 * dt) / 2);
        const k4 = rate(t + dt, h + k3 * dt);
        if (cycle === 4 && k === 0) {
          hours.push((i * sub * dt) / 3600);
          outer.push(outerAt(t));
          inner.push(h);
          speed.push(headSpeed(outerAt(t) - h));
        }
        h += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      }
    }
  }
  const half = PERIOD / 2;
  const after = (from: number, ebbing: boolean) => {
    for (let i = 1; i < hours.length; i++) {
      if (hours[i] < from) continue;
      if (ebbing ? speed[i] <= 0 : speed[i] >= 0) {
        const f = speed[i - 1] / (speed[i - 1] - speed[i]);
        return hours[i - 1] + f * (hours[i] - hours[i - 1]);
      }
    }
    return from;
  };
  const sliceDt = T / steps;
  return {
    hours, outer, inner, speed,
    high: half,
    slack: after(half, true),
    slackLow: after(0, false),
    peak: Math.max(...speed),
    innerRange: Math.max(...inner) - Math.min(...inner),
    head: Math.max(...outer.map((o, i) => o - inner[i])),
    volume: speed.reduce((s, v) => s + (v > 0 ? v * area * sliceDt : 0), 0),
  };
}

/** Hours as "1 h 05 min". */
export const hm = (h: number) => {
  const m = Math.round(Math.abs(h) * 60);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};

const W = 400;
const H = 356;

// What it is for: work out that the current follows the difference in level
// across the pass, so it still runs in at high water and stops only when the
// two sides are level. The plan, the side view and the chart share the time.
export const narrowsFigure = figure(['slack'], (ctx, t) => {
  const units = ctx.save.units;
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const [salt, inside, orange] = [deep(COL.salt), deep(COL.ground), deep(COL.flow)];
  let range = 2.5;
  let width = 160;
  let now = 0;
  let run = narrowsTide(range, width);
  let passedSlack = false;

  // From above: two waters and the gap, as wide as the slider says.
  const [mid, topY, footY] = [44, 8, 80];
  const plan = (v: number) => {
    const half = Math.max(1.5, width / 24);
    const shore = (s: 1 | -1): Pt[] => {
      const out = s > 0 ? footY : topY;
      const y = (k: number) => mid + s * (half + (Math.abs(out - mid) - half) * k);
      return [[116, out], [134, y(0.62)], [158, y(0.2)], [180, y(0.02)], [200, y(0)], [220, y(0.03)], [240, y(0.16)], [262, y(0.58)], [286, out]];
    };
    const knots = Math.abs(v) / KNOT;
    const way = Math.sign(v) || 1;
    const long = knots < 0.1 ? 0 : 14 + knots * 11;
    const lanes = half > 9 ? [-half * 0.5, 0, half * 0.5] : [0];
    return [
      box(0, topY, W, footY - topY, COL.salt, { opacity: 0.2 }),
      ...[1, -1].map((s) => svg('path', { d: `${smooth(shore(s as 1 | -1))}Z`, fill: '#cfd8c6', stroke: INK.ink, 'stroke-width': 1.2, 'stroke-linejoin': 'round' })),
      rule(0, topY, W, topY, INK.ink, 0.8), rule(0, footY, W, footY, INK.ink, 0.8),
      ink(10, 26, 'Strait side'), ink(390, 26, 'Skagit Bay', { anchor: 'end' }),
      soft(200, 96, `the pass from above, ${length(width, units)} wide`, { anchor: 'middle' }),
      ...(long ? lanes.map((dy) => arrow(200 - (way * long) / 2, mid + dy, 200 + (way * long) / 2, mid + dy, orange, 3)) : []),
      ink(way > 0 && long ? 390 : 10, mid + 24, knots < 0.1 ? 'slack' : `${knots.toFixed(1)} knots`, { as: 'title', anchor: way > 0 && long ? 'end' : 'start', color: orange }),
    ];
  };

  const signed = (m: number) => length(m, units).replace('-', '−');
  // From the side: the two levels, heights far exaggerated, sloping through the pass.
  const side = (o: number, i: number) => {
    const [y0, k, bed] = [134, 13, 168];
    const [yo, yi] = [y0 - o * k, y0 - i * k];
    const line: Pt[] = [];
    for (let x = 0; x <= W; x += 5) {
      const s = Math.max(0, Math.min(1, (x - 160) / 80));
      line.push([x, yo + (yi - yo) * s * s * (3 - 2 * s)]);
    }
    return [
      tints(line, bed, [y0, y0 + 18], COL.salt),
      rule(0, y0, W, y0, INK.ink, 0.8, { ...DASH, opacity: 0.5 }),
      rule(0, bed, W, bed, INK.ink, 1.2), hachures(() => bed, 4, 396, { long: 6, every: 8 }),
      ink(10, yo - 6, signed(o), { color: salt, edge: LOOK.paper[0] }), ink(390, yi - 6, signed(i), { anchor: 'end', color: salt, edge: LOOK.paper[0] }),
      soft(200, bed - 6, 'from the side; dashed: mean level', { anchor: 'middle' }),
    ];
  };

  const paint = () => {
    const i = Math.min(run.hours.length - 1, Math.round((now / PERIOD) * run.hours.length));
    const o = run.outer[i];
    const n = run.inner[i];
    const v = run.speed[i];
    const ft = (y: number) => y / 3.2808;
    const [ay, ah] = [207, 100];
    const ax = axes(LOOK, { x: 34, y: ay, w: 326, h: ah,
      across: { from: 0, to: PERIOD, marks: [0, 2, 4, 6, 8, 10, 12].map((h) => [h, h ? `${h}` : '0 h'] as const) },
      up: { from: -2, to: 2, marks: units === 'metric' ? [-2, -1, 0, 1, 2] : [-6, -3, 0, 3, 6].map((y) => [ft(y), `${y}`.replace('-', '−')] as const) } });
    const cur = (s: number) => (s / KNOT / 10) * 2; // ±10 knots spans the height
    const upto = (arr: number[], map = (x: number) => x) => arr.slice(0, i + 1).map((y, j) => [run.hours[j], map(y)] as Pt);
    const mark = (h: number, text: string, color: string, low = false) => (now >= h ? [
      rule(ax.X(h), ay, ax.X(h), ay + ah, color, 1.3, DASH),
      ink(ax.X(h) + (low ? 4 : -4), ay + ah - 5, text, { anchor: low ? 'start' : 'end', color, edge: LOOK.paper[0] }),
    ] : []);
    const [seen, held] = [upto(run.outer), upto(run.inner)];
    redraw(g,
      ...plan(v),
      ...side(o, n),
      ink(10, 191, units === 'metric' ? 'Level, m' : 'Level, ft'), ink(390, 191, 'Current, knots', { anchor: 'end', color: orange }),
      ...ax.ground,
      ...[-10, -5, 0, 5, 10].map((kn) => soft(ax.X(PERIOD) + 6, ax.Y(cur(kn * KNOT)) + 4, `${kn > 0 ? '+' : kn < 0 ? '−' : ''}${Math.abs(kn)}`, { color: orange })),
      ...(i > 1 ? [ax.between(seen, held, COL.flow, 0.16)] : []),
      ...mark(run.high, 'high water', salt),
      ...mark(run.slack, 'slack', orange, true),
      ax.curve(seen, salt), ax.curve(held, inside, 2.2, '6 3'), ax.curve(upto(run.speed, cur), orange, 2),
      rule(ax.X(now), ay, ax.X(now), ay + ah, INK.ink, 1),
      ax.dot(run.hours[i], o, salt, 3.6), ax.dot(run.hours[i], n, inside, 3.6), ax.dot(run.hours[i], cur(v), orange, 3.6),
      ...key(12, 346, 'Strait side', salt, { line: true }), ...key(118, 346, 'Skagit Bay', inside, { dash: true }), ...key(222, 346, 'current, up is flood', orange, { line: true }),
    );
    if (!open()) return;
    if (now >= run.slack) passedSlack = true;
    const dir = Math.abs(v) < 0.05 ? 'slack water' : v > 0 ? `flooding toward Skagit Bay at ${(v / KNOT).toFixed(1)} knots` : `ebbing toward the Strait at ${(-v / KNOT).toFixed(1)} knots`;
    const lead = `${hm(now)}: the Strait side is ${length(Math.abs(o - n), units)} ${o >= n ? 'above' : 'below'} Skagit Bay, so the pass is ${dir}.`;
    const tail = now >= run.slack
      ? ` Slack came ${hm(run.slack - run.high)} after high water. Fastest flood ${(run.peak / KNOT).toFixed(1)} knots; ${sigKm3(run.volume)} km³ went through.`
      : now >= run.high
        ? ' High water has passed, yet the flood still runs: Skagit Bay is still lower.'
        : '';
    f.readout.textContent = lead + tail;
    if (passedSlack && t.goal === 'slack') t.done();
  };

  const recompute = () => {
    run = narrowsTide(range, width);
    paint();
  };
  const ts = slider('Time', 0, PERIOD, 0.05, now, (v) => hm(v), (v) => { now = v; paint(); }, 'ink');
  const play = player(ts, ctx, { seconds: 12 });
  const rs = slider('Tide range outside', 1, 3.6, 0.1, range, (v) => `${v.toFixed(1)} m (${Math.round(v * 3.28)} ft)`, (v) => { range = v; recompute(); }, 'salt');
  const ws = slider('Width of the pass', 40, 600, 10, width, (v) => length(v, units), (v) => { width = v; recompute(); }, 'land');
  f.controls.append(play.node, ts.node, rs.node, ws.node);
  const open = guessFirst(t, f, {
    ask: 'At the moment of high water on the Strait side, what is the current in the pass doing?',
    options: ['It has stopped: slack water', 'Still running in, toward Skagit Bay', 'Already running out, toward the Strait'],
    answer: 1,
    sliders: [ts, rs, ws],
    after: () => paint(),
  });
  paint();
  return f.node;
});

const sigKm3 = (m3: number) => (m3 / 1e9).toFixed(2);

export const figures = {
  'narrows-basins': narrowsFigure,
};
