// Lesson 12, A shopping cart that never says no: a consistent-hashing ring
// with virtual nodes and a key's preference list; a quorum write and read
// with N = 3 and the reader's R and W, a replica that is down, and a sloppy
// quorum with hinted handoff; and two replicas comparing Merkle trees.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { Ring } from 'sysdiagram/ring';
import type { Lane, Mark, Message } from 'sysdiagram/sequence';
import { COL, figure, named, slider, tint, toggles } from './kit';
import { deep, LOOK, TONE } from './look';
import { seqFigure, waits as inLine } from './sequence-art';

export const NODES = 'ABCDEFGHIJ'.split('');

/** Each server's share of the circle, for `servers` servers with `vnodes` points each, without the ones in `removed`. */
export function shares(servers: number, vnodes: number, removed: readonly string[] = []): Map<string, number> {
  const ring = new Ring(NODES.slice(0, servers).filter((n) => !removed.includes(n)), vnodes);
  return ring.shares();
}

/** The busiest server's share over the average share. */
export function imbalance(servers: number, vnodes: number, removed: readonly string[] = []): number {
  const s = [...shares(servers, vnodes, removed).values()];
  return Math.max(...s) * s.length;
}

/** When `gone` leaves the ring, which servers take over its keys, and what share of its keys each takes. */
export function heirs(servers: number, vnodes: number, gone: string): Map<string, number> {
  const before = new Ring(NODES.slice(0, servers), vnodes);
  const after = new Ring(NODES.slice(0, servers).filter((n) => n !== gone), vnodes);
  const out = new Map<string, number>();
  const K = 4000;
  let mine = 0;
  for (let k = 0; k < K; k++) {
    if (before.owner(k) !== gone) continue;
    mine++;
    const h = after.owner(k);
    out.set(h, (out.get(h) ?? 0) + 1);
  }
  for (const [h, n] of out) out.set(h, n / Math.max(1, mine));
  return out;
}

/** When B comes back, in the runs where it is down. */
const BACK = 420;

export interface QuorumSetup {
  R: number;
  W: number;
  bDown?: boolean;
  sloppy?: boolean;
}

export interface QuorumRun {
  lanes: Lane[];
  messages: Message[];
  marks: Mark[];
  /** Where a message stands in line before it is dealt with, ms. */
  waits: { lane: string; from: number; to: number; words: string }[];
  tMax: number;
  /** When the coordinator answered the write, ms, and whether it succeeded. */
  writeDone: number;
  writeOk: boolean;
  /** The version the read returned, and whether it was older than the last acknowledged write. */
  readValue: 'v1' | 'v2';
  stale: boolean;
  /** When the read's answer reached the client. */
  readDone: number;
}

/**
 * A put of v2 and then a get of the same key, with N = 3: the key's
 * preference list is A, B, C, and D is next on the ring. A coordinates the
 * put; it reaches B and C at once and waits its turn there (`waits`), longer
 * at C. The get is
 * coordinated by D, which asks the replicas and answers with the newest of
 * the first R replies; C, the slow writer, happens to be the quickest to
 * answer D. With B down, a strict quorum can count only A and C; a sloppy
 * one writes B's copy to D with a hint and hands it to B when B is back.
 */
