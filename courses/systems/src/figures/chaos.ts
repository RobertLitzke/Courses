// Lesson 18, chaos: one slow dependency and the guards around calls to it
// (timeouts, retries, a circuit breaker, a bulkhead); how retries multiply
// down a chain of services; and why retries need jitter. The drawing of the
// first is in chaos-fault.ts.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { COL, figure, guessFirst, pick, slider, type Task } from './kit';
import { deep, LOOK } from './look';

// ---------------------------------------------------------------------------
// The API server: a pool of threads, each held for as long as its request
// takes. Half the requests (starting playback) call service A only; the other
// half (the home page) call A, then B, the recommendations service. A request
// holds its thread through every call it makes, so Little's law gives the
// threads needed: rate × time held.

export const POOL = 200;
export const BULKHEAD = 40;
export const A_MS = 20;
export const TIMEOUT_MS = 300;
export const CLIENT_MS = 1000;
/** Calls a second B can take before it slows further. */
export const B_CAP = 1000;

export interface Guards {
  /** Requests a second at the API. */
  rps: number;
  /** B's time per call when not overloaded, ms. */
  slowMs: number;
  timeout: boolean;
  retries: boolean;
  breaker: boolean;
  bulkhead: boolean;
}

export interface Steady {
  /** Share of playback requests answered. */
  play: number;
  /** Shares of home-page requests answered with recommendations, answered without them, and failed. */
  full: number;
  degraded: number;
  failed: number;
  /** Threads in use in the main pool, and in the bulkhead. */
  threads: number;
  bulk: number;
  /** Calls a second reaching B, and B's time per call. */
  callsB: number;
  latB: number;
  /** Share of calls to B that fail (time out, or are turned away by a full bulkhead). */
  failB: number;
}

/** The steady state for a set of guards, with the breaker open (B skipped) or closed. */
export function steady(o: Guards, open = false): Steady {
  const lp = o.rps / 2;
  const lh = o.rps / 2;
  if (open) {
    const N = (lp * A_MS + lh * A_MS) / 1000;
    const f = Math.min(1, POOL / N);
    return { play: f, full: 0, degraded: f, failed: 1 - f, threads: Math.min(N, POOL), bulk: 0, callsB: 0, latB: o.slowMs, failB: 1 };
  }
  // B's latency depends on the calls it gets, which depend on retries: settle it by iterating.
  let tries = 1;
  let lat = o.slowMs;
  let admitB = 1;
  let f = 1;
  let x = lh;
  let timedOut = false;
  let tB = lat;
  let backoff = 0;
  let homeMs = A_MS;
  let N = 0;
  let NB = 0;
  for (let i = 0; i < 30; i++) {
    lat = o.slowMs * Math.max(1, x / B_CAP) ** 2;
    timedOut = o.timeout && lat > TIMEOUT_MS;
    tries = timedOut && o.retries ? 3 : 1;
    tB = timedOut ? TIMEOUT_MS : lat;
    backoff = timedOut && o.retries ? 150 : 0;
    const callMs = tries * tB + backoff;
    if (o.bulkhead) {
      NB = (lh * f * tries * tB) / 1000;
      admitB = NB > BULKHEAD ? BULKHEAD / NB : 1;
      NB = Math.min(NB, BULKHEAD);
    } else {
      admitB = 1;
      NB = 0;
    }
    homeMs = A_MS + admitB * callMs;
    N = (lp * A_MS + lh * homeMs) / 1000;
    f = Math.min(1, POOL / N);
    const nx = lh * f * tries * admitB;
    x = (x + nx) / 2;
  }
  // Of the home pages let in: those whose B call was turned away by the bulkhead are answered at once, without recommendations.
  const slowHome = A_MS + tries * tB + backoff;
  const tooSlow = slowHome > CLIENT_MS;
  const bOk = !timedOut && !tooSlow;
  const full = f * admitB * (bOk ? 1 : 0);
  const degraded = f * (1 - admitB) + f * admitB * (timedOut && !tooSlow ? 1 : 0);
  const failed = Math.max(0, 1 - full - degraded);
  const failB = 1 - admitB * (bOk ? 1 : 0);
  return { play: f, full, degraded, failed, threads: Math.min(N, POOL), bulk: NB, callsB: x, latB: lat, failB };
}

