// Lesson D6, Every night, all of history again: why a replay must be
// deterministic (a recorded run against its replay, an unrecorded random draw
// and a new build), the estimate for a nightly run of a million scenarios, the
// scheduler that runs them, and a workbench of a night on a shared cluster.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { count } from 'sysdiagram/numbers';
import { board, key, panel, type Spot, type Way } from './board-art';
import { estimateFigure } from './estimate-art';
import { COL, figure, guessFirst, named, pick, slider, tint } from './kit';
import { card, code, deep, LOOK, TONE } from './look';

// ---------------------------------------------------------------------------
// Replaying a run: a puck among pegs, steered by recorded inputs.

export type DriftMode = 'replay' | 'unseeded' | 'build';
export const DRIFT_MODES: readonly DriftMode[] = ['replay', 'unseeded', 'build'];
export const DRIFT_NAMES = ['Same build, same seed', 'An unrecorded random draw', 'New build, 32-bit rounding'];

export const BOX_W = 1.6;
export const BOX_H = 0.8;
export const PEGS: readonly (readonly [number, number])[] = [
  [0.3, 0.2], [0.8, 0.2], [1.3, 0.2],
  [0.55, 0.4], [1.05, 0.4],
  [0.3, 0.6], [0.8, 0.6], [1.3, 0.6],
];
export const PEG_R = 0.09;
export const TICS = 600;

/**
 * The puck's path for `tics` steps. Every run reads the same recorded inputs
 * (a small steer each tic) and draws a little wheel slip from the simulator's
 * own generator. The recording used seed 42 for that generator; `unseeded`
 * takes another seed, as a simulator seeded from the clock would, and `build`
 * keeps the seed but rounds the position to 32 bits each tic. With no mode
 * given, it is the recorded run.
 */
export function trajectory(mode?: DriftMode, tics = TICS): [number, number][] {
  const inputs = makeRng(1);
  const slip = makeRng(mode === 'unseeded' ? 43 : 42);
  const round = mode === 'build' ? Math.fround : (v: number) => v;
  let x = 0.12;
  let y = 0.41;
  let a = 0.35;
  const speed = 0.02;
  const out: [number, number][] = [[x, y]];
  for (let i = 0; i < tics; i++) {
    a += (inputs() - 0.5) * 0.04 + (slip() - 0.5) * 0.002;
    x = round(x + speed * Math.cos(a));
    y = round(y + speed * Math.sin(a));
    if (x < 0 || x > BOX_W) {
      a = Math.PI - a;
      x = Math.max(0, Math.min(BOX_W, x));
    }
    if (y < 0 || y > BOX_H) {
      a = -a;
      y = Math.max(0, Math.min(BOX_H, y));
    }
    for (const [px, py] of PEGS) {
      const dx = x - px;
      const dy = y - py;
      const d = Math.hypot(dx, dy);
      if (d < PEG_R) {
        // Reflect the heading about the peg's normal and step back out.
        const n = Math.atan2(dy, dx);
        a = 2 * n - a + Math.PI;
        x = round(px + (PEG_R + 1e-6) * Math.cos(n));
        y = round(py + (PEG_R + 1e-6) * Math.sin(n));
      }
    }
    out.push([x, y]);
  }
  return out;
}

/** The first tic at which two paths are more than `apart` apart, or -1. */
export function splitAt(a: readonly (readonly [number, number])[], b: readonly (readonly [number, number])[], apart = 0.02): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]) > apart) return i;
  return -1;
}

// ---------------------------------------------------------------------------
// The estimate.

export function suiteSize(scenarios: number, seconds: number, coreSecPerSec: number, cores: number) {
  const simSeconds = scenarios * seconds;
  const coreSeconds = simSeconds * coreSecPerSec;
  return { simSeconds, coreHours: coreSeconds / 3600, wallSeconds: coreSeconds / cores, falseAlarms: scenarios * 0.01 };
}

const sayTime = (s: number) => (s >= 86_400 * 2 ? `${count(s / 86_400)} days` : s >= 3600 * 2 ? `${count(s / 3600)} hours` : s >= 120 ? `${count(s / 60)} minutes` : `${count(s)} seconds`);
const sayYears = (s: number) => (s >= 365 * 86_400 ? `${(s / (365 * 86_400)).toFixed(1)} years` : `${count(s / 86_400)} days`);

