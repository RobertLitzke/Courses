// Lesson 4, When the database can't keep up: a primary and its read
// replicas, which every write must reach; reading your own write from a
// replica that is behind; and users split across clusters with a directory.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { moved, modulo } from 'sysdiagram/ring';
import { sequenceView, type Mark, type Message } from 'sysdiagram/sequence';
import { liveDiagram, SEQUENCE, type PartSpec, type System } from './diagram';
import { LIT, LOOK } from './look';
import { COL, figure, named, pick, slider } from './kit';
import { waits } from './sequence-art';
import { timelinePlayer } from './tempo-art';

/**
 * Load on each read replica when `q` queries a second, a share `w` of them
 * writes, are served by a primary and `n` replicas that each manage `cap`
 * queries a second. Reads go to the replicas; every replica applies every write.
 */
export function replicaLoad(q: number, w: number, n: number, cap: number) {
  const writes = q * w;
  const reads = (q * (1 - w)) / n;
  return { writes, reads, perReplica: writes + reads, util: (writes + reads) / cap };
}

/** The most queries a second a primary and `n` replicas can serve at write share `w`: cap / (w + (1 − w) / n). */
export const maxQueries = (w: number, n: number, cap: number) => cap / (w + (1 - w) / n);

/** The share of users who move when going from `a` clusters to `b` with `user mod n`. */
export const modMoves = (a: number, b: number, users = 10_000) => moved(users, modulo(Array.from({ length: a }, (_, i) => `c${i}`)), modulo(Array.from({ length: b }, (_, i) => `c${i}`)));

const Q = 10_000;
const CAP = 3_000;
/** The live diagrams run at a two-hundredth of the real rates. */
const SCALE = 200;
const MOST = 6;

