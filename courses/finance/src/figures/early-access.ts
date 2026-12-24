// Lesson 9, Money before 59 and a half: a couple who stop work early pay for
// the years until 60 from a taxable account, Roth contributions and a Roth
// conversion ladder, and from pre-tax money with the 10 percent penalty when
// those run short.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { federalTax } from '../engine/tax';
import { COL, figure, k, onStop, slider, usd } from './kit';
import { chart, key, LEFT } from './ledger';
import { engrave, INK, LOOK } from './look';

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
  /** What is left of the taxable account at 60. */
  left: number;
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
  return { years, penalty, conversionTax, gapYears: years.filter((y) => y.from.penalty > 1).length, left: tx };
}

const SOURCES: readonly { key: Source; name: string; color: string }[] = [
  { key: 'taxable', name: 'taxable account', color: COL.taxable },
  { key: 'basis', name: 'Roth contributions', color: '#8fc4b0' },
  { key: 'ladder', name: 'conversions 5+ years old', color: COL.roth },
  { key: 'penalty', name: 'pre-tax, with penalty', color: COL.bad },
];

/**
 * What the reader should be able to see: a ladder's first rung is five years
 * up. Every conversion is drawn with a line to the year it pays for, the years
 * before the first of them stand in penalty red, and the reader grows the
 * taxable account until it just covers them. Then the same account is tried with
 * an earlier stop: the gap is five years whenever it starts.
 */
export const bridgeFigure = figure(['bridge'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 4);
  const g = svg('g');
  f.svg.append(g);
  let stop = 50;
  let spend = 60_000;
  let taxable = 0;
  const basis = 60_000;
  const pretax = 1_200_000;
  /** The ages of stopping for which the account just filled the gap. */
  const fitted = new Set<number>();
  const apart = () => fitted.size > 1 && Math.max(...fitted) - Math.min(...fitted) >= 5;
  const paint = () => {
    const b = bridge(stop, spend, taxable, basis, pretax);
    const { soft, ink, deep } = LOOK;
    const [x0, wide, y0, high] = [46, 340, 34, 126];
    const a = chart({ x: x0, y: y0, w: wide, h: high, xmin: 40, xmax: ACCESS, ymin: 0, ymax: 125_000, yticks: [0, 50_000, 100_000], yfmt: k, ylabel: 'Where each year’s spending comes from, until 60' });
    const bw = wide / (ACCESS - 40);
    const { X, Y } = a;
    const parts: SVGElement[] = [...a.parts];
    const floor = y0 + high;
    const low = floor + 40;
    for (const y of b.years) {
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
      if (y.age + SEASON < ACCESS && y.converted > 1) {
        const first = y.age === stop;
        parts.push(svg('path', { d: `M${cx} ${low}L${cx + SEASON * bw} ${floor + 3}`, stroke: green, 'stroke-width': first ? 2 : 0.9, fill: 'none' }));
      }
      if (y.converted > 1) parts.push(svg('rect', { x: cx - 4.5, y: low, width: 9, height: 9, fill: COL.pretax }));
    }
    for (let age = 40; age <= ACCESS; age += 5) parts.push(soft(X(age) + (age < ACCESS ? bw / 2 : 0), low + 25, age === 40 ? 'age 40' : String(age), { anchor: age === ACCESS ? 'end' : 'middle' }));
    if (stop > 42) parts.push(soft((X(40) + X(stop)) / 2, Y(50_000) - 5, 'working', { anchor: 'middle', edge: LOOK.paper[0] }));
    // The years nothing converted has ripened for yet.
    if (stop + SEASON < ACCESS) {
      const [l, r, y] = [X(stop) + 1, X(stop + SEASON) - 1, Y(spend) - 8];
      parts.push(svg('path', { d: `M${l} ${y + 5}V${y}H${r}V${y + 5}`, fill: 'none', stroke: INK, 'stroke-width': 1.3 }), ink(Math.min(312, (l + r) / 2), y - 6, b.gapYears ? 'no rung yet' : justEnough() ? 'the gap, filled' : `filled, ${k(b.left)} to spare at 60`, { anchor: 'middle', edge: LOOK.paper[0] }));
    }
    parts.push(...key(254, [[LEFT, { text: 'taxable account', color: COL.taxable, box: true }], [186, { text: 'Roth contributions', color: '#8fc4b0', box: true }]]),
      ...key(274, [[LEFT, { text: 'conversion, ripe', color: COL.roth, box: true }], [186, { text: 'pre-tax, with penalty', color: COL.bad, lines: true }]]),
      ...key(294, [[LEFT, { text: 'converted that year; the lines run to the year it can be spent', color: COL.pretax, box: true }]]));
    redraw(g, ...parts);
    const just = justEnough();
    f.readout.textContent = b.gapYears
      ? `With ${k(taxable)} in the taxable account, ${b.gapYears} ${b.gapYears === 1 ? 'year has' : 'years have'} to be paid from pre-tax money early, at a cost of ${usd(b.penalty)} in penalties. Every rung after the gap is free of them.`
      : just ? `No penalties: ${k(taxable)} just fills the gap, with ${k(basis)} of Roth contributions. ${apart() ? 'The age of stopping makes no difference: the first rung is always five years up.' : 'If they stopped five years earlier, would it still be enough? Try it.'}`
      : `No penalties: ${k(taxable)} is more than the gap needs, with ${k(basis)} of Roth contributions. Converting ${k(spend)} a year costs ${usd(b.years[0].tax)} a year in federal tax.`;
  };
  /** The gap is filled, and would not be with $20,000 less. */
  const justEnough = () => taxable >= 20_000 && !bridge(stop, spend, taxable, basis, pretax).gapYears && bridge(stop, spend, taxable - 20_000, basis, pretax).gapYears > 0;
  const sS = slider('Stop work at', 40, 57, 1, stop, String, (v) => { stop = v; paint(); }, 'balance');
  const sP = slider('Spending', 40_000, 100_000, 5_000, spend, k, (v) => { spend = v; fitted.clear(); paint(); }, 'spending');
  const sT = slider('Taxable account', 0, 600_000, 10_000, taxable, k, (v) => { taxable = v; paint(); }, 'taxable');
  for (const x of [sT, sS, sP]) onStop(x, () => {
    if (!justEnough()) return;
    fitted.add(stop);
    paint();
    if (apart()) t.done();
  });
  f.controls.append(sT.node, sS.node, sP.node);
  paint();
  return f.node;
});
