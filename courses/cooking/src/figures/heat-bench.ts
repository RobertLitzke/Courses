// Lesson 8: heat moving into a slab of potato in boiling water, and on after
// it is lifted out. A one-dimensional slab, heated from both faces, solved by
// finite differences (explicit scheme, 40 cells across). The potato starts at
// 20 °C; in the water its faces are held at 100 °C; once lifted out they lose
// heat to 20 °C air with a surface coefficient of 15 W/m²K (still air plus a
// little evaporation, a rough figure). Thermal diffusivity of potato is
// about 1.4 × 10⁻⁷ m²/s and its conductivity about 0.55 W/mK. "Cooked" is
// taken as the centre reaching 90 °C, about where potato starch has swelled
// and the cells have softened. The square law: time to cook grows with the
// thickness squared, about 3 minutes for 1 cm and 11 for 2 cm.
// Goal 'through': after the guess, the centre of a slab 2 cm or thicker
// reaches 90 °C.

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider } from './kit';

export const ALPHA = 1.4e-7;
export const K = 0.55;
export const H_AIR = 15;
export const START = 20;
export const WATER = 100;
export const DONE = 90;
const CELLS = 40;

export interface Run {
  /** Minutes at each sample. */
  t: number[];
  /** Centre temperature at each sample, °C. */
  centre: number[];
  /** The profile across the slab at the end, °C, CELLS values. */
  profile: number[];
  /** The profile and centre temperature as it was lifted out. */
  atLift: number[];
}

/**
 * Heat a slab `cm` thick in boiling water for `inMin` minutes, then leave it
 * in air until `endMin`. Samples the centre about every 0.1 min.
 */
export function simulate(cm: number, inMin: number, endMin: number): Run {
  const L = cm / 100;
  const dx = L / CELLS;
  const dt = Math.min(0.4 * (dx * dx) / ALPHA, 2);
  const T = new Array(CELLS).fill(START);
  const out: Run = { t: [0], centre: [START], profile: T, atLift: T.slice() };
  let lifted = false;
  let next = 0.1;
  const steps = Math.ceil((endMin * 60) / dt);
  const r = (ALPHA * dt) / (dx * dx);
  for (let s = 1; s <= steps; s++) {
    const time = s * dt;
    const inWater = time <= inMin * 60;
    const N = T.slice();
    for (let i = 0; i < CELLS; i++) {
      // Each face cell exchanges with a boundary half a cell away.
      const left = i === 0 ? null : T[i - 1];
      const right = i === CELLS - 1 ? null : T[i + 1];
      const face = (inside: number) => {
        if (inWater) return 2 * (WATER - inside);
        // Air: flux h(Tair − T) through the surface, as an equivalent gradient.
        const bi = (H_AIR * dx) / K;
        return (2 * bi * (START - inside)) / (2 + bi);
      };
      const dl = left === null ? face(T[i]) : left - T[i];
      const dr = right === null ? face(T[i]) : right - T[i];
      N[i] = T[i] + r * (dl + dr);
    }
    for (let i = 0; i < CELLS; i++) T[i] = N[i];
    if (!lifted && !inWater) { lifted = true; out.atLift = T.slice(); }
    if (time / 60 >= next) {
      out.t.push(time / 60);
      out.centre.push((T[CELLS / 2 - 1] + T[CELLS / 2]) / 2);
      next += 0.1;
    }
  }
  out.profile = T.slice();
  if (!lifted) out.atLift = T.slice();
  return out;
}

/** Minutes for the centre of a slab `cm` thick, left in the water, to reach `target` °C. */
export function minutesTo(cm: number, target = DONE): number {
  const run = simulate(cm, 999, Math.max(2, cm * cm * 8));
  const i = run.centre.findIndex((c) => c >= target);
  return i < 0 ? Infinity : run.t[i];
}

/** Temperature to colour, cold blue through amber to hot red. */
export function tempColour(c: number): string {
  const f = Math.max(0, Math.min(1, (c - START) / (WATER - START)));
  const mix = (a: string, b: string, k: number) => {
    const pa = [1, 3, 5].map((j) => parseInt(a.slice(j, j + 2), 16));
    const pb = [1, 3, 5].map((j) => parseInt(b.slice(j, j + 2), 16));
    return `rgb(${pa.map((v, j) => Math.round(v + (pb[j] - v) * k)).join(',')})`;
  };
  return f < 0.5 ? mix(COL.cold, COL.warm, f * 2) : mix(COL.warm, COL.hot, (f - 0.5) * 2);
}