export const FIGS = {
  'replicas-flow': figure(['lag'], (ctx, t) => {
    let w = 0.05;
    let n = 5;
    const lag = new Map<string, number>();
    // The task has two steps: watch the replicas fall behind, then add a replica while they are behind.
    // A replica over capacity falls behind slowly (at 117% busy, about 0.03 s of lag a second on screen),
    // so being over capacity for a few seconds counts as behind, as does a long measured lag.
    let over = -1;
    let behind = false;
    let added = false;
    const ids = Array.from({ length: MOST }, (_, i) => `r${i}`);
    const parts: PartSpec[] = [
      { id: 'writes', kind: 'client', label: 'Writes', x: 34, y: 44, rps: (Q * w) / SCALE, timeoutMs: 4000, keys: 1 },
      { id: 'reads', kind: 'client', label: 'Reads', x: 34, y: 256, rps: (Q * (1 - w)) / SCALE, timeoutMs: 4000 },
      { id: 'primary', kind: 'master', label: 'Primary', x: 142, y: 44, serviceMs: (1000 * SCALE) / CAP, policy: { type: 'fanout', need: 0 } },
      { id: 'lb', kind: 'lb', label: 'Balancer', x: 142, y: 256, servers: 8, health: true, policy: { type: 'spread', mode: 'least' } },
      // All six stand from the start, so one can open beside the rest while they are behind.
      ...ids.map((id, i): PartSpec => ({ id, kind: 'replica', label: `Replica ${i + 1}`, x: 290, y: 44 + i * 53, w: 40, serviceMs: (1000 * SCALE) / CAP, down: i >= n })),
    ];
    const TRIP = [90, 100] as const;
    const links = [
      { from: 'writes', to: 'primary', ms: TRIP[0] },
      { from: 'reads', to: 'lb', ms: TRIP[0] },
      ...ids.map((id) => ({ from: 'primary', to: id, ms: TRIP[1], turn: 188 })),
      ...ids.map((id) => ({ from: 'lb', to: id, ms: TRIP[1], turn: 210 })),
    ];
    // How far behind each replica is: the age of the last write it applied, less its trip there.
    const attach = (sys: System) => {
      sys.hooks.serve = (p, call, now) => {
        if (p.kind === 'replica' && call.root.at === 'writes') lag.set(p.id, Math.max(0, now - call.root.born - sys.link('writes', 'primary')!.ms - sys.link('primary', p.id)!.ms - (1000 * SCALE) / CAP));
      };
    };
    // The drawing's clock runs two hundred times slow, so a short wait in line looks like a long lag: only past capacity does a small one count.
    const enough = () => (replicaLoad(Q, w, n, CAP).util >= 1 ? 300 : 900);
    const d = liveDiagram(ctx, { parts, links, seed: 6 }, {
      w: 400, h: 340, lines: 4, warm: 900, tap: 'parts', fixed: ['lb', ...ids],
      absent: (p) => p.kind === 'replica' && Number(p.id[1]) >= n,
      names: (p) => (p.kind === 'replica' ? 'right' : 'below'),
      sub: (p) => (p.kind !== 'replica' ? undefined : (lag.get(p.id) ?? 0) > enough() ? { text: `lag ${((lag.get(p.id) ?? 0) / 1000).toFixed(1)} s`, color: LIT.busy } : 'keeping up'),
      mark: (m) => (m.what === 'request' && (m.from === 'writes' || m.from === 'primary') ? LIT.write : undefined),
      onBuild: attach,
      onFrame: (sys) => {
        const l = replicaLoad(Q, w, n, CAP);
        const worst = Math.max(0, ...lag.values());
        const down = !sys.part('primary').up;
        d.f.readout.textContent = (down
          ? `Primary down: every write fails. Promote a replica, and any write it had not applied (up to ${(worst / 1000).toFixed(1)} s of them) is lost. `
          : `Each replica applies all ${Math.round(l.writes).toLocaleString('en-US')} writes a second and serves ${Math.round(l.reads).toLocaleString('en-US')} reads: ${Math.round(l.util * 100)}% of the 3,000 it can do. `)
          + (l.util >= 1 ? `It cannot keep up: lag ${(worst / 1000).toFixed(1)} s and growing.` : worst > enough() ? `Catching up: lag ${(worst / 1000).toFixed(1)} s.` : 'The replicas keep up.');
        if (l.util < 1) over = -1;
        else if (over < 0) over = sys.now;
        if (!down && (worst > 1500 || (over >= 0 && sys.now - over > 600))) behind = true;
        if (behind && (added || n === 6) && t.goal === 'lag') t.done();
      },
    });
    const ws = slider('Writes', 0, 40, 1, w * 100, (v) => `${v}% (${(Q * v / 100).toLocaleString('en-US')} of 10,000 a second)`, (v) => {
      w = v / 100;
      d.sys.setRate('writes', (Q * w) / SCALE);
      d.sys.setRate('reads', (Q * (1 - w)) / SCALE);
    }, 'write');
    const rs = slider('Read replicas', 1, 6, 1, n, (v) => `${v}`, (v) => {
      if (behind && v > n) added = true;
      n = v;
      over = -1;
      ids.forEach((id, i) => {
        if (d.sys.part(id).up === i < n) return;
        d.sys.setUp(id, i < n);
        lag.delete(id);
      });
    }, 'ink');
    d.f.controls.append(ws.node, rs.node);
    return d.f.node;
  }),

  'replicas-seq': figure(['fixed'], (ctx, t) => {
    const f = LOOK.frame(400, 352, 3);
    const lanes = [
      { id: 'you', label: 'You' },
      { id: 'web', label: 'Web server' },
      { id: 'primary', label: 'Primary' },
      { id: 'replica', label: 'Replica' },
    ];
    const T = 440;
    const wait = svg('g');
    const view = sequenceView(f.svg, { x: 0, y: 6, w: 400, h: 342, lanes, tMax: T, colors: SEQUENCE });
    view.node.insertBefore(wait, view.node.lastChild);
    let lagMs = 250;
    let fix = 0;
    let now = T;
    let run = readAfterWrite(lagMs, fix);
    const paint = () => {
      view.draw(run.messages, run.marks, now);
      // The change standing in line at the replica: the lag, in the color of waiting.
      redraw(wait, ...waits(view, 'replica', run.got, run.applied, now, 'change waits', 'left'));
      if (now < 70) f.readout.textContent = 'You post a comment. The web server writes it to the primary, which commits it and says so.';
      else if (now < 150) f.readout.textContent = `"Saved." The primary sends the change on to the replica, which will apply it ${lagMs} ms after the commit.`;
      else if (now < run.end) f.readout.textContent = fix === 0 ? 'You reload the page. The web server reads from a replica, as it does for every read.' : fix === 1 ? 'You reload. You wrote less than 10 s ago, so the web server reads from the primary.' : 'You reload. The web server asks the replica to answer only once it has applied your write.';
      else f.readout.textContent = run.stale
        ? `The replica had not applied your comment yet, so the page comes back without it. Your write is safe on the primary; you just can't see it.`
        : fix === 0 ? 'The replica had caught up in time, so the page shows your comment. Make the lag longer.' : `The page shows your comment, ${fix === 2 && run.waited > 0 ? `${run.waited} ms later than an unchecked read would have` : 'at the cost of one more read on the primary'}.`;
      if (now >= run.end && fix > 0 && lagMs > 140 && t.goal === 'fixed') t.done();
    };
    const recompute = () => {
      run = readAfterWrite(lagMs, fix);
      paint();
    };
    const ts = slider('Time', 0, T, 0.25, T, (v) => `${Math.round(v)} ms`, (v) => { now = v; paint(); }, 'clock');
    const play = timelinePlayer(ts, ctx, () => ({ ...run, lanes, tMax: T, w: 400, h: 308 }));
    const ls = slider('Replica lag', 0, 350, 10, lagMs, (v) => `${v} ms`, (v) => { lagMs = v; recompute(); }, 'clock');
    const fx = named(pick(['No fix', 'Primary for 10 s', 'Wait for my write'], 0, (i) => { fix = i; recompute(); }), 'Reads:');
    f.controls.append(play.row, ls.node, fx.node);
    paint();
    return f.node;
  }),

  'replicas-shards': figure(['fit'], (ctx, t) => {
    let k = 1;
    const RATE = 8_000;
    const spec = () => {
      const parts: PartSpec[] = [
        { id: 'users', kind: 'client', label: 'Users', x: 116, y: 48, rps: RATE / SCALE, keys: 1000, timeoutMs: 4000 },
        { id: 'web', kind: 'server', label: 'Web', x: 116, y: 148, servers: 4, serviceMs: 10 },
        { id: 'dir', kind: 'service', label: 'Directory', x: 116, y: 248, servers: 4, serviceMs: 10, policy: { type: 'hash' } },
        ...Array.from({ length: k }, (_, i): PartSpec => ({ id: `c${i}`, kind: 'db', label: `Cluster ${i + 1}`, x: 288, y: 248 - i * 50, w: 40, serviceMs: (1000 * SCALE) / CAP })),
      ];
      const links = [
        { from: 'users', to: 'web', ms: 60 },
        { from: 'web', to: 'dir', ms: 60 },
        ...Array.from({ length: k }, (_, i) => ({ from: 'dir', to: `c${i}`, ms: 90 })),
      ];
      return { parts, links, seed: 7 };
    };
    const d = liveDiagram(ctx, spec(), {
      w: 400, h: 290, lines: 5, warm: 1200,
      names: (p) => (p.kind === 'db' ? 'right' : 'left'),
      sub: (p) => (p.kind === 'db' ? { text: `${Math.round((RATE / k / CAP) * 100)}% busy`, color: RATE / k / CAP > 0.8 ? LIT.busy : LOOK.color.pale } : p.id === 'dir' ? 'by user' : undefined),
      mark: (m) => (m.what === 'request' ? LIT.write : undefined),
      onFrame: () => {
        const util = RATE / k / CAP;
        const move = k > 1 ? ` Going from ${k - 1} to ${k} clusters by user number mod ${k} moved ${Math.round(modMoves(k - 1, k) * 100)}% of users; a directory moves only the ones you pick.` : '';
        d.f.readout.textContent = `${RATE.toLocaleString('en-US')} writes a second split by user over ${k} cluster${k > 1 ? 's' : ''}: each takes ${Math.round(RATE / k).toLocaleString('en-US')}, ${Math.round(util * 100)}% of the 3,000 it can do.${move}`;
        if (util <= 0.8 && t.goal === 'fit') t.done();
      },
    });
    const ks = slider('Clusters', 1, 5, 1, k, (v) => `${v}`, (v) => { k = v; d.rebuild(spec()); }, 'ink');
    d.f.controls.append(ks.node);
    return d.f.node;
  }),
};

