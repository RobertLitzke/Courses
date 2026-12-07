// Lesson 2: how far salt gets into a slice in a given time. A slab of food
// (an aubergine slice, a block of tofu) is salted on both faces and salt
// diffuses inward. The concentration across the slab, as a fraction of the
// surface concentration, is the textbook series for a slab with both faces
// held at a fixed value:
//   C/Cs = 1 − (4/π) Σ (−1)^n/(2n+1) · exp(−(2n+1)²π²Dt/L²) · cos((2n+1)πx/L)
// with x measured from the middle and L the thickness. D, the diffusion
// coefficient of salt in wet plant tissue, is taken as 1 × 10⁻⁹ m²/s, close
// to salt in water; real foods vary, so the hours are rough. What holds for
// any D is the square law: the time to reach the middle grows with the
// thickness squared. Lesson 8's heat bench uses the same series with heat's
// much larger diffusivity.
// Goal 'through': after the guess, get the middle of a slice 2 cm or thicker
// to half the surface saltiness.

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, tint } from './kit';

/** Salt's diffusion coefficient in wet plant tissue, m²/s (rough). */
export const D_SALT = 1e-9;

/** Concentration as a fraction of the surface's at x (m from the middle) in a slab L m thick after t s. */
export function slabConc(x: number, L: number, t: number, D = D_SALT): number {
  if (t <= 0) return Math.abs(x) >= L / 2 ? 1 : 0;
  let sum = 0;
  for (let n = 0; n < 60; n++) {
    const k = 2 * n + 1;
    const term = ((n % 2 === 0 ? 1 : -1) / k) * Math.exp((-k * k * Math.PI * Math.PI * D * t) / (L * L)) * Math.cos((k * Math.PI * x) / L);
    sum += term;
    if (Math.abs(term) < 1e-9) break;
  }
  return Math.min(1, Math.max(0, 1 - (4 / Math.PI) * sum));
}

/** Seconds for the middle of a slab L m thick to reach half the surface concentration. */
export function halfTime(L: number, D = D_SALT): number {
  // The first term dominates by then: 1 − (4/π)e^(−a) = 0.5.
  const a = Math.log(8 / Math.PI);
  return (a * L * L) / (Math.PI * Math.PI * D);
}

const W = 520;
const H = 220;
const X0 = 60;
const X1 = 460;
const TOP = 44;
const BOT = 110;
const PLOT_TOP = 130;
const PLOT_BOT = 200;

/** Time in words: minutes under two hours, else hours. */
export function sayTime(s: number): string {
  const min = s / 60;
  if (min < 120) return `${Math.round(min)} min`;
  const h = min / 60;
  return h < 10 ? `${h.toFixed(1)} h` : `${Math.round(h)} h`;
}
const sayThick = (cm: number) => `${cm.toFixed(1)} cm (${(cm / 2.54).toFixed(2)} in)`;

export const saltBenchFigure = figure(['through'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let cm = 1;
  let min = 30;
  let opened = false;

  const paint = () => {
    const L = cm / 100;
    const s = min * 60;
    // The slab is drawn at a fixed width; thickness is in the label and the profile's scale.
    const cells = 48;
    const parts: SVGElement[] = [];
    for (let i = 0; i < cells; i++) {
      const xm = ((i + 0.5) / cells - 0.5) * L;
      const c = slabConc(xm, L, s);
      parts.push(svg('rect', { x: X0 + (i * (X1 - X0)) / cells, y: TOP, width: (X1 - X0) / cells + 0.5, height: BOT - TOP, fill: tint(COL.salt, 0.08 + 0.85 * c) }));
    }
    parts.push(
      svg('rect', { x: X0, y: TOP, width: X1 - X0, height: BOT - TOP, fill: 'none', stroke: COL.ink, 'stroke-width': 1 }),
      label(X0 - 8, (TOP + BOT) / 2 + 4, 'salt', { size: 'small', anchor: 'end', fill: COL.salt, bold: true }),
      label(X1 + 8, (TOP + BOT) / 2 + 4, 'salt', { size: 'small', fill: COL.salt, bold: true }),
      line((X0 + X1) / 2, TOP - 4, (X0 + X1) / 2, BOT + 4, COL.soft, 1, { 'stroke-dasharray': '3 3' }),
      label((X0 + X1) / 2, TOP - 8, 'middle', { size: 'small', anchor: 'middle', soft: true }),
      label(X0, 22, `A slice ${sayThick(cm)} thick, salted on both faces, after ${sayTime(s)}`, { bold: true }),
    );
    // The profile: concentration across the slice.
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const xm = (i / 80 - 0.5) * L;
      const c = slabConc(xm, L, s);
      pts.push(`${X0 + (i / 80) * (X1 - X0)},${PLOT_BOT - c * (PLOT_BOT - PLOT_TOP)}`);
    }
    parts.push(
      line(X0, PLOT_BOT, X1, PLOT_BOT, COL.grid, 1),
      line(X0, PLOT_TOP, X1, PLOT_TOP, COL.grid, 1),
      line(X0, (PLOT_TOP + PLOT_BOT) / 2, X1, (PLOT_TOP + PLOT_BOT) / 2, COL.grid, 1, { 'stroke-dasharray': '2 4' }),
      label(X0 - 6, PLOT_TOP + 4, '100%', { size: 'small', anchor: 'end', soft: true }),
      label(X0 - 6, (PLOT_TOP + PLOT_BOT) / 2 + 4, '50%', { size: 'small', anchor: 'end', soft: true }),
      label(X0 - 6, PLOT_BOT + 4, '0%', { size: 'small', anchor: 'end', soft: true }),
      svg('polyline', { points: pts.join(' '), fill: 'none', stroke: COL.salt, 'stroke-width': 2.5 }),
    );
    redraw(g, ...parts);
    const mid = slabConc(0, L, s);
    const half = halfTime(L);
    f.readout.textContent = `The middle has ${Math.round(mid * 100)}% of the salt at the faces. At this thickness the middle reaches half in about ${sayTime(half)}; double the thickness and that becomes four times as long.`;
    if (opened && cm >= 2 && mid >= 0.5) t.done();
  };

  const sT = slider('Thickness', { min: 0.5, max: 4, step: 0.1, value: cm, show: sayThick, onInput: (v) => { cm = v; paint(); }, color: 'salt' });
  const sM = slider('Time after salting', { min: 5, max: 2880, step: 1, value: min, scale: 'log', show: (v) => sayTime(v * 60), onInput: (v) => { min = v; paint(); }, color: 'salt' });
  f.controls.append(sT.node, sM.node);
  paint();
  guessFirst(t, f, {
    ask: 'Salt takes about 2½ hours to reach halfway into the middle of a 1 cm slice. About how long for a 2 cm slice?',
    options: ['About 5 hours', 'About 10 hours', 'About 20 hours'],
    answer: 1,
    sliders: [sT, sM],
    after: () => { opened = true; paint(); },
  });
  return f.node;
});
