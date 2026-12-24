// Lesson 7, A disk dies every day: chunks with three copies on racks of
// machines, failures and re-replication (rack-aware or not, the most
// endangered first or not); a GFS write with its lease, data pipeline and
// serial order, and the duplicate a retried record append leaves; and the
// cost of copies against erasure codes.

import { svg } from 'didactics/dom';
import { sequenceView, type Mark, type Message } from 'sysdiagram/sequence';
import { SEQUENCE } from './diagram';
import { card, deep, LOOK } from './look';
import { COL, figure, named, pick, slider, tint } from './kit';
import { timelinePlayer } from './tempo-art';

export { Cluster, DEFAULTS, type ClusterOptions } from './chunks-model';

/** Disk failures a day in a fleet of `disks` failing at `annual` a year. */
export const failuresPerDay = (disks: number, annual: number) => (disks * annual) / 365;

/** Minutes to copy a dead disk's `tb` terabytes when `sources` machines each copy `mbps` MB a second in parallel. */
export const repairMinutes = (tb: number, sources: number, mbps: number) => (tb * 1e6) / (sources * mbps) / 60;

export interface Scheme {
  name: string;
  /** Bytes stored per byte of data. */
  overhead: number;
  /** Losses it survives. */
  survives: number;
  /** Blocks read to rebuild one lost block. */
  repairReads: number;
}

/** Reed-Solomon with k data blocks and m parity blocks, or n full copies (k = 1, m = n − 1, but repair reads one). */
export function scheme(k: number, m: number, copies = false): Scheme {
  return copies
    ? { name: `${m + 1} copies`, overhead: m + 1, survives: m, repairReads: 1 }
    : { name: `Reed-Solomon ${k}+${m}`, overhead: (k + m) / k, survives: m, repairReads: k };
}

// ---- The write and the record append -----------------------------------------

export interface WriteRun {
  messages: Message[];
  marks: Mark[];
  end: number;
  /** How many times the record ends up in each replica. */
  copiesOf: Record<'a' | 'p' | 'b', number>;
}

/**
 * A record append to a chunk. The client learns the lease holder from the
 * master, pushes the data along a chain (A, then the primary, then B), then
 * asks the primary to commit. The primary picks the offset and tells the
 * secondaries. If B fails to apply it, the client is told the append failed and
 * retries, and the record lands again at a new offset.
 */
export function recordAppend(fail: boolean): WriteRun {
  const C = COL;
  const m: Message[] = [
    { from: 'client', to: 'master', send: 0, arrive: 10, label: 'whose lease?', color: C.leader },
    { from: 'master', to: 'client', send: 12, arrive: 22, label: 'P; also A, B', color: C.leader },
    { from: 'client', to: 'a', send: 24, arrive: 38, label: 'data', color: C.write },
    { from: 'a', to: 'p', send: 30, arrive: 44, label: 'data', color: C.write },
    { from: 'p', to: 'b', send: 36, arrive: 50, label: 'data', color: C.write },
    { from: 'client', to: 'p', send: 52, arrive: 62, label: 'append', color: C.request },
    { from: 'p', to: 'a', send: 66, arrive: 76, label: 'at offset 0', color: C.leader },
    { from: 'p', to: 'b', send: 66, arrive: 76, color: C.leader },
    { from: 'a', to: 'p', send: 78, arrive: 88, label: 'ok', at: 0.68, color: C.answer },
  ];
  const marks: Mark[] = [
    { lane: 'p', at: 4, text: 'holds lease', color: C.clock },
    { lane: 'p', at: 64, text: '@0', color: C.data },
    { lane: 'a', at: 77, text: '@0', side: 'left', color: C.data },
  ];
  if (!fail) {
    m.push(
      { from: 'b', to: 'p', send: 78, arrive: 88, label: 'ok', at: 0.68, color: C.answer },
      { from: 'p', to: 'client', send: 90, arrive: 100, label: 'done, offset 0', color: C.answer },
    );
    marks.push({ lane: 'b', at: 77, text: '@0', color: C.data });
    return { messages: m, marks, end: 100, copiesOf: { a: 1, p: 1, b: 1 } };
  }
  m.push(
    { from: 'b', to: 'p', send: 78, arrive: 88, label: 'failed', at: 0.68, color: C.error },
    { from: 'p', to: 'client', send: 90, arrive: 100, label: 'append failed', color: C.error },
    { from: 'client', to: 'a', send: 104, arrive: 118, label: 'data', color: C.write },
    { from: 'a', to: 'p', send: 110, arrive: 124, label: 'data', color: C.write },
    { from: 'p', to: 'b', send: 116, arrive: 130, label: 'data', color: C.write },
    { from: 'client', to: 'p', send: 132, arrive: 142, label: 'append again', color: C.request },
    { from: 'p', to: 'a', send: 146, arrive: 156, label: 'at offset 1', color: C.leader },
    { from: 'p', to: 'b', send: 146, arrive: 156, color: C.leader },
    { from: 'a', to: 'p', send: 158, arrive: 168, label: 'ok', at: 0.68, color: C.answer },
    { from: 'b', to: 'p', send: 158, arrive: 168, label: 'ok', at: 0.68, color: C.answer },
    { from: 'p', to: 'client', send: 170, arrive: 180, label: 'done, offset 1', color: C.answer },
  );
  marks.push(
    { lane: 'b', at: 77, text: 'gap', color: C.error },
    { lane: 'p', at: 144, text: '@1, twice', color: C.data },
    { lane: 'a', at: 157, text: '@1, twice', side: 'left', color: C.data },
    { lane: 'b', at: 157, text: '@1', color: C.data },
  );
  return { messages: m, marks, end: 180, copiesOf: { a: 2, p: 2, b: 1 } };
}

