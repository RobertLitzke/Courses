// Lesson 20, spanner: two-phase commit, blocking when the coordinator dies,
// and the same over Paxos groups; and TrueTime's commit wait.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import type { Lane, Mark, Message } from 'sysdiagram/sequence';
import { msg, seqFigure, type Script } from './sequence-art';
import { COL, figure, guessFirst, pick, slider, tint, toggles, type Task } from './kit';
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
// TrueTime. Server 1's clock runs fast and server 2's slow, each by 0.9 ε.
// T1 commits on server 1 at true time 10 ms; a client sees it and 2 ms later
// starts T2 on server 2. Is T2's timestamp after T1's?

export type StampRule = 'clock' | 'tt' | 'wait';

export interface TrueTimeRun {
  /** T1's timestamp, and the true time it becomes visible. */
  s1: number;
  shown1: number;
  /** T2's start (true time) and timestamp. */
  start2: number;
  s2: number;
  /** T2's timestamp is after T1's. */
  ordered: boolean;
  /** How long T1 waited before it was shown. */
  wait: number;
}

export const T1_AT = 10;
export const GAP = 2;

export function trueTime(eps: number, rule: StampRule): TrueTimeRun {
  const skew1 = 0.9 * eps;
  const skew2 = -0.9 * eps;
  const clock1 = (t: number) => t + skew1;
  const clock2 = (t: number) => t + skew2;
  let s1: number;
  let shown1: number;
  if (rule === 'clock') {
    s1 = clock1(T1_AT);
    shown1 = T1_AT;
  } else {
    s1 = clock1(T1_AT) + eps; // TT.now().latest
    // Commit wait: until TT.now().earliest > s1, i.e. clock1(t) - eps > s1.
    shown1 = rule === 'wait' ? s1 + eps - skew1 : T1_AT;
  }
  const start2 = shown1 + GAP;
  const s2 = rule === 'clock' ? clock2(start2) : clock2(start2) + eps;
  return { s1, shown1, start2, s2, ordered: s2 > s1, wait: shown1 - T1_AT };
}

