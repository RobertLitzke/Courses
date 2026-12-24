// Lesson 9, Why the slowest machine sets the pace: a query that waits for N
// leaves, each slow now and then (guess first), the same fan-out with hedged
// requests, a latency histogram with its percentiles marked, and an index
// split by document against one split by word.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import { block } from 'sysdiagram/block';
import { duration } from 'sysdiagram/numbers';
import { DIAGRAM, NIGHT } from './diagram';
import { card, deep, LIT, LOOK, TONE } from './look';
import { animate, COL, figure, guessFirst, named, slider, tint, toggles, type FigureContext, type Task } from './kit';

/** The chance a query that waits for n leaves meets at least one that is slow with chance p: 1 − (1 − p)ⁿ. */
export const slowShare = (n: number, p: number) => 1 - Math.pow(1 - p, n);

/** A value at quantile q (0 to 1) of a sorted list, nearest rank. */
export function percentile(sorted: readonly number[], q: number): number {
  if (!sorted.length) return NaN;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1))];
}

/** The model's leaf: usually 6 ms plus a little (mean 8 ms), and with chance `p` stuck behind something for 150 ms or more. */
export const LEAF = { base: 6, spread: 2, slowBase: 150, slowSpread: 150 };

export function leafTime(rng: Rng, p: number): number {
  const e = -Math.log(1 - rng());
  return rng() < p ? LEAF.slowBase + LEAF.slowSpread * e : LEAF.base + LEAF.spread * e;
}

export interface FanSetup {
  n: number;
  p: number;
  /** Send a second copy of a leaf request to another replica if no answer has come by this many ms; null for no hedging. */
  hedgeAfter: number | null;
  queries?: number;
  seed?: number;
}

export interface FanResult {
  /** Query latencies, sorted, ms. */
  times: number[];
  p50: number;
  p99: number;
  p999: number;
  mean: number;
  /** Share of queries that waited 50 ms or more. */
  slow: number;
  /** Extra leaf requests sent as hedges, as a share of the leaf requests a query needs. */
  extra: number;
}

/** One query's leaves: when each answers, and whether it was hedged. */
export function oneQuery(rng: Rng, n: number, p: number, hedgeAfter: number | null): { t: number; hedged: boolean; slow: boolean }[] {
  const out: { t: number; hedged: boolean; slow: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const a = leafTime(rng, p);
    if (hedgeAfter !== null && a > hedgeAfter) {
      const b = hedgeAfter + leafTime(rng, p);
      out.push({ t: Math.min(a, b), hedged: true, slow: a > 50 });
    } else out.push({ t: a, hedged: false, slow: a > 50 });
  }
  return out;
}

/** Many queries through the model, each waiting for all its leaves. */
export function simulateFan(o: FanSetup): FanResult {
  const rng = makeRng(o.seed ?? 7);
  const q = o.queries ?? 4000;
  const times: number[] = [];
  let hedges = 0;
  for (let k = 0; k < q; k++) {
    const leaves = oneQuery(rng, o.n, o.p, o.hedgeAfter);
    hedges += leaves.filter((l) => l.hedged).length;
    times.push(Math.max(...leaves.map((l) => l.t)));
  }
  times.sort((a, b) => a - b);
  return {
    times,
    p50: percentile(times, 0.5),
    p99: percentile(times, 0.99),
    p999: percentile(times, 0.999),
    mean: times.reduce((s, v) => s + v, 0) / times.length,
    slow: times.filter((t) => t >= 50).length / times.length,
    extra: hedges / (q * o.n),
  };
}

const pct = (v: number) => (v >= 0.995 ? `${Math.round(v * 1000) / 10}%` : v < 0.1 ? `${Math.round(v * 1000) / 10}%` : `${Math.round(v * 100)}%`);

/** Draws whose first dozen queries are held up about as often as they are in the long run, for a guess made by watching. */
const FAIR = 114;

interface FanState {
  n: number;
  p: number;
  hedgeAfter: number | null;
}

/**
 * The drawing both fan figures share: a root over a grid of leaves, one
 * query at a time played in slow motion (each leaf turns green when it
 * answers, amber while it is late), and a strip of the last queries' times.
 */
