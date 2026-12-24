// Branches C, H and S: a survivor's tax against the couple's; Medicare's
// income surcharges as steps; and how a few years of part-time pay raise the
// spending that lasted through every stretch of history.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { simulate, starts } from '../engine/history';
import { RULES } from '../engine/rules';
import { federalTax, irmaa } from '../engine/tax';
import { COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { chart, key, LEFT, rows, stepsOf } from './ledger';
import { LOOK } from './look';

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

/** What the reader should be able to work out: that the surcharge goes up in steps, so one dollar over a line costs the whole step. */
export const irmaaFigure = figure(['irmaa'], (_ctx, t) => {
  const f = LOOK.frame(W, 276, 4);
  const g = svg('g');
  f.svg.append(g);
  let magi = 200_000;
  const seen = new Set<number>();
  const max = 800_000;
  const paint = () => {
    const known = open();
    const a = chart({ x: 42, y: 34, w: 332, h: 176, xmin: 150_000, xmax: max, ymin: 0, ymax: 15_000, xticks: [200_000, 400_000, 600_000, 800_000], yticks: [0, 5_000, 10_000, 15_000], xfmt: k, yfmt: k, xlabel: 'the couple’s MAGI two years earlier', ylabel: 'Medicare surcharge a year, both of them' });
    const edges = [150_000, ...RULES.medicare.irmaa.joint.map(([above]) => above), max];
    const flats = edges.slice(1).map((to, i): [number, number, number] => [edges[i], to, 2 * irmaa(to, 'joint').yearly]);
    const now = 2 * irmaa(magi, 'joint').yearly;
    const step = flats.findIndex(([, to]) => to >= magi && to < max);
    const plum = deep(COL.spending);
    const right = magi > 560_000;
    redraw(g, ...a.parts,
      ...(known ? [
        a.path(stepsOf(flats), COL.health, 3),
        // What the next step would cost.
        ...(step >= 0 ? [
          a.path([[flats[step][1], flats[step][2]], [flats[step][1], flats[step + 1][2]]], COL.bad, 4),
          ink(a.X(flats[step][1]) + (right ? -8 : 9), (a.Y(flats[step][2]) + a.Y(flats[step + 1][2])) / 2 + (right ? -2 : 5), `next step +${usd(flats[step + 1][2] - flats[step][2])}`, { anchor: right ? 'end' : 'start', color: deep(COL.bad), edge }),
        ] : []),
        a.drop(magi, now, plum),
        a.dot(magi, now, COL.spending, 5),
        ink(right ? a.X(magi) - (step >= 0 ? 6 : 0) : Math.max(47 + usd(now).length * 8.6, a.X(magi) - 8), a.Y(now) + (right && step >= 0 ? 21 : -10), usd(now), { as: 'title', anchor: 'end', color: plum, edge }),
      ] : [a.drop(218_000, 15_000, plum), ink(a.X(218_000) + 8, a.Y(6_500), 'over $218,000: ?', { as: 'title', color: plum })]),
      soft(LEFT, 268, `On top of the standard premium, $${RULES.medicare.partB.toFixed(2)} a month each in 2026`),
    );
    if (!known) return;
    const tier = irmaa(magi, 'joint').tier;
    seen.add(tier);
    const rows = RULES.medicare.irmaa.joint;
    const next = rows.find(([above]) => above >= magi);
    f.readout.textContent = (tier ? `At ${k(magi)}, tier ${tier}: ${usd(now)} a year more for the two of them. ` : `At ${k(magi)}, below the first step: no surcharge. `)
      + (next ? `The next step is at ${k(next[0])}; a dollar over it costs ${usd(2 * 12 * (next[1] + next[2]) - now)} more.` : 'This is the top tier.');
    if (seen.size >= 3) t.done();
  };
  const sM = slider('MAGI', 150_000, max, 1_000, magi, k, (v) => { magi = v; paint(); }, 'pretax');
  f.controls.append(sM.node);
  const open = guessFirst(t, f, {
    ask: 'A married couple on Medicare had MAGI of $218,000 two years ago. If it had been $219,000, how much more would they pay for Medicare this year?',
    options: ['About $20', 'About $2,300', 'About $9,000'],
    answer: 1,
    sliders: [sM],
    after: () => paint(),
  });
  paint();
  return f.node;
});

const HORIZON = 45;
const STOCKS = 0.6;
const memo = new Map<string, number>();

/** The highest constant real spending, work income included, that lasted every start over 45 years from $1 million, with `income` a year for the first `years`. */
export function safeWithWork(income: number, years: number): number {
  const key = `${income}:${years}`;
  const hit = memo.get(key);
  if (hit != null) return hit;
  const ss = starts(HORIZON);
  let lo = 0;
  let hi = 0.15;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    const ok = ss.every((s) => simulate({ start: s, years: HORIZON, stocks: STOCKS, rule: { kind: 'constant', rate: mid }, income: (y) => (y < years ? income : 0) }).ranOut < 0);
    if (ok) lo = mid;
    else hi = mid;
  }
  const v = lo * 1_000_000;
  memo.set(key, v);
  return v;
}

