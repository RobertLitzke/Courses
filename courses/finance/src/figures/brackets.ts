// Lesson 7, How a federal return stacks: ordinary income fills the brackets
// from the bottom, long-term gains sit on top of it with their own three
// rates; and the marginal rate on the next dollar of ordinary income, which
// jumps where that dollar pushes gains out of the 0 percent band.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { RULES } from '../engine/rules';
import { federalTax, marginalRate, type Status } from '../engine/tax';
import { COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { chart, key, LEFT, runsOf, stepsOf } from './ledger';
import { engrave, INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const STATUS: readonly Status[] = ['joint', 'single'];
const NAMES = ['Married, joint', 'Single'];

type Slice = readonly [from: number, to: number, rate: number];

/** The slices, in dollars of income before the deduction, that each kind of income is taxed in: 0 percent under the standard deduction, then the rates. */
export function bands(status: Status): { deduction: number; ordinary: Slice[]; gains: Slice[] } {
  const fed = RULES.federal;
  const d = fed.standardDeduction[status];
  const br = fed.brackets[status];
  const [z, ft] = [d + fed.gains.zeroTop[status], d + fed.gains.fifteenTop[status]];
  return {
    deduction: d,
    ordinary: [[0, d, 0], ...br.map(([lo, r], i): Slice => [d + lo, i + 1 < br.length ? d + br[i + 1][0] : Infinity, r])],
    gains: [[0, z, 0], [z, ft, 0.15], [ft, Infinity, 0.2]],
  };
}

/** The parts of the slices between two incomes. */
const cut = (slices: readonly Slice[], a: number, b: number): Slice[] =>
  slices.map(([lo, hi, r]): Slice => [Math.max(lo, a), Math.min(hi, b), r]).filter(([lo, hi]) => hi > lo);

/**
 * What the reader should be able to work out: which rate each dollar of gains
 * meets, by seeing where it lands once ordinary income is stacked under it.
 * The engraving is the rate: bare paper is untaxed, and twice the rate is twice the ink.
 */
export const stackFigure = figure(['stack'], (_ctx, t) => {
  const { ink, soft } = LOOK;
  const f = LOOK.frame(W, 280, 4);
  const g = svg('g');
  f.svg.append(g);
  let status: Status = 'joint';
  let ordinary = 0;
  let gains = 120_000;
  let moved = 0;
  const [left, wide] = [12, 376];
  const paint = () => {
    const b = bands(status);
    const max = status === 'joint' ? 320_000 : 180_000;
    const X = (v: number) => left + (Math.min(v, max) / max) * wide;
    const total = ordinary + gains;
    const r = federalTax({ pretax: ordinary, gains }, { status });
    const parts: SVGElement[] = [];
    const edge = LOOK.paper[0];
    /** Slices of income, each engraved by its rate. */
    const row = (slices: readonly Slice[], y: number, h: number, say: (s: Slice, w: number) => string) => {
      for (const s of cut(slices, 0, max)) {
        const [x, w] = [X(s[0]), X(s[1]) - X(s[0])];
        if (s[2]) parts.push(engrave(x, y, w, h, COL.tax, s[2] * 2));
        parts.push(svg('rect', { x, y, width: w, height: h, fill: 'none', stroke: INK, 'stroke-width': 0.8 }));
        const text = say(s, w);
        if (text) parts.push(ink(x + w / 2, y + h / 2 + 4.5, text, { anchor: 'middle', edge }));
      }
    };
    const percent = (s: Slice, w: number) => (w > 24 ? pct(s[2], 0) : '');
    // The two lines worth knowing, behind everything.
    const y = 146;
    const z = b.gains[0][1];
    for (const v of [b.deduction, z]) parts.push(line(X(v), 27, X(v), y + 44, INK, 1, { 'stroke-dasharray': '2 3' }));
    parts.push(ink(left, 20, 'Rates on ordinary income'), soft(left + 163, 20, 'wages, pre-tax withdrawals'));
    row(b.ordinary, 27, 25, percent);
    parts.push(ink(left, 74, 'Rates on long-term gains', { edge }), soft(left + 163, 74, 'and qualified dividends', { edge }));
    row(b.gains, 81, 25, percent);

    // The household, on the same scale: what it has, then the tax engraved under it.
    parts.push(ink(left, 130, 'This household', { edge }), soft(left + 104, 130, 'ordinary income first, gains on top', { edge }));
    const block = (a: number, to: number, color: string, name: string) => {
      const [x, w] = [X(a), X(to) - X(a)];
      if (w <= 0) return;
      parts.push(svg('rect', { x, y, width: w, height: 28, fill: color }));
      const text = [`${name} ${k(to - a)}`, k(to - a)].find((s) => w > s.length * 7.2 + 6);
      if (text) parts.push(ink(x + w / 2, y + 18.5, text, { anchor: 'middle', color: color === COL.gains ? INK : '#ffffff' }));
    };
    block(0, ordinary, COL.pretax, 'ordinary');
    block(ordinary, total, COL.gains, 'gains');
    if (total > max) parts.push(svg('path', { d: `M${left + wide - 7} ${y - 1}l8 7-8 7 8 7-8 8`, fill: 'none', stroke: LOOK.paper[0], 'stroke-width': 3 }), soft(left + wide, y + 58, `on to ${k(total)}`, { anchor: 'end', edge }));
    if (open()) {
      row([...cut(b.ordinary, 0, ordinary), ...cut(b.gains, ordinary, total)], y + 28, 13, () => '');
      const at0 = Math.max(0, Math.min(total, z) - ordinary);
      const words = !gains ? 'no gains' : at0 === gains ? `all ${k(gains)} of gains at 0%` : at0 ? `gains: ${k(at0)} at 0%, ${k(gains - at0)} above it` : 'no gains left in the 0% band';
      parts.push(ink(left, 268, `Federal tax ${usd(r.total)}`, { as: 'title' }), soft(left + wide, 268, words, { anchor: 'end' }));
    } else parts.push(ink(left, 268, 'Federal tax ?', { as: 'title' }));
    // The scale.
    parts.push(soft(left, y + 58, `${k(b.deduction)} deducted`, { edge }), soft(X(z) - 2, y + 58, `${k(z)}: top of 0% gains`, { edge }));
    const axis = 217;
    parts.push(line(left, axis, left + wide, axis, INK, 1));
    const step = status === 'joint' ? 80_000 : 40_000;
    for (let v = 0; v <= max; v += step) parts.push(line(X(v), axis, X(v), axis + 4, INK, 1), soft(X(v), axis + 17, k(v), { anchor: v === 0 ? 'start' : v === max ? 'end' : 'middle' }));
    redraw(g, ...parts);
    if (!open()) return;
    const mo = marginalRate({ pretax: ordinary, gains }, 'pretax', { status }, 1000);
    const mg = marginalRate({ pretax: ordinary, gains }, 'gains', { status }, 1000);
    f.readout.textContent = `Federal tax ${usd(r.total)}: ${usd(r.ordinaryTax)} on ordinary income, ${usd(r.gainsTax)} on gains${r.niit ? `, ${usd(r.niit)} surtax` : ''}. That is ${pct(total ? r.total / total : 0, 1)} of income. `
      + `The next $1,000 of ordinary income would cost ${pct(mo, 0)}; of gains, ${pct(mg, 0)}.`;
    if (moved === 3) t.done();
  };
  const chips = pick(NAMES, 0, (i) => { status = STATUS[i]; paint(); });
  const sO = slider('Ordinary income', 0, 250_000, 5_000, ordinary, k, (v) => { ordinary = v; moved |= 1; paint(); }, 'pretax');
  const sG = slider('Long-term gains', 0, 250_000, 5_000, gains, k, (v) => { gains = v; moved |= 2; paint(); }, 'gains');
  f.controls.append(chips.node, sO.node, sG.node);
  const open = guessFirst(t, f, {
    ask: 'A married couple has no wages and lives on $120,000 a year of long-term capital gains and qualified dividends. How much federal income tax do they owe in 2026?',
    options: ['Nothing', 'About $6,000', 'About $18,000'],
    answer: 0,
    sliders: [sO, sG],
    buttons: chips.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** The marginal federal rate on the next dollar of ordinary income, across a range, with a fixed amount of gains. */
export function marginalCurve(gains: number, status: Status, max: number, step = 1000): [number, number][] {
  const out: [number, number][] = [];
  for (let o = 0; o <= max; o += step) out.push([o, marginalRate({ pretax: o, gains }, 'pretax', { status }, step)]);
  return out;
}

/**
 * What the reader should be able to work out: where the next dollar costs more
 * than its bracket, because it also pushes a dollar of gains out of the 0
 * percent band. The engraving is the rate, as in the figure above it.
 */
export const marginalFigure = figure(['marginal'], (_ctx, t) => {
  const f = LOOK.frame(W, 276, 4);
  const g = svg('g');
  f.svg.append(g);
  let gains = 0;
  let at = 60_000;
  let sawBump = false;
  const status: Status = 'joint';
  const max = 300_000;
  const paint = () => {
    const a = chart({ x: 38, y: 34, w: 348, h: 178, xmin: 0, xmax: max, ymin: 0, ymax: 0.4, xticks: [0, 50_000, 100_000, 150_000, 200_000, 250_000], yticks: [0, 0.1, 0.2, 0.3, 0.4], xfmt: k, yfmt: (v) => pct(v, 0), xlabel: 'ordinary income, a couple filing jointly', ylabel: 'Federal tax on the next dollar of ordinary income' });
    const runs = runsOf(marginalCurve(gains, status, max - 1000, 1000), 1000);
    const m = marginalRate({ pretax: at, gains }, 'pretax', { status }, 1000);
    const low = at > 230_000;
    redraw(g, ...a.parts,
      ...a.inked(runs, COL.tax),
      a.path(stepsOf(runs), COL.tax),
      ...(gains ? [a.path(stepsOf(runsOf(marginalCurve(0, status, max - 1000, 1000), 1000)), INK, 1.3, '4 3')] : []),
      a.drop(at, m, LOOK.deep(COL.pretax)),
      a.dot(at, m, COL.pretax, 5),
      LOOK.ink(a.X(at) + (low ? -8 : 8), a.Y(Math.max(...runs.filter(([p, q]) => q > at - (low ? 50_000 : 4_000) && p < at + (low ? 4_000 : 50_000)).map((q) => q[2]))) - 9, pct(m, 1), { as: 'title', anchor: low ? 'end' : 'start', color: LOOK.deep(COL.pretax), edge: LOOK.paper[0] }),
      ...(gains ? [...key(268, [[LEFT, { text: `with ${k(gains)} of gains on top`, color: COL.tax }]]), ...key(268, [[274, { text: 'no gains', color: INK, dash: true }]])]
        : [LOOK.soft(LEFT, 268, 'No gains on top: the deduction, then the brackets')]),
    );
    const bump = gains > 0 && m > 0.25 && at < 150_000;
    if (bump) sawBump = true;
    f.readout.textContent = `At ${k(at)} of ordinary income${gains ? ` with ${k(gains)} of gains` : ''}, the next $1,000 of ordinary income costs ${usd(m * 1000)} in federal tax. `
      + (bump ? 'Higher than the bracket: each extra dollar is taxed at the bracket rate and also pushes a dollar of gains out of the 0 percent band into 15 percent.' : gains ? 'Look for where the line rises above the dashed brackets.' : 'Add some gains.');
    if (sawBump) t.done();
  };
  const sA = slider('Ordinary income', 0, max, 5_000, at, k, (v) => { at = v; paint(); }, 'pretax');
  const sG = slider('Gains on top', 0, 150_000, 5_000, gains, k, (v) => { gains = v; paint(); }, 'gains');
  f.controls.append(sA.node, sG.node);
  paint();
  return f.node;
});
