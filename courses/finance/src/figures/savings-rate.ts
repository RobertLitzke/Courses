// Lesson 1, Why the savings rate beats the return: years until savings can
// cover spending, as the share of income saved, the real return and the
// withdrawal rate change; and why the size of the income drops out.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, k, pct, slider } from './kit';
import { chart, key, LEFT, named, rule } from './ledger';
import { INK, LOOK } from './look';

const W = 400;
const { ink, deep } = LOOK;

/**
 * Years of saving `s` of take-home pay (spending the rest) until the pile can pay
 * that spending at withdrawal rate `w`, earning real return `r`, from nothing.
 * Contributions come in at the end of each year.
 */
export function yearsToEnough(s: number, r: number, w: number): number {
  if (s <= 0) return Infinity;
  if (s >= 1) return 0;
  const target = (1 - s) / w; // in years of take-home pay
  if (Math.abs(r) < 1e-9) return target / s;
  return Math.log(1 + (target * r) / s) / Math.log(1 + r);
}

/** The pile, in years of take-home pay, after each year of saving. */
export function pile(s: number, r: number, years: number): number[] {
  const out = [0];
  let b = 0;
  for (let t = 0; t < years; t++) {
    b = b * (1 + r) + s;
    out.push(b);
  }
  return out;
}

const yearsText = (n: number) => (n === Infinity ? 'never' : n < 1 ? 'under a year' : `${n.toFixed(1)} years`);

/**
 * What the reader should be able to work out: that ten more points of saving
 * buy fewer years the more is saved already, and that the return moves the
 * curve less than saving moves you along it.
 */
