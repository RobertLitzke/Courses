// Lesson 8, Rebuilding the index on machines that fail: a MapReduce job
// played as a time lapse on twenty workers (a slow machine, a killed worker,
// backup tasks), the inverted index built by map, shuffle and reduce, and
// the paper's terabyte sort as a JSON scale chart.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { card, deep, LOOK, TONE } from './look';
import { COL, figure, named, player, slider, tint, toggles } from './kit';

export interface JobSetup {
  workers?: number;
  maps?: number;
  reduces?: number;
  /** Seconds one map task takes on a healthy machine. */
  mapS?: number;
  /** Seconds one reduce task takes (fetching its share and writing it out). */
  reduceS?: number;
  /** One machine runs `slowFactor` times slower (a disk failing slowly). */
  slow?: boolean;
  slowFactor?: number;
  /** A worker dies at this time, s; null for none. */
  killAt?: number | null;
  /** Near the end of each phase, idle workers run spare copies of tasks still running. */
  backups?: boolean;
}

export type Fate = 'done' | 'killed' | 'lost' | 'cancelled';

/** One copy of one task on one worker. */
export interface TaskRun {
  worker: number;
  kind: 'map' | 'reduce';
  task: number;
  start: number;
  end: number;
  fate: Fate;
  /** A spare copy started near the end of a phase. */
  backup: boolean;
}

export interface Job {
  runs: TaskRun[];
  /** When the last reduce task finished, s. */
  finish: number;
  /** When the last map task finished, s. */
  mapsDone: number;
  /** Worker seconds spent on every copy, and on the copies that were stopped because the other copy won. */
  spent: number;
  wasted: number;
}

/** The slow machine, and the one that dies (row numbers from 0). */
export const SLOW_WORKER = 12;
export const KILLED_WORKER = 6;

/**
 * A MapReduce job on a few workers, event by event: an idle worker takes the
 * next map task; reduce tasks start once every map is done (each needs a
 * piece of every map's output); with backups, a worker with nothing left to
 * take starts a second copy of a task still running, and whichever copy ends
 * first counts. A killed worker's running task and its finished map tasks
 * (their output was on its own disk) go back on the list.
 */
