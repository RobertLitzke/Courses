// Lesson 1, Why the savings rate beats the return: years until savings can
// cover spending, as the share of income saved, the real return and the
// withdrawal rate change; and why the size of the income drops out.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, k, pct, slider } from './kit';
import { chart, key, LEFT, named, rule } from './ledger';
import { LOOK } from './look';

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

/** Where the figure sets the finish line, years from the start. */
export const FINISH = 31;

/**
 * What the reader should be able to feel: which lever is the strong one. The
 * same finish line is reached twice from the same start, once by saving more
 * (the dot runs down the curve) and once by a better return (the whole curve
 * sinks), and the second takes the best return on the slider.
 */
export const yearsFigure = figure(['sooner'], (_ctx, t) => {
  const f = LOOK.frame(W, 272, 5);
  const g = svg('g');
  f.svg.append(g);
  let s = 0.2;
  let r = 0.05;
  let w = 0.04;
  /** The ways the reader has reached the line, and where. */
  const by: { saving?: number; earning?: number } = {};
  const paint = () => {
    const a = chart({ x: 34, y: 34, w: 338, h: 178, xmin: 0, xmax: 0.9, ymin: 0, ymax: 60, xticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], yticks: [0, 10, 20, 30, 40, 50, 60], xfmt: (v) => `${Math.round(v * 100)}%`, xlabel: 'share of take-home pay saved', ylabel: 'Years until savings cover spending' });
    const curve = (rr: number, ww: number) => {
      const pts: [number, number][] = [];
      for (let x = 0.03; x <= 0.9001; x += 0.01) if (yearsToEnough(x, rr, ww) <= 61) pts.push([x, yearsToEnough(x, rr, ww)]);
      return pts;
    };
    const n = yearsToEnough(s, r, w);
    if (n <= FINISH && w === 0.04) {
      if (r === 0.05 && s > 0.21) by.saving ??= s;
      else if (r > 0.05 && s <= 0.21) by.earning ??= r;
    }
    const base = r !== 0.05 || w !== 0.04;
    const y = a.Y(Math.min(60, n));
    // Off the top of the chart, the number stands to the right of the curve.
    const high = n > 58;
    // Near the right edge it ends at the edge and stands clear of the curve.
    const far = s > 0.72;
    const name = high ? a.X(Math.max(s, curve(r, w)[0]?.[0] ?? s)) + 22 : far ? 372 : a.X(s) + (s < 0.12 ? 12 : 7);
    const [plum, green] = [deep(COL.spending), deep(COL.good)];
    redraw(g,
      ...a.parts,
      rule(a.X(0), a.Y(FINISH), a.X(0.9), a.Y(FINISH), green, '6 4', 1.8),
      ink(a.X(0.9) - 4, a.Y(FINISH) - 6, `finish line: ${FINISH} years`, { anchor: 'end', color: green, edge: LOOK.paper[0] }),
      ...(base ? [a.path(curve(0.05, 0.04), COL.soft, 1.4, '4 3')] : []),
      a.path(curve(r, w), COL.balance),
      a.drop(s, n, plum),
      a.dot(s, Math.min(60, n), COL.spending, 5),
      ink(name, Math.max(50, y - (far ? 24 : 9)), `${yearsText(n)}${n > 60 ? ', off the top' : ''}`, { as: 'title', anchor: far && !high ? 'end' : 'start', color: plum, edge: LOOK.paper[0] }),
      ...key(264, [[LEFT, { text: `${pct(r, r * 1000 % 10 ? 1 : 0)} real return, ${pct(w, 2)} withdrawals`, color: COL.balance }], ...(base ? [[282, { text: '5% and 4%', color: COL.soft, dash: true }] as const] : [])]),
    );
    const ten = (p: number) => yearsToEnough(p, r, w) - yearsToEnough(p + 0.1, r, w);
    f.readout.textContent = `Saving ${pct(s, 0)} of take-home pay: ${yearsText(n)}. `
      + (by.saving && by.earning
        ? `From 20%, seven more points of saving do what two more points of return do, and only the saving is yours to set. Going from 10% to 20% saves ${ten(0.1).toFixed(0)} years, and from 50% to 60% saves ${ten(0.5).toFixed(1)}.`
        : by.saving ? `Saving more, ${pct(by.saving, 0)}, got there. Now go back to 20% and reach the line on a better return alone.`
          : by.earning ? `It took a ${pct(by.earning, 1)} return, every year. Now go back to 5% and get there by saving more.`
            : `The finish line is ${(n - FINISH).toFixed(1)} years sooner. First reach it by saving more, with the return left at 5%.`);
    if (by.saving && by.earning) t.done();
  };
  const sS = slider('Saved', 0.05, 0.85, 0.01, s, (v) => pct(v, 0), (v) => { s = v; paint(); }, 'spending');
  const sR = slider('Real return', 0.02, 0.07, 0.005, r, (v) => pct(v, 1), (v) => { r = v; paint(); }, 'stocks');
  const sW = slider('Withdrawal rate', 0.03, 0.05, 0.0025, w, (v) => pct(v, 2), (v) => { w = v; paint(); }, 'balance');
  f.controls.append(sS.node, sR.node, sW.node);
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
