// Lesson D7, One update, 8.5 million screens: the arithmetic of a defective
// update sent to a whole fleet at once or in stages behind a health gate (its
// scene is rollout-stages.ts), A/B partitions with
// a bootloader that falls back, the signed metadata of The Update Framework,
// and a workbench of bytes, cost and versions for a fleet of two million cars.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { count } from 'sysdiagram/numbers';
import { board, panel, type Spot, type Way } from './board-art';
import { COL, figure, named, pick, player, slider, type ColorKey } from './kit';
import { card, deep, LIT, LOOK, TONE, type LitKey } from './look';

// ---------------------------------------------------------------------------
// Staged rollouts.

export const FLEET = 1_000_000;
/** The share of the fleet each stage brings up to. */
export const STAGES = [0.01, 0.1, 0.5, 1] as const;
/** Hours to deliver a stage, and hours it bakes before the health check. */
export const RAMP_H = 1;
export const BAKE_H = 6;
/** All at once: everyone has it in 78 minutes. */
export const ALL_AT_ONCE_H = 1.3;
/**
 * Broken devices above the control group's rate that the health check needs
 * before it is sure something is wrong. Below this the excess hides in the
 * fleet's everyday failures.
 */
export const DETECT = 30;

export interface Rollout {
  /** Hour at which the rollout was halted, or Infinity. */
  haltedAt: number;
  /** Index of the stage it was halted after, or -1. */
  haltedStage: number;
  /** Devices that received the update, and devices it broke. */
  updated: number;
  broken: number;
  /** Updated devices by hour, 0 to `hours`. */
  byHour: number[];
}

export function rollout(staged: boolean, defect: number, hours = 36): Rollout {
  const byHour: number[] = [];
  if (!staged) {
    for (let h = 0; h <= hours; h++) byHour.push(FLEET * Math.min(1, h / ALL_AT_ONCE_H));
    return { haltedAt: Infinity, haltedStage: -1, updated: FLEET, broken: FLEET * defect, byHour };
  }
  let haltedAt = Infinity;
  let haltedStage = -1;
  STAGES.forEach((share, k) => {
    if (haltedStage >= 0) return;
    const check = k * (RAMP_H + BAKE_H) + RAMP_H + BAKE_H;
    if (k < STAGES.length - 1 && FLEET * share * defect >= DETECT) {
      haltedAt = check;
      haltedStage = k;
    }
  });
  const at = (h: number) => {
    let n = 0;
    for (let k = 0; k < STAGES.length; k++) {
      if (haltedStage >= 0 && k > haltedStage) break;
      const start = k * (RAMP_H + BAKE_H);
      const prev = k ? STAGES[k - 1] : 0;
      if (h >= start) n = FLEET * (prev + (STAGES[k] - prev) * Math.min(1, (h - start) / RAMP_H));
    }
    return n;
  };
  for (let h = 0; h <= hours; h++) byHour.push(at(h));
  const updated = haltedStage >= 0 ? FLEET * STAGES[haltedStage] : FLEET;
  return { haltedAt, haltedStage, updated, broken: updated * defect, byHour };
}

export const pct = (x: number) => (x >= 0.01 ? `${Math.round(x * 100)}%` : x >= 0.001 ? `${(x * 100).toFixed(1)}%` : `${Number((x * 100).toPrecision(1))}%`);

// ---------------------------------------------------------------------------
// A/B partitions.

export type Layout = 'inplace' | 'ab';
export type AbCase = 'good' | 'bad' | 'power';
export const AB_CASES: readonly AbCase[] = ['good', 'bad', 'power'];
export const AB_CASE_NAMES = ['A good update', 'An update that won\'t boot', 'Power cut while writing'];

export interface SlotState {
  text: string;
  color: ColorKey;
}
export interface AbStep {
  /** Slot A (the only slot when written in place), and slot B. */
  a: SlotState;
  b?: SlotState;
  /** Which slot the bootloader will start, and tries left on a slot being tried. */
  boot: string;
  /** The device's state after this step. */
  device: SlotState;
  say: string;
}