export function quorumRun(o: QuorumSetup): QuorumRun {
  const bDown = !!o.bDown;
  const sloppy = !!o.sloppy && bDown;
  const lanes: Lane[] = [
    { id: 'client', label: 'Client' },
    { id: 'D', label: 'D' },
    { id: 'A', label: 'A' },
    { id: 'B', label: 'B', ...(bDown ? { downFrom: 0, downTo: BACK } : {}) },
    { id: 'C', label: 'C' },
  ];
  const messages: Message[] = [];
  const marks: Mark[] = [];
  const waits: QuorumRun['waits'] = [];
  const m = (from: string, to: string, send: number, arrive: number, label: string | undefined, color: string, lost = false) => messages.push({ from, to, send, arrive, label, color, lost });
  // When each node holds v2.
  const has: Record<string, number> = { A: Infinity, B: Infinity, C: Infinity, D: Infinity };
  m('client', 'A', 0, 20, 'put v2', COL.write);
  has.A = 20;
  marks.push({ lane: 'A', at: 20, text: 'v2', color: COL.write });
  const acks: number[] = [20];
  // To B: it waits there; lost if B is down.
  if (!bDown) {
    m('A', 'B', 20, 30, undefined, COL.write);
    waits.push({ lane: 'B', from: 30, to: 165, words: '' });
    has.B = 165;
    marks.push({ lane: 'B', at: 165, text: 'v2', color: COL.write });
    m('B', 'A', 165, 180, undefined, COL.answer);
    acks.push(180);
  } else {
    m('A', 'B', 20, 40, undefined, COL.write, true);
    if (sloppy) {
      m('A', 'D', 20, 35, 'v2 for B', COL.write);
      has.D = 35;
      marks.push({ lane: 'D', at: 35, text: 'hint', side: 'left', color: COL.write });
      m('D', 'A', 35, 50, undefined, COL.answer);
      acks.push(50);
    }
  }
  m('A', 'C', 20, 60, undefined, COL.write);
  waits.push({ lane: 'C', from: 60, to: 300, words: 'v2 waits' });
  has.C = 300;
  marks.push({ lane: 'C', at: 300, text: 'v2', color: COL.write });
  m('C', 'A', 300, 330, undefined, COL.answer);
  acks.push(330);
  acks.sort((a, b) => a - b);
  const writeOk = acks.length >= o.W;
  const writeDone = writeOk ? acks[o.W - 1] : 360;
  m('A', 'client', writeDone, writeDone + 20, writeOk ? 'ok' : 'failed', writeOk ? COL.answer : COL.error);
  if (!writeOk) marks.push({ lane: 'A', at: writeDone, text: `only ${acks.length} copies: refused`, color: COL.error });

  // The read, coordinated by D, asked of the key's healthy replicas (and D's own hinted copy).
  const start = writeDone + 30;
  m('client', 'D', start, start + 20, 'get', COL.request);
  const r = start + 20;
  // `out` is one way, ms; `back` is when its reply is in: B and A are busy, and keep the question waiting.
  const asked: { node: string; out: number; back: number }[] = [];
  if (sloppy) asked.push({ node: 'D', out: 0, back: 0 });
  asked.push({ node: 'C', out: 20, back: 40 });
  if (!bDown) asked.push({ node: 'B', out: 24, back: 80 });
  asked.push({ node: 'A', out: 20, back: 120 });
  const replies = asked.map((a) => {
    const at = r + a.back - a.out;
    const v: 'v1' | 'v2' = has[a.node] <= at ? 'v2' : 'v1';
    if (a.node !== 'D') {
      m('D', a.node, r, r + a.out, undefined, COL.request);
      if (at > r + a.out) waits.push({ lane: a.node, from: r + a.out, to: at, words: '' });
      m(a.node, 'D', at, r + a.back, v, v === 'v2' ? COL.answer : COL.error);
    }
    return { node: a.node, back: r + a.back, v };
  }).sort((x, y) => x.back - y.back);
  const got = replies.slice(0, Math.min(o.R, replies.length));
  const readValue: 'v1' | 'v2' = got.some((g) => g.v === 'v2') ? 'v2' : 'v1';
  const readAt = got[got.length - 1].back;
  const readDone = readAt + 20;
  m('D', 'client', readAt, readDone, readValue, readValue === 'v2' ? COL.answer : COL.error);
  const stale = writeOk && readValue === 'v1';
  marks.push({ lane: 'client', at: readDone, text: stale ? 'stale' : `read ${readValue}`, drop: 10, color: stale ? COL.error : COL.answer });
  let tMax = Math.max(readDone + 20, 560);
  if (bDown) {
    marks.push({ lane: 'B', at: BACK, text: 'back', color: COL.answer });
    if (sloppy) {
      messages.push({ from: 'D', to: 'B', send: BACK + 10, arrive: BACK + 35, label: 'handed off', at: 0.25, color: COL.write });
      marks.push({ lane: 'B', at: BACK + 35, text: 'v2', color: COL.write });
    }
    tMax = Math.max(tMax, BACK + 80);
  }
  return { lanes, messages, marks, waits, tMax, writeDone, writeOk, readValue, stale, readDone };
}

/** Merkle trees over 8 key ranges of two replicas, which differ in range `diff`; returns the hashes, level by level, root first. */
export function merkle(diff: number): { a: string[][]; b: string[][] } {
  const h = (s: string) => {
    let x = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return x.toString(16).slice(0, 4).padStart(4, '0');
  };
  const build = (leaves: string[]) => {
    const levels = [leaves.map(h)];
    while (levels[0].length > 1) {
      const up: string[] = [];
      for (let i = 0; i < levels[0].length; i += 2) up.push(h(levels[0][i] + levels[0][i + 1]));
      levels.unshift(up);
    }
    return levels;
  };
  const base = Array.from({ length: 8 }, (_, i) => `range ${i}: keys and versions`);
  const other = base.map((x, i) => (i === diff ? `${x} + one newer cart` : x));
  return { a: build(base), b: build(other) };
}

