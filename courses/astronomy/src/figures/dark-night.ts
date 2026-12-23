// Lesson 22, Why is the night sky dark?: the Big Bang's afterglow, cooling from
// a star's surface to microwaves as the universe ages, against COBE's
// measurement. The sky that fills with stars is painted in olbers.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { planck } from './light';
import { INKS, LOOK } from './look';

const W = 400;

// ---- The afterglow cooling (live) ------------------------------------------------------------

/** The afterglow's temperature, kelvin, when the universe was `years` old (it cools as the universe stretches). */
export const glowTemp = (years: number) => 2.725 * (13.8e9 / years) ** (2 / 3);

/** Wavelengths across the plot, nm, on a log scale: 100 nm to 10 mm. */
const L0 = 2;
const L1 = 7;

export const afterglowFigure = figure(['today'], (_ctx, t) => {
  const f = LOOK.frame(W, 278, 4);
  const g = svg('g');
  const a = axes(LOOK, {
    x: 14, y: 70, w: 372, h: 150,
    across: { from: 10 ** L0, to: 10 ** L1, log: true, marks: [[1e3, '1 µm'], [1e4, '10 µm'], [1e5, '0.1 mm'], [1e6, '1 mm'], [1e7, '1 cm']].map(([v, n]) => [v as number, n === '1 cm' ? '' : (n as string)] as const), name: 'wavelength, by steps of ten' },
    up: { from: 0, to: 1.12, marks: [] },
  });
  const band = (from: number, to: number, name: string, color: string, x?: number) => [
    svg('rect', { x: a.X(from), y: 70, width: a.X(to) - a.X(from), height: 150, fill: color, opacity: 0.16 }),
    LOOK.soft(x ?? (a.X(from) + a.X(to)) / 2, 64, name, { anchor: 'middle' }),
  ];
  f.svg.append(
    ...a.ground,
    ...band(380, 750, 'visible', '#e0a92e'), ...band(750, 1e6, 'infrared', COL.cool), ...band(1e6, 1e7, 'microwaves', COL.hot),
    LOOK.soft(386, 238, '1 cm', { anchor: 'end' }), LOOK.soft(14, 238, '100 nm'), g,
  );
  let logYears = Math.log10(380000);
  let guessed = false;
  // Light per step of the log scale, scaled to its own peak, which is at 3.67 mm·K over the temperature.
  const top = (temp: number) => 3.67e6 / temp;
  const shape = (nm: number, temp: number) => (nm * planck(nm, temp)) / (top(temp) * planck(top(temp), temp));
  const paint = () => {
    const temp = glowTemp(10 ** logYears);
    // Scaled to its own peak (the real glow also fades as it cools).
    const pts: Pt[] = Array.from({ length: 201 }, (_, i) => { const nm = 10 ** (L0 + ((L1 - L0) * i) / 200); return [nm, shape(nm, temp)]; });
    const rose = LOOK.deep(COL.model);
    const parts: SVGElement[] = [LOOK.ink(14, 24, `The afterglow at ${sig(temp, 3)} K`, { as: 'title' }), LOOK.soft(14, 41, 'Each curve is drawn as tall as the next: only its place moves.'), a.between(pts, [[10 ** L0, 0], [10 ** L1, 0]], rose, 0.14)];
    // COBE's measurements: the curve for 2.725 K, sampled where FIRAS measured, 0.5 to 5 mm. Not before the guess, which they answer.
    if (guessed) {
      for (let mm = 0.5; mm <= 5; mm *= 1.2) parts.push(a.dot(mm * 1e6, shape(mm * 1e6, 2.725), INKS.ink, 3.6));
      parts.push(svg('circle', { cx: 20, cy: 263, r: 3.6, fill: INKS.ink }), LOOK.ink(30, 267, 'measured by COBE, 1990'));
    }
    parts.push(a.curve(pts, rose));
    redraw(g, ...parts);
    if (!guessed) return;
    const yrs = 10 ** logYears;
    const now = temp < 2.9;
    const age = yrs >= 1e9 ? `${sig(yrs / 1e9, 3)} billion years` : yrs >= 1e6 ? `${sig(yrs / 1e6, 2)} million years` : `${(Math.round(yrs / 1000) * 1000).toLocaleString('en-US')} years`;
    f.readout.textContent = now
      ? `At ${age}, the glow is ${sig(temp, 3)} degrees above absolute zero, brightest at about a millimetre: microwaves. It sits exactly on COBE’s measurements.`
      : `At ${age}, the afterglow is at ${sig(temp, 2)} K, brightest at ${sig(top(temp) / 1000, 2)} µm. ${temp > 2000 ? 'As hot as a cool star’s surface.' : 'Stretched with the universe, it is cooling.'} Bring it to today.`;
    if (now && t.goal === 'today') t.done();
  };
  const s = slider('Age of the universe', Math.log10(380000), Math.log10(13.8e9), 0.01, logYears, (v) => {
    const y = 10 ** v;
    return y >= 1e9 ? `${sig(y / 1e9, 3)} billion yr` : y >= 1e6 ? `${sig(y / 1e6, 2)} million yr` : `${sig(y / 1000, 3)} thousand yr`;
  }, (v) => { logYears = v; paint(); }, 'model');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: '380,000 years after the start, the universe glowed as hot as a cool star’s surface. What has become of that light today? Guess first.',
    options: ['It is still orange, only fainter', 'It has cooled into microwaves', 'It is gone'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Let the universe age and stretch, and follow its first light to today.`;
    },
  });
  return f.node;
});
