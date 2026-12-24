// Lesson 10, Filling the low brackets: what a Roth conversion costs in a
// year when a couple lives on gains from a taxable account, as the
// conversion grows; and the lifetime tax of one household under different
// amounts of filling.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { runHousehold, type Household, type Strategy } from '../engine/household';
import { RULES } from '../engine/rules';
import { federalTax } from '../engine/tax';
import { COL, figure, k, onStop, pct, slider, usd } from './kit';
import { chart, LEFT, RIGHT, rule, runsOf, stepsOf } from './ledger';
import { engrave, INK, LOOK } from './look';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];
const J = { status: 'joint' as const };

/** The extra federal tax a conversion of `c` adds to a year with `gains` of long-term gains. */
export const conversionCost = (c: number, gains: number) => federalTax({ pretax: c, gains }, J).total - federalTax({ gains }, J).total;

/** Income, before the deduction, at the top of the 0 percent band for a couple's gains. */
const BRIM = RULES.federal.standardDeduction.joint + RULES.federal.gains.zeroTop.joint;

/**
 * What the reader should be able to feel: a conversion goes in under the gains
 * and lifts them, and the space under the line is shared. The reader converts
 * until the gains touch it, for two sizes of gains; the figure works out what
 * the next dollars cost.
 */
export const fillFigure = figure(['fill'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 5);
  const g = svg('g');
  f.svg.append(g);
  let c = 20_000;
  let gains = 40_000;
  /** The gains for which the reader has filled the space to the line. */
  const filled = new Set<number>();
  const apart = () => filled.size > 1 && Math.max(...filled) - Math.min(...filled) >= 10_000;
  const max = 250_000;
  const [foot, high, tall] = [252, 34, 240_000];
  const Y = (v: number) => foot - (Math.min(v, tall) / tall) * (foot - high);
  const [x, wide] = [92, 70];
  const brackets = RULES.federal.brackets.joint;
  const D = RULES.federal.standardDeduction.joint;
  const paint = () => {
    const top = c + gains;
    const over = Math.min(gains, Math.max(0, top - BRIM));
    const cost = conversionCost(c, gains);
    const a = chart({ x: 226, y: 46, w: 156, h: 178, xmin: 0, xmax: max, ymin: 0, ymax: 0.4, xticks: [0, 100_000, 200_000], yticks: [0, 0.1, 0.2, 0.3, 0.4], xfmt: k, yfmt: (v) => pct(v, 0), xlabel: 'converted so far' });
    const rate: [number, number][] = [];
    for (let v = 0; v < c; v += 1000) rate.push([v, (conversionCost(v + 1000, gains) - conversionCost(v, gains)) / 1000]);
    const runs = runsOf(rate, 1000);
    const said: SVGElement[] = [];
    const parts: SVGElement[] = [ink(LEFT, 20, 'This year’s income'), ink(200, 20, 'Tax on each $1,000 converted')];
    const block = (lo: number, hi: number, color: string, name: string, word: string) => {
      const h = Y(lo) - Y(hi);
      if (h < 0.5) return;
      parts.push(svg('rect', { x, y: Y(hi), width: wide, height: h, fill: color }));
      if (h > 16) said.push(ink(x + wide / 2, (Y(lo) + Y(hi)) / 2 + (h > 34 ? -3 : 4.5), h > 34 ? name : k(hi - lo), { anchor: 'middle', color: word, edge: color }));
      if (h > 34) said.push(ink(x + wide / 2, (Y(lo) + Y(hi)) / 2 + 13, k(hi - lo), { anchor: 'middle', color: word, edge: color }));
    };
    block(0, c, COL.pretax, 'converted', '#ffffff');
    block(c, top, COL.gains, 'gains', INK);
    // The tax each slice pays, engraved beside it by its rate.
    const strip = (lo: number, hi: number, r: number) => { if (hi > lo && r && Y(lo) - Y(hi) > 0.5) parts.push(engrave(x + wide + 3, Y(hi), 14, Y(lo) - Y(hi), COL.tax, r * 2)); };
    brackets.forEach(([lo, r], i) => strip(D + lo, Math.min(c, i + 1 < brackets.length ? D + brackets[i + 1][0] : Infinity), r));
    strip(Math.max(c, BRIM), top, 0.15);
    parts.push(svg('rect', { x: x + wide + 3, y: Y(top), width: 14, height: foot - Y(top), fill: 'none', stroke: INK, 'stroke-width': 0.8 }));
    if (top > tall) parts.push(svg('path', { d: `M${x - 3} ${high + 7}l19 -6 19 6 19 -6 22 6`, fill: 'none', stroke: LOOK.paper[0], 'stroke-width': 3 }));
    const line = Y(BRIM);
    parts.push(rule(LEFT, line, x + wide + 24, line, deep(COL.bad), '5 3', 1.6), rule(x - 6, foot, x + wide + 24, foot, INK, '', 1.2),
      ink(LEFT, line - 22, 'gains here', { edge }), ink(LEFT, line - 7, 'pay 15%', { edge, color: deep(COL.bad) }),
      ink(LEFT, line + 17, 'gains here', { edge }), ink(LEFT, line + 32, 'pay 0%', { edge }));
    redraw(g, ...parts, ...said, ...a.parts,
      ...a.inked(runs, COL.tax),
      ...(runs.length ? [a.path(stepsOf(runs), COL.tax, 2.4), a.dot(c, runs[runs.length - 1][2], COL.spending, 5),
        ink(Math.min(366, a.X(c)), a.Y(runs[runs.length - 1][2]) - 10, pct(runs[runs.length - 1][2], 0), { as: 'title', anchor: 'middle', color: deep(COL.spending), edge })] : []),
      ink(LEFT, 290, `The conversion adds ${usd(cost)} of tax`, { as: 'title' }),
      soft(RIGHT, 290, c ? `${pct(cost / c, 1)} of it` : '', { anchor: 'end' }),
    );
    const room = BRIM - top;
    f.readout.textContent = !gains
      ? `With no gains on top, converting ${k(c)} costs what the brackets say and no more: ${usd(cost)}.`
      : over > 0
        ? `The conversion has ${gains > BRIM ? 'lifted the gains further' : `lifted ${k(over)} of gains`} over the line, where they pay 15 percent. Each $1,000 converted now costs ${usd(conversionCost(c + 1000, gains) - cost)}: its own rate, and the gains it lifts.`
        : room < 5_000
          ? `The gains just touch the line. The last $5,000 converted cost ${usd(cost - conversionCost(c - 5000, gains))}; the next $5,000 would cost ${usd(conversionCost(c + 5000, gains) - cost)}, because it lifts gains over.${apart() ? ' More gains leave less room to convert.' : ' Now change the gains and fill it again.'}`
          : `Converting ${k(c)} under ${k(gains)} of gains adds ${usd(cost)} of tax. The gains all still pay 0 percent, with room to lift them further.`;
  };
  const check = () => {
    if (gains < 10_000 || c + gains > BRIM || BRIM - c - gains >= 5_000) return;
    filled.add(gains);
    paint();
    if (apart()) t.done();
  };
  const sC = slider('Conversion', 0, max, 5_000, c, k, (v) => { c = v; paint(); }, 'pretax');
  const sG = slider('Gains on top', 0, 120_000, 5_000, gains, k, (v) => { gains = v; paint(); }, 'gains');
  for (const s of [sC, sG]) onStop(s, check);
  f.controls.append(sC.node, sG.node);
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
