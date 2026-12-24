// Lesson 4, The feeding buzz: how fast a bat can call at each distance from
// its prey (guess first), an approach played out call by call with its echoes
// (a time lapse, and the calls to hear slowed ten times), and a still of
// Suga's map of delay-tuned cells.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { playButton, type Call } from './sound';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { CREAM, words } from '../../../../models/diagram-art/src/type';
import { BUZZ, CALL, ECHO, FROM, H as ART_H, MID, MOTH_X, paintHunt, paintRecord, STRIP, TO, W as ART_W, WATERLINE, zoom, type Packet } from './approach-art';
import { COL, figure, frame, guessFirst, player, slider, type FigureFactory } from './kit';
import { LOOK, NIGHT } from './look';
import { batSide, chart, front, glowDot, mothTop, para } from './parts';

const W = 400;

/** The speed of sound in air, metres a second. */
export const SOUND = 343;
/** How close a bat finds a moth by echo, metres (5 to 10 m in the field). */
export const DETECT = 7;
/** Calls a second while searching: one a wingbeat. */
export const WINGBEAT = 10;
/** The fastest a bat calls, in the terminal buzz. */
export const MAX_RATE = 200;
/** How close counts as caught, metres. */
export const CAUGHT = 0.1;

/** Seconds from a call to its echo off something `d` metres away: 5.8 ms a metre. */
export const roundTrip = (d: number) => (2 * d) / SOUND;

/** How long a call lasts at distance `d`, seconds: shortened so it ends well before its echo begins, between 8 ms and half a millisecond. */
export const callLength = (d: number) => Math.min(0.008, Math.max(0.0005, 0.4 * roundTrip(d)));

/**
 * Seconds from one call to the next, with the moth `d` metres away. Before
 * the bat has found it, one call a wingbeat; after, the bat calls again as
 * soon as the last echo is home and its own call over, but never more than
 * 200 times a second.
 */
export function interval(d: number): number {
  if (d > DETECT) return 1 / WINGBEAT;
  return Math.max(1 / MAX_RATE, roundTrip(d) + callLength(d));
}

/** The most calls a second a bat can make with its target `d` metres away. */
export const callRate = (d: number) => 1 / interval(d);

/** Which part of a hunt the bat is in at distance `d`. */
export const phase = (d: number): 'search' | 'approach' | 'buzz' => (d > DETECT ? 'search' : callRate(d) >= 150 ? 'buzz' : 'approach');

export interface Pulse {
  /** When the call starts, seconds from the start. */
  t: number;
  /** How far the moth is when the call goes out. */
  d: number;
  dur: number;
  /** When its echo is back at the bat. */
  echo: number;
}

/** Every call of an approach from `d0` metres at `v` metres a second, to the catch. */
export function approach(d0: number, v = 5): Pulse[] {
  const out: Pulse[] = [];
  let t = 0;
  for (;;) {
    const d = d0 - v * t;
    if (d <= CAUGHT) break;
    out.push({ t, d, dur: callLength(d), echo: t + roundTrip(d) });
    t += interval(d);
  }
  return out;
}

/** Seconds from the start of an approach to the catch. */
export const catchTime = (d0: number, v = 5) => (d0 - CAUGHT) / v;

/** The calls of an approach as sounds: sweeps from 70 to 35 kHz, slowed ten times to 7 to 3.5 kHz. */
export const approachCalls = (pulses: readonly Pulse[]): Call[] =>
  pulses.map((p) => ({ at: p.t, dur: p.dur, from: 70000, to: 35000, gain: p.d > DETECT ? 0.7 : 1 }));

const ms = (s: number) => (s >= 0.01 ? `${Math.round(s * 1000)} ms` : `${(s * 1000).toFixed(1)} ms`);
const meters = (d: number) => (d >= 1 ? `${d.toFixed(1)} m` : `${Math.round(d * 100)} cm`);

// ---- Call rate against distance (guess first) --------------------------------