// ---------------------------------------------------------------------------
// A night on a shared cluster.

export interface NightChoices {
  /** Run at batch priority on whatever production leaves, or reserve cores at production priority. */
  preemptible: boolean;
  /** Save each task's state every 5 minutes, so a preempted task resumes. */
  checkpoint: boolean;
  /** Minutes of work in one task. */
  taskMin: number;
  /** Reuse the baseline build's results from earlier nights, found by the hash of their inputs. */
  cache: boolean;
}

/** Cores in the cell, and the cores a reservation holds all day. */
export const CLUSTER = 15_000;
export const RESERVED = 4_000;
/** Both builds, a million scenarios each, 30 simulated seconds at 4 core-seconds a second: core-hours. */
export const NIGHT_WORK = (2 * 1e6 * 30 * 4) / 3600;
/** The run starts at 22:00 and must be done by 07:00, nine hours later. */
export const START = 22;
export const DEADLINE_H = 9;
/** A minute to start each task: fetch the build, load the map and the scenario. */
export const STARTUP_MIN = 1;
/** How often a batch task is preempted by churn, a share an hour, besides the morning rise in production. */
export const CHURN = 0.2;
export const CKPT_MIN = 5;
/** Share of time spent writing checkpoints. */
export const CKPT_COST = 0.03;
/** Round prices of our own, a core-hour: production priority, and batch priority. */
export const PRICE_PROD = 0.04;
export const PRICE_BATCH = 0.01;

/** Share of the cell production uses at a clock hour: busiest at 14:00, quietest at 02:00. */
export const prodShare = (clock: number) => 0.6 + 0.25 * Math.cos((2 * Math.PI * (clock - 14)) / 24);

export interface NightPoint {
  /** Hours since 22:00. */
  t: number;
  prod: number;
  batch: number;
}

export interface Night {
  /** Hours after 22:00 when the last task finished, or Infinity if not within 24 hours. */
  finish: number;
  /** Core-hours used, and how many of them did no lasting work (start-up, checkpoints, work lost to preemption). */
  used: number;
  wasted: number;
  cost: number;
  series: NightPoint[];
}

export function nightRun(o: NightChoices, stepMin = 5): Night {
  const dt = stepMin / 60;
  const L = o.taskMin / 60;
  const eff = (L / (L + STARTUP_MIN / 60)) * (o.checkpoint ? 1 - CKPT_COST : 1);
  // Work lost when a task is preempted: on average half of what it had done since it last saved.
  const lostEach = (o.checkpoint ? Math.min(L, CKPT_MIN / 60) : L) / 2;
  let need = NIGHT_WORK * (o.cache ? 0.5 : 1);
  let used = 0;
  let wasted = 0;
  let finish = Infinity;
  let prev = 0;
  const series: NightPoint[] = [];
  for (let t = 0; t < 24 - 1e-9; t += dt) {
    const prod = CLUSTER * prodShare((START + t) % 24);
    let cores = need > 0 ? (o.preemptible ? CLUSTER - prod : RESERVED) : 0;
    let lost = 0;
    if (o.preemptible && cores > 0) lost = cores * dt * CHURN * lostEach + Math.max(0, prev - cores) * lostEach;
    let gross = cores * dt;
    let useful = Math.max(0, gross * eff - lost);
    if (useful >= need && need > 0) {
      const frac = need / useful;
      gross *= frac;
      useful = need;
      finish = t + frac * dt + L / 2;
    }
    if (need > 0) {
      used += gross;
      wasted += gross - useful;
      need -= useful;
    } else cores = 0;
    series.push({ t, prod, batch: need > 0 || gross > 0 ? cores : 0 });
    prev = cores;
  }
  // The last wave: tasks started just before the work ran out finish over the next half task.
  const workDone = finish - L / 2;
  const last = series.find((p) => p.t <= workDone && p.t + dt > workDone);
  const wave = last ? last.batch || (o.preemptible ? CLUSTER - last.prod : RESERVED) : 0;
  for (const p of series) if (p.t > workDone && p.t < finish) p.batch = wave * (1 - (p.t - workDone) / (finish - workDone));
  const cost = o.preemptible ? used * PRICE_BATCH : RESERVED * 24 * PRICE_PROD;
  return { finish, used, wasted, cost, series };
}

