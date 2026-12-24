// Lesson 14, Who pays for a tweet?: the work of fan-out on write, on read
// and the hybrid, with one account whose followers can be raised to the
// hundreds of millions; and a Snowflake ID generator with a sequence that
// runs out and a clock that steps back.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { COL, figure, guessFirst, named, pick, player, slider, tint, toggles, type ColorKey } from './kit';
import { block } from 'sysdiagram/block';
import { DIAGRAM } from './diagram';
import { deep, LOOK, machine, packet, TONE } from './look';

// ---------------------------------------------------------------- the numbers

/** Krikorian, 2012, rounded: tweets written and home timelines read, a second. */
export const TWEETS = 5_000;
export const READS = 300_000;
/** Assumed round numbers for the model: followers of an average tweet's author, and accounts an average reader follows. */
export const AVG_FOLLOWERS = 200;
export const FOLLOWS = 200;
/** In the hybrid, accounts above this many followers are not fanned out; an average reader follows this many of them. */
export const BIG = 1_000_000;
export const BIG_FOLLOWED = 3;
/** How fast one tweet's fan-out inserts into timelines, a second (illustrative). */
export const FANOUT_RATE = 100_000;

export const DESIGNS = ['Fan-out on write', 'Fan-out on read', 'Hybrid'] as const;
export type Design = (typeof DESIGNS)[number];

export interface Load {
  /** Timeline inserts a second, for the ordinary flow of tweets. */
  inserts: number;
  /** Lists or indexes a timeline read must look at. */
  listsPerRead: number;
  /** Inserts plus list reads, a second. */
  total: number;
  /** Inserts for one tweet from the biggest account, and seconds until its last follower has it. */
  bigInserts: number;
  bigDelay: number;
}

export function fanoutLoad(design: Design, biggest: number): Load {
  const push = design !== 'Fan-out on read';
  const inserts = push ? TWEETS * AVG_FOLLOWERS : TWEETS;
  const listsPerRead = design === 'Fan-out on write' ? 1 : design === 'Fan-out on read' ? FOLLOWS : 1 + (biggest > BIG ? BIG_FOLLOWED : 0);
  const fanned = design === 'Fan-out on write' || (design === 'Hybrid' && biggest <= BIG);
  const bigInserts = fanned ? biggest : 0;
  return { inserts, listsPerRead, total: inserts + READS * listsPerRead, bigInserts, bigDelay: bigInserts / FANOUT_RATE };
}

const FOLLOWER_STEPS = [1_000, 10_000, 100_000, 1_000_000, 10_000_000, 30_000_000, 100_000_000];

const short = (n: number) =>
  n >= 1e9 ? `${+(n / 1e9).toPrecision(2)} billion` : n >= 1e6 ? `${+(n / 1e6).toPrecision(2)} million` : n >= 1e4 ? `${Math.round(n / 1e3)},000` : n.toLocaleString('en-US');
const secs = (s: number) => (s === 0 ? 'at once' : s < 1 ? `${Math.round(s * 1000)} ms` : s < 120 ? `${+s.toPrecision(2)} s` : `${+(s / 60).toPrecision(2)} min`);

// ---------------------------------------------------------------- Snowflake

/** Twitter's epoch for Snowflake, in Unix milliseconds (4 November 2010). */
export const TWEPOCH = 1288834974657n;
export const SEQ_MAX = 4096;

export function snowflakeId(unixMs: bigint, machine: number, seq: number): bigint {
  return ((unixMs - TWEPOCH) << 22n) | (BigInt(machine) << 12n) | BigInt(seq);
}

export function snowflakeParts(id: bigint): { ms: bigint; machine: number; seq: number } {
  return { ms: (id >> 22n) + TWEPOCH, machine: Number((id >> 12n) & 1023n), seq: Number(id & 4095n) };
}

export interface Tick {
  /** The real millisecond, and what the machine's clock said. */
  real: number;
  clock: number;
  issued: number;
  /** Requests carried over to the next millisecond because the sequence ran out. */
  waiting: number;
  refused: number;
  ids: bigint[];
}

/** The base time of the run: 7 November 2012, in Unix ms. */
export const BASE_MS = 1352246400000n;
export const MACHINE = 37;
export const RUN_MS = 20;
export const STEP_AT = 10;
export const STEP_BACK = 4;