// What the reader should be able to work out: the wait for each echo is what
// holds a bat's calls apart, so the rate can climb steeply only when the moth
// is very near and the wait is very short.
export const rateFigure = figure(['near'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let d = 10;
  const top = 34;
  const h = 178;
  const ax = chart({
    x: 42, y: top, w: 344, h,
    across: { from: 10, to: 0, marks: [10, 8, 6, 4, 2, 0], name: 'meters to the moth' },
    up: { from: 0, to: 230, marks: [0, 50, 100, 150, 200], name: 'calls a second, at most' },
  });
  const curve: [number, number][] = [];
  for (let x = 10; x >= 0.15; x -= 0.02) curve.push([x, callRate(x)]);
  const paint = () => {
    const r = callRate(d);
    const p = phase(d);
    const band = (from: number, to: number, color: string, a: number) => [
      svg('rect', { x: ax.X(from), y: top, width: ax.X(to) - ax.X(from), height: h, fill: color, opacity: a }),
    ];
    const name = (from: number, to: number, name: string, color: string, end = false) => LOOK.ink(end ? ax.X(to) : (ax.X(from) + ax.X(to)) / 2, end ? top - 8 : top + 16, name, { anchor: end ? 'end' : 'middle', color: LOOK.deep(color) });
    const right = ax.X(d) > 290;
    redraw(g,
      // The stages of the hunt would give the guess away. The curve is traced only as far as the moth has come.
      ...(open() ? [...band(10, DETECT, COL.soft, 0.07), ...band(DETECT, 0.8, COL.call, 0.1), ...band(0.8, 0, COL.cost, 0.22)] : []),
      ...ax.ground,
      ...(open() ? [
        name(10, DETECT, 'search', COL.soft), name(DETECT, 0.8, 'approach', COL.call), name(0.8, 0, 'buzz', COL.cost, true),
        ax.curve(curve.filter(([x]) => x >= d), COL.call, 2.8),
        svg('path', { d: `M${ax.X(d)},${ax.Y(0)} V${ax.Y(r)}`, stroke: LOOK.deep(COL.moth), 'stroke-width': 1.3 }),
        mothTop(ax.X(d), ax.Y(0) - 1, 0.75),
        ax.dot(d, r, COL.call, 6),
        LOOK.ink(ax.X(d) + (right ? -12 : 0), right ? Math.max(ax.Y(r) + 5, top + 36) : ax.Y(r) - 13, `${Math.round(r)} a second`, { as: 'title', anchor: right ? 'end' : ax.X(d) < 90 ? 'start' : 'middle' }),
      ] : []),
    );
    if (!open()) return;
    f.readout.textContent = p === 'search'
      ? `At ${meters(d)} the bat has not found the moth yet. It calls once a wingbeat, about ${WINGBEAT} times a second. Drag the slider to bring the moth in.`
      : `At ${meters(d)} each echo is back ${ms(roundTrip(d))} after its call, and the call itself lasts ${ms(callLength(d))}, so the bat can call at most ${Math.round(r)} times a second.${p === 'buzz' ? ' That is the buzz.' : d > 1 ? ' Keep going, to within a meter.' : ''}`;
    if (d <= 1) t.done();
  };
  const s = slider('Moth distance', 0.2, 10, 0.1, d, (v) => meters(v), (v) => { d = v; paint(); }, 'moth');
  // Distance falls as the slider moves right, as the bat closes in.
  s.input.style.direction = 'rtl';
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'A bat closes on a moth from 10 metres, calling again as soon as each echo is back. Where does its call rate climb most steeply?',
    options: ['Evenly, all the way in', 'In the last metre', 'In the first few metres'],
    answer: 1,
    sliders: [s],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- The approach, call by call ----------------------------------------------

export const approachFigure = figure(['catch'], (ctx, t) => {
  const SPEED = 5;
  let d0 = 6;
  let pulses = approach(d0, SPEED);
  let end = catchTime(d0, SPEED);
  let now = 0;
  const left = () => Math.max(CAUGHT, d0 - SPEED * now);
  const isCaught = () => now >= end - 1e-6;
  /** Where a moment of the hunt stands on the record. */
  const X = (s: number) => FROM + (s / end) * (TO - FROM);
  const art: Stage = stage(ART_W, ART_H, (c) => {
    const d = left();
    const k = zoom(d);
    const out: Packet[] = [];
    const back: Packet[] = [];
    let struck = 0;
    let mouth = 0.35;
    // The sound in the air now: each call is as long as it lasts, 34 cm for every millisecond.
    for (const p of pulses) {
      if (p.t > now) break;
      const [first, last] = [SOUND * (now - p.t), SOUND * (now - p.t - p.dur)];
      if (last < 0) mouth = 1;
      if (last < p.d) out.push({ x: MOTH_X - p.d * k, from: last, to: Math.min(first, p.d), dir: 1 });
      if (first > p.d && last - p.d < d) back.push({ x: MOTH_X, from: last - p.d, to: Math.min(first - p.d, d), dir: -1 });
      if (first >= p.d && last <= p.d) struck = 1;
    }
    paintHunt(c, art, { now, d, out: isCaught() ? [] : out, back: isCaught() ? [] : back, caught: isCaught(), struck, mouth });
    const buzzAt = pulses.find((p) => phase(p.d) === 'buzz');
    const w = ((TO - FROM) / end);
    paintRecord(c, pulses.map((p) => ({ x: X(p.t), w: p.dur * w, e: X(p.echo), past: p.t <= now, heard: p.echo <= now })), buzzAt ? X(buzzAt.t) : TO, X(now));
  });
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    const d = left();
    const k = zoom(d);
    const found = pulses.find((p) => p.d <= DETECT);
    const buzzAt = pulses.find((p) => phase(p.d) === 'buzz');
    const bx = X(buzzAt?.t ?? end);
    const fx = X(found && found.t > 0 ? found.t : 0);
    const every = k < 34 ? 5 : 1;
    const marks = Array.from({ length: 16 }, (_, m) => m).filter((m) => m % every === 0 && MOTH_X - m * k > 14);
    redraw(g,
      words(14, 34, isCaught() ? 'Caught' : `${Math.round(callRate(d))}`, { as: 'figure' }),
      words(15, 54, isCaught() ? `${pulses.length} calls in ${end.toFixed(1)} s` : 'calls a second'),
      isCaught() ? null : words(15, 70, `${meters(d)} to go`),
      // The view closes in with the bat, so say so.
      k / zoom(d0) >= 1.5 ? words(ART_W - 14, 100, `view ${Math.round(k / zoom(d0))}× closer`, { as: 'note', anchor: 'end' }) : null,
      ...marks.map((m) => words(MOTH_X - m * k, WATERLINE + 23, m ? `${m} m` : 'moth', { as: 'note', anchor: 'middle' })),
      k > 170 ? words(MOTH_X - 0.5 * k, WATERLINE + 23, '50 cm', { as: 'note', anchor: 'middle' }) : null,
      words(FROM, STRIP + 17, 'calls out', { color: CALL, edge: 'none' }),
      words(FROM + 66, STRIP + 17, 'echoes back', { color: ECHO, edge: 'none' }),
      words(TO, STRIP + 17, `${pulses.length} calls in ${end.toFixed(1)} s`, { as: 'note', anchor: 'end', edge: 'none' }),
      fx > 70 ? words((FROM + fx) / 2, MID + 35, 'search', { as: 'note', anchor: 'middle', edge: 'none' }) : null,
      words((fx + Math.min(bx, 346)) / 2, MID + 35, 'approach', { as: 'note', anchor: 'middle', edge: 'none' }),
      words(TO, MID + 35, 'buzz', { anchor: 'end', edge: 'none', color: BUZZ }),
      fx > 70 ? svg('path', { d: `M${fx},${MID + 22} V${MID + 36}`, stroke: CREAM, 'stroke-width': 1.2, opacity: 0.8 }) : null,
    );
    art.paint();
    const p = phase(d);
    f.readout.textContent = now === 0
      ? `The bat starts ${meters(d0)} from the moth. Press Play to run the hunt, or drag Time. Every call of the hunt is marked on the strip below.`
      : now >= end - 1e-6
      ? `Caught. From ${meters(d0)} the hunt took ${end.toFixed(1)} seconds and ${pulses.length} calls; ${pulses.filter((q) => phase(q.d) === 'buzz').length} of them came in the last ${meters(0.8)}, the buzz.`
      : p === 'search'
        ? `Searching: the moth is ${meters(d)} away, too far to return an echo the bat can hear. One call a wingbeat, about ${WINGBEAT} a second.`
        : `${p === 'buzz' ? 'Buzz' : 'Approach'}: each echo is back ${ms(roundTrip(d))} after its call, so the next call can follow almost at once. Calls now ${ms(callLength(d))} long.`;
    if (now >= end - 1e-6) t.done();
  };
  const time = slider('Time', 0, 1, 0.001, 0, (v) => `${v.toFixed(2)} s`, (v) => { now = Math.min(v, end); paint(); }, 'call');
  const reset = () => {
    pulses = approach(d0, SPEED);
    end = catchTime(d0, SPEED);
    time.input.max = String(end);
    time.set(0);
  };
  const start = slider('Bat starts', 2, 15, 0.5, d0, (v) => `${v} m from the moth`, (v) => { d0 = v; reset(); }, 'bat');
  const play = player(time, ctx, { seconds: 14 });
  const hear = playButton('Hear it, slowed 10 times', () => approachCalls(pulses));
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(hear);
  f.controls.append(start.node, play.node, time.node, row);
  reset();
  return f.node;
});

// ---- Delay-tuned cells (still) -----------------------------------------------

/** The best delays of the cells in the still, milliseconds, short to long (Suga's range runs about 0.4 to 18 ms). */
export const BEST_DELAYS = [0.4, 0.6, 0.9, 1.3, 1.9, 2.8, 4, 5.8, 8.4, 12, 18] as const;

/** The distance, metres, whose echo comes back after `ms` milliseconds. */
export const rangeOf = (delayMs: number) => (delayMs / 1000) * SOUND / 2;

/** The cell (index into BEST_DELAYS) that answers best to an echo `ms` after the call. */
export const bestCell = (delayMs: number) =>
  BEST_DELAYS.reduce((best, b, i) => (Math.abs(Math.log(b / delayMs)) < Math.abs(Math.log(BEST_DELAYS[best] / delayMs)) ? i : best), 0);

/**
 * What the reader should be able to work out: a cell that fires only for one
 * delay stands for one distance, so a row of them, short delays to long, is a
 * ruler laid out in the brain.
 */
export const delayMapStill = () => {
  const s = LOOK.still(W, 296, LOOK.dusk);
  const targets = [{ d: 0.5, name: 'moth at 50 cm' }, { d: 2, name: 'leaf at 2 m' }];
  const lit = targets.map((tg) => bestCell(roundTrip(tg.d) * 1000));
  const cellX = (i: number) => 32 + i * 33.6;
  const sx = (d: number) => 76 + d * 128;
  const [y, strip] = [64, 188];
  s.svg.append(
    // The bat, its call going out, and what each target sends back.
    batSide(54, y, 0.95, { dusk: true }),
    front(58, y, 44, NIGHT.call, 1.2, 0, 0.5, 1), front(58, y, 176, NIGHT.call, 0.8, 0, 0.15, 1),
    LOOK.cream(34, 98, 'call', { anchor: 'middle', color: NIGHT.call }),
    ...targets.flatMap((tg, k) => {
      const x = sx(tg.d);
      const c = cellX(lit[k]);
      return [
        glowDot(x, y, 7, NIGHT.echo, 0.5),
        k === 0 ? mothTop(x, y, 0.9, true) : svg('path', { d: `M${x - 13},${y + 8} Q${x - 10},${y - 14} ${x + 13},${y - 12} Q${x + 11},${y + 9} ${x - 13},${y + 8} L${x + 6},${y - 6}`, fill: LOOK.lit(COL.plant), stroke: '#2d5a22', 'stroke-width': 1 }),
        front(x, y, 30, NIGHT.echo, 1.1, Math.PI, 0.45, 1),
        LOOK.cream(x, 27, tg.name, { anchor: 'middle' }),
        LOOK.cream(x, 98, `echo after ${(roundTrip(tg.d) * 1000).toFixed(1)} ms`, { anchor: 'middle', color: NIGHT.echo }),
        svg('path', { d: `M${x},106 C${x},140 ${c},138 ${c},${strip - 17}`, fill: 'none', stroke: NIGHT.echo, 'stroke-width': 1.6, 'stroke-dasharray': '1 5', 'stroke-linecap': 'round' }),
        svg('path', { d: `M${c - 4},${strip - 22} L${c},${strip - 15} L${c + 4},${strip - 22}`, fill: 'none', stroke: NIGHT.echo, 'stroke-width': 1.6 }),
      ];
    }),
    // The strip of cortex: cells in a row by the delay they answer to.
    LOOK.pale(12, strip - 26, 'a strip of auditory cortex'),
    svg('rect', { x: 10, y: strip - 18, width: 380, height: 36, rx: 18, fill: '#c7a8e8', opacity: 0.16 }),
    ...BEST_DELAYS.flatMap((b, i) => {
      const on = lit.includes(i);
      return [
        on ? glowDot(cellX(i), strip, 9, NIGHT.echo) : svg('circle', { cx: cellX(i), cy: strip, r: 9, fill: '#8a74ab', opacity: 0.55 }),
        svg('circle', { cx: cellX(i), cy: strip, r: 3, fill: on ? '#173b45' : '#2a1d47' }),
        (on ? LOOK.cream : LOOK.pale)(cellX(i), strip + 36, b < 1 ? b.toFixed(1) : String(b), { anchor: 'middle' }),
      ];
    }),
    LOOK.cream(12, strip + 54, `near: ${Math.round(rangeOf(BEST_DELAYS[0]) * 100)} cm`),
    LOOK.pale(200, strip + 54, 'best delay, ms', { anchor: 'middle' }),
    LOOK.cream(388, strip + 54, `far: ${rangeOf(BEST_DELAYS[BEST_DELAYS.length - 1]).toFixed(1)} m`, { anchor: 'end' }),
    ...para(12, strip + 80, 'Each cell fires only when an echo follows the bat’s own call by its own delay. Distance becomes a place along the strip.', 60, { dusk: true }),
  );
  return { node: s.node };
};

export const FIGS: Record<string, FigureFactory> = {
  'buzz-rate': rateFigure,
  'buzz-approach': approachFigure,
  'buzz-delay-map': delayMapStill,
};