export const clockAt = (hoursAfterStart: number) => {
  const m = Math.round(((START + hoursAfterStart) % 24) * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

// ---------------------------------------------------------------------------

export const FIGS = {
  'replay-drift': figure(['drift'], (_ctx, t) => {
    const f = LOOK.frame(400, 240, 4);
    const g = svg('g');
    f.svg.append(g);
    const S = 376 / BOX_W;
    const X = (x: number) => 12 + x * S;
    const Y = (y: number) => 28 + y * S;
    const recorded = trajectory();
    let mode = 0;
    let open = false;
    const pathOf = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join('');
    const draw = (pts: readonly (readonly [number, number])[], color: string, wide: number, more: Record<string, string | number> = {}) =>
      svg('path', { d: pathOf(pts), fill: 'none', stroke: color, 'stroke-width': wide, 'stroke-linejoin': 'round', ...more });
    /** Where a puck comes to rest. */
    const puck = (p: readonly [number, number], fill: string) => svg('circle', { cx: X(p[0]), cy: Y(p[1]), r: 7, fill, stroke: '#ffffff', 'stroke-width': 1.6 });
    const paint = () => {
      const parts: SVGElement[] = [panel(X(0), Y(0), BOX_W * S, BOX_H * S)];
      parts.push(draw(recorded, '#8496ab', open ? 4.6 : 2.6, { 'stroke-opacity': open ? 0.55 : 0.9 }));
      for (const [px, py] of PEGS) {
        parts.push(svg('circle', { cx: X(px) + 3, cy: Y(py) + 3, r: PEG_R * S, fill: tint(TONE.ink, 0.13) }), svg('circle', { cx: X(px), cy: Y(py), r: PEG_R * S, fill: '#c6d3df', stroke: TONE.ink, 'stroke-width': 1.3 }), svg('circle', { cx: X(px) - 4, cy: Y(py) - 4, r: PEG_R * S * 0.42, fill: '#ffffff', opacity: 0.55 }));
      }
      parts.push(svg('rect', { x: X(0), y: Y(0), width: BOX_W * S, height: BOX_H * S, fill: 'none', stroke: TONE.ink, 'stroke-width': 1.3 }));
      const last = (p: readonly (readonly [number, number])[]) => p[p.length - 1];
      parts.push(puck(last(recorded), '#8496ab'), svg('rect', { x: 12, y: 10, width: 16, height: 5, fill: '#8496ab' }), LOOK.ink(34, 18, 'Recorded run'));
      if (open) {
        const run = trajectory(DRIFT_MODES[mode]);
        const at = splitAt(recorded, run);
        const hue = at < 0 ? 'answer' : 'error';
        const said: SVGElement[] = [];
        // Up to the split the two lie together; after it the replay is a run that never happened.
        parts.push(draw(at < 0 ? run : run.slice(0, at + 1), COL.answer, 1.8), ...(at < 0 ? [] : [draw(run.slice(at), COL.error, 1.8)]));
        parts.push(svg('rect', { x: 132, y: 11, width: 16, height: 3, fill: COL[hue] }), LOOK.ink(154, 18, `Replay: ${DRIFT_NAMES[mode].replace(/^An? /, '').replace(/^./, (c) => c.toLowerCase())}`, { color: deep(hue) }));
        if (at >= 0) {
          const [x, y] = run[at];
          const cx = Math.max(60, Math.min(340, X(x)));
          said.push(svg('circle', { cx: X(x), cy: Y(y), r: 9, fill: 'none', stroke: COL.error, 'stroke-width': 2.6 }), LOOK.ink(cx, Y(y) - 15, `apart at tic ${at}`, { anchor: 'middle', color: deep('error'), edge: '#eef3f7' }));
        }
        parts.push(puck(last(run), COL[hue]), ...said);
        f.readout.textContent = at < 0
          ? `All ${TICS} tics land exactly on the recorded run: the same inputs into the same code with the same seed give the same answer, bit for bit.`
          : mode === 1
            ? `The simulator drew its own random numbers from another seed. Within ${at} tics the puck is on another path, and every result after that point describes a run that never happened.`
            : `Rounding moved the puck by about one part in ten million. Each bounce off a peg magnified the difference, and by tic ${at} the paths had split.`;
        if (mode === 2) t.done();
      }
      redraw(g, ...parts);
    };
    const modes = named(pick(DRIFT_NAMES, 0, (i) => { mode = i; paint(); }), 'Replay with:');
    f.controls.append(modes.node);
    guessFirst(t, f, {
      ask: `The replay feeds the same recorded inputs to a new build. Its only change rounds the puck's position to 32-bit numbers, an error of about one part in ten million. After ${TICS} tics, where is the replayed puck?`,
      options: ['On the recorded path', 'A hair off, too small to see', 'Somewhere else entirely'],
      answer: 2,
      sliders: [],
      hidden: [modes.node],
      after: () => { open = true; paint(); },
    });
    paint();
    return f.node;
  }),

  'replay-estimate': estimateFigure({
    inputs: [
      { key: 'scenarios', label: 'Scenarios', min: 10_000, max: 10_000_000, value: 1_000_000, log: true, show: (v) => count(v), color: 'request' },
      { key: 'speed', label: 'Core-seconds per simulated second', min: 0.25, max: 16, value: 1, log: true, show: (v) => v.toFixed(2).replace(/\.?0+$/, ''), color: 'model' },
      { key: 'cores', label: 'Cores', min: 1000, max: 100_000, value: 10_000, log: true, show: (v) => count(v), color: 'busy' },
    ],
    rows: (v) => {
      const s = suiteSize(v.scenarios, 30, v.speed, v.cores);
      return [
        { label: 'Simulated driving, 30 s a scenario', say: sayYears(s.simSeconds), how: `${count(v.scenarios)} × 30 s`, color: 'request' },
        { label: 'Core-hours', say: count(s.coreHours), how: `${count(s.simSeconds)} s × ${v.speed.toFixed(2).replace(/\.?0+$/, '')} core-s per s ÷ 3,600`, color: 'model' },
        { label: 'Time on the cluster', say: sayTime(s.wallSeconds), how: `${count(s.coreHours)} core-hours ÷ ${count(v.cores)} cores`, color: 'busy' },
        { label: 'False alarms if 1% of tests flag by chance', say: count(s.falseAlarms), how: `${count(v.scenarios)} × 1%`, color: 'error' },
      ];
    },
    ask: 'A million scenarios of 30 seconds each, simulated at one core-second per simulated second, on 10,000 cores. How long does the run take?',
    options: ['About a minute', 'About an hour', 'About a day', 'About a year'],
    answer: 1,
    // The run laid against one night, ten in the evening to seven in the morning.
    picture: {
      h: 62,
      draw: (v, open) => {
        const s = suiteSize(v.scenarios, 30, v.speed, v.cores);
        const hours = s.wallSeconds / 3600;
        const X = (h: number) => 14 + (h / 9) * 372;
        const w = Math.min(372, (hours / 9) * 372);
        return [
          LOOK.ink(12, 18, 'One night on the cluster'),
          svg('rect', { x: 14, y: 26, width: 372, height: 16, fill: '#ffffff', opacity: 0.5 }),
          ...(open ? [svg('rect', { x: 14, y: 26, width: Math.max(2, w), height: 16, fill: hours > 9 ? COL.error : COL.busy }),
            LOOK.ink(w > 230 ? w + 6 : w + 22, 38.5, hours > 9 ? `${sayTime(s.wallSeconds)}: does not fit` : sayTime(s.wallSeconds), { anchor: w > 230 ? 'end' : 'start', color: w > 230 ? '#ffffff' : deep('busy') })]
            : [LOOK.soft(200, 38.5, 'how much of it does the run take?', { anchor: 'middle' })]),
          ...[0, 3, 6, 9].flatMap((h) => [line(X(h), 42, X(h), 47, TONE.ink, 1.3, { opacity: 0.6 }), LOOK.soft(X(h), 60, clockAt(h), { anchor: h === 0 ? 'start' : h === 9 ? 'end' : 'middle' })]),
        ];
      },
    },
    after: (v) => {
      const s = suiteSize(v.scenarios, 30, v.speed, v.cores);
      return `${sayYears(s.simSeconds)} of driving in ${sayTime(s.wallSeconds)}. Every night, ${count(s.falseAlarms)} scenarios would cross a 1% threshold by chance alone.`;
    },
  }),

  'replay-scheduler': () => {
    const s = LOOK.still(400, 424);
    const spots: Spot[] = [
      { id: 'api', kind: 'server', x: 58, y: 44, name: 'Job API', sub: 'submit, schedule', windows: [1] },
      { id: 'store', kind: 'store', x: 200, y: 44, w: 64, h: 36, made: 'data', name: 'Job store', sub: 'jobs, tasks, leases' },
      { id: 'sched', kind: 'server', x: 338, y: 44, made: 'leader', name: 'Scheduler', sub: 'one elected leader', stack: true, windows: [1] },
      { id: 'workers', kind: 'server', x: 200, y: 164, w: 60, name: 'Workers', sub: 'pull, lease, heartbeat', stack: true, windows: [1, 1, 1] },
      { id: 'results', kind: 'store', x: 351, y: 164, w: 60, h: 34, made: 'cache', name: 'Results', sub: ['named by', 'input hash'] },
    ];
    const ways: Way[] = [
      { from: 'api', to: 'store', text: 'write', at: [122, 33], weight: 0.1, color: 'write' },
      { from: 'sched', to: 'store', text: 'due runs,', at: [274, 20], weight: 0.1, color: 'leader' },
      { from: 'workers', to: 'store', via: [[120, 164], [120, 58]], text: 'claim with a lease', at: [112, 136, 'end'], weight: 0.2, color: 'busy' },
      { from: 'workers', to: 'results', text: 'write once', at: [288, 152], weight: 0.15, color: 'cache' },
    ];
    const g = svg('g');
    board(g, spots, ways, LOOK.ink(274, 34, 'ready tasks', { anchor: 'middle', color: deep('leader'), edge: '#e4ecf3' }));
    const parts: SVGElement[] = [g, card(12, 238, 376, 110, 'data'), LOOK.ink(24, 257, 'One task row', { color: deep('data') })];
    const row = [['task', 'scenario 4471, build 9132'], ['state', 'running, attempt 2'], ['lease', 'worker 17 until 03:12:40'], ['priority', 'batch'], ['after', 'simulate, done'], ['key', 'hash of all its inputs']] as const;
    row.forEach(([k, v], i) => parts.push(code(24, 274 + i * 12.6, k, { color: deep('data') }), code(100, 274 + i * 12.6, v)));
    parts.push(LOOK.ink(12, 366, 'One job\'s tasks'), LOOK.soft(114, 366, 'each starts when those before it are done'));
    (['Simulate', 'Score', 'Compare', 'Report'] as const).forEach((name, i) => {
      const x = 12 + i * 98;
      parts.push(svg('rect', { x, y: 380, width: 78, height: 28, fill: '#f7fafc', stroke: i === 2 ? COL.busy : COL.data, 'stroke-width': 1.6 }), LOOK.ink(x + 39, 398.5, name, { anchor: 'middle' }));
      if (i) parts.push(svg('path', { d: `M${x - 19},394h10`, stroke: TONE.ink, 'stroke-width': 1.6 }), svg('path', { d: `M${x - 2},394l-8,-5v10Z`, fill: TONE.ink }));
    });
    s.svg.append(...parts);
    return { node: s.node };
  },

  'replay-bench': figure(['night'], (_ctx, t) => {
    const f = LOOK.frame(400, 250, 5);
    const g = svg('g');
    f.svg.append(g);
    const o: NightChoices = { preemptible: false, checkpoint: false, taskMin: 120, cache: false };
    const [x0, x1, y0, y1] = [46, 388, 42, 200];
    const X = (h: number) => x0 + (h / 24) * (x1 - x0);
    const Y = (c: number) => y1 - (c / CLUSTER) * (y1 - y0);
    const paint = () => {
      const n = nightRun(o);
      const pts = n.series;
      const area = (pairs: readonly (readonly [number, number])[], fill: string, alpha: number) => svg('polygon', { points: pairs.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill, 'fill-opacity': alpha });
      const parts: SVGElement[] = [panel(x0, y0, x1 - x0, y1 - y0)];
      for (const c of [0, 5000, 10_000, 15_000]) parts.push(line(x0, Y(c), x1, Y(c), TONE.ink, 0.8, { opacity: 0.18 }), LOOK.soft(x0 - 6, Y(c) + 4, c ? `${c / 1000}k` : '0', { anchor: 'end' }));
      // Production serving users, and on top of it (or in its reservation) the night's run.
      parts.push(area([[X(0), Y(0)], ...pts.map((p) => [X(p.t), Y(p.prod)] as const), [X(24), Y(pts[0].prod)], [X(24), Y(0)]], COL.request, 0.32));
      const base = (p: NightPoint) => (o.preemptible ? p.prod : 0);
      parts.push(area([...pts.map((p) => [X(p.t), Y(base(p) + p.batch)] as const), ...[...pts].reverse().map((p) => [X(p.t), Y(base(p))] as const)], COL.model, 0.82));
      if (!o.preemptible) parts.push(line(X(0), Y(RESERVED), X(24), Y(RESERVED), COL.model, 1.6, { 'stroke-dasharray': '5 4' }), LOOK.ink(X(24) - 5, Y(RESERVED) - 6, 'reserved', { anchor: 'end', color: deep('model') }), LOOK.ink(X(24) - 5, Y(RESERVED) + 15, 'all day', { anchor: 'end', color: deep('model') }));
      parts.push(line(x0, y1, x1, y1, TONE.ink, 1.3), LOOK.ink(12, 18, 'Cores in use'), LOOK.soft(388, 18, `the cell has ${count(CLUSTER)}`, { anchor: 'end' }));
      for (let h = 0; h <= 24; h += 6) parts.push(line(X(h), y1, X(h), y1 + 5, TONE.ink, 1.3), LOOK.soft(X(h), y1 + 18, clockAt(h), { anchor: h === 24 ? 'end' : 'middle' }));
      parts.push(line(X(DEADLINE_H), y0 - 8, X(DEADLINE_H), y1, TONE.ink, 1.3, { 'stroke-dasharray': '5 4' }), LOOK.ink(X(DEADLINE_H), y0 - 11, `results due ${clockAt(DEADLINE_H)}`, { anchor: 'middle' }));
      if (Number.isFinite(n.finish)) {
        const hue = n.finish > DEADLINE_H ? 'error' : 'good';
        const near = n.finish < 5;
        const left = n.finish > 16;
        // The line for the deadline would run through the words: they step past it.
        const across = n.finish < DEADLINE_H && X(n.finish) + 92 > X(DEADLINE_H);
        parts.push(line(X(n.finish), y0 + 12, X(n.finish), y1, COL[hue], 2.6), LOOK.ink(across ? X(DEADLINE_H) + 6 : X(n.finish) + (left ? -6 : 6), y0 + 22, `done ${clockAt(n.finish)}`, { anchor: left ? 'end' : 'start', color: deep(hue), edge: '#eef3f7', as: near ? 'name' : 'title' }));
      }
      parts.push(...key(x0, 240, 'production serving users', tint(COL.request, 0.4)), ...key(x0 + 172, 240, 'the nightly simulation run', COL.model));
      const share = n.used ? n.wasted / n.used : 0;
      redraw(g, ...parts);
      f.readout.textContent = [
        Number.isFinite(n.finish) ? `Done at ${clockAt(n.finish)}${n.finish > DEADLINE_H ? `, ${count((n.finish - DEADLINE_H) * 60)} minutes after the results were due` : ', in time for the morning'}.` : 'Not done within 24 hours: tonight\'s run collides with tomorrow\'s.',
        `${count(n.used)} core-hours used, ${Math.round(share * 100)}% of them wasted on start-up, checkpoints and work lost to preemption.`,
        `Cost about $${count(n.cost)} a night${o.preemptible ? ' at batch prices' : ' for 4,000 cores reserved all day at production prices'}.`,
      ].join(' ');
      if (o.preemptible && n.finish <= DEADLINE_H && share < 0.1) t.done();
    };
    const prio = named(pick(['Reserve 4,000 cores', 'Batch, preemptible'], 0, (i) => { o.preemptible = i === 1; paint(); }), 'Capacity:');
    const ckpt = named(pick(['None', 'Every 5 minutes'], 0, (i) => { o.checkpoint = i === 1; paint(); }), 'Checkpoints:');
    const cache = named(pick(['Run both builds', 'Reuse baseline results'], 0, (i) => { o.cache = i === 1; paint(); }), 'Baseline:');
    const size = slider('Work in one task', { min: 1, max: 240, scale: 'log', step: 1, value: o.taskMin, show: (v) => (v >= 60 ? `${(v / 60).toFixed(1).replace(/\.0$/, '')} h` : `${Math.round(v)} min`), onInput: (v) => { o.taskMin = v; paint(); }, color: 'model' });
    f.controls.append(prio.node, ckpt.node, cache.node, size.node);
    paint();
    return f.node;
  }),
};
