// Lesson 4, Pitch from a voltage: pin 5 moving the levels, how the 555's
// pitch follows that voltage against a synth's one volt per octave, and a
// second, slow 555 driving pin 5 for a siren or a vibrato (its scene is in
// siren.ts).
//
// For 'cv': feeling why a lower voltage gives a higher note, by watching what
// the capacitor has to climb. The levels it would run between are drawn before
// the guess; the scope shows the same 12 milliseconds whatever the note, so
// shorter climbs crowd together. The pitch curve is kept back until then.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { RATE, speaker } from '../audio';
import { capAt, cents, hz, levels, outAt, render, sirenCv, sirenPitch, timing, VCC, type Astable, type Siren, type Tap } from '../circuit';
import { COL, figure, guessFirst, names, scope, slider } from './kit';
import { LOOK } from './look';

const W = 400;

/** The audio 555 of this lesson: R1 large and R2 small, so most of each cycle is filling, and pin 5 has a long leg to work on. */
export const FAST: Astable = { r1: 10e3, r2: 1e3, c: 470e-9 };

/** The pitch with pin 5 at `cv` volts. */
export const pitchAt = (cv: number) => timing({ ...FAST, cv }).freq;

/** Pin 5 left alone. */
export const OWN = (2 / 3) * VCC;

