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
import { gem } from './gem-colours';
import { redraw } from 'didactics/draw';
import { COL, figure, slider } from './kit';
import { CREAM, DUSK, cream, frame, mix, pale } from './art';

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
const H = 262;
const X0 = 20;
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
  const f = frame(W, H, 3, DUSK);
  const g = svg('g');
  f.svg.append(g);
  let field = 0.5;
  const seen = { red: false, green: false };

  const paint = () => {
    const parts: SVGElement[] = [];
    // The chromium atom among its six oxygens, drawn nearer as they pull harder.
    const [ax, ay] = [74, 78];
    const far = 47 - 15 * field;
    const oxygens = [[0, -1], [1, 0], [0, 1], [-1, 0], [0.62, -0.45], [-0.62, 0.45]];
    for (const [dx, dy] of oxygens) parts.push(svg('line', { x1: ax, y1: ay, x2: ax + dx * far, y2: ay + dy * far, stroke: CREAM, 'stroke-width': 1.5 + 2.5 * field, opacity: 0.45 }));
    for (const [dx, dy] of oxygens) parts.push(svg('circle', { cx: ax + dx * far, cy: ay + dy * far, r: 9.5, fill: mix(COL.oxygen, '#ffffff', 0.12) }), svg('circle', { cx: ax + dx * far - 3, cy: ay + dy * far - 3, r: 2.6, fill: '#ffffff', opacity: 0.45 }));
    parts.push(svg('circle', { cx: ax, cy: ay, r: 11, fill: COL.chromium }), cream(ax, ay + 4.5, 'Cr', { anchor: 'middle' }), cream(136, 46, 'chromium', { color: '#8fe0b5' }), cream(136, 63, 'between oxygens', { color: '#f0a8a2' }));
    // The stone, in the colour of what gets through, and where it stands between the two gems.
    const [r, gg, b] = seenColour(field);
    // The eye reads the difference between the bands more strongly than their ratio.
    const hex = (v: number) => Math.round(v ** 2.6 * 215).toString(16).padStart(2, '0');
    const fill = `#${hex(r)}${hex(gg)}${hex(b * 0.62)}`;
    parts.push(gem(312, 64, fill, 2.3));
    const sx = (v: number) => 252 + v * 120;
    parts.push(svg('line', { x1: sx(0), x2: sx(1), y1: 118, y2: 118, stroke: CREAM, opacity: 0.4 }), svg('circle', { cx: sx(field), cy: 118, r: 4.5, fill: CREAM }),
      pale(sx(0) - 6, 136, 'emerald', { color: '#8fe0b5' }), pale(sx(1) + 6, 136, 'ruby', { anchor: 'end', color: '#ff9f9f' }));
    // The light that gets through: a full-height spectrum with the parts chromium takes bitten out.
    const [base, tall] = [238, 82];
    parts.push(cream(X0, base - tall - 8, 'light that gets through', { as: 'title' }));
    for (let nm = 400; nm < 700; nm += 3) {
      const w = nmX(nm + 3) - nmX(nm) + 0.4;
      const tr = transmit(nm, field);
      parts.push(svg('rect', { x: nmX(nm), y: base - tall, width: w, height: tall, fill: spectral(nm), opacity: 0.16 }), svg('rect', { x: nmX(nm), y: base - tall * tr, width: w, height: tall * tr, fill: spectral(nm) }));
    }
    for (const c of bands(field)) parts.push(cream(Math.max(X0 + 24, nmX(c)), base - tall + 17, 'taken', { anchor: 'middle' }));
    parts.push(pale(X0, base + 16, 'violet'), pale(nmX(535), base + 16, 'green', { anchor: 'middle' }), pale(X1, base + 16, 'red', { anchor: 'end' }));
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
