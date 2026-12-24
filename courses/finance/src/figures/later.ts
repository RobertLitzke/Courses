// Branches C, H and S: a survivor's tax against the couple's; Medicare's
// income surcharges as steps; and how a few years of part-time pay raise the
// spending that lasted through every stretch of history.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { simulate, starts } from '../engine/history';
import { RULES } from '../engine/rules';
import { federalTax, irmaa } from '../engine/tax';
import { COL, figure, k, onStop, pct, slider, usd } from './kit';
import { bar, chart, LEFT, RIGHT, rows, rule, stepsOf } from './ledger';
import { INK, LOOK } from './look';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];

/** Federal tax for a couple over 65, and for the survivor after one dies: same withdrawals, the smaller Social Security benefit gone. */
export function survivorTax(pretax: number, ssHigh: number, ssLow: number): { couple: number; survivor: number } {
  return {
    couple: federalTax({ pretax, ss: ssHigh + ssLow }, { status: 'joint', over65: 2 }).total,
    survivor: federalTax({ pretax, ss: ssHigh }, { status: 'single', over65: 1 }).total,
  };
}

/** What the reader should be able to work out: why less income can owe more tax, by how much darker as well as longer the survivor's bar is. */
export const survivorFigure = figure(['survivor'], (_ctx, t) => {
  const f = LOOK.frame(W, 226, 4);
  const g = svg('g');
  f.svg.append(g);
  let pretax = 100_000;
  let high = 40_000;
  let low = 25_000;
  const paint = () => {
    const r = survivorTax(pretax, high, low);
    const max = Math.max(20_000, Math.ceil(Math.max(r.couple, r.survivor) / 20_000) * 20_000);
    const row = (name: string, sub: string, tax: number, income: number) => ({ name, sub, color: COL.tax, slips: [{ value: tax, color: COL.tax, rate: income ? tax / income : 0 }], say: `${usd(tax)}, ${pct(income ? tax / income : 0, 0)}` });
    redraw(g,
      ink(LEFT, 21, `${k(pretax)} a year from IRAs, Social Security ${k(high)} and ${k(low)}`),
      ...rows([
        row('Both alive', `filing jointly, ${k(pretax + high + low)} coming in`, r.couple, pretax + high + low),
        row('The survivor', `filing single, ${k(pretax + high)} coming in`, r.survivor, pretax + high),
      ], { top: 48, max, step: 52, wide: 286 }),
      soft(LEFT, 197, 'Federal tax, both over 65, 2026 rules, and its share of'), soft(LEFT, 213, 'income. The survivor keeps the larger benefit.'),
    );
    f.readout.textContent = `The survivor has ${usd(low)} less coming in and pays `
      + (r.survivor > r.couple ? `${usd(r.survivor - r.couple)} more tax: the same withdrawals now fall into the single brackets, about half as wide.`
        : r.survivor < r.couple ? `${usd(r.couple - r.survivor)} less tax: here the lost benefit was large enough to outweigh the narrower single brackets.`
          : 'the same tax.');
    if (pretax >= 150_000) t.done();
  };
  const sP = slider('From IRAs', 0, 250_000, 5_000, pretax, k, (v) => { pretax = v; paint(); }, 'pretax');
  const sH = slider('Larger benefit', 10_000, 60_000, 1_000, high, k, (v) => { high = v; paint(); }, 'ss');
  const sL = slider('Smaller benefit', 0, 50_000, 1_000, low, k, (v) => { low = v; paint(); }, 'ss');
  f.controls.append(sP.node, sH.node, sL.node);
  paint();
  return f.node;
});

/**
 * What the reader should be able to feel: the surcharge is a staircase, not a
 * slope. It is drawn as the reader drags income across it, so each line is
 * walked over and the jump is seen under one more dollar.
 */