const OK: ColorKey = 'answer';
export function abSteps(layout: Layout, c: AbCase): AbStep[] {
  const v1 = { text: 'v1, good', color: OK };
  if (layout === 'inplace') {
    const steps: AbStep[] = [
      { a: v1, boot: 'start the system', device: { text: 'running v1', color: OK }, say: 'One system partition, running v1.' },
      { a: { text: 'v1, good', color: OK }, boot: 'start the system', device: { text: 'downloading v2', color: 'request' }, say: 'v2 is downloaded to spare space and its signature checked.' },
      { a: { text: 'v1 → v2, writing', color: 'busy' }, boot: 'start the system', device: { text: 'out of service', color: 'busy' }, say: 'To install it, the device stops and overwrites its only system in place.' },
    ];
    if (c === 'power') steps.push({ a: { text: 'half v1, half v2', color: 'error' }, boot: 'start the system', device: { text: 'won\'t start', color: 'error' }, say: 'The power fails half way. Neither version is whole, and nothing is left to boot: someone must come with a cable.' });
    else if (c === 'bad') steps.push({ a: { text: 'v2, won\'t boot', color: 'error' }, boot: 'start the system', device: { text: 'won\'t start', color: 'error' }, say: 'v2 installs but crashes as it starts, every time. v1 is gone, so the device stays broken until someone fixes it by hand.' });
    else steps.push({ a: { text: 'v2, good', color: OK }, boot: 'start the system', device: { text: 'running v2', color: OK }, say: 'v2 installs and starts. It worked, after some minutes out of service.' });
    return steps;
  }
  const steps: AbStep[] = [
    { a: v1, b: { text: 'old copy', color: 'soft' }, boot: 'start A', device: { text: 'running v1 from A', color: OK }, say: 'Two system slots. The device runs v1 from A; B is spare.' },
    { a: v1, b: { text: 'v2, writing', color: 'busy' }, boot: 'start A', device: { text: 'running v1 from A', color: OK }, say: 'v2 is written into B in the background, while the device carries on from A.' },
  ];
  if (c === 'power') {
    steps.push({ a: v1, b: { text: 'half written', color: 'error' }, boot: 'start A', device: { text: 'running v1 from A', color: OK }, say: 'The power fails half way. B was never marked bootable, so the device simply starts A again.' });
    steps.push({ a: v1, b: { text: 'v2, writing again', color: 'busy' }, boot: 'start A', device: { text: 'running v1 from A', color: OK }, say: 'The download resumes where it stopped, and the device never noticed.' });
    return steps;
  }
  steps.push({ a: v1, b: { text: 'v2, hash checked', color: 'request' }, boot: 'start A', device: { text: 'running v1 from A', color: OK }, say: 'B\'s contents are checked against the signed hash. Then B is marked "try once".' });
  steps.push({ a: v1, b: { text: 'v2, on trial', color: 'busy' }, boot: 'try B, 1 try left', device: { text: 'restarting', color: 'busy' }, say: 'At a convenient moment the device restarts into B. The bootloader counts the try down before it starts B.' });
  if (c === 'bad') {
    steps.push({ a: v1, b: { text: 'v2, crashed', color: 'error' }, boot: 'try B, 0 tries left', device: { text: 'restarting', color: 'busy' }, say: 'v2 crashes before it can report healthy. The device restarts.' });
    steps.push({ a: v1, b: { text: 'v2, marked bad', color: 'error' }, boot: 'start A', device: { text: 'running v1 from A', color: OK }, say: 'With no tries left on B, the bootloader starts A. The device is back on v1 and reports the failure, which counts against the rollout\'s health gate.' });
  } else {
    steps.push({ a: v1, b: { text: 'v2, good', color: OK }, boot: 'start B', device: { text: 'running v2 from B', color: OK }, say: 'v2 starts and passes its health checks, then marks B good. A keeps v1 as the fallback until the next update.' });
  }
  return steps;
}

// ---------------------------------------------------------------------------
// The fleet workbench: two million cars, software and map data each month.

export const CARS = 2_000_000;
/** Gigabytes in a month's release: full and as a delta from last month. */
export const SOFT_FULL = 1.5;
export const MAP_FULL = 20;
export const SOFT_DELTA = 0.15;
export const MAP_DELTA = 1;
/** Share of cars with Wi-Fi at home, and the chance such a car is on it on a given day. */
export const WIFI_SHARE = 0.7;
export const WIFI_DAILY = 0.7;
/** Chance an active car is online on a given day. */
export const ONLINE_DAILY = 0.9;
/** Share of cars parked for months; and how fast they come back, a share a day. */
export const PARKED = 0.03;
export const RETURN_DAILY = 1 / 120;
/** Wi-Fi first: days before a car falls back to cellular. */
export const WIFI_WAIT = 14;
/** A round price of our own for bulk cellular data. */
export const CELL_PER_GB = 1;

