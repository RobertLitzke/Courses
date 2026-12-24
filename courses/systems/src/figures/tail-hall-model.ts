// The hall of tail-hall.ts, worked out: 2,000 machines in 40 racks, and queries
// that each wait for the first `n` of them. Every answer takes a time drawn
// from the lesson's own leaf (tail.ts): 6 ms and a little, or 1 time in 100
// slow, 150 ms or more. No drawing here.
//
// Left out: queues, the network, the root's own work, and causes that slow
// many machines at once.

import type { Rng } from 'didactics/rng';
import { LEAF, leafTime } from './tail';

export const [ROWS, COLS, WIDE, SHELVES] = [4, 10, 5, 10];
/** Machines to a rack, racks, machines. */
export const RACK = WIDE * SHELVES;
export const RACKS = ROWS * COLS;
export const HALL = RACK * RACKS;

/** How often a machine is slow. */
export const P = 0.01;
/** A query this long or longer is slow, ms: the same line as the lesson's other figures. */
export const SLOW = 50;
/** When the second copy goes, ms: just past the 95th percentile of one machine. */
export const HEDGE = 12.5;

/** The share of one machine's answers that take longer than `t` ms. */
export function longer(t: number): number {
  const { base, spread, slowBase, slowSpread } = LEAF;
  return (1 - P) * (t < base ? 1 : Math.exp(-(t - base) / spread)) + P * (t < slowBase ? 1 : Math.exp(-(t - slowBase) / slowSpread));
}

/** The place of machine `i`: the racks a query uses first stand at the front, by the middle aisle. */
export function placeOf(i: number): { row: number; col: number; shelf: number; slot: number } {
  const rack = Math.floor(i / RACK);
  const k = rack % COLS;
  const out = Math.floor(k / 2);
  const m = i % RACK;
  return { row: Math.floor(rack / COLS), col: k % 2 ? COLS / 2 + out : COLS / 2 - 1 - out, shelf: Math.floor(m / WIDE), slot: m % WIDE };
}

export function machineAt(row: number, col: number, shelf: number, slot: number): number {
  const half = COLS / 2;
  const k = col >= half ? (col - half) * 2 + 1 : (half - 1 - col) * 2;
  return (row * COLS + k) * RACK + shelf * WIDE + slot;
}

/** The machine that holds the second copy of `i`'s share of the index: the one facing it across the aisle. */
export function twin(i: number): number {
  const { row, col, shelf, slot } = placeOf(i);
  return machineAt(row, COLS - 1 - col, shelf, WIDE - 1 - slot);
}

export interface Query {
  n: number;
  hedge: boolean;
  /** When each machine's share is in, ms, by the first copy or the second. */
  t: Float32Array;
  /** When the second copy would answer, ms; 0 where none was sent. */
  copy: Float32Array;
  /** The whole query: the last of them, and which machine that was. */
  ms: number;
  last: number;
  /** Second copies sent. */
  copies: number;
  /** Shares still out at SLOW ms. */
  late: number;
}

const answer = (rng: Rng, sick: boolean) => (sick ? LEAF.slowBase - LEAF.slowSpread * Math.log(1 - rng()) : leafTime(rng, P));

/** One query to the first `n` machines. A machine in `sick` is slow every time. Give `into` to use its arrays again. */
export function ask(rng: Rng, n: number, hedge: boolean, sick: ReadonlySet<number>, into?: Query): Query {
  const q: Query = into ?? { n, hedge, t: new Float32Array(HALL), copy: new Float32Array(HALL), ms: 0, last: 0, copies: 0, late: 0 };
  Object.assign(q, { n, hedge, ms: 0, last: 0, copies: 0, late: 0 });
  for (let i = 0; i < n; i++) {
    let t = answer(rng, sick.has(i));
    q.copy[i] = 0;
    if (hedge && t > HEDGE) {
      q.copies++;
      q.copy[i] = HEDGE + answer(rng, sick.has(twin(i)));
      t = Math.min(t, q.copy[i]);
    }
    q.t[i] = t;
    if (t >= SLOW) q.late++;
    if (t > q.ms) { q.ms = t; q.last = i; }
  }
  return q;
}

/** How many of a query's machines have answered by `ms`. */
export function answered(q: Query, ms: number): number {
  let k = 0;
  for (let i = 0; i < q.n; i++) if (q.t[i] <= ms) k++;
  return k;
}

/** Queries added up: their times, second copies and who came last. */
export interface Tally { times: number[]; copies: number; asked: number; last: Float32Array }
export const tally = (): Tally => ({ times: [], copies: 0, asked: 0, last: new Float32Array(HALL) });
export function count(a: Tally, q: Query): void {
  a.times.push(q.ms);
  a.copies += q.copies;
  a.asked += q.n;
  if (q.ms >= SLOW) a.last[q.last]++;
}