// ---- The figures ---------------------------------------------------------------

export const FIGS = {
  'chunks-seq': figure(['retry'], (ctx, t) => {
    const f = LOOK.frame(400, 396, 3);
    const lanes = [
      { id: 'client', label: 'Client' },
      { id: 'master', label: 'Master' },
      { id: 'a', label: 'Copy A' },
      { id: 'p', label: 'Primary' },
      { id: 'b', label: 'Copy B' },
    ];
    const T = 190;
    const view = sequenceView(f.svg, { x: 0, y: 6, w: 400, h: 386, lanes, tMax: T, colors: SEQUENCE, head: 40 });
    let fail = false;
    let run = recordAppend(fail);
    let now = T;
    const paint = () => {
      view.draw(run.messages, run.marks, now);
      f.readout.textContent = now < 24
        ? 'The client asks the master which replica holds the lease for this chunk. The master answers once; the client remembers.'
        : now < 52
          ? 'The data flows along a chain of chunkservers, each passing it on as it arrives, so every link is used once.'
          : now < 90
            ? 'The primary, holder of the lease, picks where in the chunk the record goes and tells both secondaries to apply it there.'
            : !fail
              ? 'All three applied the record at the same offset. The client is told where it is.'
              : now < run.end
                ? 'B failed to apply it, so the client is told the append failed, and it tries again with the same record.'
                : 'The retry succeeds at offset 1. A and the primary hold the record twice; B has a gap and one copy. Readers must skip both.';
      if (fail && now >= run.end && t.goal === 'retry') t.done();
    };
    const ts = slider('Time', 0, T, 0.1, T, (v) => `${Math.round(v)} ms`, (v) => { now = v; paint(); }, 'clock');
    const play = timelinePlayer(ts, ctx, () => ({ ...run, lanes, tMax: T, w: 400, h: 342 }));
    const m = named(pick(['All apply it', 'B fails to apply it'], 0, (i) => {
      fail = i === 1;
      run = recordAppend(fail);
      ts.set(0);
      play.play();
    }), 'This time:');
    f.controls.append(play.row, m.node);
    paint();
    return f.node;
  }),

  'chunks-cost': () => {
    const s = LOOK.still(400, 288);
    const rows = [scheme(1, 2, true), scheme(6, 3), scheme(10, 4)];
    const cols = [
      { x: 16, title: ['Bytes stored', 'per byte'], key: 'overhead' as const, max: 3, color: 'cost' as const, fmt: (v: number) => `${Number(v.toFixed(2))}×` },
      { x: 144, title: ['Losses', 'survived'], key: 'survives' as const, max: 4, color: 'ink' as const, fmt: (v: number) => `${v}` },
      { x: 272, title: ['Blocks read', 'to rebuild one'], key: 'repairReads' as const, max: 10, color: 'busy' as const, fmt: (v: number) => `${v}` },
    ];
    const p: SVGElement[] = cols.flatMap((c) => c.title.map((t, i) => LOOK.ink(c.x, 20 + i * 15, t, { color: deep(c.color) })));
    rows.forEach((r, i) => {
      const y = 48 + i * 58;
      p.push(card(8, y, 384, 50), LOOK.ink(16, y + 17, r.name, { as: 'title' }));
      // What it is made of: a square for each block of data, a darker one for each spare.
      const [k, m] = i ? [r.repairReads, r.survives] : [1, r.survives];
      for (let b = 0; b < k + m; b++) p.push(svg('rect', { x: 388 - (k + m) * 13 + b * 13, y: y + 7, width: 10, height: 10, fill: b < k ? COL.data : tint(COL.data, 0.25), stroke: COL.data, 'stroke-width': 1.3 }));
      for (const c of cols) {
        const w = (r[c.key] / c.max) * 78;
        p.push(svg('rect', { x: c.x, y: y + 27, width: w, height: 14, fill: COL[c.color] }), LOOK.ink(c.x + w + 5, y + 39, c.fmt(r[c.key]), { color: deep(c.color) }));
      }
    });
    p.push(
      svg('rect', { x: 16, y: 230, width: 10, height: 10, fill: COL.data }), LOOK.soft(31, 239, 'data'),
      svg('rect', { x: 72, y: 230, width: 10, height: 10, fill: tint(COL.data, 0.25), stroke: COL.data, 'stroke-width': 1.3 }), LOOK.soft(87, 239, 'spare: another copy, or parity'),
      LOOK.soft(16, 260, '6+3: any six of the nine blocks rebuild the rest.'),
      LOOK.soft(16, 277, 'Copies cost space; codes cost reads when a block is lost.'));
    s.svg.append(...p);
    return { node: s.node };
  },
};