/**
 * One Snowflake generator for 20 ms, with `rate` requests arriving each
 * millisecond. It hands out at most 4,096 IDs in one millisecond and holds
 * the rest for the next. With `stepBack`, the machine's clock jumps back 4 ms
 * at 10 ms, and the generator refuses requests until its clock passes the
 * last millisecond it used.
 */
export function snowflakeRun(rate: number, stepBack: boolean): Tick[] {
  const out: Tick[] = [];
  let last = -1;
  let used = 0;
  let queue = 0;
  for (let real = 0; real < RUN_MS; real++) {
    const clock = stepBack && real >= STEP_AT ? real - STEP_BACK : real;
    let demand = queue + rate;
    const ids: bigint[] = [];
    let refused = 0;
    let issued = 0;
    if (clock < last) {
      refused = demand;
      demand = 0;
    } else {
      if (clock > last) {
        last = clock;
        used = 0;
      }
      const n = Math.min(demand, SEQ_MAX - used);
      // Keep only a few ids: the first and last are what the figure shows.
      for (let i = 0; i < n; i++) if (i < 3 || i === n - 1) ids.push(snowflakeId(BASE_MS + BigInt(clock), MACHINE, used + i));
      used += n;
      demand -= n;
      issued = n;
    }
    queue = demand;
    out.push({ real, clock, issued, waiting: queue, refused, ids });
  }
  return out;
}

// ---------------------------------------------------------------- figures

/** Where the work happens: the author's machine, the lists kept, and the reader's. Orange is a write, blue a read. */
function fanoutSketch(d: Design): SVGElement[] {
  const [A, L, R] = [50, 200, 350];
  const out: SVGElement[] = [LOOK.ink(12, 20, d, { as: 'title' })];
  const host = (x: number, y: number, name: string) => [machine({ x: x - 20, y: y - 13, w: 40, h: 26, deep: 9 }), LOOK.ink(x, y + 29, name, { anchor: 'middle' })];
  const list = (y: number, col: 'cache' | 'data') => {
    const b = block('store', 54, 13, 0, DIAGRAM, col === 'cache' ? DIAGRAM.fill!.cache : DIAGRAM.fill!.store).node;
    b.setAttribute('transform', `translate(${L} ${y})`);
    return b;
  };
  /** A square road, and a mark on its last stretch. */
  const road = (x0: number, y0: number, x1: number, y1: number, turn: number, col: 'write' | 'request') => [
    svg('path', { d: `M${x0},${y0} H${turn} V${y1} H${x1}`, fill: 'none', stroke: COL[col], 'stroke-width': 1.5 }), packet((turn + x1) / 2 + 4, y1, col, 1)];
  const hybrid = d === 'Hybrid';
  const ys = hybrid ? [38, 62, 86, 128] : [40, 68, 96, 124];
  if (d !== 'Fan-out on read') {
    const mine = hybrid ? ys.slice(0, 3) : ys;
    mine.forEach((y) => out.push(...road(A + 22, 62, L - 30, y, 108, 'write'), list(y, 'cache')));
    out.push(...host(A, 62, 'an author'), ...road(L + 30, 62, R - 24, hybrid ? 62 : 82, 284, 'request'));
  } else {
    ys.forEach((y) => out.push(list(y, 'data'), ...road(L + 30, y, R - 24, 82, 292, 'request').slice(0, 1), packet(258, y, 'request', 1)));
    out.push(...host(A, 68, 'an author'), ...road(A + 22, 68, L - 30, 68, 108, 'write'));
  }
  if (hybrid) out.push(list(128, 'data'), ...host(A, 119, 'a big account'), ...road(A + 22, 128, L - 30, 128, 108, 'write'), ...road(L + 30, 128, R - 24, 72, 300, 'request').slice(0, 1), packet(258, 128, 'request', 1));
  out.push(...host(R, hybrid ? 66 : 82, 'a reader'));
  out.push(LOOK.soft(L, 164, hybrid ? 'timelines above, a big account\u2019s own list below' : d === 'Fan-out on write' ? 'one timeline for each of 200 followers' : 'one list for each of 200 accounts followed', { anchor: 'middle' }));
  return out;
}