export function runJob(o: JobSetup = {}): Job {
  const W = o.workers ?? 20;
  const M = o.maps ?? 200;
  const R = o.reduces ?? 100;
  const mapS = o.mapS ?? 3;
  const reduceS = o.reduceS ?? 3;
  const slowF = o.slow ? o.slowFactor ?? 20 : 1;
  const killAt = o.killAt ?? null;
  const backups = o.backups ?? false;
  const speed = (w: number) => (w === SLOW_WORKER ? slowF : 1);

  const mapState: ('pending' | 'running' | 'done')[] = Array(M).fill('pending');
  const redState: ('pending' | 'running' | 'done')[] = Array(R).fill('pending');
  const alive = Array(W).fill(true);
  const runs: TaskRun[] = [];
  const running: TaskRun[] = [];
  let t = 0;
  let killed = false;
  let mapsDone = NaN;

  const busy = (w: number) => running.some((r) => r.worker === w);
  const start = (w: number, kind: 'map' | 'reduce', task: number, backup: boolean) => {
    const r: TaskRun = { worker: w, kind, task, start: t, end: t + (kind === 'map' ? mapS : reduceS) * speed(w), fate: 'done', backup };
    runs.push(r);
    running.push(r);
    (kind === 'map' ? mapState : redState)[task] = 'running';
  };
  const assign = () => {
    for (let w = 0; w < W; w++) {
      if (!alive[w] || busy(w)) continue;
      const m = mapState.indexOf('pending');
      if (m >= 0) {
        start(w, 'map', m, false);
        continue;
      }
      const allMaps = mapState.every((s) => s === 'done');
      if (allMaps) {
        const r = redState.indexOf('pending');
        if (r >= 0) {
          start(w, 'reduce', r, false);
          continue;
        }
      }
      if (!backups) continue;
      // Nothing left to take in this phase: copy a task that is running on one worker only.
      const kind = allMaps ? 'reduce' : 'map';
      const lone = running
        .filter((r) => r.kind === kind && r.worker !== w && running.filter((q) => q.kind === kind && q.task === r.task).length === 1)
        .sort((a, b) => a.start - b.start)[0];
      if (lone) start(w, kind, lone.task, true);
    }
  };

  for (let guard = 0; guard < 10000; guard++) {
    assign();
    if (redState.every((s) => s === 'done')) break;
    const nextEnd = Math.min(...running.map((r) => r.end));
    const killNow = killAt !== null && !killed && killAt <= nextEnd;
    if (!Number.isFinite(nextEnd) && !killNow) break;
    if (killNow) {
      t = killAt!;
      killed = true;
      alive[KILLED_WORKER] = false;
      for (const r of running.filter((q) => q.worker === KILLED_WORKER)) {
        r.end = t;
        r.fate = 'killed';
        running.splice(running.indexOf(r), 1);
        const st = r.kind === 'map' ? mapState : redState;
        if (!running.some((q) => q.kind === r.kind && q.task === r.task)) st[r.task] = 'pending';
      }
      // Finished map output lived on the dead machine's disk: do it again, unless no reduce needs it any more.
      if (!redState.every((s) => s === 'done')) {
        for (const r of runs) {
          if (r.worker === KILLED_WORKER && r.kind === 'map' && r.fate === 'done' && r.end <= t) {
            r.fate = 'lost';
            if (!runs.some((q) => q !== r && q.kind === 'map' && q.task === r.task && q.fate === 'done' && q.worker !== KILLED_WORKER)) mapState[r.task] = 'pending';
          }
        }
      }
      continue;
    }
    t = nextEnd;
    for (const r of running.filter((q) => q.end <= t)) {
      if (!running.includes(r)) continue; // stopped already, as the other copy of a task that just finished
      running.splice(running.indexOf(r), 1);
      const st = r.kind === 'map' ? mapState : redState;
      if (st[r.task] === 'done') {
        r.fate = 'cancelled';
        continue;
      }
      st[r.task] = 'done';
      r.fate = 'done';
      // The other copy is stopped.
      for (const q of running.filter((q) => q.kind === r.kind && q.task === r.task)) {
        q.end = t;
        q.fate = 'cancelled';
        running.splice(running.indexOf(q), 1);
      }
    }
    if (Number.isNaN(mapsDone) && mapState.every((s) => s === 'done')) mapsDone = t;
  }
  const spent = runs.reduce((s, r) => s + (r.end - r.start), 0);
  const wasted = runs.filter((r) => r.fate === 'cancelled').reduce((s, r) => s + (r.end - r.start), 0);
  return { runs, finish: t, mapsDone, spent, wasted };
}

const AXIS_MAX = 125;
const healthy = runJob().finish;