export const irmaaFigure = figure(['irmaa'], (_ctx, t) => {
  const f = LOOK.frame(W, 276, 4);
  const g = svg('g');
  f.svg.append(g);
  let magi = 200_000;
  /** The furthest the reader has gone: the stairs are drawn to there. */
  let far = magi;
  const max = 800_000;
  const lines = RULES.medicare.irmaa.joint.map(([above]) => above);
  const paint = () => {
    far = Math.max(far, magi);
    const a = chart({ x: 42, y: 34, w: 332, h: 176, xmin: 150_000, xmax: max, ymin: 0, ymax: 15_000, xticks: [200_000, 400_000, 600_000, 800_000], yticks: [0, 5_000, 10_000, 15_000], xfmt: k, yfmt: k, xlabel: 'the couple’s MAGI two years earlier', ylabel: 'Medicare surcharge a year, both of them' });
    const edges = [150_000, ...lines, max];
    const flats = edges.slice(1).map((to, i): [number, number, number] => [edges[i], to, 2 * irmaa(to, 'joint').yearly]);
    const { tier, yearly } = irmaa(magi, 'joint');
    const now = 2 * yearly;
    const plum = deep(COL.spending);
    const right = magi > 560_000;
    const jump = tier ? flats[tier][2] - flats[tier - 1][2] : 0;
    const walked = flats.filter(([p]) => p < far).map(([p, q, v]): [number, number, number] => [p, Math.min(q, far), v]);
    redraw(g, ...a.parts,
      a.path(stepsOf(walked), COL.health, 3),
      // The step the couple last went up, and what the dollar over it cost.
      ...(tier ? [
        a.path([[flats[tier][0], flats[tier - 1][2]], [flats[tier][0], flats[tier][2]]], COL.bad, 4),
        // On the first step the jump is the whole surcharge, written at the dot.
        ...(tier > 1 ? [ink(a.X(flats[tier][0]) - 8, (a.Y(flats[tier - 1][2]) + a.Y(flats[tier][2])) / 2 - 4, `+${usd(jump)}`, { anchor: 'end', color: deep(COL.bad), edge })] : []),
      ] : []),
      a.drop(magi, now, plum),
      a.dot(magi, now, COL.spending, 5),
      ink(right ? a.X(magi) : a.X(magi) + 9, a.Y(now) + (right ? (tier === lines.length ? 38 : 21) : tier ? 19 : -10), usd(now), { as: 'title', anchor: right ? 'end' : 'start', color: plum, edge }),
      ...(far < 420_000 ? [soft(a.X(780_000), a.Y(12_700), 'drawn as you go', { anchor: 'end' })] : []),
      soft(LEFT, 268, `On top of the standard premium, $${RULES.medicare.partB.toFixed(2)} a month each in 2026`),
    );
    const next = lines[tier];
    f.readout.textContent = tier
      ? `${k(magi)}: ${usd(now)} a year more for the two of them. The first dollar over ${usd(lines[tier - 1])} brought ${usd(jump)} of it at a stroke. `
        + (next ? `The next line is at ${k(next)}.` : 'There are no more lines above this one.')
      : `${k(magi)}: no surcharge. The first line is ${next - magi ? `${k(next - magi)} further on.` : 'one dollar further on.'}`;
    if (lines.filter((v) => far > v).length >= 3) t.done();
  };
  const sM = slider('MAGI', 150_000, max, 1_000, magi, k, (v) => { magi = v; paint(); }, 'pretax');
  f.controls.append(sM.node);
  paint();
  return f.node;
});

const HORIZON = 45;
const STOCKS = 0.6;
const memo = new Map<string, number>();

/** The highest constant real spending, work income included, that lasted every start over 45 years from $1 million, with `income` a year for `years` years, the first of them `from` years after leaving full-time work. */
export function safeWithWork(income: number, years: number, from = 0): number {
  const key = `${income}:${years}:${from}`;
  const hit = memo.get(key);
  if (hit != null) return hit;
  const ss = starts(HORIZON);
  let lo = 0;
  let hi = 0.15;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    const ok = ss.every((s) => simulate({ start: s, years: HORIZON, stocks: STOCKS, rule: { kind: 'constant', rate: mid }, income: (y) => (y >= from && y < from + years ? income : 0) }).ranOut < 0);
    if (ok) lo = mid;
    else hi = mid;
  }
  const v = lo * 1_000_000;
  memo.set(key, v);
  return v;
}

/** How long the part-time work in the figure lasts. */
export const STINT = 10;

