// Lesson 21: oil poured into one egg yolk while whisking by hand. The whisk
// can break oil into droplets, and the yolk's emulsifiers coat them, only so
// fast; that rate grows as the emulsion builds, because each new drop of oil
// is sheared against a thicker sauce. Oil poured faster than that collects as
// free oil, and once enough has pooled the droplets run together and the
// sauce splits.
//
// Rough coefficients, chosen so that a steady pour of about half a millilitre
// a second (a few drops at a time) holds from the start, a thin stream of
// 1 ml a second splits within the first spoonful, and after the first 30 ml
// the pour can rise to a few millilitres a second. Not a fluid-dynamics model.
//
// What it is for: working out why the first oil goes in by drops and the rest
// can go in a stream. The whisk takes up oil only so fast, and faster as the
// sauce thickens; whatever arrives above that speed pools. A marquee: the bowl
// is cut open (split-rescue-art.ts) with a lens on the sauce, over two charts,
// the oil in the bowl over time and the pour's speed against the whisk's. The
// reader sets the pour and plays it; nothing is guessed.
// Goal 'hold': all the oil in, the last of it at 2 ml a second or more.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { stage, stir, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { COL, figure, frame, player, slider } from './kit';
import { LOOK } from './look';
import { COUNTER, H, LENS, paintBowl, W, type Moment } from './split-rescue-art';

export const OIL = 150;
export const WATER = 30;
export const FIRST = 30;
const DT = 0.25;

export interface PourRun {
  /** Seconds at each sample. */
  t: number[];
  /** Oil held as coated droplets, ml. */
  held: number[];
  /** Oil not yet broken up and coated, ml. */
  free: number[];
  /** Millilitres poured when the sauce split, or -1 if it held. */
  splitAt: number;
  /** Seconds to pour everything (or to the split). */
  seconds: number;
}

/** How fast the whisk and yolk can take up oil, ml a second, with `held` ml already emulsified. */
export const capacity = (held: number) => 0.15 + 0.06 * held;

/** Pour `OIL` ml into one yolk: `first` ml/s for the first 30 ml, then `rest` ml/s. */
export function pour(first: number, rest: number): PourRun {
  const out: PourRun = { t: [0], held: [0], free: [0], splitAt: -1, seconds: 0 };
  let held = 0;
  let free = 0;
  let poured = 0;
  let t = 0;
  while ((poured < OIL || free > 0.01) && t < 3600) {
    const rate = poured < FIRST ? first : rest;
    const add = Math.min(rate * DT, OIL - poured);
    poured += add;
    free += add;
    const take = Math.min(free, capacity(held) * DT);
    free -= take;
    held += take;
    t += DT;
    if (free > 0.15 * (held + WATER) + 1) {
      out.splitAt = poured;
      out.t.push(t);
      out.held.push(0);
      out.free.push(held + free);
      break;
    }
    out.t.push(t);
    out.held.push(held);
    out.free.push(free);
  }
  out.seconds = t;
  return out;
}

const sayRate = (v: number) => (v < 1 ? `${v.toFixed(2)} ml/s (${v <= 0.25 ? 'drops' : 'a thread'})` : `${v.toFixed(1)} ml/s (a stream)`);
const sayTime = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
const sayMl = (v: number) => (v < 9.95 ? v.toFixed(1) : v.toFixed(0));
const speed = (v: number) => (v < 1 ? v.toFixed(2) : v.toFixed(1));
/** At most this many points to a line. */
const POINTS = 160;