/** A circuit breaker: opens when over half of calls fail for a second, stays open 5 s, then lets calls through for a second to try again. */
export class Breaker {
  state: 'closed' | 'open' | 'trying' = 'closed';
  private since = 0;
  private bad = 0;
  step(dt: number, failShare: number) {
    this.since += dt;
    if (this.state === 'open') {
      if (this.since >= 5000) [this.state, this.since, this.bad] = ['trying', 0, 0];
      return;
    }
    this.bad = failShare > 0.5 ? this.bad + dt : 0;
    if (this.bad >= (this.state === 'trying' ? 300 : 1000)) [this.state, this.since, this.bad] = ['open', 0, 0];
    else if (this.state === 'trying' && this.since >= 1000) [this.state, this.since] = ['closed', 0];
  }
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function chaosText(s: Steady, breaker: Breaker['state'] | null): string {
  const b = breaker === 'open' ? ' Breaker open: B is skipped.' : breaker === 'trying' ? ' Breaker letting a few calls through to test B.' : '';
  return `Playback started: ${pct(s.play)}. Home pages: ${pct(s.full)} with recommendations, ${pct(s.degraded)} without, ${pct(s.failed)} failed. Threads in use: ${Math.round(s.threads)} of ${POOL}; ${Math.round(s.callsB).toLocaleString('en-US')} calls a second to B.${b}`;
}

// ---------------------------------------------------------------------------
// Retries multiply down a chain: with r tries at each of d layers, one call at
// the top can become r^d at the bottom.

export const amplification = (tries: number, depth: number, everyLayer: boolean) => (everyLayer ? tries ** depth : tries);

function amplifyFigure(t: Task) {
  const f = LOOK.frame(400, 300, 4);
  const g = svg('g');
  let tries = 3;
  const ax = axes(LOOK, {
    x: 54, y: 34, w: 324, h: 214,
    across: { from: 0.7, to: 6.3, marks: [1, 2, 3, 4, 5, 6], name: 'layers of services in the chain' },
    up: { from: 1, to: 20000, log: true, marks: [1, 10, 100, 1000, 10000], name: 'Calls at the bottom, for one at the top' },
  });
  f.svg.append(...ax.ground, g);
  let open = () => false;
  const paint = () => {
    if (!open()) return redraw(g, LOOK.soft(216, 146, 'Lock in a guess to see the chart.', { anchor: 'middle' }));
    const ds = [1, 2, 3, 4, 5, 6];
    const run = (every: boolean) => ds.map((d): Pt => [d, amplification(tries, d, every)]);
    const [every, top] = [run(true), run(false)];
    const v = amplification(tries, 5, true);
    const low = tries <= 2;
    redraw(g,
      ax.curve(top, COL.answer), ...top.map(([d, n]) => ax.dot(d, n, COL.answer)),
      ...(tries > 1 ? [ax.curve(every, COL.error), ...every.map(([d, n]) => ax.dot(d, n, COL.error, d === 5 ? 6 : 4.4))] : []),
      // Each layer multiplies the one before.
      ...(tries > 1 ? every.map(([d, n]) => LOOK.ink(ax.X(d) - 8, ax.Y(n) - 9, n.toLocaleString('en-US'), { anchor: d === 1 ? 'middle' : 'end', color: deep('error'), as: d === 5 ? 'title' : 'name', edge: '#eef3f7' })) : []),
      ...(tries > 1 ? [LOOK.ink(70, low ? 64 : 56, 'retries at every layer', { color: deep('error') })] : []),
      // With one try there are no retries, and the two lines are the same line, on the axis.
      LOOK.ink(372, ax.Y(tries) + (tries > 1 ? 19 : -12), tries > 1 ? 'retries only at the top' : 'no retries: one call', { anchor: 'end', color: deep('answer') }));
    f.readout.textContent = `${tries} ${tries === 1 ? 'try' : 'tries'} at each of 5 layers: up to ${v.toLocaleString('en-US')} call${v === 1 ? '' : 's'} at the bottom for one request. Retrying only at the top: ${tries}.${tries > 1 ? ` A bottom service that is struggling sees its load multiplied by ${v.toLocaleString('en-US')} at the worst moment.` : ''}`;
  };
  const s = slider('Tries at each layer', 1, 5, 1, tries, (v) => String(v), (v) => {
    tries = v;
    paint();
    if (t.goal === 'multiply') t.done();
  }, 'error');
  f.controls.append(s.node);
  paint();
  open = guessFirst(t, f, {
    ask: 'A request passes through five layers of services, and each layer tries every call up to 3 times. If the bottom service is failing, how many calls can reach it for one request at the top?',
    options: ['3', '15', '243'],
    answer: 2,
    sliders: [s],
    after: () => paint(),
  });
  return f.node;
}

// ---------------------------------------------------------------------------
// A hundred clients all fail at once and retry. An overloaded server answers
// fewer the more it is sent. With no backoff they come back together; with
// backoff but no jitter they still come back together, only later; with full
// jitter each waits a random time up to its backoff, and the load spreads.

export type RetryMode = 'none' | 'backoff' | 'jitter';
export const BIN_MS = 100;
export const CAPACITY = 20;

export interface RetryRun {
  /** Calls arriving in each 100 ms bin, and how many of them were served. */
  calls: number[];
  served: number[];
  /** Total calls, and when the last client got through, ms. */
  total: number;
  lastMs: number;
}

export function retryRun(mode: RetryMode, clients = 100, seed = 11, horizonMs = 8000): RetryRun {
  const rng = makeRng(seed);
  const bins = Math.ceil(horizonMs / BIN_MS);
  const calls = Array(bins).fill(0);
  const served = Array(bins).fill(0);
  // Each client: when it next calls, and how many times it has tried.
  let waiting = Array.from({ length: clients }, () => ({ at: 0, tries: 0 }));
  let total = 0;
  let lastMs = Infinity;
  for (let b = 0; b < bins && waiting.length; b++) {
    const now = waiting.filter((c) => Math.floor(c.at / BIN_MS) === b);
    const rest = waiting.filter((c) => Math.floor(c.at / BIN_MS) !== b);
    calls[b] = now.length;
    total += now.length;
    const ok = now.length <= CAPACITY ? now.length : Math.floor((CAPACITY * CAPACITY) / now.length);
    served[b] = ok;
    const order = now.slice().sort(() => rng() - 0.5);
    const failed = order.slice(ok);
    for (const c of failed) {
      c.tries++;
      const cap = Math.min(3200, 100 * 2 ** (c.tries - 1));
      const wait = mode === 'none' ? 100 : mode === 'backoff' ? cap : rng() * cap;
      c.at = (b + 1) * BIN_MS + Math.floor(wait / BIN_MS) * BIN_MS + (mode === 'jitter' ? wait % BIN_MS : 0);
    }
    waiting = [...rest, ...failed];
    if (!waiting.length) lastMs = (b + 1) * BIN_MS;
  }
  return { calls, served, total, lastMs };
}

function jitterFigure(t: Task) {
  const f = LOOK.frame(400, 278, 3);
  const g = svg('g');
  let mode: RetryMode = 'none';
  const ax = axes(LOOK, {
    x: 40, y: 34, w: 344, h: 194,
    across: { from: 0, to: 8000, marks: [0, 2000, 4000, 6000, 8000].map((v) => [v, `${v / 1000} s`] as const), name: 'time after the blip' },
    up: { from: 0, to: 100, marks: [0, 20, 50, 100], name: 'Calls in each tenth of a second' },
  });
  f.svg.append(...ax.ground, g);
  const plain = retryRun('none');
  const paint = () => {
    const r = retryRun(mode);
    const w = ax.X(BIN_MS) - ax.X(0) - 0.6;
    const bar = (b: number, from: number, to: number, color: string) => svg('rect', { x: (ax.X(b * BIN_MS) + 0.3).toFixed(2), y: ax.Y(to).toFixed(1), width: w.toFixed(2), height: (ax.Y(from) - ax.Y(to)).toFixed(1), fill: color });
    const parts: SVGElement[] = [];
    r.calls.forEach((c, b) => { if (c) parts.push(bar(b, r.served[b], c, '#d9705f'), bar(b, 0, r.served[b], COL.answer)); });
    // What retrying at once looked like, kept to compare with.
    if (mode !== 'none') {
      const tops = plain.calls.flatMap((c, b): Pt[] => (c ? [[(b + 0.5) * BIN_MS, c]] : []));
      parts.push(ax.curve([...tops, [plain.lastMs, 0]], LOOK.color.soft, 1.5, '4 3'), LOOK.soft(ax.X(2100), ax.Y(85), 'retrying at once'), line(ax.X(2050), ax.Y(85), ax.X(1450), ax.Y(76), LOOK.color.soft, 1));
    }
    parts.push(line(40, ax.Y(CAPACITY), 384, ax.Y(CAPACITY), COL.busy, 1.6, { 'stroke-dasharray': '6 4' }), LOOK.ink(384, ax.Y(CAPACITY) - 7, 'what the server can take: 20', { anchor: 'end', color: deep('busy'), edge: '#eef3f7' }));
    if (Number.isFinite(r.lastMs)) parts.push(line(ax.X(r.lastMs), ax.Y(38), ax.X(r.lastMs), ax.Y(0), COL.answer, 1.6), LOOK.ink(ax.X(r.lastMs) + 6, ax.Y(38) + 9, `all through at ${(r.lastMs / 1000).toFixed(1)} s`, { color: deep('answer'), edge: '#eef3f7' }));
    parts.push(svg('rect', { x: 252, y: 42, width: 11, height: 11, fill: '#d9705f' }), LOOK.soft(268, 52, 'failed, will retry'), svg('rect', { x: 252, y: 59, width: 11, height: 11, fill: COL.answer }), LOOK.soft(268, 69, 'served'));
    redraw(g, ...parts);
    const end = Number.isFinite(r.lastMs) ? `all 100 through after ${(r.lastMs / 1000).toFixed(1)} s` : 'some still failing after 8 s';
    f.readout.textContent = `${mode === 'none' ? 'Retrying every 100 ms' : mode === 'backoff' ? 'Doubling the wait each time, the same wait for everyone' : 'Doubling the longest wait each time, each client waiting a random time up to it'}: ${end}, ${r.total.toLocaleString('en-US')} calls in all.`;
    if (t.goal === 'jitter' && mode === 'jitter') t.done();
  };
  const m = pick(['Retry at once', 'Back off', 'Back off with jitter'], 0, (i) => {
    mode = (['none', 'backoff', 'jitter'] as const)[i];
    paint();
  });
  f.controls.append(m.node);
  paint();
  return f.node;
}

export const FIGS = {
  'chaos-amplify': figure(['multiply'], (_ctx, t) => amplifyFigure(t)),
  'chaos-jitter': figure(['jitter'], (_ctx, t) => jitterFigure(t)),
};