/** The extra spending over the whole 45 years that ten years of pay buys, as a multiple of the pay itself. */
export const worthOfWork = (income: number, from: number): number => ((safeWithWork(income, STINT, from) - safeWithWork(0, 0)) * HORIZON) / (income * STINT);

/**
 * What the reader should be able to feel: the same pay is worth more than
 * itself early on, because the savings it spares have decades to grow, and less
 * than itself late on. The bars show the worst start, 1966, whose savings sank
 * lowest 9 to 16 years in, so pay does most for it if it starts about year 8;
 * 94 of the 108 starts did better with the pay at once.
 * Two bars on one scale, the pay and what it buys; the reader slides the ten
 * years of work later until the bars are level.
 */
export const partTimeFigure = figure(['part-time'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 5);
  const g = svg('g');
  f.svg.append(g);
  let income = 20_000;
  let from = 0;
  const paint = () => {
    const none = safeWithWork(0, 0);
    const work = safeWithWork(income, STINT, from);
    const pay = income * STINT;
    const times = worthOfWork(income, from);
    const extra = pay * times;
    const X = (y: number) => LEFT + (y / HORIZON) * (RIGHT - LEFT);
    const wide = 300;
    const level = LEFT + wide / 2;
    redraw(g,
      ink(LEFT, 21, 'Forty-five years on $1 million, ten of them working'),
      svg('rect', { x: X(0), y: 32, width: X(HORIZON) - X(0), height: 24, fill: 'none', stroke: INK, 'stroke-width': 1 }),
      svg('rect', { x: X(from), y: 32, width: X(STINT) - X(0), height: 24, fill: COL.wages }),
      ink((X(from) + X(from + STINT)) / 2, 48.5, k(income), { anchor: 'middle', color: '#ffffff' }),
      ...[0, 10, 20, 30, 40].map((y) => soft(X(y), 71, y ? `year ${y}` : 'start', { anchor: y ? 'middle' : 'start' })),
      ink(LEFT, 98, 'Pay earned, in all'),
      ...bar(LEFT, 105, 22, [{ value: pay, color: COL.wages }], wide / 2 / pay),
      ink(level + 7, 121, usd(pay), { color: deep(COL.wages), edge }),
      ink(LEFT, 148, 'Extra spending it buys, in all 45 years', { edge }),
      ...bar(LEFT, 155, 22, [{ value: extra, color: COL.spending }], wide / 2 / pay),
      ink(LEFT + Math.max(extra / pay, 1) * (wide / 2) + 7, 171, usd(extra), { color: deep(COL.spending), edge }),
      rule(level, 102, level, 131, INK, '4 3', 1.4), rule(level, 152, level, 182, INK, '4 3', 1.4),
      ink(LEFT, 215, `${usd(work)} a year for life`, { as: 'title' }),
      soft(RIGHT, 215, `${usd(none)} with no work`, { anchor: 'end' }),
      soft(LEFT, 237, 'Real spending that lasted 45 years from every US start,'), soft(LEFT, 252, '60% in shares. Pay counts as spending while it lasts.'),
    );
    f.readout.textContent = `Working ${from ? `from year ${from}` : 'straight away'}, ${usd(pay)} of pay buys ${usd(extra)} of extra spending, ${times.toFixed(1)} times itself. `
      + (times > 1.12 ? (from < 4 ? 'The savings it spares have decades left to grow.' : 'The start that sets the limit, 1966, sank lowest in years 9 to 16, so pay about then helps it most.')
        : times >= 0.88 ? 'The bars are level: this late, the pay is worth about itself and no more.'
          : 'It comes too late to help much: the savings it spares have less time left to grow.');
  };
  const check = () => { if (from > 0 && Math.abs(worthOfWork(income, from) - 1) < 0.12) t.done(); };
  const sF = slider('Work begins', 0, 35, 1, from, (v) => (v ? `after ${v} years` : 'straight away'), (v) => { from = v; paint(); }, 'balance');
  const sI = slider('Earned a year', 5_000, 35_000, 5_000, income, k, (v) => { income = v; paint(); }, 'wages');
  for (const x of [sF, sI]) onStop(x, check);
  f.controls.append(sF.node, sI.node);
  paint();
  return f.node;
});