export interface FleetChoices {
  delta: boolean;
  wifiFirst: boolean;
  /** How many past releases have a delta to this one. */
  deltaPaths: number;
  /** Days the release is offered over, a share of the fleet each day. */
  spreadDays: number;
}

export interface FleetPlan {
  /** Average gigabytes sent per car, and the share that needs the full release. */
  perCar: number;
  fullShare: number;
  totalBytes: number;
  cellBytes: number;
  cellCost: number;
  /** Highest day's delivery, in gigabits a second averaged over that day. */
  peakGbps: number;
  /** First day by which 95% have the release, or Infinity within 90 days. */
  daysTo95: number;
  /** Share still on older releases after 30 days. */
  lagging30: number;
  /** Updated share by day, 0 to 90. */
  byDay: number[];
}

/** Share of the fleet more than `k` releases behind: cars parked for months. */
export const behindMoreThan = (k: number) => PARKED * 0.8 ** k;

export function fleetPlan(o: FleetChoices): FleetPlan {
  const fullShare = o.delta ? behindMoreThan(o.deltaPaths) : 1;
  const deltaGB = SOFT_DELTA + MAP_DELTA;
  const fullGB = SOFT_FULL + MAP_FULL;
  const perCar = fullShare * fullGB + (1 - fullShare) * deltaGB;
  const W = Math.max(1, Math.round(o.spreadDays));
  const DAYS = 90;
  // Cohorts by the day the release is offered to them. Classes: active with Wi-Fi, active without, parked.
  const active = 1 - PARKED;
  const daily: number[] = new Array(DAYS + 1).fill(0);
  const cell: number[] = new Array(DAYS + 1).fill(0);
  for (let e = 0; e < W; e++) {
    const share = 1 / W;
    let wifiLeft = active * WIFI_SHARE * share;
    let noWifiLeft = active * (1 - WIFI_SHARE) * share;
    let parkedLeft = PARKED * share;
    for (let d = e; d <= DAYS; d++) {
      const waited = d - e;
      let viaWifi = 0;
      let viaCell = 0;
      if (o.wifiFirst) {
        viaWifi += wifiLeft * WIFI_DAILY;
        wifiLeft -= wifiLeft * WIFI_DAILY;
        if (waited >= WIFI_WAIT) {
          viaCell += wifiLeft * ONLINE_DAILY + noWifiLeft * ONLINE_DAILY;
          wifiLeft -= wifiLeft * ONLINE_DAILY;
          noWifiLeft -= noWifiLeft * ONLINE_DAILY;
        }
      } else {
        viaCell += (wifiLeft + noWifiLeft) * ONLINE_DAILY;
        wifiLeft -= wifiLeft * ONLINE_DAILY;
        noWifiLeft -= noWifiLeft * ONLINE_DAILY;
      }
      const back = parkedLeft * RETURN_DAILY;
      parkedLeft -= back;
      const backWifi = o.wifiFirst ? back * WIFI_SHARE : 0;
      viaWifi += backWifi;
      viaCell += back - backWifi;
      daily[d] += viaWifi + viaCell;
      cell[d] += viaCell;
    }
  }
  const byDay: number[] = [];
  let sum = 0;
  let daysTo95 = Infinity;
  for (let d = 0; d <= DAYS; d++) {
    sum += daily[d];
    byDay.push(sum);
    if (sum >= 0.95 && daysTo95 === Infinity) daysTo95 = d + 1;
  }
  const cellShare = cell.reduce((a, b) => a + b, 0) / Math.max(sum, 1e-9);
  const totalBytes = CARS * sum * perCar * 1e9;
  const cellBytes = totalBytes * cellShare;
  const peak = Math.max(...daily) * CARS * perCar * 1e9;
  return {
    perCar,
    fullShare,
    totalBytes,
    cellBytes,
    cellCost: (cellBytes / 1e9) * CELL_PER_GB,
    peakGbps: (peak * 8) / 86_400 / 1e9,
    daysTo95,
    lagging30: 1 - byDay[30],
    byDay,
  };
}