export const FIGS = {
  'mapreduce-job': figure(['backup'], (ctx, t) => {
    const f = LOOK.frame(400, 330, 4);
    const g = svg('g');
    f.svg.append(g);
    let now = 0;
    let set = { slow: true, kill: false, backups: false };
    let job = runJob({ slow: set.slow, killAt: set.kill ? 25 : null, backups: set.backups });
    const [x0, x1, top, rowH] = [72, 388, 34, 11.4];
    const X = (s: number) => x0 + (Math.min(s, AXIS_MAX) / AXIS_MAX) * (x1 - x0);
    const floor = top + 20 * rowH;

    /** A task's bar, kept once the task has ended. */
    const kept = new Map<object, SVGElement[]>();
    const paint = () => {
      const parts: SVGElement[] = [svg('rect', { x: x0, y: top, width: x1 - x0, height: 20 * rowH, fill: '#ffffff', opacity: 0.45 })];
      for (let s = 20; s <= AXIS_MAX; s += 20) parts.push(line(X(s), top, X(s), floor, TONE.ink, 0.8, { opacity: 0.16 }));
      for (let w = 0; w < 20; w++) {
        const y = top + w * rowH;
        const odd = w === SLOW_WORKER && set.slow ? 'slow disk' : w === KILLED_WORKER && set.kill ? 'dies' : '';
        // Every fifth row is numbered; the ones in trouble are named.
        const near = (r: number, on: boolean) => on && Math.abs(r - w) < 2;
        if (odd) parts.push(svg('rect', { x: x0, y, width: x1 - x0, height: rowH, fill: tint(COL.error, 0.1) }), LOOK.ink(x0 - 6, y + 10, odd, { anchor: 'end', color: deep('error') }));
        else if ((w === 0 || w % 5 === 4) && !near(SLOW_WORKER, set.slow) && !near(KILLED_WORKER, set.kill)) parts.push(LOOK.soft(x0 - 6, y + 10, `${w ? '' : 'worker '}${w + 1}`, { anchor: 'end' }));
      }
      for (const r of job.runs) {
        if (r.start >= now) continue;
        const y = top + r.worker * rowH + 1.4;
        const end = Math.min(r.end, now);
        const finished = r.end <= now;
        if (!finished) kept.delete(r);
        const bar = kept.get(r);
        if (bar) {
          parts.push(...bar);
          continue;
        }
        const col = r.kind === 'map' ? COL.request : COL.write;
        const bad = finished && (r.fate === 'killed' || r.fate === 'lost');
        const gone = finished && r.fate === 'cancelled';
        const [x, w] = [X(r.start) + 0.6, Math.max(0.8, X(end) - X(r.start) - 1.2)];
        const made: SVGElement[] = [svg('rect', {
          x, y, width: w, height: rowH - 2.8,
          fill: gone ? '#f7fafc' : bad ? '#f3d3ce' : r.backup ? tint(col, 0.35) : col,
          stroke: bad ? COL.error : gone ? COL.soft : col, 'stroke-width': r.backup || bad || gone ? 1.2 : 0.6, ...(gone ? { 'stroke-dasharray': '3 2' } : {}),
        })];
        // Lost work is struck through, so it is not told by its color alone.
        if (bad) made.push(line(x, y + rowH - 2.8, x + w, y, COL.error, 1.3));
        if (finished) kept.set(r, made);
        parts.push(...made);
      }
      parts.push(line(x0, floor, x1, floor, TONE.ink, 1.3));
      for (let s = 0; s <= AXIS_MAX; s += 20) parts.push(line(X(s), floor, X(s), floor + 5, TONE.ink, 1.3), LOOK.soft(X(s), floor + 18, s ? `${s}` : '0 s', { anchor: 'middle' }));
      if (now > 0 && now < job.finish) parts.push(line(X(now), top - 4, X(now), floor, TONE.ink, 1.3));
      if (now >= healthy) parts.push(line(X(healthy), top - 4, X(healthy), floor, TONE.soft, 1.3, { 'stroke-dasharray': '4 3' }), LOOK.soft(X(healthy) - 5, 24, `healthy run ${Math.round(healthy)} s`, { anchor: 'end' }));
      if (now >= job.finish) parts.push(line(X(job.finish), top - 8, X(job.finish), floor, COL.answer, 2.6), LOOK.ink(X(job.finish) + (job.finish > 90 ? -5 : 5), 24, `done at ${Math.round(job.finish)} s`, { color: deep('answer'), as: 'title', anchor: job.finish > 90 ? 'end' : 'start' }));
      const key = (x: number, y: number, a: Record<string, string | number>, words: string) => [svg('rect', { x, y: y - 9, width: 13, height: 9, 'stroke-width': 1.2, ...a }), LOOK.soft(x + 18, y, words)];
      const ky = floor + 38;
      parts.push(
        ...key(12, ky, { fill: COL.request }, 'map'), ...key(66, ky, { fill: COL.write }, 'reduce'), ...key(136, ky, { fill: tint(COL.request, 0.35), stroke: COL.request }, 'backup'), ...key(210, ky, { fill: '#f7fafc', stroke: COL.soft, 'stroke-dasharray': '3 2' }, 'stopped'),
        ...key(288, ky, { fill: '#f3d3ce', stroke: COL.error }, 'lost, redone'), line(288, ky, 301, ky - 9, COL.error, 1.3));
      redraw(g, ...parts);

      const maps = job.runs.filter((r) => r.kind === 'map' && r.fate === 'done' && r.end <= now).length;
      const reds = job.runs.filter((r) => r.kind === 'reduce' && r.fate === 'done' && r.end <= now).length;
      const extra = Math.round((job.wasted / job.spent) * 100);
      f.readout.textContent = now >= job.finish
        ? `The job finished at ${Math.round(job.finish)} s. A healthy run takes ${Math.round(healthy)} s. ${set.backups ? `Copies stopped because the other copy won took ${extra}% of the worker time.` : 'Backup tasks are off.'}`
        : `At ${Math.round(now)} s: ${maps} of 200 map tasks and ${reds} of 100 reduce tasks done.${now >= job.mapsDone ? ' Every map is done, so the reduces can run.' : ' Reduces wait for every map.'}`;
      if (t.goal === 'backup' && set.slow && set.backups && now >= job.finish) t.done();
    };

    const time = slider('Time', 0, AXIS_MAX, 0.1, 0, (v) => `${Math.round(v)} s`, (v) => { now = v; paint(); }, 'clock');
    const play = player(time, ctx, { seconds: 10 });
    const chips = named(toggles(['A slow machine', 'A worker dies at 25 s', 'Backup tasks'], [set.slow, set.kill, set.backups], (on) => {
      set = { slow: on[0], kill: on[1], backups: on[2] };
      job = runJob({ slow: set.slow, killAt: set.kill ? 25 : null, backups: set.backups });
      paint();
    }), 'Run with:');
    f.controls.append(chips.node, play.node, time.node);
    paint();
    return f.node;
  }),

  'mapreduce-index': () => {
    const s = LOOK.still(400, 330);
    const parts: SVGElement[] = [];
    const docs = [
      { id: 'd1', text: ['rain in', 'seattle'], out: ['rain', 'in', 'seattle'] },
      { id: 'd2', text: ['seattle', 'coffee'], out: ['seattle', 'coffee'] },
      { id: 'd3', text: ['coffee in', 'the rain'], out: ['coffee', 'in', 'the', 'rain'] },
    ];
    const reducers = [
      { name: 'Reduce task 1', y: 58, trunk: 256, color: COL.write, words: [['coffee', 'd2 d3'], ['in', 'd1 d3']] },
      { name: 'Reduce task 2', y: 176, trunk: 242, color: TONE.ink, words: [['rain', 'd1 d3'], ['seattle', 'd1 d2'], ['the', 'd3']] },
    ];
    const heads: [number, string, string][] = [[12, 'Input', 'one page each'], [122, 'Map', 'word, page'], [276, 'Reduce', 'word, all its pages']];
    for (const [x, a, b] of heads) parts.push(LOOK.ink(x, 20, a, { as: 'title' }), LOOK.soft(x, 36, b));
    // Each pair goes to the reduce task its word hashes to, along that task's own road.
    const target = (word: string) => (['coffee', 'in'].includes(word) ? 0 : 1);
    const ends: [number, number][] = [[1e9, 0], [1e9, 0]];
    let y = 48;
    docs.forEach((d) => {
      const h = 8 + d.out.length * 18;
      const mid = y + h / 2;
      parts.push(card(12, mid - 24, 82, 48, 'data'), LOOK.ink(20, mid - 9, d.id, { color: deep('data') }), LOOK.soft(20, mid + 5, d.text[0]), LOOK.soft(20, mid + 18, d.text[1]));
      parts.push(svg('path', { d: `M96,${mid}h22m-6,-4l6,4l-6,4`, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.3 }), card(122, y, 92, h, 'request'));
      d.out.forEach((word, k) => {
        const ty = y + 17 + k * 18;
        const r = target(word);
        const to = reducers[r];
        parts.push(LOOK.ink(130, ty, word, { color: deep('request') }), LOOK.soft(206, ty, d.id, { anchor: 'end' }));
        parts.push(svg('path', { d: `M214,${ty - 4}H${to.trunk}`, fill: 'none', stroke: to.color, 'stroke-width': 1.6 }), svg('circle', { cx: to.trunk, cy: ty - 4, r: 2.8, fill: to.color }));
        ends[r] = [Math.min(ends[r][0], ty - 4), Math.max(ends[r][1], ty - 4)];
      });
      y += h + 14;
    });
    reducers.forEach((r, i) => {
      const at = r.y + 13;
      parts.push(line(r.trunk, Math.min(ends[i][0], at), r.trunk, Math.max(ends[i][1], at), r.color, 1.6), svg('path', { d: `M${r.trunk},${at}H273m-6,-4l6,4l-6,4`, fill: 'none', stroke: r.color, 'stroke-width': 1.6 }));
      parts.push(card(276, r.y - 4, 116, 30 + r.words.length * 18, 'write'), LOOK.ink(284, r.y + 13, r.name, { color: deep('write') }));
      r.words.forEach(([a, b], k) => parts.push(LOOK.ink(284, r.y + 34 + k * 18, a), LOOK.soft(384, r.y + 34 + k * 18, b, { anchor: 'end' })));
    });
    parts.push(
      LOOK.ink(12, 282, 'The shuffle'), LOOK.soft(84, 282, 'takes every pair for a word to one task.'),
      LOOK.soft(12, 301, 'Map output waits on the worker\'s own disk, a file for each'), LOOK.soft(12, 315, 'reduce task. Reduce output, the posting lists, goes to GFS.'));
    redraw(s.svg, ...parts);
    return { node: s.node };
  },
};
