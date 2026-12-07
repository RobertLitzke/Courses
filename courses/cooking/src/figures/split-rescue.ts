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

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, tint } from './kit';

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

const W = 520;
const H = 220;
const X0 = 56;
const X1 = 480;
const PT = 36;
const PB = 180;
const sayRate = (v: number) => (v < 1 ? `${v.toFixed(2)} ml a second${v <= 0.25 ? ' (drops)' : v < 1 ? ' (a thread)' : ''}` : `${v.toFixed(1)} ml a second (a stream)`);
const sayTime = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);

export const splitRescueFigure = figure(['hold'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let first = 1;
  let rest = 1;
  let opened = false;

  const paint = () => {
    const run = pour(first, rest);
    const span = Math.max(60, run.seconds);
    const tx = (s: number) => X0 + (s / span) * (X1 - X0);
    const ty = (ml: number) => PB - (ml / OIL) * (PB - PT);
    const parts: SVGElement[] = [
      label(X0, 18, `${OIL} ml of oil into one yolk, whisked by hand`, { bold: true }),
      line(X0, PB, X1, PB, COL.grid, 1),
      label(X0 - 6, ty(OIL) + 4, `${OIL} ml`, { size: 'small', anchor: 'end', soft: true }),
      label(X0 - 6, PB + 4, '0', { size: 'small', anchor: 'end', soft: true }),
      label(X0, PB + 18, 'time', { size: 'small', soft: true }),
      label(X1, PB + 18, sayTime(span), { size: 'small', anchor: 'end', soft: true }),
    ];
    const heldPts = run.t.map((s, i) => `${tx(s)},${ty(run.held[i])}`);
    parts.push(svg('polygon', { points: `${X0},${PB} ${heldPts.join(' ')} ${tx(run.seconds)},${PB}`, fill: tint(COL.rich, 0.45), stroke: COL.rich }));
    parts.push(svg('polyline', { points: run.t.map((s, i) => `${tx(s)},${ty(run.free[i])}`).join(' '), fill: 'none', stroke: COL.oil, 'stroke-width': 2.5 }));
    parts.push(label(X1 - 4, PT + 12, 'held in the sauce', { size: 'small', anchor: 'end', fill: COL.rich, bold: true }));
    parts.push(label(X1 - 4, PT + 28, 'free oil', { size: 'small', anchor: 'end', fill: COL.oil, bold: true }));
    if (run.splitAt >= 0) {
      parts.push(line(tx(run.seconds), PT, tx(run.seconds), PB, COL.bad, 1.5, { 'stroke-dasharray': '4 3' }));
      parts.push(label(tx(run.seconds) + 4, PB - 8, 'split', { size: 'small', fill: COL.bad, bold: true }));
    }
    redraw(g, ...parts);
    f.readout.textContent = run.splitAt >= 0
      ? `Split after ${run.splitAt.toFixed(0)} ml. Oil arrived faster than the whisk could break it into drops and the yolk could coat them; the free oil pooled, and the drops already made ran together into it.`
      : `All ${OIL} ml in after ${sayTime(run.seconds)}, thick and glossy. Each drop was coated before the next arrived, and the thicker sauce took up oil faster as it built.`;
    if (opened && run.splitAt < 0 && rest >= 2) t.done();
  };

  const sFirst = slider('Pour for the first 30 ml', { min: 0.05, max: 8, step: 0.05, value: first, scale: 'log', show: sayRate, onInput: (v) => { first = v; paint(); }, color: 'oil' });
  const sRest = slider('Pour for the rest', { min: 0.05, max: 8, step: 0.05, value: rest, scale: 'log', show: sayRate, onInput: (v) => { rest = v; paint(); }, color: 'oil' });
  f.controls.append(sFirst.node, sRest.node);
  paint();
  guessFirst(t, f, {
    ask: 'Oil goes into one yolk in a steady thin stream, about 1 ml a second, from the very start. What happens?',
    options: ['It thickens and holds', 'It splits within the first spoonful', 'It holds until most of the oil is in, then splits'],
    answer: 1,
    sliders: [sFirst, sRest],
    after: () => { opened = true; paint(); },
  });
  return f.node;
});
