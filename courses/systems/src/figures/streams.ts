// Lesson 17, streams: clicks in one-minute windows by event time, with a
// watermark and late clicks; a click delivered twice and counted once; and a
// count-min sketch. The first and the last are drawn in streams-charts.ts.

import { makeRng } from 'didactics/rng';
import type { Mark } from 'sysdiagram/sequence';
import { msg, seqFigure, type Script } from './sequence-art';
import { COL, figure, pick } from './kit';

// ---------------------------------------------------------------------------
// Clicks with an event time (when the reader tapped) and an arrival time
// (when the pipeline saw it). Most arrive within seconds; a few phones were
// offline and send theirs minutes later.

export interface Click {
  id: number;
  /** When it happened, seconds. */
  event: number;
  /** When the pipeline received it, seconds. */
  arrive: number;
}

/** The figure's clicks: five minutes of them, a few arriving minutes late. Same every time. */
export function clicks(): Click[] {
  const rng = makeRng(17);
  const out: Click[] = [];
  let id = 0;
  for (let e = 3; e < 300; e += 4 + rng() * 6) {
    const late = rng() < 0.12;
    const delay = late ? 70 + rng() * 150 : 1 + rng() * 9;
    out.push({ id: id++, event: Math.round(e), arrive: Math.round(e + delay) });
  }
  return out;
}

export const WINDOW = 60;
export const NOW_MAX = 600;

export interface WindowResult {
  /** Window start, seconds. */
  start: number;
  /** Clicks that really happened in it. */
  truth: number;
  /** When the first answer was given (the watermark passed its end), or null if not yet. */
  firstAt: number | null;
  /** The count in that first answer. */
  first: number;
  /** The count now: the first answer plus late clicks added (revise) or not (drop). */
  now: number;
  /** Late clicks received so far: added to the count, or dropped. */
  late: number;
}

/**
 * Fixed one-minute windows by event time. The watermark at processing time
 * `now` is `now - wait`: the pipeline assumes no click is more than `wait`
 * seconds late. A window answers once the watermark passes its end; a click
 * that arrives later is late, and is added to a revised answer or dropped.
 */
export function windows(cs: readonly Click[], now: number, wait: number, revise: boolean): WindowResult[] {
  const out: WindowResult[] = [];
  for (let start = 0; start < 300; start += WINDOW) {
    const mine = cs.filter((c) => c.event >= start && c.event < start + WINDOW);
    const closeAt = start + WINDOW + wait;
    const firstAt = now >= closeAt ? closeAt : null;
    const onTime = mine.filter((c) => c.arrive <= closeAt).length;
    const lateSeen = firstAt === null ? 0 : mine.filter((c) => c.arrive > closeAt && c.arrive <= now).length;
    out.push({ start, truth: mine.length, firstAt, first: onTime, now: firstAt === null ? 0 : onTime + (revise ? lateSeen : 0), late: lateSeen });
  }
  return out;
}

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

// ---------------------------------------------------------------------------
// A click delivered twice, counted once. Lanes: a phone, the click log, the
// joiners in two datacentres, the ID registry, the advertiser's counts.

export function dedupScript(registry: boolean): Script {
  const lanes = [
    { id: 'phone', label: 'Phone' },
    { id: 'log', label: 'Click log' },
    { id: 'j1', label: 'Joiner\nDC 1' },
    { id: 'j2', label: 'Joiner\nDC 2' },
    { id: 'reg', label: 'Registry\nof IDs' },
    { id: 'n', label: 'Counts' },
  ];
  const Wr = COL.write;
  const messages = [
    msg('phone', 'log', 2, 8, 'click 42', Wr),
    msg('log', 'phone', 10, 12, 'ok', COL.answer, true),
    msg('phone', 'log', 34, 8, 'click 42', Wr),
    msg('log', 'phone', 42, 8, 'ok', COL.answer),
    msg('log', 'j1', 14, 8, 'click 42', COL.request),
    msg('log', 'j2', 56, 8, 'click 42', COL.request),
  ];
  const marks: Mark[] = [
    { lane: 'phone', at: 28, text: 'no ack: resend', color: COL.error },
  ];
  if (registry) {
    messages.push(
      msg('j1', 'reg', 24, 10, 'claim 42', COL.request),
      msg('reg', 'j1', 36, 10, 'yours', COL.answer),
      msg('j1', 'n', 48, 8, 'ad 7 +1', Wr),
      msg('j2', 'reg', 66, 8, 'claim 42', COL.request),
      msg('reg', 'j2', 76, 8, 'taken', COL.error),
    );
    marks.push({ lane: 'reg', at: 33, text: 'agreed\n(Paxos)', color: COL.leader });
    marks.push({ lane: 'j2', at: 86, text: 'dropped', color: COL.soft });
    marks.push({ lane: 'n', at: 56, text: 'ad 7: 1', color: COL.answer });
  } else {
    messages.push(msg('j1', 'n', 26, 8, 'ad 7 +1', Wr), msg('j2', 'n', 66, 8, 'ad 7 +1', Wr));
    marks.push({ lane: 'n', at: 34, text: 'ad 7: 1', color: COL.soft });
    marks.push({ lane: 'n', at: 74, text: 'ad 7: 2', color: COL.error });
  }
  const story = [
    { at: 0, text: 'A phone reports click 42 on ad 7 to the click log. The log stores it, but the acknowledgement is lost on the way back.' },
    { at: 28, text: 'Hearing nothing, the phone sends click 42 again, as it should: from where the phone sits, the first may never have arrived. The log now holds two copies.' },
    {
      at: 24,
      text: registry
        ? 'The joiner in datacentre 1 reads the first copy and, before counting it, claims ID 42 in the registry. The registry agrees the claim with its replicas in other datacentres (Paxos) and says yours.'
        : 'The joiner in datacentre 1 reads the first copy and adds one to ad 7.',
    },
    {
      at: 56,
      text: registry
        ? 'The joiner in datacentre 2 reads the second copy and tries to claim ID 42. The registry says it is taken, so the joiner drops it. Ad 7 is counted once.'
        : 'The joiner in datacentre 2 reads the second copy and adds one too. The advertiser is billed twice for one click.',
    },
  ].sort((a, b) => a.at - b.at);
  return { lanes, messages, marks, tMax: 95, story };
}

