// Branch E, equity pay: the gap between the 22 percent withheld on vesting
// shares and the tax they actually add; and the AMT on exercising incentive
// stock options and holding the shares.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { RULES } from '../engine/rules';
import { amt, federalTax } from '../engine/tax';
import { COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { key, LEFT, RIGHT, rows, rule } from './ledger';
import { INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];

/** The federal income tax a vest of RSUs adds, what is withheld from it at the flat rates, and the shortfall. */
export function rsuGap(salary: number, vest: number, joint: boolean): { owed: number; withheld: number; gap: number } {
  const status = joint ? 'joint' : 'single';
  const owed = federalTax({ wages: salary + vest }, { status }).total - federalTax({ wages: salary }, { status }).total;
  const w = RULES.federal.withholding;
  const withheld = w.supplemental * Math.min(vest, 1_000_000) + w.over1M * Math.max(0, vest - 1_000_000);
  return { owed, withheld, gap: owed - withheld };
}

/** What the reader should be able to work out: how far the flat 22 percent falls short of the tax a vest adds, and when it is enough. */
export const rsuFigure = figure(['rsu-gap'], (_ctx, t) => {
  const f = LOOK.frame(W, 226, 4);
  const g = svg('g');
  f.svg.append(g);
  let salary = 250_000;
  let vest = 150_000;
  let joint = false;
  const seen = new Set<string>();
  const paint = () => {
    const r = rsuGap(salary, vest, joint);
    const max = Math.max(50_000, Math.ceil(Math.max(r.owed, r.withheld) / 50_000) * 50_000);
    const covered = Math.min(r.owed, r.withheld);
    redraw(g,
      ink(LEFT, 21, `${usd(vest)} of shares vest on a ${k(salary)} salary, ${joint ? 'married' : 'single'}`),
      ...rows([
        { name: 'Withheld', sub: '22% flat', color: COL.tax, slips: [{ value: r.withheld, color: COL.tax, rate: r.withheld / vest }], say: usd(r.withheld) },
        { name: 'Tax it adds', sub: 'at the real brackets', color: COL.tax, slips: [{ value: covered, color: COL.tax, rate: r.owed / vest }, { value: r.owed - covered, color: COL.bad }], say: usd(r.owed) },
      ], { top: 46, max, step: 52, wide: 304 }),
      ...(r.gap > 0 ? key(192, [[LEFT, { text: `still owed in April: ${usd(r.gap)}`, color: COL.bad, box: true }]]) : [soft(LEFT, 192, 'The withholding covers it.')]),
      soft(LEFT, 213, 'Federal income tax only, not Social Security or Medicare.'),
    );
    seen.add(r.gap > 5_000 ? 'gap' : 'none');
    f.readout.textContent = r.gap > 0
      ? `The vest adds ${usd(r.owed)} of tax, ${pct(r.owed / vest, 0)} of it, but only ${usd(r.withheld)} is withheld: ${usd(r.gap)} is still owed in April, unless paid during the year.`
      : `Here 22 percent withheld covers the tax the vest adds (${usd(r.owed)}), so nothing extra is owed.`;
    if (seen.size >= 2) t.done();
  };
  const chips = pick(['Single', 'Married'], 0, (i) => { joint = i === 1; paint(); });
  const sS = slider('Salary', 50_000, 500_000, 10_000, salary, k, (v) => { salary = v; paint(); }, 'wages');
  const sV = slider('Shares vesting', 10_000, 600_000, 10_000, vest, k, (v) => { vest = v; paint(); }, 'gains');
  f.controls.append(chips.node, sS.node, sV.node);
  paint();
  return f.node;
});

/** The largest spread that adds no AMT at these wages, for a couple: where the minimum tax meets the regular one. */
export function freeSpread(wages: number): number {
  let [lo, hi] = [0, 1_000_000];
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (amt(wages, mid, 'joint').amt > 0) hi = mid;
    else lo = mid;
  }
  return lo;
}

/**
 * What the reader should be able to work out: how large a spread can be
 * exercised before the minimum tax passes the regular one, which is the tax
 * the household would otherwise pay.
 */
export const amtFigure = figure(['amt'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  f.svg.append(g);
  let wages = 300_000;
  let spread = 100_000;
  const seen = new Set<string>();
  const paint = () => {
    const r = amt(wages, spread, 'joint');
    const max = Math.max(50_000, Math.ceil(Math.max(r.regular, r.tentative) / 50_000) * 50_000);
    const known = open();
    const free = freeSpread(wages);
    const S = (v: number) => LEFT + (Math.min(v, 500_000) / 500_000) * (RIGHT - LEFT - 14);
    const y = 218;
    const over = r.amt > 0;
    redraw(g,
      ink(LEFT, 21, `A couple earning ${k(wages)} exercise a ${k(spread)} spread`),
      ...rows([
        { name: 'Regular tax', sub: 'the spread isn’t counted', color: COL.tax, slips: [{ value: r.regular, color: COL.tax, rate: r.regular / wages }], say: usd(r.regular), hide: !known },
        { name: 'Minimum tax', sub: 'the spread counted', color: COL.tax, slips: [{ value: Math.min(r.regular, r.tentative), color: COL.tax, rate: r.tentative / (wages + spread) }, { value: r.amt, color: COL.bad }], say: usd(r.tentative), hide: !known },
      ], { top: 46, max, step: 52, wide: 304, scale: known }),
      ...(known ? [
        ink(LEFT, 201, 'Spread exercised', { edge }),
        svg('rect', { x: S(0), y, width: S(free) - S(0), height: 14, fill: COL.gains }),
        svg('rect', { x: S(0), y, width: S(500_000) - S(0), height: 14, fill: 'none', stroke: INK, 'stroke-width': 1 }),
        ink(RIGHT, 201, `no AMT up to ${k(Math.floor(free / 1000) * 1000)}`, { anchor: 'end', color: deep(COL.gains), edge }),
        rule(S(spread), y - 5, S(spread), y + 19, over ? COL.bad : INK, '', 3),
        ...[0, 250_000, 500_000].map((v) => soft(S(v), y + 32, k(v), { anchor: v === 0 ? 'start' : v === 500_000 ? 'end' : 'middle' })),
      ] : []),
      soft(LEFT, 268, 'They pay the larger. 2026 AMT exemption $140,200 for'), soft(LEFT, 283, 'a couple, then 26 and 28 percent.'),
    );
    if (!known) return;
    seen.add(r.amt > 0 ? 'amt' : 'none');
    f.readout.textContent = r.amt > 0
      ? `The AMT adds ${usd(r.amt)} this year, ${pct(r.amt / spread, 0)} of the spread, though no shares were sold. Much of it comes back later as a credit.`
      : `No AMT: the minimum tax, ${usd(r.tentative)}, is below the regular tax. This much spread can be exercised this year without paying more.`;
    if (seen.size >= 2) t.done();
  };
  const sW = slider('Wages', 100_000, 800_000, 10_000, wages, k, (v) => { wages = v; paint(); }, 'wages');
  const sP = slider('Spread at exercise', 0, 500_000, 5_000, spread, k, (v) => { spread = v; paint(); }, 'gains');
  f.controls.append(sW.node, sP.node);
  const open = guessFirst(t, f, {
    ask: 'A married couple earning $300,000 exercise incentive stock options worth $100,000 more than the exercise price, and keep the shares. What extra federal tax do they owe for the year?',
    options: ['None: nothing was sold', 'About $18,000', 'About $37,000'],
    answer: 1,
    sliders: [sW, sP],
    after: () => paint(),
  });
  paint();
  return f.node;
});