export const cvFigure = figure(['octave'], (ctx, t) => {
  const f = LOOK.frame(W, 302, 4);
  const g = svg('g');
  f.svg.append(g);
  let cv = OWN;
  const plot = axes(LOOK, { x: 48, y: 192, w: 332, h: 70,
    across: { from: 1, to: 8, marks: [[1, '1 V'], [2, '2 V'], [3, '3 V'], [4, '4 V'], [5, '5 V'], [6, '6 V'], [7, '7 V'], [8, '8 V']], name: 'voltage on pin 5' },
    up: { from: 100, to: 1600, log: true, marks: [100, 200, 400, 800, [1600, '1600']], name: 'the note, Hz' } });
  const curve: [number, number][] = [];
  for (let v = 1; v <= 8; v += 0.05) curve.push([v, pitchAt(v)]);
  const ACROSS = 0.012;
  const paint = () => {
    const a: Astable = { ...FAST, cv };
    const tm = timing(a);
    const { hi, lo } = levels(a);
    const shown = open();
    const seen = (at: typeof outAt) => Array.from({ length: 900 }, (_, i) => at(a, (i / 899) * ACROSS));
    const y5 = 14 + 122 - (cv / VCC) * 122;
    redraw(g,
      ...scope(48, 14, 306, 122, [
        { v: seen(outAt), color: COL.out, width: 1.6, faint: true },
        { v: seen(capAt), color: COL.cap, width: 2.6 },
      ], { levels: [lo], time: '12 ms across' }),
      ...(shown ? [] : [3, 1.5].map((v) => line(48, y5 + ((OWN - v) / VCC) * 122, 354, y5 + ((OWN - v) / VCC) * 122, COL.cv, 1.8, { 'stroke-dasharray': '5 4' }))),
      ...(shown ? [] : [LOOK.ink(358, y5 + (4.5 / VCC) * 122 + 4, '1.5 V', { color: LOOK.deep(COL.cv) })]),
      line(48, y5, 354, y5, COL.cv, 2.4),
      LOOK.ink(358, y5 + 4, `${hi.toFixed(1)} V`, { color: LOOK.deep(COL.cv) }),
      ...names(12, 153, [{ text: 'capacitor', color: COL.cap }, { text: 'pin 3', color: COL.out }, { text: 'pin 5', color: COL.cv }]),
      ...plot.ground,
      ...(shown ? [plot.curve(curve, LOOK.color.ink), plot.curve([[OWN, 100], [OWN, pitchAt(OWN)]], LOOK.color.soft, 1.2, '4 3'), plot.dot(cv, tm.freq, COL.cv, 5.5)] : [LOOK.soft(218, 231, 'Guess first', { anchor: 'middle' })]),
    );
    if (!open()) return;
    const off = cents(tm.freq, pitchAt(OWN));
    const oct = off / 1200;
    f.readout.textContent = `Pin 5 at ${cv.toFixed(2)} V: the capacitor fills from ${lo.toFixed(2)} to ${hi.toFixed(2)} V. ${hz(tm.freq)}, ${Math.abs(oct) < 0.02 ? 'where it started' : `${Math.abs(oct).toFixed(2)} octaves ${oct > 0 ? 'above' : 'below'} where it started`}. The output is high ${Math.round(tm.width * 100)}% of each cycle.`;
    if (Math.abs(off - 1200) <= 15) t.done();
    speak.update();
  };
  const s = slider('Pin 5, the control voltage', { min: 1, max: 8, step: 0.01, value: cv, show: (v) => `${v.toFixed(2)} V`, onInput: (v) => { cv = v; paint(); }, color: 'cv' });
  const speak = speaker(() => render({ ...FAST, cv }, 'out', RATE), ctx.closed);
  const row = el('div.chips', {}, speak.node);
  f.controls.append(row, s.node);
  const open = guessFirst(t, f, {
    ask: 'The capacitor climbs to pin 5’s line, drops to half of it, and climbs again. Pull the line down from 6 V to 3 V, and it runs between the dashed lines instead. Does the note go up or down?',
    options: ['Down: half the voltage, half the speed', 'The same: nothing else has changed', 'Up: each climb is shorter'],
    answer: 2,
    why: [
      'The battery still fills the capacitor from 9 V. Only the line it climbs to has come down.',
      'The capacitor and resistors are the same, but the distance between the two levels is not.',
      'A shorter climb is over sooner, so more of them fit in each second. The climb is steeper there too, so the note rises by more than an octave.',
    ],
    sliders: [s],
    hidden: [row],
    version: 2,
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** Pitch against control voltage: the 555's pin 5, and a synth's one volt per octave, on a pitch axis where each octave is the same height. */
export const octavesStill = () => {
  const s = LOOK.still(W, 258);
  const ax = axes(LOOK, { x: 46, y: 34, w: 336, h: 172,
    across: { from: 0, to: 8, marks: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((v) => [v, `${v} V`] as const), name: 'control voltage' },
    up: { from: 55, to: 3520, log: true, marks: [55, 110, 220, 440, 880, [1760, '1760'], [3520, '3520']], name: 'Hz: each line up is an octave' } });
  const ours: [number, number][] = [];
  for (let v = 1; v <= 8; v += 0.05) ours.push([v, pitchAt(v)]);
  const edge = '#f1f6ea';
  s.svg.append(
    ...ax.ground,
    ax.curve([[0, 55], [6, 55 * 64]], COL.cv, 3),
    ax.curve(ours, COL.out, 3),
    LOOK.ink(ax.X(4.95), ax.Y(1300), 'one volt', { color: LOOK.deep(COL.cv), edge }), LOOK.ink(ax.X(4.95), ax.Y(1300) + 15, 'per octave', { color: LOOK.deep(COL.cv), edge }),
    LOOK.ink(ax.X(5.4), ax.Y(400), "the 555's pin 5", { color: LOOK.deep(COL.out), edge }),
  );
  return { node: s.node };
};

/** The slow 555: its R2 is the rate pot. */
export const slowAt = (r2: number): Astable => ({ r1: 1e3, r2, c: 10e-6 });

export const siren = (from: Tap, r2: number, rm: number): Siren => ({ fast: FAST, slow: slowAt(r2), from, rm });

/** The lowest and highest note a siren reaches, and how many semitones apart. */
export function swing(s: Siren): { low: number; high: number; semitones: number; cvLow: number; cvHigh: number } {
  const T = timing(s.slow).period;
  let low = Infinity;
  let high = 0;
  let cvLow = Infinity;
  let cvHigh = -Infinity;
  for (let i = 0; i < 200; i++) {
    const t = (i / 200) * T;
    const p = sirenPitch(s, t);
    const v = sirenCv(s, t);
    low = Math.min(low, p);
    high = Math.max(high, p);
    cvLow = Math.min(cvLow, v);
    cvHigh = Math.max(cvHigh, v);
  }
  return { low, high, semitones: 12 * Math.log2(high / low), cvLow, cvHigh };
}
