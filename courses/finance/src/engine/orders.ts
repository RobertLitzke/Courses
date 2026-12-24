// Every thirty-year retirement in the record as one row of a land, and three
// ways to line the rows up. Balances are in starting balances, after
// inflation, from the course's own history (src/data/returns.json).

import { averages, realSeries, starts } from './history';

export const SPAN = 30;
export const EARLY = 10;
const STOCKS = 0.6;

export interface Retiree {
  start: number;
  returns: number[];
  /** Compound real return over the whole thirty years, and over the first ten. */
  all: number;
  early: number;
}

export const RETIREES: readonly Retiree[] = starts(SPAN).map((start) => {
  const returns = realSeries(start, SPAN, STOCKS);
  return { start, returns, all: averages(returns).compound, early: averages(returns.slice(0, EARLY)).compound };
});

/**
 * The balance at the start of each year and after the last, spending `rate` of
 * the first balance every year. Past the end of the money it goes on below
 * zero by the spending that nobody could pay, so a failure has a depth.
 */
export function balances(returns: readonly number[], rate: number): number[] {
  const out = [1];
  let b = 1;
  for (const r of returns) {
    b -= rate;
    if (b > 0) b *= 1 + r;
    out.push(b);
  }
  return out;
}

/** The year, from 1, in which the money ran out, or 0. */
export const emptyIn = (b: readonly number[]): number => Math.max(0, b.findIndex((v) => v < 0));

export const ORDERS = ['year', 'all', 'early'] as const;
export type Order = (typeof ORDERS)[number];

/** The rows from left to right, as places in RETIREES: by start year, by thirty-year average or by the first ten years. */
export function lineUp(order: Order): number[] {
  const rows = RETIREES.map((_r, i) => i);
  return order === 'year' ? rows : rows.sort((a, b) => RETIREES[a][order] - RETIREES[b][order]);
}

/** How many separate stretches of a line-up ran out. */
export const inlets = (row: readonly number[], out: (i: number) => boolean): number =>
  row.filter((r, k) => out(r) && !(k > 0 && out(row[k - 1]))).length;

/** The retiree whose thirty-year average is within a quarter of a point of `own`'s and whose money ended furthest from theirs. */
export function twinOf(own: number, ends: readonly number[]): number {
  const me = RETIREES[own];
  let best = -1;
  RETIREES.forEach((r, i) => {
    if (i === own || Math.abs(r.all - me.all) > 0.0025) return;
    if (best < 0 || Math.abs(ends[i] - ends[own]) > Math.abs(ends[best] - ends[own])) best = i;
  });
  return best;
}