export const FIGS = {
  'fanout-cost': figure(['hybrid'], (ctx, t) => {
    void ctx;
    const f = LOOK.frame(400, 332, 4);
    const g = svg('g');
    f.svg.append(g);
    let design = 0;
    let biggest = 10_000;
    let guessed = false;
    const paint = () => {
      const d = DESIGNS[design];
      const L = fanoutLoad(d, biggest);
      const parts = fanoutSketch(d);
      // Log bars, 1 to 10^9.
      const [bx, bw] = [158, 150];
      const X = (v: number) => bx + (v <= 1 ? 0 : (Math.log10(v) / 9) * bw);
      const rows: [string, number, string, ColorKey][] = [
        ['Inserts a second', L.inserts, short(L.inserts), 'write'],
        ['Lists for each read', L.listsPerRead, short(L.listsPerRead), 'request'],
        ['Operations a second', L.total, short(L.total), L.total > 10_000_000 ? 'error' : 'busy'],
        ['Biggest account\u2019s tweet', L.bigInserts, L.bigInserts ? short(L.bigInserts) : 'none', L.bigDelay > 60 ? 'error' : 'write'],
      ];
      parts.push(svg('rect', { x: bx, y: 176, width: bw, height: 124, fill: '#ffffff', opacity: 0.4 }));
      for (const [v, s] of [[1, '1'], [1e3, '1,000'], [1e6, '1 million'], [1e9, '1 billion']] as const) parts.push(line(X(v), 176, X(v), 300, TONE.ink, 0.8, { opacity: 0.22 }), LOOK.soft(X(v), 316, s, { anchor: 'middle' }));
      rows.forEach(([name, v, text, col], i) => {
        const y = 181 + i * 30;
        parts.push(LOOK.ink(12, y + 14, name, { as: i === 2 ? 'name' : 'note' }), svg('rect', { x: bx, y, width: Math.max(2, X(v) - bx), height: 20, fill: COL[col] }), LOOK.ink(bx + bw + 8, y + 14, text, { color: deep(col) }));
      });
      redraw(g, ...parts);
      if (!guessed) return;
      let text = `${d}: ${short(L.total)} operations a second for 5,000 tweets and 300,000 timeline reads. `;
      text += L.bigInserts
        ? `A tweet from the account with ${short(biggest)} followers takes ${short(L.bigInserts)} inserts and reaches its last follower after ${secs(L.bigDelay)}.`
        : d === 'Fan-out on read'
          ? `Every read merges ${FOLLOWS} accounts’ tweets and waits for the slowest (lesson 9).`
          : `The account with ${short(biggest)} followers is not fanned out: each of its readers merges its tweets in when reading.`;
      f.readout.textContent = text;
      if (t.goal === 'hybrid' && d === 'Hybrid' && biggest >= 10_000_000) t.done();
    };
    const s = slider('Biggest account’s followers', { steps: FOLLOWER_STEPS, value: biggest, show: (v) => short(v), onInput: (v) => { biggest = v; paint(); }, color: 'data' });
    const chooser = named(pick(DESIGNS, 0, (i) => { design = i; paint(); }), 'Design:');
    f.controls.append(chooser.node, s.node);
    paint();
    const label = chooser.node.querySelector<HTMLElement>('.chip-label')!;
    const open = guessFirst(t, f, {
      ask: 'At 5,000 tweets and 300,000 timeline reads a second, with about 200 followers to a tweet and 200 accounts followed by a reader, which design does less work in all?',
      options: ['Fan-out on write', 'Fan-out on read', 'About the same'],
      answer: 0,
      sliders: [s],
      buttons: chooser.buttons,
      after: () => {
        guessed = true;
        label.style.display = '';
        paint();
      },
    });
    // The row's name waits with its chips.
    if (!open()) label.style.display = 'none';
    return f.node;
  }),

  'fanout-snowflake': figure(['back'], (ctx, t) => {
    const f = LOOK.frame(400, 308, 4);
    const g = svg('g');
    f.svg.append(g);
    let rate = 1000;
    let stepBack = false;
    let now = 0;
    let run = snowflakeRun(rate, stepBack);
    const [cx, cw, floor, tall] = [30, 17.6, 262, 134];
    const Y = (n: number) => floor - (Math.min(n, 8000) / 8000) * tall;
    const paint = () => {
      const shown = run.slice(0, Math.floor(now) + 1);
      const lastWith = [...shown].reverse().find((x) => x.ids.length);
      const id = lastWith ? lastWith.ids[lastWith.ids.length - 1] : null;
      const p = id ? snowflakeParts(id) : null;
      const parts: SVGElement[] = [LOOK.ink(12, 20, `Latest ID: ${id ?? 'none yet'}`, { as: 'title' })];
      // The bits of the latest ID, each as wide as the next.
      const bit = 5.85;
      const field = (from: number, bits: number, col: ColorKey, title: string, value: string) => {
        const x = 12 + from * bit;
        parts.push(svg('rect', { x, y: 30, width: bits * bit, height: 24, fill: tint(COL[col], 0.24), stroke: COL[col], 'stroke-width': 1.3 }),
          LOOK.ink(x + 6, 46.5, `${bits} bits`, { color: deep(col) }), LOOK.soft(x + 1, 70, title), LOOK.ink(x + 1, 85, value, { color: deep(col) }));
      };
      parts.push(svg('rect', { x: 12, y: 30, width: bit, height: 24, fill: '#f7fafc', stroke: TONE.soft, 'stroke-width': 1.3 }));
      field(1, 41, 'clock', 'ms since 4 Nov 2010', p ? `${p.ms - TWEPOCH}` : '');
      field(42, 10, 'leader', 'machine', p ? `${p.machine}` : '');
      field(52, 12, 'request', 'sequence', p ? `${p.seq}` : '');
      // A column for each real millisecond.
      const right = cx + RUN_MS * cw;
      parts.push(LOOK.ink(12, 116, 'IDs in each millisecond'), svg('rect', { x: cx - 4, y: floor - tall, width: right - cx + 4, height: tall, fill: '#ffffff', opacity: 0.4 }), line(cx - 4, floor, right, floor, TONE.ink, 1.3));
      for (const k of shown) {
        const x = cx + k.real * cw;
        const bar = (from: number, to: number, col: ColorKey) => parts.push(svg('rect', { x, y: Y(to), width: cw - 3, height: Y(from) - Y(to), fill: COL[col] }));
        if (k.issued) bar(0, k.issued, 'answer');
        if (k.waiting) bar(k.issued, k.issued + k.waiting, 'busy');
        if (k.refused) {
          bar(0, k.refused, 'error');
          const [m, y] = [x + (cw - 3) / 2, Math.min(floor - 7, Y(k.refused) + 9)];
          parts.push(svg('path', { d: `M${m - 4},${y - 4} l8,8 m0,-8 l-8,8`, stroke: '#ffffff', 'stroke-width': 1.8 }));
        }
        parts.push(LOOK.soft(x + (cw - 3) / 2, floor + 17, `${k.clock}`, { anchor: 'middle', ...(k.clock !== k.real ? { color: deep('error'), as: 'name' as const } : {}) }));
      }
      parts.push(line(cx - 4, Y(SEQ_MAX), right, Y(SEQ_MAX), TONE.ink, 1.3, { 'stroke-dasharray': '5 4' }), LOOK.ink(right, Y(SEQ_MAX) - 6, 'most in one ms: 4,096', { anchor: 'end', edge: '#e9f0f5' }), LOOK.soft(right, floor + 34, 'the machine’s clock, ms', { anchor: 'end' }));
      redraw(g, ...parts);
      const k = shown[shown.length - 1];
      const issued = k.issued;
      let text: string;
      if (k.refused) text = `The clock says ${k.clock} ms, earlier than ${shown.filter((x) => x.ids.length).at(-1)?.clock ?? 0} ms, the last millisecond used. An ID now could repeat or sort before an older one, so the generator refuses ${short(k.refused)} requests until its clock passes that.`;
      else if (k.waiting) text = `${short(rate)} requests a millisecond: the 12-bit sequence runs out at 4,096, so ${short(k.waiting)} requests wait for the next millisecond.`;
      else text = `Millisecond ${k.clock}: ${short(issued)} IDs, numbered 0 to ${issued - 1} in the sequence field. Every ID from a later millisecond is larger, so IDs sort by time.`;
      f.readout.textContent = text;
      if (t.goal === 'back' && stepBack && now >= STEP_AT) t.done();
    };
    const time = slider('Time', 0, RUN_MS - 1, 1, 0, (v) => `${v} ms`, (v) => { now = v; paint(); }, 'clock');
    const r = slider('Requests a millisecond', { steps: [100, 1000, 3000, 4096, 5000, 8000], value: rate, show: (v) => short(v), onInput: (v) => { rate = v; run = snowflakeRun(rate, stepBack); paint(); }, color: 'request' });
    const chips = named(toggles([`Clock steps back ${STEP_BACK} ms at ${STEP_AT} ms`], [false], (on) => { stepBack = on[0]; run = snowflakeRun(rate, stepBack); paint(); }), 'With:');
    f.controls.append(chips.node, r.node, player(time, ctx, { seconds: 8 }).node, time.node);
    paint();
    return f.node;
  }),
};