function fanDrawing(ctx: FigureContext, st: () => FanState, seed: number) {
  const f = LOOK.frame(400, 318, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const rng = makeRng(seed);
  let leaves = oneQuery(rng, st().n, st().p, st().hedgeAfter);
  let clock = 0;
  let pause = 0;
  const recent: number[] = [];
  const restart = () => {
    leaves = oneQuery(rng, st().n, st().p, st().hedgeAfter);
    clock = 0;
    pause = 0;
  };
  const gridTop = 78;
  // Slow motion: 60 ms of the model per second on screen, faster once only slow leaves are left.
  animate(f.svg, ctx, (dt) => {
    const done = Math.max(...leaves.map((l) => l.t));
    if (clock >= done) {
      pause += dt;
      if (pause > 0.9) {
        recent.push(done);
        if (recent.length > 40) recent.shift();
        restart();
      }
    } else {
      const left = leaves.filter((l) => l.t > clock).length;
      const fastLeft = leaves.some((l) => l.t > clock && l.t < 40);
      clock = Math.min(done, clock + dt * (fastLeft || left === 0 ? 60 : 400));
    }
    paint();
  });
  const root = block('server', 50, 26, 1, NIGHT);
  root.node.setAttribute('transform', 'translate(200 32)');
  /** A leaf: blue while asked, green once it has answered, amber and ringed while it is late. */
  const leaf = (x: number, y: number, size: number, state: 'request' | 'answer' | 'busy') => svg('rect', {
    x: x + 1.2, y: y + 1.2, width: size - 2.4, height: size - 2.4, fill: LIT[state], 'fill-opacity': state === 'request' ? 0.42 : state === 'answer' ? 0.8 : 1, ...(state === 'busy' ? { stroke: '#fff3cf', 'stroke-width': 1.6 } : {}),
  });
  let drawn = '';
  let status: SVGElement;
  const paint = () => {
    const s = st();
    const n = leaves.length;
    const cols = Math.min(20, Math.max(1, Math.ceil(Math.sqrt(n * 2.2))));
    const rows = Math.ceil(n / cols);
    const cell = Math.min(18, 350 / cols, 136 / Math.max(rows, 1));
    const gx = 200 - (cols * cell) / 2;
    const parts: SVGElement[] = [];
    const done = Math.max(...leaves.map((l) => l.t));
    const finished = clock >= done;
    const waiting = leaves.filter((l) => l.t > clock).length;
    // Most frames only the count of milliseconds changes; the rest is drawn again when a leaf answers.
    const said = finished ? `answered in ${duration(done)}` : `waiting, ${Math.round(clock)} ms`;
    const now = [n, waiting, clock > 15, s.hedgeAfter !== null && clock >= s.hedgeAfter, s.hedgeAfter, recent.length, recent[recent.length - 1], finished].join();
    if (now === drawn) {
      if (status.textContent !== said) status.textContent = said;
      return;
    }
    drawn = now;
    status = LOOK.cream(240, 30, said, { color: finished ? LIT.answer : TONE.cream });
    root.light([finished ? 0 : 1]);
    // One road down from the root, a street along the top of the leaves.
    parts.push(svg('path', { d: `M200,40V${gridTop - 9}M${Math.min(200, gx) - 4},${gridTop - 9}H${Math.max(200, gx + cols * cell) + 4}`, fill: 'none', stroke: '#131d33', 'stroke-width': 9 }), root.node);
    parts.push(LOOK.cream(168, 30, 'Root', { anchor: 'end' }), status);
    parts.push(LOOK.pale(240, 45, finished ? 'every leaf is in' : `for ${waiting} of ${n} ${n === 1 ? 'leaf' : 'leaves'}`));
    leaves.forEach((l, i) => {
      const x = gx + (i % cols) * cell;
      const y = gridTop + Math.floor(i / cols) * cell;
      const answered = l.t <= clock;
      parts.push(leaf(x, y, cell, answered ? 'answer' : clock > 15 ? 'busy' : 'request'));
      if (l.hedged && s.hedgeAfter !== null && clock >= s.hedgeAfter) parts.push(svg('circle', { cx: x + cell / 2, cy: y + cell / 2, r: Math.max(3, cell / 4), fill: LIT.request, stroke: '#0f1830', 'stroke-width': 1.4 }));
    });
    // Key.
    const ky = 238;
    const key = (x: number, state: 'request' | 'answer' | 'busy', words: string) => [leaf(x, ky - 11, 13, state), LOOK.pale(x + 17, ky, words)];
    parts.push(...key(16, 'request', 'asked'), ...key(78, 'answer', 'answered'), ...key(160, 'busy', 'late'));
    if (s.hedgeAfter !== null) parts.push(svg('circle', { cx: 218, cy: ky - 4, r: 4.5, fill: LIT.request, stroke: '#0f1830', 'stroke-width': 1.4 }), LOOK.pale(228, ky, 'second copy sent'));
    // The last queries' times on a log strip.
    const [sy, sx0, sx1] = [284, 20, 384];
    const LX = (ms: number) => sx0 + (Math.log10(Math.max(4, Math.min(1000, ms)) / 4) / Math.log10(250)) * (sx1 - sx0);
    parts.push(LOOK.cream(sx0 - 4, sy - 18, 'Each finished query'), LOOK.pale(sx1, sy - 18, 'ms, log scale', { anchor: 'end' }), line(sx0, sy, sx1, sy, TONE.cream, 1.3));
    for (const v of [5, 10, 20, 50, 100, 200, 500, 1000]) parts.push(line(LX(v), sy, LX(v), sy + 5, TONE.cream, 1.3), LOOK.pale(LX(v), sy + 19, v >= 1000 ? '1 s' : `${v}`, { anchor: 'middle' }));
    recent.forEach((v, i) => parts.push(svg('circle', { cx: LX(v), cy: sy - 7, r: 4.4, fill: v >= 50 ? LIT.busy : LIT.answer, stroke: '#0f1830', 'stroke-width': 1, opacity: 0.35 + (0.65 * (i + 1)) / recent.length })));
    redraw(g, ...parts);
  };
  paint();
  return { f, restart, paint };
}

export const FIGS = {
  'tail-fan': figure(['guess'], (ctx, t: Task) => {
    // What the reader should feel: a thing that is rare for one machine is the
    // usual case for a query that needs a hundred. Queries play from the start,
    // so the guess is judged by watching a few of them.
    const s: FanState = { n: 100, p: 0.01, hedgeAfter: null };
    let guessed = false;
    const d = fanDrawing(ctx, () => s, FAIR);
    const tell = () => {
      if (!guessed) return;
      const share = slowShare(s.n, s.p);
      const often = share > 0.97 ? 'nearly every query' : share > 0.72 ? 'most queries' : share > 0.55 ? 'more than half of all queries' : share > 0.45 ? 'about half of all queries' : share > 0.2 ? 'a good share of queries' : share > 0.05 ? 'some queries' : 'hardly any query';
      d.f.readout.textContent = `A leaf is slow ${s.p >= 0.01 ? `${Math.round(s.p * 100)} time${s.p >= 0.015 ? 's' : ''} in 100` : `${Math.round(s.p * 1000)} time${s.p >= 0.0015 ? 's' : ''} in 1,000`}. ${s.n === 1 ? 'A query that needs only one leaf is' : `Yet with ${s.n} leaves to wait for, ${often} ${share > 0.97 || share <= 0.05 ? 'meets' : 'meet'} a slow one:`} ${s.n === 1 ? 'slow just as rarely' : share > 0.9995 ? 'more than 99.9%' : pct(share)}.`;
    };
    const n = slider('Leaves per query', { min: 1, max: 200, step: 1, value: s.n, show: (x) => `${x}`, color: 'request', onInput: (v) => { s.n = v; d.restart(); tell(); } });
    const p = slider('Chance a leaf is slow', { steps: [0.001, 0.002, 0.005, 0.01, 0.02, 0.05], value: s.p, show: (x) => pct(x), color: 'busy', onInput: (v) => { s.p = v; d.restart(); tell(); } });
    d.f.controls.append(n.node, p.node);
    guessFirst(t, d.f, {
      ask: 'Any one leaf is late only one time in a hundred. Watch a few queries, each waiting for 100 of them. How often is a query held up by a late leaf?',
      // In the order of the shares once asked for, so a guess kept from then still gets its own verdict.
      options: ['Hardly ever', 'Now and then', 'More often than not', 'Every time'],
      answer: 2,
      sliders: [n, p],
      after: () => {
        guessed = true;
        tell();
        t.done();
      },
    });
    return d.f.node;
  }),

  'tail-hedge': figure(['hedge'], (ctx, t) => {
    const s: FanState = { n: 100, p: 0.01, hedgeAfter: null };
    let after = 12;
    let stats = simulateFan({ ...s });
    const tell = () => {
      const base = s.hedgeAfter === null ? stats : simulateFan({ ...s, hedgeAfter: null });
      d.f.readout.textContent = s.hedgeAfter === null
        ? `No hedging: 99th percentile ${duration(stats.p99)}, and ${pct(stats.slow)} of queries take 50 ms or more.`
        : `Second copy after ${after} ms: 99th percentile ${duration(stats.p99)} (${duration(base.p99)} without), ${pct(stats.slow)} of queries take 50 ms or more, for ${pct(stats.extra)} more leaf requests.`;
      if (t.goal === 'hedge' && s.hedgeAfter !== null && stats.p99 < 50 && stats.extra < 0.05) t.done();
    };
    const d = fanDrawing(ctx, () => s, 11);
    const recompute = () => {
      s.hedgeAfter = chips.state()[0] ? after : null;
      stats = simulateFan({ ...s });
      d.restart();
      tell();
    };
    const chips = named(toggles(['Hedged requests'], [false], () => recompute()), 'Send:');
    const delay = slider('Second copy after', { min: 0, max: 60, step: 1, value: after, show: (x) => `${x} ms`, color: 'clock', onInput: (v) => { after = v; recompute(); } });
    d.f.controls.append(chips.node, delay.node);
    tell();
    return d.f.node;
  }),

  'tail-curve': () => {
    const s = LOOK.still(400, 268);
    const rng = makeRng(3);
    const times = Array.from({ length: 20000 }, () => {
      const e = -Math.log(1 - rng());
      const r = rng();
      return r < 0.985 ? 4 + 6 * Math.exp(0.45 * (rng() + rng() + rng() - 1.5)) * (0.6 + 0.4 * e) : r < 0.998 ? 40 + 60 * e : 300 + 400 * e;
    }).sort((a, b) => a - b);
    const mean = times.reduce((a, b) => a + b, 0) / times.length;
    const [x0, x1, y0, y1] = [16, 384, 58, 212];
    const [lo, hi] = [2, 2000];
    const X = (ms: number) => x0 + (Math.log10(Math.max(lo, Math.min(hi, ms)) / lo) / Math.log10(hi / lo)) * (x1 - x0);
    const bins = 60;
    const counts = Array(bins).fill(0);
    for (const v of times) counts[Math.min(bins - 1, Math.max(0, Math.floor(((X(v) - x0) / (x1 - x0)) * bins)))]++;
    const top = Math.max(...counts);
    const bw = (x1 - x0) / bins;
    const p99 = percentile(times, 0.99);
    const parts: SVGElement[] = [
      svg('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: '#ffffff', opacity: 0.45 }),
      svg('rect', { x: X(p99), y: y0, width: x1 - X(p99), height: y1 - y0, fill: tint(COL.busy, 0.12) }),
    ];
    counts.forEach((c, i) => {
      if (!c) return;
      const hh = Math.max(1.4, (c / top) * (y1 - y0 - 4));
      const x = x0 + i * bw;
      parts.push(svg('rect', { x: x + 0.4, y: y1 - hh, width: bw - 0.8, height: hh, fill: x + bw / 2 > X(p99) ? COL.busy : COL.request }));
    });
    parts.push(line(x0, y1, x1, y1, TONE.ink, 1.3));
    for (const v of [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]) parts.push(line(X(v), y1, X(v), y1 + 5, TONE.ink, 1.3), LOOK.soft(X(v), y1 + 18, v >= 1000 ? `${v / 1000} s` : `${v}`, { anchor: 'middle' }));
    parts.push(LOOK.soft(x1, y1 + 38, 'time of one request, ms (log scale)', { anchor: 'end' }));
    // Each named above the chart, the mean a step lower beside the median it sits close to.
    const marks: [string, number, number][] = [
      ['median', percentile(times, 0.5), 20],
      ['mean', mean, 38],
      ['99th', p99, 20],
      ['99.9th', percentile(times, 0.999), 38],
    ];
    for (const [name, v, y] of marks) {
      const soft = name === 'mean';
      parts.push(line(X(v), y - 9, X(v), y1, soft ? TONE.soft : TONE.ink, soft ? 1.3 : 1.8, soft ? { 'stroke-dasharray': '4 3' } : {}));
      parts.push(LOOK.ink(X(v) + (v > 200 ? -5 : 5), y, `${name} ${duration(v)}`, { anchor: v > 200 ? 'end' : 'start', ...(soft ? { color: TONE.soft } : {}) }));
    }
    parts.push(LOOK.ink(X(p99) + 8, y1 - 40, 'slowest 1%,', { color: deep('busy') }), LOOK.ink(X(p99) + 8, y1 - 25, 'barely there', { color: deep('busy') }));
    redraw(s.svg, ...parts);
    return { node: s.node };
  },

  'tail-partition': () => {
    const s = LOOK.still(400, 366);
    const parts: SVGElement[] = [];
    const panel = (y: number, title: string, asked: boolean[], sent: number, notes: string[], items: [string, string][]) => {
      parts.push(card(8, y, 384, 158), LOOK.ink(18, y + 20, title, { as: 'title' }));
      const rx = 60;
      const query = block('server', 52, 26, 1, DIAGRAM);
      query.light([1]);
      query.node.setAttribute('transform', `translate(${rx} ${y + 62})`);
      parts.push(LOOK.ink(rx, y + 92, 'Root', { anchor: 'middle' }), LOOK.soft(rx, y + 107, '"rain coffee"', { anchor: 'middle' }));
      for (let i = 0; i < 4; i++) {
        const x = 146 + i * 68;
        const on = asked[i];
        // The question goes round by the street above the shards; the thicker the line under it, the more comes back.
        parts.push(svg('path', { d: `M${rx + 26},${y + 54}H${x - 6}V${y + 66}`, fill: 'none', stroke: on ? COL.request : TONE.ink, 'stroke-opacity': on ? 1 : 0.18, 'stroke-width': 1.6 }));
        const drum = block('shard', 46, 30, 1, DIAGRAM, on ? DIAGRAM.fill!.shard : undefined);
        drum.light([on ? 1 : 0]);
        drum.node.setAttribute('transform', `translate(${x} ${y + 88})`);
        if (!on) drum.node.setAttribute('opacity', '0.55');
        parts.push(drum.node, LOOK.ink(x, y + 121, `shard ${i + 1}`, { anchor: 'middle' }), LOOK.soft(x, y + 135, items[i][0], { anchor: 'middle' }), LOOK.soft(x, y + 148, items[i][1], { anchor: 'middle' }));
        if (on) parts.push(svg('path', { d: `M${x + 6},${y + 74}V${y + 62}H${rx + 38}`, fill: 'none', stroke: COL.answer, 'stroke-width': sent }));
      }
      parts.push(svg('path', { d: `M${rx + 40},${y + 62 - 7}l-10,7l10,7Z`, fill: COL.answer }), query.node);
      notes.forEach((n, k) => parts.push(LOOK.soft(382, y + 18 + k * 14, n, { anchor: 'end', color: k ? TONE.soft : TONE.ink })));
    };
    panel(8, 'Split by document', [true, true, true, true], 2.4, ['Each searches its quarter and sends', 'a few results. Fan-out to all four.'], [['25M', 'pages'], ['25M', 'pages'], ['25M', 'pages'], ['25M', 'pages']]);
    panel(176, 'Split by word', [true, false, true, false], 6, ['Two are asked, but each sends a', 'whole list. A common word: a hot shard.'], [['words', 'a to e'], ['words', 'f to m'], ['words', 'n to r'], ['words', 's to z']]);
    parts.push(svg('path', { d: 'M12,350h26', stroke: COL.request, 'stroke-width': 1.6 }), LOOK.soft(44, 354, 'the query'), svg('path', { d: 'M122,350h26', stroke: COL.answer, 'stroke-width': 6 }), LOOK.soft(154, 354, 'what comes back, wider for more'));
    redraw(s.svg, ...parts);
    return { node: s.node };
  },
};
