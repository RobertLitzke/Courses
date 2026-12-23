// Lesson 9, Money before 59 and a half: a couple who stop work early pay for
// the years until 60 from a taxable account, Roth contributions and a Roth
// conversion ladder, and from pre-tax money with the 10 percent penalty when
// those run short.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { federalTax } from '../engine/tax';
import { COL, figure, guessFirst, k, slider, usd } from './kit';
import { chart, key, LEFT } from './ledger';
import { engrave, LOOK } from './look';

const W = 400;
export const SEASON = 5;
const ACCESS = 60;
const R = 0.04;

export type Source = 'taxable' | 'basis' | 'ladder' | 'penalty';

export interface BridgeYear {
  age: number;
  from: Record<Source, number>;
  /** Roth conversion this year, and the federal tax on it (paid from the taxable account). */
  converted: number;
  tax: number;
}

export interface Bridge {
  years: BridgeYear[];
  penalty: number;
  conversionTax: number;
  /** Years in which some spending had to come from pre-tax money with the penalty. */
  gapYears: number;
}

/**
 * From `stop` to 60, spending `spend` a year (real dollars), a couple converts `spend`
 * of pre-tax money to Roth each year, and spends from: conversions at least five
 * years old, then Roth contributions (`basis`), then the taxable account, then
 * pre-tax money with the 10 percent penalty. Balances grow at 4 percent real.
 */
export function bridge(stop: number, spend: number, taxable: number, basis: number, pretax: number): Bridge {
  let tx = taxable;
  let bs = basis;
  let pt = pretax;
  const conversions: number[] = [];
  const years: BridgeYear[] = [];
  let penalty = 0;
  let conversionTax = 0;
  for (let age = stop; age < ACCESS; age++) {
    const t = age - stop;
    // Convert this year's slice, paying its tax from the taxable account.
    const c = Math.min(pt, spend);
    pt -= c;
    conversions.push(c);
    const tax = federalTax({ pretax: c }, { status: 'joint' }).total;
    tx -= tax;
    conversionTax += tax;
    let need = spend;
    const from: Record<Source, number> = { taxable: 0, basis: 0, ladder: 0, penalty: 0 };
    const ripe = t >= SEASON ? conversions[t - SEASON] : 0;
    from.ladder = Math.min(need, ripe);
    need -= from.ladder;
    from.basis = Math.min(need, bs);
    bs -= from.basis;
    need -= from.basis;
    from.taxable = Math.min(need, Math.max(0, tx));
    tx -= from.taxable;
    need -= from.taxable;
    if (need > 0) {
      // Pre-tax money early: taxed and penalised. Take enough to net the need.
      const gross = need / (1 - 0.1 - 0.12);
      pt -= gross;
      penalty += 0.1 * gross;
      from.penalty = need;
    }
    years.push({ age, from, converted: c, tax });
    tx = Math.max(0, tx) * (1 + R);
    bs *= 1 + R;
    pt = Math.max(0, pt) * (1 + R);
  }
  return { years, penalty, conversionTax, gapYears: years.filter((y) => y.from.penalty > 1).length };
}

const SOURCES: readonly { key: Source; name: string; color: string }[] = [
  { key: 'taxable', name: 'taxable account', color: COL.taxable },
  { key: 'basis', name: 'Roth contributions', color: '#8fc4b0' },
  { key: 'ladder', name: 'conversions 5+ years old', color: COL.roth },
  { key: 'penalty', name: 'pre-tax, with penalty', color: COL.bad },
];

/**
 * What the reader should be able to work out: how much other money the first
 * five years take, because each conversion can be spent only five years on.
 * Every conversion is drawn with a line to the year it pays for.
 */
