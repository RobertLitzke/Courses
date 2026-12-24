// Branch P, Portugal: Portugal's income tax on a couple's pension income
// against the US federal tax on the same money; and a whole year's income of
// several kinds, taxed by the US alone or by Portugal and the US together.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { RULES } from '../engine/rules';
import { federalTax, portugalPensionTax } from '../engine/tax';
import { asked, COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { key, LEFT, RIGHT, rows, rule, type Slip } from './ledger';
import { engrave, INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const { ink, soft, deep } = LOOK;
const FX = RULES.portugal.eurPerDollar;
const eurk = (n: number) => `€${n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n / 1000) + 'k'}`;

/** US federal tax on pension income (pre-tax withdrawals) for a couple or a single person. */
export const usPensionTax = (dollars: number, joint: boolean) => federalTax({ pretax: dollars }, { status: joint ? 'joint' : 'single' }).total;

/** Portugal's tax on the same pension income, in dollars. */
export const ptPensionTaxUsd = (dollars: number, joint: boolean) => portugalPensionTax(dollars * FX, joint) / FX;

type Layer = readonly [from: number, to: number, rate: number];

/** A year's pension in dollars, cut into the layers each country taxes, from the bottom: the deduction at 0 percent, then the rates. */
export function layers(country: 'us' | 'pt', dollars: number, joint: boolean): Layer[] {
  const people = joint ? 2 : 1;
  const status = joint ? 'joint' : 'single';
  const { standardDeduction, brackets } = RULES.federal;
  const p = RULES.portugal;
  const free = country === 'us' ? standardDeduction[status] : (people * p.pensionDeduction) / FX;
  const steps: (readonly [number, number])[] = country === 'us' ? brackets[status].map(([lo, r]) => [lo, r])
    // A couple's income is halved and taxed twice, so each bracket is twice as deep; the solidarity surcharge starts inside them.
    : [...new Set([...p.brackets, ...p.solidarity].map(([lo]) => lo))].sort((x, y) => x - y).map((lo) => {
      const at = (list: readonly (readonly number[])[]) => list.reduce((r, [from, rate]) => (lo >= from ? rate : r), 0);
      return [(lo * people) / FX, at(p.brackets) + at(p.solidarity)];
    });
  return ([[0, free, 0], ...steps.map(([lo, r], i): Layer => [free + lo, i + 1 < steps.length ? free + steps[i + 1][0] : Infinity, r])] as Layer[])
    .map(([lo, hi, r]): Layer => [lo, Math.min(hi, dollars), r]).filter(([lo, hi]) => hi > lo);
}

/**
 * What the reader should be able to see: the same pile of pension under two
 * countries' rates. Bare paper is untaxed and the closer the lines the higher
 * the rate, so the darker pile is the one that pays more, and a reader can judge
 * it before any number is given.
 */
export const ptTaxFigure = figure(['pt-tax'], (_ctx, t) => {
  const f = LOOK.frame(W, 284, 6);
  const g = svg('g');
  f.svg.append(g);
  let income = 60_000;
  let joint = true;
  const seen = new Set<string>();
  const [high, foot, wide] = [70, 222, 92];
  const paint = () => {
    const us = usPensionTax(income, joint);
    const pt = ptPensionTaxUsd(income, joint);
    const known = open();
    const Y = (v: number) => foot - (v / income) * (foot - high);
    const pile = (x: number, name: string, list: readonly Layer[], tax: number, color: string) => {
      const out: SVGElement[] = [ink(x, 61, name)];
      let last = Infinity;
      for (const [lo, hi, r] of list) {
        const [y, h] = [Y(hi), Y(lo) - Y(hi)];
        if (r) out.push(engrave(x, y, wide, h, color, Math.min(0.9, r * 1.8)));
        out.push(svg('rect', { x, y, width: wide, height: h, fill: 'none', stroke: INK, 'stroke-width': 0.8 }));
        const mid = Math.min(foot - 5, y + h / 2 + 4.5);
        // The rates stand beside the pile, as many as there is room for.
        if (last - mid >= 14) { out.push(soft(x + wide + 7, mid, r ? pct(r, r * 1000 % 10 ? 1 : 0) : 'untaxed')); last = mid; }
      }
      if (known) {
        const h = Math.max(1.5, Y(0) - Y(tax));
        out.push(svg('rect', { x: x + wide + 60, y: foot - h, width: 18, height: h, fill: color }),
          ink(x, foot + 21, `takes ${usd(tax)}`, { as: 'title', color: deep(color) }));
      } else out.push(ink(x, foot + 21, 'takes ?', { as: 'title' }));
      return out;
    };
    redraw(g,
      ink(LEFT, 21, `The same ${usd(income)} pension, ${joint ? 'a couple' : 'a single person'}`),
      soft(LEFT, 37, 'The closer the lines, the higher the rate'),
      ...pile(LEFT, 'In the United States', layers('us', income, joint), us, COL.tax),
      ...pile(212, 'In Portugal', layers('pt', income, joint), pt, COL.portugal),
      rule(LEFT, foot, RIGHT, foot, INK, '', 1.2),
      ...(known ? [soft(LEFT, foot + 38, `${pct(us / income, 1)} of it`), soft(212, foot + 38, `${pct(pt / income, 1)} of it`)] : []),
      soft(LEFT, 277, `${eurk(income * FX)} at about $${(1 / FX).toFixed(2)} a euro. Rates and deductions for 2026.`),
    );
    if (!known) return;
    seen.add(income < 50_000 ? 'low' : income > 120_000 ? 'high' : 'mid');
    f.readout.textContent = (us < 1 ? `The US takes nothing from ${usd(income)} and Portugal ${usd(pt)}`
      : `Portugal takes ${(pt / us).toFixed(1)} times what the US does: ${usd(pt)} against ${usd(us)}`)
      + '. The US leaves a thick untaxed layer at the bottom; Portugal’s is thin, and its rates climb faster.'
      + ' An American living in Portugal owes both, less credits, so in practice pays about the larger.';
    if (seen.size >= 2) t.done();
  };
  const chips = pick(['Married couple', 'Single'], 0, (i) => { joint = i === 0; paint(); });
  const sI = slider('Pension income', 20_000, 200_000, 5_000, income, k, (v) => { income = v; paint(); }, 'pretax');
  f.controls.append(chips.node, sI.node);
  const open = guessFirst(asked(t, 3), f, {
    ask: 'Each pile is the same couple’s $60,000 of IRA withdrawals. Look at how much of each is bare paper and how dark the rest is. Which country takes more?',
    options: ['The United States', 'Portugal, by a little', 'Portugal, by far'],
    answer: 2,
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