/** What the reader should be able to work out: how much a few years of small pay raise spending for the whole of a long retirement. */
export const partTimeFigure = figure(['part-time'], (_ctx, t) => {
  const f = LOOK.frame(W, 246, 5);
  const g = svg('g');
  f.svg.append(g);
  let income = 20_000;
  let years = 10;
  const seen = new Set<string>();
  const paint = () => {
    const none = safeWithWork(0, 0);
    const work = safeWithWork(income, years);
    const known = open();
    const max = Math.max(60_000, Math.ceil(work / 20_000) * 20_000);
    redraw(g,
      ink(LEFT, 21, 'Spending that lasted 45 years from every start'),
      ...rows([
        { name: 'No work', sub: '$1 million alone, 60% in shares', color: COL.spending, slips: [{ value: none, color: COL.spending }], say: usd(none) },
        { name: 'Part-time work', sub: `${k(income)} a year for ${years} years`, color: COL.wages, slips: [{ value: none, color: COL.spending }, { value: work - none, color: COL.wages }], say: work - none > 1 ? `${usd(work)}, ${usd(work - none)} more` : usd(work), hide: !known },
      ], { top: 48, max, step: 52, wide: 225 }),
      ...key(196, [[LEFT, { text: 'from savings alone', color: COL.spending, box: true }], [180, { text: 'added by the work', color: COL.wages, box: true }]]),
      soft(LEFT, 219, 'Real dollars a year, for life. Pay counts as spending while'), soft(LEFT, 235, 'it lasts.'),
    );
    if (!known) return;
    seen.add(`${income}:${years}`);
    f.readout.textContent = work - none < 1 ? `With no pay, spending stays at what the savings alone could stand: ${usd(none)} a year.` : `Earning ${usd(income * years)} in all raises the spending that lasted every start by ${usd(work - none)} a year, for all 45 years: ${usd((work - none) * HORIZON)} more over a lifetime. `
      + 'The pay arrives in the years when a bad sequence does the most harm.';
    if (seen.size >= 3) t.done();
  };
  const sI = slider('Earned a year', 0, 50_000, 5_000, income, k, (v) => { income = v; paint(); }, 'wages');
  const sY = slider('For the first', 0, 20, 1, years, (v) => `${v} years`, (v) => { years = v; paint(); }, 'balance');
  f.controls.append(sI.node, sY.node);
  const open = guessFirst(t, f, {
    ask: 'From $1 million, the highest spending that lasted 45 years from every US start was about $32,700 a year. Earning $20,000 a year for the first ten years raises it by about how much a year, for life?',
    options: ['About $2,000', 'About $7,000', 'About $20,000'],
    answer: 1,
    sliders: [sI, sY],
    after: () => paint(),
  });
  paint();
  return f.node;
});