const sayBytes = (b: number) => (b >= 1e15 ? `${count(b / 1e15)} PB` : `${count(b / 1e12)} TB`);
const weight = (bytes: number) => Math.max(0.05, Math.min(1, (Math.log10(Math.max(bytes, 1)) - 13) / 3.5));

// ---------------------------------------------------------------------------

export const FIGS = {
  'rollout-ab': figure(['fallback'], (ctx, t) => {
    const f = LOOK.frame(400, 226, 4);
    const g = svg('g');
    f.svg.append(g);
    let layout: Layout = 'inplace';
    let c: AbCase = 'good';
    let steps = abSteps(layout, c);
    let at = 0;
    const paint = () => {
      const s = steps[Math.min(at, steps.length - 1)];
      const bootsB = s.boot.includes('B');
      const runs = s.device.text.startsWith('running') || s.device.text.startsWith('downloading');
      const slot = (id: string, x: number, name: string, st: SlotState, chosen: boolean): Spot =>
        ({ id, kind: 'store', x, y: 140, w: 104, h: 44, name, sub: st.text, tone: st.color === 'soft' ? undefined : st.color, made: st.color === 'soft' ? undefined : st.color, windows: [chosen && runs ? 1 : 0] });
      const none: Spot = { id: 'none', kind: 'store', x: 290, y: 140, w: 104, h: 44, name: 'No second slot', faded: true };
      const spots: Spot[] = [
        { id: 'boot', kind: 'lb', x: 62, y: 50, made: 'leader', name: 'Bootloader', sub: s.boot, words: 'right' },
        ...(layout === 'ab' && s.b ? [slot('a', 110, 'Slot A', s.a, !bootsB), slot('b', 290, 'Slot B', s.b, bootsB)] : [slot('a', 110, 'System', s.a, true), none]),
      ];
      const x = bootsB ? 290 : 110;
      const ways: Way[] = [{ from: 'boot', to: bootsB ? 'b' : 'a', via: [[62, 88], [x, 88]], weight: 0.12, color: 'leader' }];
      // The device: a case round everything, and what its screen shows.
      const hue: LitKey = s.device.color === 'answer' ? 'answer' : s.device.color === 'error' ? 'error' : s.device.color === 'request' ? 'request' : 'busy';
      const front = svg('g');
      board(front, spots, ways);
      redraw(g,
        svg('rect', { x: 10, y: 8, width: 380, height: 210, fill: '#f7fafc', 'fill-opacity': 0.6, stroke: TONE.ink, 'stroke-width': 1.6 }),
        LOOK.soft(222, 26, 'The device\'s screen'),
        svg('rect', { x: 222, y: 32, width: 156, height: 36, fill: '#16223a', stroke: TONE.ink, 'stroke-width': 1.6 }),
        LOOK.cream(300, 54.5, s.device.text, { anchor: 'middle', color: LIT[hue] }),
        front);
      f.readout.textContent = s.say;
      if (layout === 'ab' && c === 'bad' && at >= steps.length - 1) t.done();
    };
    const time = slider('Step', 0, 100, 1, 0, (v) => `${Math.min(steps.length, Math.floor((v / 100) * steps.length) + 1)} of ${steps.length}`, (v) => { at = Math.min(steps.length - 1, Math.floor((v / 100) * steps.length)); paint(); }, 'clock');
    const play = player(time, ctx, { seconds: 8 });
    const reset = () => { steps = abSteps(layout, c); at = 0; time.set(0); paint(); };
    const lay = named(pick(['Written in place', 'A/B slots'], 0, (i) => { layout = i === 1 ? 'ab' : 'inplace'; reset(); }), 'Install:');
    const cases = named(pick(AB_CASE_NAMES, 0, (i) => { c = AB_CASES[i]; reset(); }), 'Case:');
    f.controls.append(lay.node, cases.node, play.node, time.node);
    paint();
    return f.node;
  }),

  'rollout-sign': () => {
    const s = LOOK.still(400, 482);
    const parts: SVGElement[] = [
      card(12, 10, 376, 62, 'leader'),
      LOOK.ink(24, 29, 'Root', { as: 'title', color: deep('leader') }), LOOK.soft(380, 29, 'offline keys, 3 of 5 must sign', { anchor: 'end' }),
      LOOK.ink(24, 47, 'Lists the keys trusted for every role below.', { as: 'note' }), LOOK.ink(24, 62, 'Stops: one stolen key taking over.', { color: deep('answer') }),
      LOOK.ink(12, 96, 'What a device checks, in this order'),
    ];
    // In the order a device reads them; root signs the keys of the first three.
    const roles: readonly (readonly [string, string, string, string, string, ColorKey])[] = [
      ['Timestamp', 'online key, expires in a day', 'Names the newest snapshot.', 'being fed old files for ever.', 'signed, not expired', 'clock'],
      ['Snapshot', 'online key', 'Names the version of every targets file.', 'mixing files from two releases.', 'no version goes down', 'data'],
      ['Targets', 'offline keys', 'Lists every file with its hash and size.', 'a changed or swapped file.', 'signed, lists this file', 'write'],
    ];
    roles.forEach(([name, keys, holds, stops, check, col], i) => {
      const y = 106 + i * 94;
      parts.push(
        card(48, y, 340, 80, col), svg('circle', { cx: 27, cy: y + 18, r: 11, fill: COL[col] }), LOOK.ink(27, y + 22.5, String(i + 1), { anchor: 'middle', color: '#ffffff' }),
        LOOK.ink(60, y + 19, name, { as: 'title', color: deep(col) }), LOOK.soft(380, y + 19, keys, { anchor: 'end' }),
        LOOK.ink(60, y + 37, holds, { as: 'note' }), LOOK.ink(60, y + 53, `Stops: ${stops}`, { color: deep('answer') }), LOOK.ink(60, y + 70, `Check: ${check}`),
        svg('path', { d: `M27,${y + 34}V${y + 91}`, stroke: TONE.ink, 'stroke-width': 1.6 }), svg('path', { d: `M27,${y + 98}l-5,-9h10Z`, fill: TONE.ink }));
    });
    const y = 106 + 3 * 94;
    parts.push(
      card(48, y, 340, 32, 'answer'), svg('circle', { cx: 27, cy: y + 16, r: 11, fill: COL.answer }), LOOK.ink(27, y + 20.5, '4', { anchor: 'middle', color: '#ffffff' }),
      LOOK.ink(60, y + 21, 'File', { as: 'title', color: deep('answer') }), LOOK.ink(104, y + 20.5, 'Check: hash and size match'),
      LOOK.soft(12, y + 52, 'Any failed check: keep the current version and report it.'),
      LOOK.soft(12, y + 68, 'Version numbers never go down, so an old release, signed'), LOOK.soft(12, y + 83, 'but vulnerable, can\'t be sent again.'));
    s.svg.append(...parts);
    return { node: s.node };
  },

  'rollout-fleet': figure(['lean'], (_ctx, t) => {
    const f = LOOK.frame(400, 296, 6);
    const g = svg('g');
    f.svg.append(g);
    const o: FleetChoices = { delta: false, wifiFirst: false, deltaPaths: 1, spreadDays: 1 };
    const [x0, x1, y0, y1] = [48, 388, 212, 270];
    const DAYS = 42;
    const X = (d: number) => x0 + (d / DAYS) * (x1 - x0);
    const Y = (v: number) => y1 - v * (y1 - y0);
    const paint = () => {
      const p = fleetPlan(o);
      const wifiBytes = p.totalBytes - p.cellBytes;
      const dear = p.cellCost > 1e6;
      const spots: Spot[] = [
        { id: 'build', kind: 'server', x: 50, y: 30, name: 'Release', sub: o.delta ? `deltas from ${o.deltaPaths} back` : 'full images', words: 'right', windows: [1, 1] },
        { id: 'origin', kind: 'store', x: 50, y: 104, h: 28, made: 'data', name: 'Signed store', sub: 'origin' },
        { id: 'cdn', kind: 'server', x: 158, y: 104, name: 'CDN', sub: `peak ${count(p.peakGbps)} Gb/s`, tone: p.peakGbps > 100 ? 'error' : 'good', stack: true, windows: [1, 1, 1] },
        { id: 'cars', kind: 'client', x: 360, y: 104, w: 44, name: '2,000,000 cars', sub: `${p.perCar.toFixed(2)} GB each`, words: 'left' },
      ];
      const ways: Way[] = [
        { from: 'build', to: 'origin', weight: 0.1, color: 'write' },
        { from: 'origin', to: 'cdn', weight: 0.15, color: 'data' },
        { from: 'cdn', to: 'cars', via: [[222, 104], [222, 58], [360, 58]], text: o.wifiFirst ? `Home Wi-Fi, free: ${sayBytes(wifiBytes)}` : undefined, at: [300, 44], weight: weight(wifiBytes), color: 'request', faded: !o.wifiFirst },
        { from: 'cdn', to: 'cars', via: [[222, 104], [222, 150], [360, 150]], text: `Cellular, $${CELL_PER_GB} a GB: ${sayBytes(p.cellBytes)}`, at: [300, 173], weight: weight(p.cellBytes), color: dear ? 'error' : 'cost' },
      ];
      // How the fleet moves to the new release, against the target: 95% within three weeks.
      const pts = p.byDay.slice(0, DAYS + 1).map((v, d) => `${X(Math.min(DAYS, d + 1)).toFixed(1)},${Y(v).toFixed(1)}`);
      board(g, spots, ways,
        LOOK.ink(12, 204, 'Cars on the new release'), panel(x0, y0, x1 - x0, y1 - y0),
        svg('path', { d: `M${X(0)},${Y(0)}L${pts.join('L')}L${X(DAYS)},${Y(0)}Z`, fill: COL.request, 'fill-opacity': 0.18 }), svg('path', { d: `M${X(0)},${Y(0)}L${pts.join('L')}`, fill: 'none', stroke: COL.request, 'stroke-width': 2.6 }),
        line(x0, Y(0.95), X(21), Y(0.95), TONE.ink, 1.3, { 'stroke-dasharray': '5 4' }), line(X(21), Y(0.95), X(21), y1, TONE.ink, 1.3, { 'stroke-dasharray': '5 4' }),
        LOOK.soft(x0 - 6, Y(0.95) + 4, '95%', { anchor: 'end' }), LOOK.soft(x0 - 6, y1 + 2, '0', { anchor: 'end' }), line(x0, y1, x1, y1, TONE.ink, 1.3),
        ...[0, 7, 14, 21, 28, 35, 42].map((d) => LOOK.soft(X(d), y1 + 17, d ? `${d}` : 'day 0', { anchor: d === 42 ? 'end' : 'middle' })),
        ...(p.daysTo95 <= DAYS ? [svg('circle', { cx: X(p.daysTo95), cy: Y(0.95), r: 4.6, fill: COL[p.daysTo95 <= 21 ? 'good' : 'error'], stroke: '#ffffff', 'stroke-width': 1.4 })] : []));
      f.readout.textContent = [
        `Each monthly release: ${sayBytes(p.totalBytes)} sent, ${sayBytes(p.cellBytes)} of it over cellular for about $${count(Number(p.cellCost.toPrecision(2)))}.`,
        `${Number.isFinite(p.daysTo95) ? `95% of cars have it after ${p.daysTo95} days` : 'Fewer than 95% have it after 90 days'}; ${pct(p.lagging30)} still on older releases after 30 days.`,
        o.delta ? `${pct(p.fullShare)} of cars are too far behind for a delta and get everything. ${o.deltaPaths} upgrade ${o.deltaPaths === 1 ? 'path' : 'paths'} to build and test.` : 'Every car downloads the whole release, though most of it hasn\'t changed.',
      ].join(' ');
      if (o.delta && o.wifiFirst && p.cellCost < 1e6 && p.peakGbps < 100 && p.daysTo95 <= 21) t.done();
    };
    const delta = named(pick(['Full release', 'Delta from what the car has'], 0, (i) => { o.delta = i === 1; paint(); }), 'Send:');
    const path = named(pick(['Cellular at once', `Wi-Fi first, cellular after ${WIFI_WAIT} days`], 0, (i) => { o.wifiFirst = i === 1; paint(); }), 'Network:');
    const paths = slider('Releases with a delta', 1, 12, 1, o.deltaPaths, (v) => `${v} back`, (v) => { o.deltaPaths = v; paint(); }, 'write');
    const spread = slider('Offered over', 1, 14, 1, o.spreadDays, (v) => (v === 1 ? 'one day' : `${v} days`), (v) => { o.spreadDays = v; paint(); }, 'clock');
    f.controls.append(delta.node, path.node, paths.node, spread.node);
    paint();
    return f.node;
  }),
};