export const bridgeFigure = figure(['bridge'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 4);
  const g = svg('g');
  f.svg.append(g);
  let stop = 50;
  let spend = 60_000;
  let taxable = 150_000;
  const basis = 60_000;
  const pretax = 1_200_000;
  let sawGap = false;
  let sawNone = false;
  const paint = () => {
    const b = bridge(stop, spend, taxable, basis, pretax);
    const known = open();
    const { ink, soft, deep } = LOOK;
    const [x0, wide, y0, high] = [46, 340, 34, 126];
    const a = chart({ x: x0, y: y0, w: wide, h: high, xmin: 40, xmax: ACCESS, ymin: 0, ymax: 100_000, yticks: [0, 50_000, 100_000], yfmt: k, ylabel: 'Where each year’s spending comes from, until 60' });
    const bw = wide / (ACCESS - 40);
    const { X, Y } = a;
    const parts: SVGElement[] = [...a.parts];
    const floor = y0 + high;
    const low = floor + 40;
    if (known) for (const y of b.years) {
      let top = 0;
      for (const s of SOURCES) {
        const v = y.from[s.key];
        if (v <= 0) continue;
        const [x, w, t, h] = [X(y.age) + 1, bw - 2, Y(Math.min(100_000, top + v)), Y(top) - Y(Math.min(100_000, top + v))];
        parts.push(...(s.key === 'penalty'
          ? [engrave(x, t, w, h, s.color, 0.5), svg('rect', { x, y: t, width: w, height: h, fill: 'none', stroke: s.color, 'stroke-width': 1 })]
          : [svg('rect', { x, y: t, width: w, height: h, fill: s.color })]));
        top += v;
      }
    }
    // Each year's conversion, and the year it can be spent.
    const green = deep(COL.roth);
    for (const y of b.years) {
      const cx = X(y.age) + bw / 2;
      if (known && y.age + SEASON < ACCESS && y.converted > 1) {
        const first = y.age === stop;
        parts.push(svg('path', { d: `M${cx} ${low}L${cx + SEASON * bw} ${floor + 3}`, stroke: green, 'stroke-width': first ? 2 : 0.9, fill: 'none' }));
      }
      if (y.converted > 1) parts.push(svg('rect', { x: cx - 4.5, y: low, width: 9, height: 9, fill: COL.pretax }));
    }
    for (let age = 40; age <= ACCESS; age += 5) parts.push(soft(X(age) + (age < ACCESS ? bw / 2 : 0), low + 25, age === 40 ? 'age 40' : String(age), { anchor: age === ACCESS ? 'end' : 'middle' }));
    if (stop > 42) parts.push(soft((X(40) + X(stop)) / 2, Y(50_000) - 5, 'working', { anchor: 'middle', edge: LOOK.paper[0] }));
    if (!known) parts.push(ink((X(stop) + X(60)) / 2, Y(50_000), '?', { as: 'figure', anchor: 'middle' }));
    parts.push(...key(254, [[LEFT, { text: 'taxable account', color: COL.taxable, box: true }], [186, { text: 'Roth contributions', color: '#8fc4b0', box: true }]]),
      ...key(274, [[LEFT, { text: 'conversion, ripe', color: COL.roth, box: true }], [186, { text: 'pre-tax, with penalty', color: COL.bad, lines: true }]]),
      ...key(294, [[LEFT, { text: known ? 'converted that year; the lines run to the year it can be spent' : 'converted that year', color: COL.pretax, box: true }]]));
    redraw(g, ...parts);
    if (!known) return;
    if (b.gapYears) sawGap = true;
    else sawNone = true;
    f.readout.textContent = `Stopping at ${stop}, spending ${k(spend)} a year, with ${k(taxable)} taxable and ${k(basis)} of Roth contributions: `
      + (b.gapYears ? `${b.gapYears} ${b.gapYears === 1 ? 'year needs' : 'years need'} pre-tax money early, costing ${usd(b.penalty)} in penalties. ` : 'no penalties at all. ')
      + `Converting ${k(spend)} a year costs ${usd(b.conversionTax / b.years.length)} a year in federal tax.`;
    if (sawGap && sawNone) t.done();
  };
  const sS = slider('Stop work at', 40, 57, 1, stop, String, (v) => { stop = v; paint(); }, 'balance');
  const sP = slider('Spending', 40_000, 100_000, 5_000, spend, k, (v) => { spend = v; paint(); }, 'spending');
  const sT = slider('Taxable account', 0, 600_000, 10_000, taxable, k, (v) => { taxable = v; paint(); }, 'taxable');
  f.controls.append(sS.node, sP.node, sT.node);
  const open = guessFirst(t, f, {
    ask: 'A couple stops work at 50 and starts converting $60,000 a year from their 401(k) to a Roth. How many years must they live on other money before the first conversion can be spent without penalty?',
    options: ['None', 'Five', 'Nine and a half'],
    answer: 1,
    sliders: [sS, sP, sT],
    after: () => paint(),
  });
  paint();
  return f.node;
});
