// Lesson 10, Filling the low brackets: what a Roth conversion costs in a
// year when a couple lives on gains from a taxable account, as the
// conversion grows; and the lifetime tax of one household under different
// amounts of filling.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { runHousehold, type Household, type Strategy } from '../engine/household';
import { RULES } from '../engine/rules';
import { federalTax } from '../engine/tax';
import { COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { chart, LEFT, RIGHT, rule, runsOf, stepsOf } from './ledger';
import { engrave, INK, LOOK } from './look';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];
const J = { status: 'joint' as const };

/** The extra federal tax a conversion of `c` adds to a year with `gains` of long-term gains. */
export const conversionCost = (c: number, gains: number) => federalTax({ pretax: c, gains }, J).total - federalTax({ gains }, J).total;

/**
 * What the reader should be able to work out: gains and a conversion compete
 * for the same low brackets, so the same conversion costs more on top of more gains.
 */
export const fillFigure = figure(['fill'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 5);
  const g = svg('g');
  f.svg.append(g);
  let c = 100_000;
  let gains = 40_000;
  let lowGains = false;
  let highGains = false;
  const max = 250_000;
  const paint = () => {
    const known = open();
    const a = chart({ x: 42, y: 34, w: 332, h: 96, xmin: 0, xmax: max, ymin: 0, ymax: 60_000, xticks: [], yticks: [0, 20_000, 40_000, 60_000], yfmt: k, ylabel: 'Federal tax the conversion adds' });
    const b = chart({ x: 42, y: 166, w: 332, h: 76, xmin: 0, xmax: max, ymin: 0, ymax: 0.4, xticks: [0, 50_000, 100_000, 150_000, 200_000, 250_000], yticks: [0, 0.2, 0.4], xfmt: k, yfmt: (v) => pct(v, 0), xlabel: 'Roth conversion this year', ylabel: 'Rate on the next $1,000 converted' });
    const pts: [number, number][] = [];
    const rate: [number, number][] = [];
    for (let x = 0; x <= max; x += 1000) {
      pts.push([x, conversionCost(x, gains)]);
      if (x < max) rate.push([x, (conversionCost(x + 1000, gains) - conversionCost(x, gains)) / 1000]);
    }
    const cost = conversionCost(c, gains);
    const now = (conversionCost(c + 1000, gains) - cost) / 1000;
    const top12 = RULES.federal.brackets.joint[2][0] + RULES.federal.standardDeduction.joint;
    const runs = runsOf(rate, 1000);
    const plum = deep(COL.spending);
    redraw(g, ...a.parts, ...b.parts,
      ...(known ? [...b.inked(runs, COL.tax), b.path(stepsOf(runs), COL.tax, 2), a.path(pts, COL.tax)] : [ink(a.X(c) + 8, a.Y(0) - 14, '?', { as: 'title', color: plum })]),
      a.post(top12), b.post(top12),
      ink(a.X(top12) + (known ? -5 : 5), 48, 'top of the 12% bracket', { anchor: known ? 'end' : 'start', edge }),
      ...(known ? [
        a.drop(c, cost, plum), b.drop(c, now, plum), a.dot(c, cost, COL.spending, 5), b.dot(c, now, COL.spending, 4),
        ink(Math.max(46, a.X(c) - 8), Math.max(64, a.Y(cost) - 9), usd(cost), { as: 'title', anchor: a.X(c) > 100 ? 'end' : 'start', color: plum, edge }),
      ] : [a.post(c, plum)]),
      soft(LEFT, 298, `A couple living on ${k(gains)} of long-term gains, plus the conversion`),
    );
    if (!known) return;
    if (gains <= 10_000) lowGains = true;
    if (gains >= 80_000) highGains = true;
    f.readout.textContent = `Converting ${k(c)} with ${k(gains)} of gains: ${usd(cost)} of extra tax, ${pct(c ? cost / c : 0, 1)} of the conversion. The next $1,000 would cost ${usd(now * 1000)}`
      + (now > 0.2 && c + RULES.federal.standardDeduction.joint < top12 ? ', more than the 12 percent bracket, because it pushes gains out of the 0 percent band.' : '.')
      + (lowGains && highGains ? ' The gains and the conversion compete for the same low brackets.' : ' Now change the gains.');
    if (lowGains && highGains) t.done();
  };
  const sC = slider('Conversion', 0, max, 5_000, c, k, (v) => { c = v; paint(); }, 'pretax');
  const sG = slider('Gains realized', 0, 120_000, 5_000, gains, k, (v) => { gains = v; paint(); }, 'gains');
  f.controls.append(sC.node, sG.node);
  const open = guessFirst(t, f, {
    ask: 'A married couple lives on sales from a taxable account that realize $40,000 of long-term gains. They also convert $100,000 from an IRA to a Roth. How much federal tax does the conversion add?',
    options: ['About $7,600', 'About $9,000', 'About $12,000'],
    answer: 1,
    sliders: [sC, sG],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** The sample household for the lifetime comparisons in lessons 10 to 12. */
export const SAMPLE: Household = {
  status: 'joint', people: 2, age: 60, until: 95, spending: 80_000,
  accounts: { taxable: 600_000, basis: 400_000, pretax: 1_200_000, rothOpen: 200_000, rothGrowth: 0 },
  ss: 50_000, claimAge: 67, benchmark: 15_600, returns: 0.04,
};

export const FILL_PLANS: readonly { name: string; strategy: Strategy }[] = [
  { name: 'No filling: taxable, then pre-tax, then Roth', strategy: { kind: 'textbook' } },
  { name: 'Fill to the top of 12%', strategy: { kind: 'fill', top: RULES.federal.brackets.joint[2][0] } },
  { name: 'Fill to the top of 22%', strategy: { kind: 'fill', top: RULES.federal.brackets.joint[3][0] } },
];

/**
 * What the reader should be able to work out: where each plan's total comes
 * from. Filling pays a level tax early; not filling pays nothing at first and
 * most of it late. A column is one year, all three plans to one scale.
 */
export const lifetimeStill = () => {
  const s = LOOK.still(W, 374);
  const runs = FILL_PLANS.map((p) => ({ ...p, run: runHousehold(SAMPLE, p.strategy) }));
  const high = Math.max(...runs.flatMap((r) => r.run.rows.map((row) => row.tax)));
  const parts: SVGElement[] = [ink(LEFT, 21, 'Federal tax each year, ages 60 to 95, today’s dollars')];
  const wide = (RIGHT - LEFT) / 36;
  runs.forEach((r, i) => {
    const y = 44 + i * 94;
    const foot = y + 58;
    parts.push(ink(LEFT, y, r.name, { edge }), ink(RIGHT, y, k(r.run.lifetimeTax), { as: 'title', anchor: 'end', color: deep(COL.tax), edge }));
    r.run.rows.forEach((row, j) => {
      const h = (row.tax / high) * 48;
      if (h > 0.3) parts.push(engrave(LEFT + j * wide + 1, foot - h, wide - 2, h, COL.tax, 0.6), svg('rect', { x: LEFT + j * wide + 1, y: foot - h, width: wide - 2, height: h, fill: 'none', stroke: deep(COL.tax), 'stroke-width': 0.8 }));
    });
    parts.push(rule(LEFT, foot, RIGHT, foot, INK, '', 1.2));
    const peak = Math.max(...r.run.rows.map((row) => row.tax));
    parts.push(soft(LEFT, foot + 15, `largest year ${k(peak)}; left at 95 after tax ${k(r.run.afterTaxEnd)}`));
  });
  parts.push(...[60, 67, 75, 95].map((a) => soft(LEFT + (a - 60 + 0.5) * wide, 323, a === 60 ? 'age 60' : String(a), { anchor: a === 60 ? 'start' : a === 95 ? 'end' : 'middle' })));
  parts.push(soft(LEFT, 346, 'Sample couple: $600k taxable, $1.2M pre-tax, $200k Roth,'), soft(LEFT, 361, '$80k spending, $50k Social Security at 67, 4% real return'));
  s.svg.append(...parts);
  return { node: s.node };
};
