// Lesson 4: why chromium makes ruby red and emerald green. A chromium atom
// in a crystal absorbs light in two bands, and where those bands fall depends
// on how hard its neighbouring oxygen atoms press on it (the crystal field).
// In ruby the oxygens pull harder and the main band sits near 555 nm, in the
// yellow-green, with a second near 405 nm, in the violet: red light and some
// blue pass, and the stone looks red. In emerald the field is weaker and the
// bands sit near 610 nm and 430 nm: green passes, and the stone looks green.
// Alexandrite falls between and changes colour with the light. The band
// positions are the usual textbook values (Nassau, The Physics and Chemistry
// of Color); the colour shown is a rough sum of the light that gets through,
// in three broad bands of the spectrum.
// Goal 'both': set the field to give ruby's red and emerald's green.

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, slider } from './kit';

/** The two absorption bands' centres (nm) for a field strength from 0 (emerald) to 1 (ruby). */
export const bands = (field: number): [number, number] => [610 - 55 * field, 430 - 25 * field];

/** The share of light at wavelength `nm` that gets through. */
export function transmit(nm: number, field: number): number {
  const [a, b] = bands(field);
  const g = (c: number, w: number, depth: number) => depth * Math.exp(-(((nm - c) / w) ** 2));
  return Math.max(0, 1 - g(a, 38, 0.95) - g(b, 28, 0.8));
}

/** The colour the light that gets through looks, as [r, g, b] from 0 to 1, from three broad bands. */
export function seenColour(field: number): [number, number, number] {
  const avg = (lo: number, hi: number) => {
    let s = 0;
    let n = 0;
    for (let x = lo; x <= hi; x += 5) { s += transmit(x, field); n++; }
    return s / n;
  };
  const r = avg(600, 690);
  const g = avg(500, 570);
  const b = avg(420, 480);
  const max = Math.max(r, g, b, 0.01);
  return [r / max, g / max, b / max];
}

/** What the colour reads as: red, green or in between. */
export function colourName(field: number): 'red' | 'green' | 'between' {
  const [r, g] = seenColour(field);
  return r > g * 1.6 ? 'red' : g > r * 1.3 ? 'green' : 'between';
}

const W = 400;
const H = 200;
const X0 = 40;
const X1 = 380;
const nmX = (nm: number) => X0 + ((nm - 400) / 300) * (X1 - X0);

/** A rough colour for a wavelength, for drawing the spectrum. */
export function spectral(nm: number): string {
  const stops: [number, number[]][] = [[400, [110, 0, 160]], [440, [40, 40, 220]], [490, [0, 170, 200]], [520, [40, 190, 60]], [570, [220, 220, 0]], [600, [250, 140, 0]], [650, [230, 30, 20]], [700, [150, 0, 0]]];
  let i = 0;
  while (i < stops.length - 2 && nm > stops[i + 1][0]) i++;
  const [a, ca] = stops[i];
  const [b, cb] = stops[i + 1];
  const t = Math.min(1, Math.max(0, (nm - a) / (b - a)));
  const c = ca.map((v, k) => Math.round(v + (cb[k] - v) * t));
  return `rgb(${c.join(',')})`;
}

export const chromiumFigure = figure(['both'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let field = 0.5;
  const seen = { red: false, green: false };

  const paint = () => {
    const parts: SVGElement[] = [label(X0, 18, 'White light in, through a crystal with a trace of chromium', { bold: true })];
    // The spectrum, dimmed where chromium absorbs.
    for (let nm = 400; nm < 700; nm += 4) {
      const tr = transmit(nm, field);
      parts.push(svg('rect', { x: nmX(nm), y: 34, width: nmX(nm + 4) - nmX(nm) + 0.5, height: 40, fill: spectral(nm) }));
      parts.push(svg('rect', { x: nmX(nm), y: 34, width: nmX(nm + 4) - nmX(nm) + 0.5, height: 40, fill: '#000', opacity: (1 - tr) * 0.92 }));
    }
    parts.push(label(X0, 90, 'violet', { size: 'small', soft: true }), label((X0 + X1) / 2, 90, 'green', { size: 'small', anchor: 'middle', soft: true }), label(X1, 90, 'red', { size: 'small', anchor: 'end', soft: true }));
    for (const c of bands(field)) parts.push(line(nmX(c), 30, nmX(c), 78, COL.ink, 1, { 'stroke-dasharray': '2 2' }));
    // The stone, in the colour of what gets through.
    const [r, gg, b] = seenColour(field);
    const fill = `rgb(${Math.round(r * 200)},${Math.round(gg * 200)},${Math.round(b * 200)})`;
    parts.push(
      svg('path', { d: 'M150,110 L250,110 L270,135 L200,190 L130,135 Z', fill, stroke: COL.ink, 'stroke-width': 1.2 }),
      line(130, 135, 270, 135, 'rgba(255,255,255,0.35)', 1), line(170, 110, 160, 135, 'rgba(255,255,255,0.3)', 1), line(230, 110, 240, 135, 'rgba(255,255,255,0.3)', 1),
      label(290, 150, 'what gets through', { size: 'small', soft: true }),
    );
    redraw(g, ...parts);
    const name = colourName(field);
    if (name === 'red') seen.red = true;
    if (name === 'green') seen.green = true;
    f.readout.textContent = name === 'red'
      ? 'Oxygens pulling hard: chromium swallows yellow-green and violet, red and some blue get through, and the stone is red, as in ruby.'
      : name === 'green'
        ? 'Oxygens pulling less: the bands slide toward the red, green gets through best, and the stone is green, as in emerald.'
        : 'In between: red and green get through about equally. Alexandrite sits here, green by daylight and red by lamplight.';
    if (seen.red && seen.green) t.done();
  };

  const s = slider('Pull of the oxygens', { min: 0, max: 1, step: 0.05, value: field, show: (v) => (v < 0.3 ? 'gently' : v > 0.7 ? 'hard' : 'moderately'), onInput: (v) => { field = v; paint(); }, color: 'chromium' });
  f.controls.append(s.node);
  paint();
  return f.node;
});