const W = 520;
const H = 250;
const X0 = 60;
const X1 = 470;
const SLAB_TOP = 34;
const SLAB_BOT = 84;
const PT = 112;
const PB = 220;
const sayCm = (cm: number) => `${cm.toFixed(1)} cm (${(cm / 2.54).toFixed(1)} in)`;
const sayMin = (m: number) => (m < 10 ? `${m.toFixed(1)} min` : `${Math.round(m)} min`);

export const heatBenchFigure = figure(['through'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let cm = 1;
  let inMin = 3;
  let opened = false;

  const paint = () => {
    const end = Math.max(inMin * 2, inMin + 5);
    const run = simulate(cm, inMin, end);
    const parts: SVGElement[] = [];
    // The slab at the moment it is lifted out.
    const atLift = run.atLift;
    atLift.forEach((c, i) => {
      parts.push(svg('rect', { x: X0 + (i * (X1 - X0)) / CELLS, y: SLAB_TOP, width: (X1 - X0) / CELLS + 0.5, height: SLAB_BOT - SLAB_TOP, fill: tempColour(c) }));
    });
    parts.push(
      svg('rect', { x: X0, y: SLAB_TOP, width: X1 - X0, height: SLAB_BOT - SLAB_TOP, fill: 'none', stroke: COL.ink }),
      label(X0, 22, `A potato slice ${sayCm(cm)} thick, as it comes out of the water after ${sayMin(inMin)}`, { bold: true }),
      label(X0 - 6, (SLAB_TOP + SLAB_BOT) / 2 + 4, 'water', { size: 'small', anchor: 'end', fill: COL.water }),
      label(X1 + 6, (SLAB_TOP + SLAB_BOT) / 2 + 4, 'water', { size: 'small', fill: COL.water }),
    );
    // The centre's temperature over time.
    const tx = (m: number) => X0 + (m / end) * (X1 - X0);
    const ty = (c: number) => PB - ((c - START) / (WATER - START)) * (PB - PT);
    const pts = run.t.map((m, i) => `${tx(m)},${ty(run.centre[i])}`).join(' ');
    const peak = Math.max(...run.centre);
    parts.push(
      line(X0, PB, X1, PB, COL.grid, 1),
      line(X0, ty(DONE), X1, ty(DONE), COL.good, 1, { 'stroke-dasharray': '4 3' }),
      label(X0 - 6, ty(DONE) + 4, '90 °C', { size: 'small', anchor: 'end', fill: COL.good }),
      label(X0 - 6, ty(WATER) + 4, '100 °C', { size: 'small', anchor: 'end', soft: true }),
      label(X0 - 6, PB + 4, '20 °C', { size: 'small', anchor: 'end', soft: true }),
      line(tx(inMin), PT - 6, tx(inMin), PB, COL.soft, 1, { 'stroke-dasharray': '2 3' }),
      label(tx(inMin) + 4, PT - 2, 'lifted out', { size: 'small', soft: true }),
      label(X1, PB + 16, `${sayMin(end)}`, { size: 'small', anchor: 'end', soft: true }),
      label(X0, PB + 16, 'centre temperature over time', { size: 'small', soft: true }),
      svg('polyline', { points: pts, fill: 'none', stroke: COL.hot, 'stroke-width': 2.5 }),
    );
    redraw(g, ...parts);
    const atOut = (atLift[CELLS / 2 - 1] + atLift[CELLS / 2]) / 2;
    const need = minutesTo(cm);
    f.readout.textContent = `The centre is at ${Math.round(atOut)} °C when the slice comes out and peaks at ${Math.round(peak)} °C as it rests. Left in the water, this thickness needs about ${sayMin(need)} for its centre to reach 90 °C.`;
    if (opened && cm >= 2 && peak >= DONE) t.done();
  };

  const sT = slider('Thickness', { min: 0.5, max: 6, step: 0.1, value: cm, show: sayCm, onInput: (v) => { cm = v; paint(); }, color: 'starch' });
  const sM = slider('Lift out after', { min: 0.5, max: 90, step: 0.5, value: inMin, scale: 'log', show: sayMin, onInput: (v) => { inMin = v; paint(); }, color: 'hot' });
  f.controls.append(sT.node, sM.node);
  paint();
  guessFirst(t, f, {
    ask: 'The centre of a 1 cm potato slice in boiling water reaches 90 °C in about 3 minutes. About how long for a 2 cm slice?',
    options: ['About 6 minutes', 'About 11 minutes', 'About 25 minutes'],
    answer: 1,
    sliders: [sT, sM],
    after: () => { opened = true; paint(); },
  });
  return f.node;
});
