// Branch H3, The cod that didn't come back: fishing a stock that grows like
// lesson 2's curve, by a fixed catch or a fixed share, through one bad year.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block, chart, deep, key } from './chart';
import { COL, figure, guessFirst, pick, slider, toggles } from './kit';
import { LOOK } from './look';

const W = 400;

/** The stock with no fishing, as 100. */
export const K = 100;
/** Growth rate of a small stock, per year. */
export const R = 0.4;
/** The most the stock can give each year without shrinking: at half of K. */
export const MSY = (R * K) / 4;
/** The year the bad year comes. */
export const BAD_YEAR = 15;

export interface Fishing {
  /** Catch a fixed tonnage each year, or a fixed share of what's there. */
  rule: 'catch' | 'share';
  /** How hard, as a share of the most the stock can sustainably give. */
  effort: number;
  /** Young fish fail one year and the stock loses half. */
  bad: boolean;
}

/** Stock and catch for 50 years, starting from a stock fished down to 60. A model. */
export function fishery(o: Fishing, years = 50): { stock: number[]; caught: number[] } {
  let n = 60;
  const stock = [n];
  const caught = [0];
  for (let y = 1; y <= years; y++) {
    const grown = n + R * n * (1 - n / K);
    const want = o.rule === 'catch' ? o.effort * MSY : o.effort * (R / 2) * grown;
    const c = Math.min(grown, want);
    n = grown - c;
    if (o.bad && y === BAD_YEAR) n *= 0.5;
    if (n < 0.5) n = 0;
    stock.push(n);
    caught.push(c);
  }
  return { stock, caught };
}

/**
 * What the reader should be able to work out: a fixed catch is a growing share
 * of a shrinking stock, so it keeps pushing down what a fixed share would let
 * recover. The stock and the catch are drawn to one scale, and the share taken
 * has a chart of its own under them. Before the guess the run stops at the bad
 * year.
 */
export const codFigure = figure(['share'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const o: Fishing = { rule: 'catch', effort: 0.9, bad: true };
  const years = { from: 0, to: 50 };
  const a = chart({ x: 36, y: 30, w: 350, h: 140, across: { ...years, marks: [] }, up: { from: 0, to: 100, marks: [0, 50, 100], name: 'Fish in the sea, and the catch (unfished = 100)' } });
  const b = chart({ x: 36, y: 224, w: 350, h: 46, across: { ...years, marks: [0, 10, 20, 30, 40, 50], name: 'years' }, up: { from: 0, to: 100, marks: [0, 100], name: 'Share of the fish caught that year, %' } });
  const paint = () => {
    const run = fishery(o);
    const upto = open() ? 50 : BAD_YEAR - 1;
    const shares = run.caught.map((c, i) => {
      const was = run.stock[i - 1] ?? 0;
      return [i, was > 0 ? (100 * c) / (was + R * was * (1 - was / K)) : 0] as const;
    }).slice(1, upto + 1).filter(([i]) => run.stock[i - 1] > 0);
    const last = shares[shares.length - 1];
    redraw(g,
      ...a.ground,
      a.level(K / 2, COL.model),
      soft(383, a.Y(K / 2) - 6, 'half: where it grows fastest', { anchor: 'end', color: deep(COL.model), edge: LOOK.paper[0] }),
      ...a.ridge(run.stock.slice(0, upto + 1).map((v, i) => [i, v] as const), COL.sea, { fill: 0.42 }),
      ...run.caught.slice(1, upto + 1).map((c, i) => block(a.X(i + 1) - 2.4, a.Y(c), 4.8, a.Y(0) - a.Y(c), COL.prey)),
      ...(o.bad ? [a.moment(BAD_YEAR, COL.heat), soft(a.X(BAD_YEAR) + 5, a.Y(94), 'a bad year', { color: deep(COL.heat) }), b.moment(BAD_YEAR, COL.heat)] : []),
      ...key(36, 190, [{ text: 'fish in the sea', color: COL.sea }, { text: 'catch, to the same scale', color: COL.prey, as: 'patch' }]),
      ...b.ground,
      ...b.ridge(shares, COL.prey, { fill: 0.5 }),
      b.dot(last[0], last[1], COL.prey, 3.8),
      ink(b.X(last[0]) + (last[0] > 40 ? -8 : 8), Math.max(236, b.Y(last[1]) - 6), `${Math.round(last[1])}%`, { anchor: last[0] > 40 ? 'end' : 'start', edge: LOOK.paper[0] }),
    );
    if (!open()) return;
    const end = run.stock[run.stock.length - 1];
    const dead = run.stock.indexOf(0);
    f.readout.textContent = dead > 0
      ? `Collapsed in year ${dead}. ${o.rule === 'catch' ? 'A fixed catch takes a bigger and bigger share as the stock shrinks, so once a bad year knocks the stock low enough, it can never get back.' : 'Even a fixed share collapses the stock if the share is set too high.'}`
      : `After 50 years the stock is at ${Math.round(end)}, with a catch of ${Math.round(run.caught[50])} a year (the most it can give is ${MSY}). ${o.rule === 'share' ? 'A fixed share takes less when the fish are few, so the stock can recover.' : ''}`;
    if (o.rule === 'share' && o.bad && dead < 0 && o.effort >= 0.8) t.done();
  };
  const rules = pick(['Fixed catch', 'Fixed share'], 0, (i) => { o.rule = i ? 'share' : 'catch'; paint(); });
  const es = slider('How hard, as a share of the most it can give', 0.2, 1.4, 0.05, o.effort, (v) => `${Math.round(v * 100)}%`, (v) => { o.effort = v; paint(); }, 'prey');
  const sw = toggles(['A bad year in year 15'], [true], (on) => { o.bad = on[0]; paint(); });
  f.controls.append(rules.node, es.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'A fishery lands a fixed catch each year, a little below the most the stock can give. In year 15 the young fish fail and the stock loses half. With the same catch, what happens next?',
    options: ['It recovers within a few years', 'It settles lower but holds', 'It collapses'],
    answer: 2,
    sliders: [es],
    buttons: [...rules.buttons, ...sw.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});