export const FIGS = {
  'dynamo-quorum': figure(['quorum'], (ctx, t) => {
    let set: QuorumSetup = { R: 1, W: 2, bDown: false, sloppy: false };
    let run = quorumRun(set);
    let sawStale = false;
    const say = (now: number) => {
      const sum = set.R + set.W;
      const rule = `N = 3, R = ${set.R}, W = ${set.W}: R + W = ${sum}, ${sum > 3 ? 'more than N, so every read set meets every write set' : 'not more than N, so a read can miss every replica the write reached'}.`;
      if (now >= run.readDone) return rule + (!run.writeOk ? ' The write was refused: not enough replicas were up.' : run.stale ? ' This read returned v1 after v2 was acknowledged: a stale read.' : ' This read returned v2.');
      if (now >= run.writeDone + 20) return rule + (run.writeOk ? ` The write was acknowledged at ${run.writeDone} ms.` : ' The write was refused.');
      return rule;
    };
    const s = seqFigure(ctx, {
      h: 380, lines: 4,
      script: () => {
        run = quorumRun(set);
        return { ...run, story: [0, run.writeDone + 20, run.readDone].map((at) => ({ at, text: say(at) })) };
      },
      over: (now, view) => run.waits.flatMap((w) => inLine(view, w.lane, w.from, w.to, now, w.words, w.lane === 'C' ? 'left' : 'right')),
      onTime: (now) => {
        if (now < run.readDone) return;
        if (run.stale) sawStale = true;
        else if (t.goal === 'quorum' && sawStale && set.R + set.W > 3 && run.writeOk) t.done();
      },
    });
    const r = slider('R, replies a read waits for', 1, 3, 1, set.R, (v) => `${v}`, (v) => { set = { ...set, R: v }; s.redo(); }, 'request');
    const w = slider('W, acks a write waits for', 1, 3, 1, set.W, (v) => `${v}`, (v) => { set = { ...set, W: v }; s.redo(); }, 'write');
    const chips = named(toggles(['B is down', 'Sloppy quorum'], [false, false], (on) => { set = { ...set, bDown: on[0], sloppy: on[1] }; s.redo(); }), 'With:');
    s.f.controls.prepend(r.node, w.node, chips.node);
    return s.f.node;
  }),

  'dynamo-merkle': () => {
    const s = LOOK.still(400, 304);
    const { a, b } = merkle(5);
    const TW = 188;
    const tree = (levels: string[][], x0: number, title: string, other: string[][]) => {
      const links: SVGElement[] = [];
      const boxes: SVGElement[] = [LOOK.ink(x0 + TW / 2, 22, title, { anchor: 'middle', as: 'title' })];
      levels.forEach((lv, d) => {
        const y = 48 + d * 48;
        const span = TW / lv.length;
        lv.forEach((hash, i) => {
          const x = x0 + span * (i + 0.5);
          const differ = other[d][i] !== hash;
          if (d > 0) {
            const px = x0 + (TW / levels[d - 1].length) * (Math.floor(i / 2) + 0.5);
            links.push(line(px, y - 37, x, y - 11, differ ? COL.error : tint(TONE.ink, 0.35), differ ? 2.4 : 1));
          }
          const w = Math.min(42, span - 2.5);
          boxes.push(
            svg('rect', { x: x - w / 2, y: y - 11, width: w, height: 22, fill: differ ? '#f7dcd7' : '#f7fafc', stroke: differ ? COL.error : tint(TONE.ink, 0.5), 'stroke-width': differ ? 1.8 : 1.1 }),
            LOOK.soft(x, y + 4.5, d === 3 ? hash.slice(0, 2) : hash, { anchor: 'middle', as: differ ? 'name' : 'note', color: differ ? deep('error') : TONE.soft }));
        });
      });
      return [...links, ...boxes, LOOK.soft(x0 + TW / 2, 223, 'hashes of 8 key ranges', { anchor: 'middle' })];
    };
    s.svg.append(
      ...tree(a, 8, 'Replica A', b), ...tree(b, 204, 'Replica B', a),
      LOOK.ink(12, 250, 'The roots differ, so compare their children, and follow'), LOOK.ink(12, 265, 'the one that differs down.'),
      LOOK.soft(12, 282, 'Three levels find the one range of eight to send;'), LOOK.soft(12, 296, 'a million ranges would take twenty.'));
    return { node: s.node };
  },
};