export const yearsFigure = figure(['sooner'], (_ctx, t) => {
  const f = LOOK.frame(W, 272, 5);
  const g = svg('g');
  f.svg.append(g);
  let s = 0.5;
  let r = 0.05;
  let w = 0.04;
  let moved = false;
  const paint = () => {
    const known = open();
    const a = chart({ x: 34, y: 34, w: 338, h: 178, xmin: 0, xmax: 0.9, ymin: 0, ymax: 60, xticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], yticks: [0, 10, 20, 30, 40, 50, 60], xfmt: (v) => `${Math.round(v * 100)}%`, xlabel: 'share of take-home pay saved', ylabel: 'Years until savings cover spending' });
    // Until the guess is in, the curve stops at the half the question gives.
    const curve = (rr: number, ww: number) => {
      const pts: [number, number][] = [];
      for (let x = 0.03; x <= (known ? 0.9001 : 0.5001); x += 0.01) if (yearsToEnough(x, rr, ww) <= 61) pts.push([x, yearsToEnough(x, rr, ww)]);
      return pts;
    };
    const n = yearsToEnough(s, r, w);
    const base = r !== 0.05 || w !== 0.04;
    const y = a.Y(Math.min(60, n));
    // Off the top of the chart, the number stands to the right of the curve.
    const high = n > 58;
    // Near the right edge it ends at the edge and stands clear of the curve; before the guess it keeps off the line in question.
    const far = s > 0.72;
    const name = high ? a.X(Math.max(s, curve(r, w)[0]?.[0] ?? s)) + 22 : far ? 372 : known ? a.X(s) + (s < 0.12 ? 12 : 7) : a.X(s) - 8;
    redraw(g,
      ...a.parts,
      ...(base ? [a.path(curve(0.05, 0.04), COL.soft, 1.4, '4 3')] : []),
      a.path(curve(r, w), COL.balance),
      a.drop(s, n, deep(COL.spending)),
      ...(known ? [] : [rule(a.X(0.6), 34, a.X(0.6), a.Y(0), INK), ink(a.X(0.6) + 7, a.Y(12) + 5, '?', { as: 'title' })]),
      a.dot(s, Math.min(60, n), COL.spending, 5),
      ink(name, known ? Math.max(50, y - (far ? 24 : 9)) : y + 20, `${yearsText(n)}${n > 60 ? ', off the top' : ''}`, { as: 'title', anchor: !known || (far && !high) ? 'end' : 'start', color: deep(COL.spending), edge: LOOK.paper[0] }),
      ...key(264, [[LEFT, { text: `${pct(r, r * 1000 % 10 ? 1 : 0)} real return, ${pct(w, 2)} withdrawals`, color: COL.balance }], ...(base ? [[282, { text: '5% and 4%', color: COL.soft, dash: true }] as const] : [])]),
    );
    if (!known) return;
    const a50 = yearsToEnough(0.5, r, w);
    const a60 = yearsToEnough(0.6, r, w);
    const a10 = yearsToEnough(0.1, r, w);
    const a20 = yearsToEnough(0.2, r, w);
    f.readout.textContent = `Saving ${pct(s, 0)} of take-home pay: ${yearsText(n)}. `
      + `Here, going from 10% to 20% saves ${(a10 - a20).toFixed(0)} years, and from 50% to 60% saves ${(a50 - a60).toFixed(1)}. `
      + (moved ? `A point of return moves the curve far less than ten points of saving moves you along it.` : `Now move the return and the withdrawal rate.`);
    if (moved) t.done();
  };
  const sS = slider('Saved', 0.05, 0.85, 0.01, s, (v) => pct(v, 0), (v) => { s = v; paint(); }, 'spending');
  const sR = slider('Real return', 0.02, 0.07, 0.005, r, (v) => pct(v, 1), (v) => { r = v; moved = true; paint(); }, 'stocks');
  const sW = slider('Withdrawal rate', 0.03, 0.05, 0.0025, w, (v) => pct(v, 2), (v) => { w = v; moved = true; paint(); }, 'balance');
  f.controls.append(sS.node, sR.node, sW.node);
  const open = guessFirst(t, f, {
    ask: 'At a 5 percent real return and 4 percent withdrawals, saving half your take-home pay takes about 17 years. How much sooner if you save 60 percent instead?',
    options: ['About a year', 'About four years', 'About eight years'],
    answer: 1,
    sliders: [sS, sR, sW],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/**
 * What the reader should be able to work out: that the size of the income
 * drops out. Each income tried leaves its own crossing, and they all stand
 * over the same year.
 */
export const incomeFigure = figure(['income'], (_ctx, t) => {
  const f = LOOK.frame(W, 272, 3);
  const g = svg('g');
  f.svg.append(g);
  let pay = 80_000;
  let s = 0.3;
  const r = 0.05;
  const w = 0.04;
  const firstPay = pay;
  /** The incomes tried, $40,000 apart or more, to leave their crossings behind. */
  const tried = [pay];
  const paint = () => {
    if (tried.every((p) => Math.abs(p - pay) >= 40_000)) tried.push(pay);
    const n = yearsToEnough(s, r, w);
    const span = 45;
    const p = pile(s, r, span).map((v) => v * pay);
    const target = ((1 - s) * pay) / w;
    const top = 7_000_000;
    const a = chart({ x: 42, y: 34, w: 340, h: 164, xmin: 0, xmax: span, ymin: 0, ymax: top, xticks: [0, 10, 20, 30, 40], yticks: [0, 2_000_000, 4_000_000, 6_000_000], yfmt: k, xlabel: 'years of saving', ylabel: 'Savings, today’s dollars' });
    const cut = Math.min(span, Math.floor(n));
    const run = (list: readonly number[], end: number) => [...list.slice(0, cut + 1).map((v, i) => [i, v] as const), ...(n <= span ? [[n, end] as const] : [])];
    const plum = deep(COL.spending);
    const others = tried.filter((v) => v !== pay && n <= span && ((1 - s) * v) / w <= top);
    redraw(g,
      ...a.parts,
      // Every income tried, as a fine line up to its own crossing.
      ...others.flatMap((v) => [a.path(run(pile(s, r, span).map((x) => x * v), ((1 - s) * v) / w), COL.balance, 0.9), a.dot(n, ((1 - s) * v) / w, COL.spending, 3)]),
      ...(target <= top ? [rule(a.X(0), a.Y(target), a.X(span), a.Y(target), plum, '5 3', 1.4)] : []),
      a.path(run(p, target), COL.balance),
      ...(n <= span ? [a.drop(n, Math.max(target, ...others.map((v) => ((1 - s) * v) / w)), plum), ...(target <= top ? [a.dot(n, target, COL.spending, 5)] : []), ink(a.X(n) + 7, a.Y(0) - 8, yearsText(n), { as: 'title', color: plum, edge: LOOK.paper[0] })] : []),
      ink(a.X(0) + 6, target > top ? 50 : a.Y(target) < 54 ? a.Y(target) + 16 : a.Y(target) - 6, `enough: ${k(target)}${target > top ? ', off the top' : ''}`, { color: plum, edge: LOOK.paper[0] }),
      named(LEFT, 256, `Take-home ${k(pay)}`, `saves ${k(pay * s)}, spends ${k(pay * (1 - s))} a year`),
    );
    f.readout.textContent = `Enough after ${yearsText(n)}. `
      + (Math.abs(pay - firstPay) >= 40_000 ? 'A bigger or smaller income moves both lines by the same factor, so where they cross stays put: only the share saved changes the date.' : 'Change the income and watch where the lines cross.');
    if (Math.abs(pay - firstPay) >= 40_000) t.done();
  };
  const sP = slider('Take-home pay', 40_000, 300_000, 5_000, pay, k, (v) => { pay = v; paint(); }, 'wages');
  const sS = slider('Saved', 0.1, 0.7, 0.01, s, (v) => pct(v, 0), (v) => { s = v; paint(); }, 'spending');
  f.controls.append(sP.node, sS.node);
  paint();
  return f.node;
});