// ---------------------------------------------------------------------------
// A count-min sketch: d rows of w counters. Each item adds to one counter in
// each row, chosen by that row's hash; its estimate is the smallest of its d
// counters, which can be too high (other items share the counters) but never
// too low.

export function zipfCounts(pages: number, views: number, s: number, seed: number): Int32Array {
  const rng = makeRng(seed);
  const cdf = new Float64Array(pages);
  let sum = 0;
  for (let k = 0; k < pages; k++) cdf[k] = sum += 1 / Math.pow(k + 1, s);
  const out = new Int32Array(pages);
  for (let i = 0; i < views; i++) {
    const u = rng() * sum;
    let lo = 0;
    let hi = pages - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }
    out[lo]++;
  }
  return out;
}

/** Row `r`'s column for item `k`, of `w`. */
export function cell(r: number, k: number, w: number): number {
  let h = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(r + 1, 0x85ebca6b);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) % w;
}

export class CountMin {
  readonly rows: Int32Array[];
  constructor(readonly w: number, readonly d: number) {
    this.rows = Array.from({ length: d }, () => new Int32Array(w));
  }
  add(k: number, n = 1) {
    for (let r = 0; r < this.d; r++) this.rows[r][cell(r, k, this.w)] += n;
  }
  estimate(k: number): number {
    let m = Infinity;
    for (let r = 0; r < this.d; r++) m = Math.min(m, this.rows[r][cell(r, k, this.w)]);
    return m;
  }
}

export interface SketchReport {
  counters: number;
  /** The true top ten, and how many of the sketch's top ten are among them. */
  topRight: number;
  /** Largest overestimate among the true top 100, and for page 1. */
  worstTop: number;
  top1: { truth: number; est: number };
  sketch: CountMin;
}

export function sketchReport(counts: Int32Array, w: number, d: number): SketchReport {
  const cm = new CountMin(w, d);
  for (let k = 0; k < counts.length; k++) if (counts[k]) cm.add(k, counts[k]);
  // Candidates: heavy hitters are among pages the sketch thinks are heavy; check the true top 300 and a sample.
  const order = Array.from(counts.keys()).sort((a, b) => counts[b] - counts[a]);
  const trueTop = new Set(order.slice(0, 10));
  const est = order.map((k) => ({ k, e: cm.estimate(k) }));
  const sketchTop = est.slice().sort((a, b) => b.e - a.e).slice(0, 10);
  const topRight = sketchTop.filter((x) => trueTop.has(x.k)).length;
  let worstTop = 0;
  for (const k of order.slice(0, 100)) worstTop = Math.max(worstTop, cm.estimate(k) - counts[k]);
  return { counters: w * d, topRight, worstTop, top1: { truth: counts[order[0]], est: cm.estimate(order[0]) }, sketch: cm };
}

export const PAGES = 50_000;
export const VIEWS = 200_000;

export const FIGS = {
  'streams-dedup': figure(['once'], (ctx, t) => {
    let registry = false;
    const s = seqFigure(ctx, {
      h: 372, lines: 5, seconds: 10,
      script: () => dedupScript(registry),
      onTime: (now) => {
        if (t.goal === 'once' && registry && now >= 88) t.done();
      },
    });
    const mode = pick(['No registry', 'ID registry'], 0, (i) => {
      registry = i === 1;
      s.redo();
    });
    s.f.controls.prepend(mode.node);
    return s.f.node;
  }),
};
