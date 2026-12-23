// Branch P, Portugal: Portugal's income tax on a couple's pension income
// against the US federal tax on the same money; and a whole year's income of
// several kinds, taxed by the US alone or by Portugal and the US together.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { RULES } from '../engine/rules';
import { federalTax, portugalPensionTax } from '../engine/tax';
import { COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { key, LEFT, rows, type Slip } from './ledger';
import { LOOK } from './look';
import { pick } from './plot';

const W = 400;
const { ink, soft } = LOOK;
const FX = RULES.portugal.eurPerDollar;
const eurk = (n: number) => `€${n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n / 1000) + 'k'}`;

/** US federal tax on pension income (pre-tax withdrawals) for a couple or a single person. */
export const usPensionTax = (dollars: number, joint: boolean) => federalTax({ pretax: dollars }, { status: joint ? 'joint' : 'single' }).total;

/** Portugal's tax on the same pension income, in dollars. */
export const ptPensionTaxUsd = (dollars: number, joint: boolean) => portugalPensionTax(dollars * FX, joint) / FX;

/** What the reader should be able to work out: how much more of the same pension Portugal takes, and that the gap widens with income. */
export const ptTaxFigure = figure(['pt-tax'], (_ctx, t) => {
  const f = LOOK.frame(W, 232, 5);
  const g = svg('g');
  f.svg.append(g);
  let income = 60_000;
  let joint = true;
  const seen = new Set<string>();
  const paint = () => {
    const us = usPensionTax(income, joint);
    const pt = ptPensionTaxUsd(income, joint);
    const max = Math.max(20_000, Math.ceil(Math.max(us, pt) / 10_000) * 10_000);
    const share = (v: number) => (income ? v / income : 0);
    const row = (name: string, sub: string, v: number, color: string, hide = false) => ({ name, sub, color, hide, slips: [{ value: v, color, rate: share(v) }], say: `${usd(v)}, ${pct(share(v), 1)}` });
    redraw(g,
      ink(LEFT, 21, `Income tax on ${usd(income)} of IRA and 401(k) withdrawals`),
      ...rows([
        row('United States', joint ? 'federal, married jointly' : 'federal, single', us, COL.tax),
        row('Portugal', joint ? 'IRS, joint filing' : 'IRS, single', pt, COL.portugal, !open()),
      ], { top: 48, max, step: 52, wide: 268 }),
      soft(LEFT, 187, `In euros: ${eurk(income * FX)} of pension${open() ? `, ${eurk(pt * FX)} of tax` : ''}, at about $${(1 / FX).toFixed(2)} a euro.`),
      soft(LEFT, 203, 'Portugal: each pensioner’s deduction, then 2026 brackets.'),
      soft(LEFT, 219, 'Washington has no income tax.'),
    );
    if (!open()) return;
    seen.add(income < 50_000 ? 'low' : income > 120_000 ? 'high' : 'mid');
    f.readout.textContent = `On ${usd(income)}, Portugal takes ${usd(pt)} and the US ${usd(us)}`
      + (pt > us ? `: Portugal's tax is ${(pt / Math.max(1, us)).toFixed(1)} times as large, mostly because its brackets climb much faster.` : '.')
      + ' An American resident in Portugal owes both, less credits, so in practice pays about the larger.';
    if (seen.size >= 2) t.done();
  };
  const chips = pick(['Married couple', 'Single'], 0, (i) => { joint = i === 0; paint(); });
  const sI = slider('Pension income', 20_000, 200_000, 5_000, income, k, (v) => { income = v; paint(); }, 'pretax');
  f.controls.append(chips.node, sI.node);
  const open = guessFirst(t, f, {
    ask: 'A married couple, both retired, live on $60,000 a year of withdrawals from their IRAs. The US federal tax on that is $2,840. If they lived in Portugal, roughly how much would Portugal’s income tax be?',
    options: ['About the same', 'About three times as much', 'About ten times as much'],
    answer: 1,
    sliders: [sI],
    buttons: chips.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

export interface TwoCountries {
  us: number;
  pt: number;
  /** Roughly what a US citizen resident in Portugal pays in all: the larger of the two, as the credits work out. */
  both: number;
}

/** A couple's year: pre-tax withdrawals, long-term gains and dividends, and Social Security, all in dollars. */
export function twoCountries(pretax: number, gains: number, ss: number): TwoCountries {
  const us = federalTax({ pretax, gains, ss }, { status: 'joint' }).total;
  // Portugal: pensions (including, on its tax authority's reading, Social Security) at the progressive rates, investment income at a flat 28 percent.
  const pt = portugalPensionTax((pretax + ss) * FX, true) / FX + RULES.portugal.investmentFlat * gains;
  return { us, pt, both: Math.max(us, pt) };
}

/** The tax on each kind of income in one country, engraved by its own rate. */
const byKind = (pensions: number, pensionTax: number, gains: number, gainsTax: number): Slip[] => [
  { value: pensionTax, color: COL.pretax, rate: pensions ? pensionTax / pensions : 0 },
  { value: gainsTax, color: COL.gains, rate: gains ? gainsTax / gains : 0 },
];

/** What the reader should be able to work out: which kinds of income make a year in Portugal dearer, by which part of the bar grows. */
export const twoCountriesFigure = figure(['two-countries'], (_ctx, t) => {
  const f = LOOK.frame(W, 276, 5);
  const g = svg('g');
  f.svg.append(g);
  let pretax = 40_000;
  let gains = 40_000;
  let ss = 0;
  let movedGains = false;
  const paint = () => {
    const r = twoCountries(pretax, gains, ss);
    const max = Math.max(20_000, Math.ceil(Math.max(r.us, r.pt) / 10_000) * 10_000);
    const usa = federalTax({ pretax, gains, ss }, { status: 'joint' });
    const ptGains = RULES.portugal.investmentFlat * gains;
    const here = byKind(pretax + ss, usa.ordinaryTax, gains, r.us - usa.ordinaryTax);
    const there = byKind(pretax + ss, r.pt - ptGains, gains, ptGains);
    redraw(g,
      ink(LEFT, 21, `${k(pretax)} from IRAs, ${k(gains)} of gains, ${k(ss)} Social Security`),
      ...rows([
        { name: 'Living in Washington', sub: 'federal tax only', slips: here, say: usd(r.us) },
        { name: 'Portugal’s tax alone', sub: 'gains and dividends at 28%', slips: there, say: usd(r.pt) },
        { name: 'Living in Portugal', sub: 'both, after credits', slips: r.us > r.pt ? here : there, say: usd(r.both) },
      ], { top: 46, max, step: 50, wide: 308 }),
      ...key(236, [[LEFT, { text: 'tax on pensions', color: COL.pretax, lines: true }], [156, { text: 'tax on gains and dividends', color: COL.gains, lines: true }]]),
      soft(LEFT, 262, 'A rough model: the real credits go income by income.'),
    );
    if (gains >= 80_000) movedGains = true;
    f.readout.textContent = `Staying in Washington: ${usd(r.us)}. Living in Portugal: about ${usd(r.both)}, ${usd(r.both - r.us)} more. `
      + (gains > 0 ? `The gains alone cost ${usd(RULES.portugal.investmentFlat * gains)} in Portugal, where the US 0 percent band doesn't exist.` : 'With no gains, the gap is the pension brackets alone.');
    if (movedGains) t.done();
  };
  const sP = slider('From IRAs', 0, 150_000, 5_000, pretax, k, (v) => { pretax = v; paint(); }, 'pretax');
  const sG = slider('Gains and dividends', 0, 150_000, 5_000, gains, k, (v) => { gains = v; paint(); }, 'gains');
  const sS = slider('Social Security', 0, 80_000, 5_000, ss, k, (v) => { ss = v; paint(); }, 'ss');
  f.controls.append(sP.node, sG.node, sS.node);
  paint();
  return f.node;
});
