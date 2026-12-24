// Lesson 20, spanner: two-phase commit, blocking when the coordinator dies,
// and the same over Paxos groups; and TrueTime's commit wait.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import type { Lane, Mark, Message } from 'sysdiagram/sequence';
import { msg, seqFigure, type Script } from './sequence-art';
import { COL, figure, slider, tint, toggles, type Task } from './kit';
import { deep, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// Two-phase commit between a coordinator and two participants (shards that
// each hold part of the transaction's data).

export interface TwoPcOptions {
  /** The coordinator's machine dies after the votes are in and before it sends the decision. */
  crash: boolean;
  /** Coordinator and participants are each a Paxos group, so a leader's death is covered by another member. */
  paxos: boolean;
}

/** When each participant releases its locks, ms; Infinity if not within the drawing. */
export function twoPcOutcome(o: TwoPcOptions): { release: number; blocked: number } {
  if (!o.crash) return { release: 40, blocked: 0 };
  if (o.paxos) return { release: 52, blocked: 52 - 40 };
  return { release: 130, blocked: 130 - 40 };
}

export function twoPcScript(o: TwoPcOptions): Script {
  const P = o.paxos;
  const lanes: Lane[] = [
    { id: 'client', label: 'Client' },
    { id: 'C', label: P ? 'Coordinator\nleader' : 'Coordinator', ...(o.crash ? { downFrom: 31, downTo: P ? 70 : 120 } : {}) },
    ...(P ? [{ id: 'C2', label: 'Coordinator\nstandby' }] : []),
    { id: 'A', label: P ? 'Shard A\nPaxos group' : 'Shard A' },
    { id: 'B', label: P ? 'Shard B\nPaxos group' : 'Shard B' },
  ];
  const R = COL.request;
  const L = COL.leader;
  const messages: Message[] = [
    msg('client', 'C', 0, 5, 'commit T', COL.write),
    msg('C', 'A', 6, 10, 'prepare', L),
    msg('C', 'B', 9, 10, 'prepare', L),
    msg('A', 'C', 18, 10, 'yes', COL.answer),
    msg('B', 'C', 21, 10, 'yes', COL.answer, false, 0.8),
  ];
  const marks: Mark[] = [
    { lane: 'A', at: 16, text: 'lock, log', color: COL.write },
    { lane: 'B', at: 19, text: 'lock, log', color: COL.write },
  ];
  const story: Script['story'] = [
    { at: 0, text: 'A transaction moves money from an account on shard A to one on shard B. The client asks the coordinator to commit it.' },
    { at: 6, text: 'Phase one: the coordinator asks each shard to prepare. Each locks the rows, writes the change to its log, and votes yes. Having voted yes, a shard may no longer abort on its own.' },
  ];
  if (!o.crash) marks.push({ lane: 'C', at: 31, text: P ? 'commit, in Paxos log' : 'logs commit', color: L });
  if (!o.crash) {
    messages.push(msg('C', 'A', 32, 8, '', L), msg('C', 'B', 32, 8, 'commit', L, false, 0.75), msg('C', 'client', 42, 5, 'committed', COL.answer));
    marks.push({ lane: 'A', at: 40, text: 'unlocks', side: 'left', drop: 10, color: COL.answer }, { lane: 'B', at: 40, text: 'unlocks', color: COL.answer });
    story.push(
      { at: 31, text: 'Both voted yes, so the coordinator decides to commit and writes that decision down. This moment is the commit.' },
      { at: 32, text: 'Phase two: the coordinator tells each shard to commit. They apply the change and release their locks; the client hears it is done.' },
    );
  } else if (!P) {
    messages.push(
      msg('A', 'C', 60, 10, 'decision?', R, true),
      msg('B', 'C', 64, 10, 'decision?', R, true),
      msg('A', 'B', 76, 6, 'did you hear?', R),
      msg('B', 'A', 82, 6, 'no', COL.soft),
      msg('C', 'A', 122, 8, '', L),
      msg('C', 'B', 122, 8, 'commit', L),
    );
    marks.push(
      { lane: 'C', at: 31, text: 'logs commit, dies', color: COL.error },
      { lane: 'A', at: 50, text: 'blocked', side: 'left', drop: 0, color: COL.error },
      { lane: 'B', at: 50, text: 'blocked', color: COL.error },
      { lane: 'C', at: 110, text: 'back, reads log', color: L },
      { lane: 'A', at: 130, text: 'unlocks', side: 'left', drop: 10, color: COL.answer },
      { lane: 'B', at: 130, text: 'unlocks', color: COL.answer },
    );
    story.push(
      { at: 31, text: 'Both voted yes, so the coordinator decides to commit and logs it. Then its machine dies, before telling anyone.' },
      { at: 50, text: 'The shards wait, holding their locks. Each voted yes, so it cannot abort: the coordinator may have decided to commit. It cannot commit either: the coordinator may have decided to abort.' },
      { at: 76, text: 'Asking each other does not help. Neither heard the decision, and the only record of it is on a dead machine. Every transaction that needs these rows waits too.' },
      { at: 120, text: 'Only when the coordinator\'s machine comes back and reads its log does the decision go out. The shards were blocked the whole time it was down: here 90 ms, in real life minutes or hours.' },
    );
  } else {
    messages.push(
      msg('C2', 'A', 42, 10, '', L),
      msg('C2', 'B', 42, 10, 'commit', L),
      msg('C2', 'client', 54, 6, 'committed', COL.answer),
    );
    marks.push(
      { lane: 'C', at: 31, text: 'logged,\ndies', side: 'left', color: COL.error },
      { lane: 'C2', at: 31, text: 'has the log', color: L },
      { lane: 'C2', at: 40, text: 'new leader', color: L },
      { lane: 'A', at: 52, text: 'unlocks', side: 'left', drop: 10, color: COL.answer },
      { lane: 'B', at: 52, text: 'unlocks', color: COL.answer },
    );
    story.push(
      { at: 31, text: 'The decision to commit is written through Paxos, so a majority of the coordinator group\'s replicas hold it before it counts. Then the leader\'s machine dies.' },
      { at: 40, text: 'Its lease runs out, and another replica of the coordinator group becomes leader. It already has the decision in its copy of the log.' },
      { at: 42, text: 'The new leader sends the decision. The shards, themselves Paxos groups that no single death can stop, commit and release their locks after a short pause instead of an outage.' },
    );
  }
  story.sort((a, b) => a.at - b.at);
  return { lanes, messages, marks, tMax: o.crash && !o.paxos ? 140 : 70, story };
}

// ---------------------------------------------------------------------------
// TrueTime. T1 is stamped with the latest time its server's clock allows, s1,
// and shown after a wait. T2 starts once T1 is shown, on any server, and its
// stamp is never before the true time. The true time when T1 is shown is
// somewhere in the clock's doubt at that moment, so T2's stamp may be as early
// as the near end of it. What the reader should feel: a doubtful clock has to
// slide by the whole width of its own doubt before "later" is certain. They
// slide it, and stop when no part of it is still before s1. Goal 'ordered'.

/** ms by T1's server's clock, 0 when it commits: T1's stamp, and the doubt about the true time once it has waited. */
export function commitWait(eps: number, wait: number) {
  const s1 = eps;
  const [earliest, latest] = [wait - eps, wait + eps];
  /** How much of the doubt is still at or before s1: T2 could be stamped anywhere from `earliest` on. */
  return { s1, earliest, latest, overlap: Math.max(0, s1 - earliest), safe: earliest >= s1 };
}

function trueTimeFigure(t: Task) {
  const f = LOOK.frame(400, 306, 4);
  const g = svg('g');
  let eps = 4;
  let wait = 0;
  const [x0, x1, floor] = [12, 388, 262];
  const X = (v: number) => x0 + ((v + 11) / 46) * (x1 - x0);
  const [one, two, three] = [66, 138, 210];
  f.svg.append(line(x0, floor, x1, floor, TONE.ink, 1.3),
    ...[-10, 0, 10, 20, 30].flatMap((v) => [line(X(v), floor, X(v), floor + 5, TONE.ink, 1.3), LOOK.soft(X(v), floor + 18, String(v).replace('-', '−'), { anchor: 'middle' })]),
    LOOK.soft(388, floor + 35, 'ms by this server’s clock, from the commit', { anchor: 'end' }), g);
  const paint = () => {
    const r = commitWait(eps, wait);
    const doubt = (mid: number, y: number) => [
      svg('rect', { x: X(mid - eps), y: y - 11, width: X(mid + eps) - X(mid - eps), height: 22, fill: '#e2d5b4', stroke: COL.clock, 'stroke-width': 1.3 }),
      line(X(mid), y - 11, X(mid), y + 11, COL.clock, 1.3),
    ];
    const parts: SVGElement[] = [];
    // What is not certain yet: stamps T2 might get that come before T1's.
    if (!r.safe) parts.push(svg('rect', { x: X(r.earliest), y: 104, width: X(r.s1) - X(r.earliest), height: three + 11 - 104, fill: tint(COL.error, 0.16) }));
    parts.push(
      LOOK.ink(12, 20, 'T1 commits. Its true time is somewhere in this bar'),
      LOOK.soft(12, 36, 'so it is stamped with the far end, to be sure'),
      ...doubt(0, one),
      // Broken where the words stand.
      ...[[one - 16, 99], [117, 175], [193, three + 16]].map(([a, b]) => line(X(r.s1), a, X(r.s1), b, COL.write, 1.8)),
      LOOK.ink(X(r.s1) + 6, one - 7, 'T1’s stamp', { color: deep('write'), edge: '#e5edf3' }),
      LOOK.ink(12, 112, wait ? 'T1 is shown now, after the wait' : 'T1 is shown at once', { edge: '#e5edf3' }),
      ...doubt(wait, two),
      ...(wait > 0 ? [line(X(0), two + 17, X(wait), two + 17, COL.busy, 4), LOOK.soft(X(wait) + 7, two + 21, `waited ${wait} ms`, { color: deep('busy'), edge: '#e5edf3' })] : []),
      LOOK.ink(12, 188, 'T2 starts elsewhere. Its stamp may be', { edge: '#e5edf3' }),
      // Anywhere from the near end of the doubt on.
      ...(r.safe ? [] : [svg('rect', { x: X(r.earliest), y: three - 9, width: X(r.s1) - X(r.earliest), height: 18, fill: '#d9705f' })]),
      svg('path', { d: `M${X(Math.max(r.s1, r.earliest))},${three - 9}H${x1 - 9}L${x1},${three}L${x1 - 9},${three + 9}H${X(Math.max(r.s1, r.earliest))}Z`, fill: COL.answer }),
      LOOK.ink(x1 - 14, three + 4, r.safe ? 'after T1’s, for certain' : 'after T1’s', { anchor: 'end', color: '#ffffff' }),
    );
    if (!r.safe) {
      const w = X(r.s1) - X(r.earliest);
      parts.push(LOOK.ink(Math.max(x0, X(r.earliest)), three + 27, w > 20 ? 'or before it' : 'or just before it', { color: deep('error'), edge: '#e5edf3' }));
    }
    redraw(g, ...parts);
    const tidy = wait <= 2 * eps + 2;
    f.readout.textContent = r.safe
      ? tidy ? `After ${wait} ms the bars no longer overlap, so by every clock T1’s stamp is in the past. The bar had to move by its own width, twice the ± ${eps} ms.`
        : `The order has been certain since ${2 * eps} ms. Waiting longer only holds T1’s locks for nothing.`
      : `${wait ? `After ${wait} ms the` : 'The'} bars still overlap. The true time could still be before T1’s stamp, so a T2 that starts now could be stamped before T1.`;
    if (t.goal === 'ordered' && eps >= 4 && r.safe && tidy) t.done();
  };
  const w = slider('Hold T1 back', 0, 24, 0.5, wait, (v) => `${v} ms`, (v) => { wait = v; paint(); }, 'busy');
  const e = slider('Clock’s doubt', 1, 10, 0.5, eps, (v) => `± ${v} ms`, (v) => { eps = v; paint(); }, 'clock');
  f.controls.append(w.node, e.node);
  paint();
  return f.node;
}

export const FIGS = {
  'spanner-2pc': figure(['unblocked'], (ctx, t) => {
    const o: TwoPcOptions = { crash: false, paxos: false };
    const s = seqFigure(ctx, {
      h: 400, lines: 5,
      script: () => twoPcScript(o),
      onTime: (now, sc) => {
        if (t.goal === 'unblocked' && o.crash && o.paxos && now >= sc.tMax - 5) t.done();
      },
    });
    const opts = toggles(['Coordinator dies after the votes', 'Each is a Paxos group'], [false, false], (on) => {
      [o.crash, o.paxos] = on;
      s.redo();
    });
    s.f.controls.prepend(opts.node);
    return s.f.node;
  }),
  'spanner-truetime': figure(['ordered'], (_ctx, t) => trueTimeFigure(t)),
};
