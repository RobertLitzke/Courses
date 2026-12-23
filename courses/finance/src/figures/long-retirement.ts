// Lesson 4, A fifty-year retirement: the highest rate each start year could
// have spent, as the horizon lengthens; and how the price of shares at the
// start (Shiller's CAPE) lines up with it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { LAST, safeRate, starts, yearOf } from '../engine/history';
import { COL, figure, guessFirst, pct, slider } from './kit';
import { chart, LEFT, rule } from './ledger';
import { LOOK } from './look';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];

export interface HorizonSummary {
  rates: { start: number; rate: number }[];
  worst: { start: number; rate: number };
  tenth: number;
  median: number;
}

const memo = new Map<string, HorizonSummary>();

/** The highest steady real rate each start could have spent over `years`, and the spread. */
export function horizon(years: number, stocks: number): HorizonSummary {
  const key = `${years}:${stocks}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const rates = starts(years).map((s) => ({ start: s, rate: safeRate(s, years, stocks) }));
  const sorted = rates.map((r) => r.rate).sort((a, b) => a - b);
  const worst = rates.reduce((m, r) => (r.rate < m.rate ? r : m));
  const out = { rates, worst, tenth: sorted[Math.floor(sorted.length * 0.1)], median: sorted[Math.floor(sorted.length / 2)] };
  memo.set(key, out);
  return out;
}

/**
 * What the reader should be able to work out: how little a longer retirement
 * takes off the worst start's rate, and that the poor starts stay the same ones.
 */
export const horizonFigure = figure(['horizon'], (_ctx, t) => {
  const f = LOOK.frame(W, 264, 4);
  const g = svg('g');
  f.svg.append(g);
  let years = 30;
  let stocks = 0.75;
  let longest = 30;
  const paint = () => {
    const h = horizon(years, stocks);
    const a = chart({ x: 38, y: 34, w: 350, h: 172, xmin: 1870, xmax: 1994, ymin: 0, ymax: 0.12, xticks: [1880, 1900, 1920, 1940, 1960, 1980], yticks: [0, 0.03, 0.06, 0.09, 0.12], yfmt: (v) => pct(v, 0), xlabel: 'year retirement began', ylabel: `Highest steady rate that lasted ${years} years` });
    // One engraved line a start, as tall as the rate it could spend.
    const bars = h.rates.map((r) => {
      const worst = r.start === h.worst.start;
      return svg('path', { d: `M${a.X(r.start).toFixed(1)} ${a.Y(0)}V${a.Y(Math.min(0.12, r.rate)).toFixed(1)}`, stroke: r.rate < 0.04 ? COL.bad : COL.balance, 'stroke-width': worst ? 3 : r.rate < 0.04 ? 2 : 1.4 });
    });
    const at = Math.max(64, Math.min(340, a.X(h.worst.start)));
    redraw(g, ...a.parts, ...bars,
      rule(38, a.Y(0.04), 388, a.Y(0.04), deep(COL.spending), '4 3', 1.4),
      ink(32, a.Y(0.04) + 2, '4%', { color: deep(COL.spending), anchor: 'end' }),
      ink(at, a.Y(0.12) + 14, `worst, ${h.worst.start}: ${pct(h.worst.rate, 2)}`, { anchor: 'middle', color: deep(COL.bad), edge }),
      rule(a.X(h.worst.start), a.Y(0.12) + 19, a.X(h.worst.start), a.Y(h.worst.rate) - 3, deep(COL.bad), '', 1.1),
      soft(LEFT, 256, `${h.rates.length} starts with ${years} years of data, ${h.rates[0].start} to ${h.rates[h.rates.length - 1].start}`),
    );
    if (!open()) return;
    const below = h.rates.filter((r) => r.rate < 0.04).length;
    f.readout.textContent = `${years} years, ${pct(stocks, 0)} shares: the worst start, ${h.worst.start}, could spend ${pct(h.worst.rate, 2)}. `
      + `Nine in ten starts managed ${pct(h.tenth, 1)} or more, and the middle one ${pct(h.median, 1)}. `
      + `${below} of ${h.rates.length} could not sustain 4 percent.`;
    if (longest >= 45) t.done();
  };
  const sY = slider('Years', 30, 50, 1, years, (v) => `${v} years`, (v) => { years = v; longest = Math.max(longest, v); paint(); }, 'balance');
  const sS = slider('Shares', 0.25, 1, 0.05, stocks, (v) => `${pct(v, 0)} shares`, (v) => { stocks = v; paint(); }, 'stocks');
  f.controls.append(sY.node, sS.node);
  const open = guessFirst(t, f, {
    ask: 'Over thirty years, the worst US start (1966, with 75 percent in shares) could spend 3.7 percent of its first balance, raised with prices. Over fifty years, what could the worst start spend?',
    options: ['About 3.6 percent', 'About 3.3 percent', 'About 2.5 percent'],
    answer: 1,
    sliders: [sY, sS],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** Each 30-year start with a CAPE: the CAPE in its first January and the highest rate it could spend. */
export function capePoints(stocks = 0.75): { start: number; cape: number; rate: number }[] {
  return horizon(30, stocks).rates
    .filter((r) => yearOf(r.start).cape !== null)
    .map((r) => ({ start: r.start, cape: yearOf(r.start).cape as number, rate: r.rate }));
}

/**
 * What the reader should be able to work out: that dear shares at the start
 * went with low rates, and how few starts there are to go on past a CAPE of 22.
 */
export const capeFigure = figure(['cape'], (_ctx, t) => {
  const f = LOOK.frame(W, 264, 4);
  const g = svg('g');
  f.svg.append(g);
  const pts = capePoints(0.75);
  const today = yearOf(LAST).cape as number;
  let at = 15;
  let moved = false;
  const paint = () => {
    const a = chart({ x: 38, y: 34, w: 350, h: 172, xmin: 0, xmax: 45, ymin: 0.03, ymax: 0.12, xticks: [0, 10, 20, 30, 40], yticks: [0.04, 0.06, 0.08, 0.1, 0.12], yfmt: (v) => pct(v, 0), xlabel: 'CAPE in the first January: price ÷ ten years’ earnings', ylabel: 'Highest steady rate that lasted 30 years' });
    const near = pts.filter((p) => Math.abs(p.cape - at) <= 2.5);
    const inBand = (p: { cape: number }) => Math.abs(p.cape - at) <= 2.5;
    const [l, r] = [a.X(at - 2.5), a.X(at + 2.5)];
    const plum = deep(COL.spending);
    const red = deep(COL.bad);
    redraw(g, ...a.parts,
      svg('rect', { x: l, y: a.Y(0.12), width: r - l, height: a.Y(0.03) - a.Y(0.12), fill: COL.spending, opacity: 0.1 }),
      ...[l, r].map((x) => rule(x, a.Y(0.12), x, a.Y(0.03), plum, '', 1.1)),
      a.post(today, red),
      ...pts.map((p) => a.dot(p.cape, p.rate, inBand(p) ? COL.spending : COL.balance, inBand(p) ? 4.2 : 3)),
      ink(a.X(today) - 5, a.Y(0.12) + 14, `January ${LAST}: ${today.toFixed(0)}`, { anchor: 'end', color: red, edge }),
      ...(['1929', '1966', '1982'].flatMap((y) => {
        const p = pts.find((q) => q.start === Number(y));
        return p ? [ink(a.X(p.cape) + 7, a.Y(p.rate) + 4, y, { edge })] : [];
      })),
      soft(LEFT, 256, `Each dot a 30-year start, ${pts[0].start} to ${pts[pts.length - 1].start}, 75% in shares`),
    );
    const lo = near.length ? Math.min(...near.map((p) => p.rate)) : NaN;
    f.readout.textContent = near.length
      ? `Starts with a CAPE of ${(at - 2.5).toFixed(0)} to ${(at + 2.5).toFixed(0)}: ${near.length}. The worst could spend ${pct(lo, 1)}, the average ${pct(near.reduce((s, p) => s + p.rate, 0) / near.length, 1)}.`
        + (at > 22 ? ' History has hardly any starts this expensive, and none since 1966 with thirty years of results.' : '')
      : `No 30-year start in the record began with a CAPE near ${at.toFixed(0)}. Everything said about it is extrapolation.`;
    if (moved && at >= 30) t.done();
  };
  const sC = slider('CAPE at the start', 5, 42, 1, at, (v) => v.toFixed(0), (v) => { at = v; moved = true; paint(); }, 'stocks');
  f.controls.append(sC.node);
  paint();
  return f.node;
});
