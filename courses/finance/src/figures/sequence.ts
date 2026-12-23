// Lesson 3, The same average, a different order: the 1969 retiree's thirty
// years of returns played forwards, backwards and shuffled; and how well the
// first few years of a retirement predict how much it could have spent.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng, shuffle } from 'didactics/rng';
import { averages, realSeries, safeRate, simulate, starts } from '../engine/history';
import { COL, figure, guessFirst, pct, slider } from './kit';
import { chart, LEFT, RIGHT, rule } from './ledger';
import { INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];
export const ORDER_START = 1969;
const YEARS = 30;
const STOCKS = 0.6;

const ORDERS = ['As it happened', 'Backwards', 'Shuffled'] as const;

/**
 * What the reader should be able to work out: the same thirty returns give
 * different ends because a loss early, on a full balance, is spent past
 * before the good years come.
 */
export const orderFigure = figure(['order'], (_ctx, t) => {
  const f = LOOK.frame(W, 300, 4);
  const g = svg('g');
  f.svg.append(g);
  const real = realSeries(ORDER_START, YEARS, STOCKS);
  const avg = averages(real);
  let rate = 0.04;
  let order = 0;
  let shuffles = 0;
  let sawBack = false;
  const rng = makeRng(1969);
  let mixed = real.slice();
  const series = () => (order === 0 ? real : order === 1 ? [...real].reverse() : mixed);
  const paint = () => {
    const rs = series();
    const p = simulate({ start: ORDER_START, years: YEARS, stocks: STOCKS, rule: { kind: 'constant', rate }, returns: rs });
    const top = 5;
    const [x0, w] = [42, 340];
    const a = chart({ x: x0, y: 34, w, h: 134, xmin: 0, xmax: YEARS, ymin: 0, ymax: top, xticks: [0, 5, 10, 15, 20, 25, 30], yticks: [0, 1, 2, 3, 4, 5], xfmt: (v) => (v ? String(v) : 'year 0'), yfmt: (v) => `${v}×`, ylabel: 'Balance, in starting balances, after inflation' });
    // Each year's return as a bar under the chart, in the order used.
    const bw = w / YEARS;
    const mid = 250;
    const bars = rs.map((r, i) => {
      const h = Math.min(36, Math.abs(r) * 140);
      return svg('rect', { x: x0 + i * bw + 1.2, y: r >= 0 ? mid - h : mid, width: bw - 2.4, height: h, fill: r >= 0 ? COL.balance : COL.bad });
    });
    const out = p.ranOut;
    const red = deep(COL.bad);
    redraw(g,
      ...a.parts,
      rule(a.X(0), a.Y(1), a.X(YEARS), a.Y(1), INK),
      a.path(p.balance.slice(0, out >= 0 ? out + 2 : undefined).map((b, i) => [i, b / 1e6] as const), out >= 0 ? COL.bad : COL.balance),
      ...(out >= 0 ? [a.dot(out + 1, 0, COL.bad, 5), ink(Math.min(326, a.X(out + 1)), a.Y(0) - 13, `empty in year ${out + 1}`, { anchor: 'middle', color: red, edge })] : []),
      ...(out < 0 ? [a.dot(YEARS, Math.min(top, p.balance[YEARS] / 1e6), COL.balance), ink(RIGHT - 6, a.Y(Math.min(top, p.balance[YEARS] / 1e6)) + 22, `${(p.balance[YEARS] / 1e6).toFixed(1)}×`, { as: 'title', anchor: 'end', color: deep(COL.balance), edge })] : []),
      rule(x0, mid, x0 + w, mid, INK, '', 1),
      ...bars,
      ink(LEFT, 208, 'Each year’s real return, in this order', { edge }),
      ...[10, -10].map((v) => soft(x0 - 4, mid - v * 1.4 + 4, `${v > 0 ? '+' : '−'}${Math.abs(v)}%`, { anchor: 'end' })),
      soft(LEFT, 295, `${pct(STOCKS, 0)} shares, ${pct(1 - STOCKS, 0)} bonds; the best year ${pct(Math.max(...rs), 0)}, the worst ${pct(Math.min(...rs), 0).replace('-', '−')}`),
    );
    if (!open()) return;
    const end = p.balance[YEARS] / 1e6;
    f.readout.textContent = `${ORDERS[order]}${order === 2 ? ` (${shuffles} ${shuffles === 1 ? 'shuffle' : 'shuffles'})` : ''}, ${pct(rate, 2)} a year: `
      + (out >= 0 ? `empty in year ${out + 1}. ` : `ends with ${end.toFixed(1)} times the starting balance. `)
      + `The same thirty returns every time, averaging ${pct(avg.compound, 1)} a year after inflation; only the order changes.`;
    if (order === 1) sawBack = true;
    if (sawBack && shuffles >= 2) t.done();
  };
  // Tapping "Shuffled" again deals a new order.
  const chips = pick(ORDERS, 0, (i) => {
    order = i;
    if (i === 2) {
      mixed = shuffle(real, rng);
      shuffles++;
    }
    paint();
  });
  const sR = slider('Withdrawal', 0.03, 0.05, 0.0025, rate, (v) => pct(v, 2), (v) => { rate = v; paint(); }, 'spending');
  f.controls.append(chips.node, sR.node);
  const open = guessFirst(t, f, {
    ask: `The thirty years from ${ORDER_START} averaged ${pct(avg.compound, 1)} a year after inflation on 60/40, a little better than history as a whole, yet 4 percent withdrawals ran out in year ${simulate({ start: ORDER_START, years: YEARS, stocks: STOCKS, rule: { kind: 'constant', rate: 0.04 } }).ranOut + 1}. Play the same thirty years backwards. How does it end?`,
    options: ['Runs out at about the same time', 'Lasts, with a little to spare', 'Ends with about three times the start'],
    answer: 2,
    sliders: [sR],
    buttons: chips.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** For each 30-year start: the compound real return of its first `n` years, and the highest rate it could have spent. */
export function windows(n: number, stocks = STOCKS): { start: number; first: number; safe: number }[] {
  return starts(YEARS).map((s) => ({ start: s, first: averages(realSeries(s, n, stocks)).compound, safe: safeRate(s, YEARS, stocks) }));
}

export function correlation(xs: readonly number[], ys: readonly number[]): number {
  const m = (a: readonly number[]) => a.reduce((p, q) => p + q, 0) / a.length;
  const mx = m(xs);
  const my = m(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  xs.forEach((x, i) => {
    sxy += (x - mx) * (ys[i] - my);
    sxx += (x - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  });
  return sxy / Math.sqrt(sxx * syy);
}

/**
 * What the reader should be able to work out: which stretch of a retirement
 * decides how much it could have spent, by when the dots draw in to a line.
 */
export const windowFigure = figure(['window'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  f.svg.append(g);
  const safe = starts(YEARS).map((s) => safeRate(s, YEARS, STOCKS));
  const cache = new Map<number, ReturnType<typeof windows>>();
  const at = (n: number) => {
    if (!cache.has(n)) cache.set(n, starts(YEARS).map((s, i) => ({ start: s, first: averages(realSeries(s, n, STOCKS)).compound, safe: safe[i] })));
    return cache.get(n) as ReturnType<typeof windows>;
  };
  let n = 30;
  const seen = new Set<number>();
  const paint = () => {
    const pts = at(n);
    const a = chart({ x: 36, y: 34, w: 336, h: 186, xmin: -0.08, xmax: 0.16, ymin: 0.03, ymax: 0.11, xticks: [-0.08, -0.04, 0, 0.04, 0.08, 0.12, 0.16], yticks: [0.04, 0.06, 0.08, 0.1], xfmt: (v) => pct(v, 0).replace('-', '−'), yfmt: (v) => pct(v, 0), xlabel: `average real return of the first ${n} years`, ylabel: 'Highest rate that lasted 30 years' });
    const xs = pts.map((p) => p.first);
    const r = correlation(xs, pts.map((p) => p.safe));
    const held = (v: number) => Math.max(-0.08, Math.min(0.16, v));
    const big = (y: number) => y === 1966 || y === 1982;
    const dots = [...pts].sort((p, q) => Number(big(p.start)) - Number(big(q.start)))
      .map((p) => a.dot(held(p.first), p.safe, p.start === 1966 ? COL.bad : p.start === 1982 ? COL.gains : COL.balance, big(p.start) ? 5 : 3.2));
    // The line the dots are compared with: least squares.
    const mean = (v: readonly number[]) => v.reduce((s, x) => s + x, 0) / v.length;
    const [mx, my] = [mean(xs), mean(pts.map((p) => p.safe))];
    const slope = pts.reduce((s, p) => s + (p.first - mx) * (p.safe - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const [lo, hi] = [Math.max(Math.min(...xs), -0.08, mx + (0.031 - my) / slope), Math.min(Math.max(...xs), 0.16, mx + (0.109 - my) / slope)];
    const p66 = pts.find((p) => p.start === 1966);
    const p82 = pts.find((p) => p.start === 1982);
    redraw(g, ...a.parts,
      a.path([[lo, my + slope * (lo - mx)], [hi, my + slope * (hi - mx)]], INK, 1.3, '5 4'),
      ...dots,
      ...(p66 ? [ink(a.X(held(p66.first)) + 8, a.Y(p66.safe) + 11, '1966', { color: deep(COL.bad), edge })] : []),
      ...(p82 ? [ink(a.X(held(p82.first)) - 8, a.Y(p82.safe) - 1, '1982', { color: deep(COL.gains), edge, anchor: 'end' })] : []),
      ink(LEFT, 283, `Correlation ${r.toFixed(2)}`, { as: 'title' }), soft(RIGHT, 283, '1 would put every dot on one line', { anchor: 'end' }),
    );
    seen.add(n);
    f.readout.textContent = n === 30
      ? 'Counting all thirty years, the average return explains only part of the outcome: starts with similar averages land far apart. Shorten the window.'
      : `Counting only the first ${n} years, the dots line up ${r > 0.85 ? 'tightly' : r > 0.7 ? 'more closely' : 'loosely'} (${r.toFixed(2)}). `
        + (n >= 8 && n <= 16 ? 'The first ten to fifteen years decide most of it.' : n < 8 ? 'Too short a window leaves out early years that still matter.' : 'Past fifteen years the later returns start to blur the picture again.');
    if ([...seen].some((s) => s >= 8 && s <= 16)) t.done();
  };
  const sN = slider('Years counted', 3, 30, 1, n, (v) => `first ${v}`, (v) => { n = v; paint(); }, 'balance');
  f.controls.append(sN.node);
  paint();
  return f.node;
});