export interface ReadAfterWrite {
  messages: Message[];
  marks: Mark[];
  /** The page came back without the reader's own comment. */
  stale: boolean;
  /** When the page is back, ms. */
  end: number;
  /** How long the read waited at the replica for the write to arrive, ms. */
  waited: number;
  /** When the change arrives at the replica, and when the replica has applied it, ms. */
  got: number;
  applied: number;
}

/**
 * Post a comment, then reload 150 ms later. The write commits on the primary
 * at 38 ms and is applied by the replica `lagMs` after that. `fix` 0 reads the
 * replica as usual; 1 reads the primary for a while after a write; 2 asks the
 * replica to wait until it has applied the write's position in the log.
 */
export function readAfterWrite(lagMs: number, fix: number): ReadAfterWrite {
  const commit = 38;
  const applied = commit + lagMs;
  // The change crosses as fast as anything else; the lag is the time it then waits its turn at the replica.
  const got = Math.min(applied, commit + 12);
  const messages: Message[] = [
    { from: 'you', to: 'web', send: 0, arrive: 20, label: 'post', color: COL.write },
    { from: 'web', to: 'primary', send: 20, arrive: 30, label: 'INSERT', color: COL.write },
    { from: 'primary', to: 'web', send: 40, arrive: 50, label: 'ok', color: COL.answer },
    { from: 'web', to: 'you', send: 50, arrive: 70, label: 'saved', color: COL.answer },
    { from: 'primary', to: 'replica', send: commit, arrive: got, color: COL.write },
    { from: 'you', to: 'web', send: 150, arrive: 170, label: 'reload', color: COL.request },
  ];
  const marks: Mark[] = [
    { lane: 'primary', at: commit, text: 'committed', color: COL.write, drop: -8 },
    { lane: 'replica', at: applied, text: 'applied', color: COL.write },
  ];
  const target = fix === 1 ? 'primary' : 'replica';
  const asked = 180;
  const answered = fix === 2 ? Math.max(asked, applied) + 12 : asked + 12;
  const stale = fix === 0 && applied > asked;
  messages.push(
    { from: 'web', to: target, send: 170, arrive: asked, label: fix === 2 ? 'SELECT after my write' : 'SELECT', color: COL.request },
    { from: target, to: 'web', send: answered, arrive: answered + 10, label: stale ? 'no comment' : 'with comment', at: fix === 1 ? 0.5 : 0.68, color: stale ? COL.error : COL.answer },
    { from: 'web', to: 'you', send: answered + 10, arrive: answered + 30, label: stale ? 'where is it?' : 'page', color: stale ? COL.error : COL.answer },
  );
  return { messages, marks, stale, end: answered + 30, waited: answered - asked - 12, got, applied };
}