function trueTimeFigure(t: Task) {
  const f = LOOK.frame(400, 316, 4);
  const g = svg('g');
  let eps = 4;
  let rule: StampRule = 'clock';
  let open = () => false;
  const [x0, x1, floor] = [16, 380, 276];
  const X = (v: number) => x0 + (v / 50) * (x1 - x0);
  /** The two servers' lines, and the line their timestamps are put on. */
  const [one, two, stamps] = [62, 142, 234];
  f.svg.append(
    ...[one, two, stamps].map((y) => line(x0, y, x1, y, tint(TONE.ink, 0.3), 1.3)),
    LOOK.ink(388, 22, 'Server 1, clock fast', { anchor: 'end' }), LOOK.ink(388, 116, 'Server 2, clock slow', { anchor: 'end' }), LOOK.ink(12, 197, 'Timestamps'),
    line(x0, floor, x1, floor, TONE.ink, 1.3), ...[0, 10, 20, 30, 40, 50].flatMap((v) => [line(X(v), floor, X(v), floor + 5, TONE.ink, 1.3), LOOK.soft(X(v), floor + 18, String(v), { anchor: 'middle' })]),
    LOOK.soft(x1 + 8, floor + 34, 'true time, ms', { anchor: 'end' }), g);
  const dot = (v: number, y: number, color: string) => svg('circle', { cx: X(v), cy: y, r: 5, fill: color, stroke: '#ffffff', 'stroke-width': 1.4 });
  const paint = () => {
    const r = trueTime(eps, rule);
    const parts: SVGElement[] = [];
    const span = (to: number, y: number) => svg('rect', { x: X(to - 2 * eps), y: y - 9, width: X(to) - X(to - 2 * eps), height: 18, fill: tint(COL.clock, 0.24), stroke: COL.clock, 'stroke-width': 1 });
    if (rule !== 'clock') parts.push(span(r.s1, one), LOOK.soft(X(r.s1 - 2 * eps), one - 16, 'where the true time may be', { color: deep('clock') }), span(r.s2, two));
    if (r.wait > 0) parts.push(line(X(T1_AT), one, X(r.shown1), one, COL.busy, 5), LOOK.ink(X(r.shown1) + 9, one + 23, `commit wait ${r.wait.toFixed(1)} ms`, { color: deep('busy'), edge: '#e5edf3' }));
    // The client hears of T1 and starts T2 on the other server.
    parts.push(svg('path', { d: `M${X(r.shown1)},${one}L${X(r.start2)},${two}`, stroke: COL.request, 'stroke-width': 1.6, 'stroke-dasharray': '5 3' }));
    parts.push(dot(T1_AT, one, COL.write), LOOK.ink(X(T1_AT) - 4, one + 23, 'T1 commits', { anchor: 'end', color: deep('write') }),
      ...(r.wait > 0 ? [dot(r.shown1, one, COL.answer), LOOK.ink(X(r.shown1) + 9, one + 5, 'shown', { color: deep('answer'), edge: '#e5edf3' })] : []));
    const flip = X(r.start2) > 205;
    parts.push(dot(r.start2, two, COL.write), LOOK.ink(X(r.start2) + (flip ? 4 : 0), two + 25, 'T2 starts, after T1 is shown', { anchor: flip ? 'end' : 'start', color: deep('write'), edge: '#e5edf3' }));
    const stamp = (v: number, name: string, up: boolean) => [
      svg('path', { d: up ? `M${X(v)},${stamps - 1}l-5,-9h10z` : `M${X(v)},${stamps + 1}l-5,9h10z`, fill: COL.clock }),
      LOOK.ink(X(v), up ? stamps - 14 : stamps + 24, `${name} = ${v.toFixed(1)}`, { anchor: 'middle', color: deep('clock') }),
    ];
    if (open()) parts.push(...stamp(r.s1, 's1', true), ...stamp(r.s2, 's2', false),
      LOOK.ink(388, 197, r.ordered ? 's1 < s2: the order is right' : 's2 < s1: T2 is stamped before T1', { anchor: 'end', color: deep(r.ordered ? 'answer' : 'error') }));
    else parts.push(LOOK.soft(388, 197, 'Lock in a guess to see them.', { anchor: 'end' }));
    redraw(g, ...parts);
    if (!open()) return;
    const how = rule === 'clock' ? 'Each server stamps with its own clock' : rule === 'tt' ? 'T1 is stamped with TrueTime\'s latest, and shown at once' : `T1 is stamped with TrueTime's latest and held back until the stamp has surely passed: ${r.wait.toFixed(1)} ms, about 2ε`;
    f.readout.textContent = `ε = ${eps} ms. ${how}. ${r.ordered ? 'T2, which started after T1 was visible, gets the later timestamp.' : 'T2 started after T1 was visible, yet gets the earlier timestamp, so a read at T2\'s time would not see T1.'}`;
    if (t.goal === 'ordered' && rule === 'wait' && eps >= 4) t.done();
  };
  const e = slider('Bound ε', 0.5, 10, 0.5, eps, (v) => `± ${v} ms`, (v) => {
    eps = v;
    paint();
  }, 'clock');
  const m = pick(['Local clocks', 'TrueTime, no wait', 'TrueTime with commit wait'], 0, (i) => {
    rule = (['clock', 'tt', 'wait'] as const)[i];
    paint();
  });
  f.controls.append(m.node, e.node);
  paint();
  open = guessFirst(t, f, {
    ask: 'TrueTime says the true time is within ± 4 ms of the clock. How long must a commit wait before its result may be shown, so that every later transaction anywhere gets a later timestamp?',
    options: ['No time at all', 'About 4 ms', 'About 8 ms'],
    answer: 2,
    sliders: [e],
    hidden: [m.node],
    after: () => paint(),
  });
  return f.node;
}

export const FIGS = {
  'spanner-2pc': figure(['unblocked'], (ctx, t) => {
    const o: TwoPcOptions = { crash: false, paxos: false };
    const s = seqFigure(ctx, {
      h: 400, lines: 5, seconds: 10,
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