export const splitRescueFigure = figure(['hold'], (ctx, t) => {
  let first = 1;
  let rest = 1;
  /** How far through the pour, 0 to 1. */
  let share = 0.6;
  let stirred = 0;
  let run = pour(first, rest);
  const { ink, soft } = LOOK;
  const OILY = LOOK.deep(COL.oil);
  const YOU = LOOK.deep(COL.you);
  const BAD = LOOK.deep(COL.bad);
  const ABLE = '#5d6a35';

  const index = () => Math.round(share * (run.t.length - 1));
  const split = () => run.splitAt >= 0 && share >= 1;
  const moment = (): Moment => {
    const i = index();
    // At the split the coated drops are lost, but the bowl holds what it held.
    const poured = run.held[i] + run.free[i];
    return { held: split() ? 0 : run.held[i], free: run.free[i], poured, all: OIL, water: WATER, rate: poured >= OIL - 1e-6 || split() || share >= 1 ? 0 : poured < FIRST ? first : rest, split: split(), run: stirred };
  };
  const art: Stage = stage(W, H, (c: Ctx) => paintBowl(c, art, moment()), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const [chart, over] = [svg('g'), svg('g')];
  art.svg.append(chart, over);

  const top = COUNTER + 40;
  const h = 86;
  const speeds = axes(LOOK, { x: 268, y: top, w: 118, h, across: { from: 0, to: OIL, marks: [0, 75, OIL], name: 'ml of oil poured' }, up: { from: 0.05, to: 12, log: true, marks: [0.1, 1, 10] } });
  let bowl = axes(LOOK, { x: 42, y: top, w: 178, h, across: { from: 0, to: 60, marks: [] }, up: { from: 0, to: OIL, marks: [0, 75, 150] } });
  const able: Pt[] = Array.from({ length: 61 }, (_, i) => [i * 2.5, capacity(i * 2.5)]);

  const drawChart = () => {
    const last = run.t.length - 1;
    const step = Math.max(1, Math.floor(last / POINTS));
    const every = run.t.map((_, i) => i).filter((i) => i % step === 0 || i === last);
    const to = Math.max(run.seconds, 10);
    bowl = axes(LOOK, { x: 42, y: top, w: 178, h, across: { from: 0, to, marks: [[0, '0'], [to, sayTime(to)]], name: 'time' }, up: { from: 0, to: OIL, marks: [0, 75, 150] } });
    const line = (ys: readonly number[], keep = every): Pt[] => keep.map((i) => [run.t[i], ys[i]]);
    const whole = run.splitAt < 0 ? every : every.filter((i) => i < last);
    const steps: Pt[] = [[0, first], [FIRST, first], [FIRST, rest], [OIL, rest]];
    redraw(chart,
      ...bowl.ground,
      ink(14, top - 14, 'Oil in the bowl, ml'),
      bowl.between(line(run.held, whole), whole.map((i) => [run.t[i], 0]), COL.rich, 0.4),
      bowl.curve(line(run.held, whole), LOOK.deep(COL.rich), 1.3),
      bowl.curve(line(run.free), OILY, 2.6),
      ...(run.splitAt < 0
        ? []
        : [svg('path', { d: `M${bowl.X(run.seconds)},${top} V${top + h}`, stroke: BAD, 'stroke-width': 1.4, 'stroke-dasharray': '4 4' }), ink(bowl.X(run.seconds) + (run.seconds > to * 0.6 ? -6 : 6), top + 54, `splits at ${run.splitAt.toFixed(0)} ml`, { anchor: run.seconds > to * 0.6 ? 'end' : 'start', color: BAD, edge: '#f4f5ea' })]),
      ...speeds.ground,
      ink(W - 14, top - 14, 'Speed, ml a second', { anchor: 'end' }),
      speeds.between(able, able.map(([x]) => [x, 0.05]), ABLE, 0.2),
      speeds.curve(able, ABLE, 2.4),
      speeds.curve(steps, YOU, 2.6),
    );
  };

  const drawNow = () => {
    const m = moment();
    const i = index();
    const can = capacity(m.held);
    const done = share >= 1 && !m.split;
    const pooling = !m.split && m.free > 0.3;
    const state = m.split ? 'Split' : done ? 'Thick and glossy' : pooling ? 'Oil is pooling' : m.poured < 0.5 ? 'One yolk' : 'Holding';
    const at = Math.min(OIL, m.poured);
    redraw(over,
      ink(14, 36, `${m.poured.toFixed(0)} ml`, { as: 'figure' }),
      soft(14, 54, `of ${OIL} ml of oil, ${sayTime(run.t[i])} in`),
      ink(W - 14, 26, state, { as: 'title', anchor: 'end', ...(m.split ? { color: BAD } : {}) }),
      soft(W - 14, 43, m.rate ? `pour: ${speed(m.rate)} ml a second` : 'pour: stopped', { anchor: 'end', color: YOU }),
      soft(W - 14, 59, m.split ? 'the drops run together' : `whisk takes ${speed(can)}`, { anchor: 'end' }),
      soft(LENS.x, LENS.y - LENS.r - 9, 'up close', { anchor: 'middle' }),
      ink(LENS.x, LENS.y + LENS.r + 17, `${m.split ? 0 : sayMl(m.held)} ml coated`, { anchor: 'middle' }),
      soft(LENS.x, LENS.y + LENS.r + 32, `${sayMl(m.free)} ml free oil`, { anchor: 'middle', color: OILY }),
      svg('path', { d: `M${bowl.X(run.t[i])},${top - 4} V${top + h}`, stroke: LOOK.color.ink, 'stroke-width': 1.2, opacity: 0.7 }),
      ink(48, top + 16, 'line: free oil', { color: OILY, edge: '#f4f5ea' }),
      ink(48, top + 32, 'fill: held in the sauce', { color: LOOK.deep(COL.rich), edge: '#f4f5ea' }),
      ...(m.split ? [] : [bowl.dot(run.t[i], m.held, COL.rich)]),
      bowl.dot(run.t[i], m.free, COL.oil),
      speeds.dot(at, capacity(at), ABLE),
      ...(m.rate ? [speeds.dot(at, m.rate, COL.you, 5)] : []),
      soft(speeds.X(OIL) - 6, top + h - 8, 'whisk keeps up', { anchor: 'end', color: '#46502b' }),
    );
    f.readout.textContent = m.split
      ? `Split after ${run.splitAt.toFixed(0)} ml. Oil arrived faster than the whisk could break it into drops and the yolk could coat them; the free oil pooled, and the drops already made ran together into it.`
      : done
        ? `All ${OIL} ml in after ${sayTime(run.seconds)}, thick and glossy. ${rest < 2 ? 'The sauce could have taken the last of it faster.' : 'The thicker sauce took up oil faster as it built, so the pour could finish in a stream.'}`
        : pooling
          ? `The pour is ahead of the whisk, which has ${sayMl(m.free)} ml of loose oil to catch up on. It splits if that passes about ${sayMl(0.15 * (m.held + WATER) + 1)} ml.`
          : `Each bit of oil is broken up and coated before the next arrives. With ${sayMl(m.held)} ml in, the whisk can take ${speed(can)} ml a second.`;
    art.paint();
    if (done && rest >= 2) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { stirred += dt; art.flow(); });
  const change = () => { run = pour(first, rest); drawChart(); sT.set(sT.value()); motion.wake(); };

  const sFirst = slider('Pour for the first 30 ml', { min: 0.05, max: 8, step: 0.05, value: first, scale: 'log', show: sayRate, onInput: (v) => { first = v; change(); }, color: 'you' });
  const sRest = slider('Pour for the rest', { min: 0.05, max: 8, step: 0.05, value: rest, scale: 'log', show: sayRate, onInput: (v) => { rest = v; change(); }, color: 'you' });
  const sT = slider('Time pouring', { min: 0, max: 1000, step: 1, value: share * 1000, show: (v) => sayTime(run.t[Math.round((v / 1000) * (run.t.length - 1))]), onInput: (v) => {
    stirred += Math.min(0.05, Math.abs(v / 1000 - share) * 4);
    share = v / 1000;
    drawNow();
    motion.wake();
  }, color: 'rich' });
  f.controls.append(sFirst.node, sRest.node, player(sT, ctx, { seconds: 12 }).node, sT.node);
  drawChart();
  drawNow();
  return f.node;
});
