// Lesson 3, A filter made of two parts: the 555's square through an RC
// low-pass (or two or four in a row), its corner on a pot, and the note's own
// pitch on a slider, so a low note and a high note can go through the same
// filter.

import { el, svg } from 'didactics/dom';
import { redraw, small, still } from 'didactics/draw';
import { RATE, speaker } from '../audio';
import { audible, corner, cycle, filtered, hz, ohms, rebuild, sizes, spectrum, tone, type Astable, type Spectrum } from '../circuit';
import { R1 } from './timer';
import { amp, bars, capacitor, COL, dot, figure, frame, ground, guessFirst, pick, repeat, resistor, scope, slider, wire } from './kit';

const W = 400;
/** The filter's capacitor; the pot sets R. */
export const FC = 10e-9;
/** The square's own timing capacitor. */
const CT = 100e-9;

/** A 555 playing `freq` with R1 small, so the output is nearly square. */
export const squareAt = (freq: number): Astable => ({ r1: R1, r2: (1 / (Math.LN2 * freq * CT) - R1) / 2, c: CT });

/** The corner of each of `stages` equal stages that puts the whole chain's −3 dB point at `fc`. */
export const stageCorner = (fc: number, stages: number) => fc / Math.sqrt(2 ** (1 / stages) - 1);

/** The square at `freq` after the filter, as a spectrum of `count` harmonics. */
export function through(freq: number, fc: number, stages: number, count: number): { raw: Spectrum; out: Spectrum } {
  const raw = spectrum(cycle(squareAt(freq), 'out', 2048), count);
  return { raw, out: filtered(raw, freq, stageCorner(fc, stages), stages) };
}

const STAGES = [1, 2, 4];

type RcOptions = {
  /** A sound to match by ear. */
  target?: { r: number; stages: number; note: number; name: string };
}

export const rcFigure = figure<RcOptions>(['track', 'steep', 'match'], (ctx, t, o) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  const target = o?.target;
  let r = 40e3;
  let note = 220;
  let si = 0;
  let low = Infinity;
  let high = 0;
  const fc = () => corner(r, FC);
  const paint = () => {
    const n = STAGES[si];
    const { raw, out } = through(note, fc(), n, 12);
    // The scope: the square itself, and the filter's output rebuilt from enough harmonics to have no ripple.
    const rawWave = cycle(squareAt(note), 'out', 600);
    const outWave = rebuild(through(note, fc(), n, 80).out, 600);
    const cs = stageCorner(fc(), n);
    const guessing = !open();
    redraw(g,
      ...scope(40, 16, 330, 110, [
        { v: repeat(rawWave, 3), color: COL.out, width: 1.2 },
        ...(guessing ? [] : [{ v: repeat(outWave, 3), color: COL.filt, width: 2.6 }]),
      ]),
      small(40, 146, 'into the filter', { fill: COL.out, bold: true }),
      small(130, 146, 'out of it', { fill: COL.filt, bold: true }),
      ...bars(40, 168, 330, 56, [{ sizes: sizes(raw), color: COL.out, ghost: true }, ...(guessing ? [] : [{ sizes: sizes(out), color: COL.filt }])], { curve: guessing ? undefined : (k) => Math.pow(1 / Math.sqrt(1 + ((k * note) / cs) ** 2), n) }),
      small(370, 160, 'harmonics, before and after', { anchor: 'end', fill: COL.soft }),
    );
    if (guessing) return;
    const keep = (k: number) => `${Math.round((Math.hypot(...out[k]) / Math.hypot(...raw[k])) * 100)}%`;
    if (target) {
      const tf = corner(target.r, FC);
      const close = n === target.stages && Math.abs(Math.log2(fc() / tf)) < 0.35;
      f.readout.textContent = close
        ? `Matched: ${n === 1 ? 'one stage' : `${n} stages`} with the corner at ${hz(fc())}.`
        : 'Play the target, then yours. Is it darker or brighter than yours? Does its top fade gently or vanish? Set the corner and the stages to match.';
      if (close) t.done();
      speak.update();
      return;
    }
    f.readout.textContent = `Corner ${hz(fc())} (R = ${ohms(r)}, C = 10 nF), ${n === 1 ? 'one stage' : `${n} stages`}. The ${hz(note)} note keeps ${keep(1)} of its 1st harmonic, ${keep(3)} of its 3rd and ${keep(9)} of its 9th.`;
    low = Math.min(low, note);
    high = Math.max(high, note);
    if (t.goal === 'track' && high / low >= 4) t.done();
    if (t.goal === 'steep' && n === 4) t.done();
    speak.update();
  };
  const play = (freq: number, fcv: number, n: number) => {
    const K = audible(freq, RATE);
    const raw = spectrum(cycle(squareAt(freq), 'out', 4096), K);
    return tone(filtered(raw, freq, stageCorner(fcv, n), n), freq, RATE);
  };
  const pot = slider('R, a 100 kΩ pot (the cutoff knob)', { min: 1e3, max: 100e3, value: r, scale: 'log', show: (v) => `${ohms(v)}: ${hz(corner(v, FC))}`, onInput: (v) => { r = v; low = note; high = note; paint(); }, color: 'filt' });
  const ns = slider('The note', { min: 55, max: 880, value: note, scale: 'log', show: (v) => hz(v), onInput: (v) => { note = v; paint(); }, color: 'out' });
  const stages = pick(['One RC', 'Two in a row', 'Four in a row'], 0, (i) => { si = i; paint(); });
  const speak = speaker(() => play(note, fc(), STAGES[si]), ctx.closed);
  const row = el('div.chips', {}, speak.node);
  if (target) row.prepend(speaker(() => play(target.note, corner(target.r, FC), target.stages), ctx.closed, 'Target').node);
  f.controls.append(stages.node, row, pot.node, ns.node);
  const open = target
    ? () => true
    : guessFirst(t, f, {
      ask: 'A 220 Hz square goes through one resistor and capacitor with the corner set to 220 Hz too. How much of its 3rd harmonic, at 660 Hz, gets through?',
      options: ['About half', 'About a third', 'About a tenth'],
      answer: 1,
      why: [
        'Half would be right an octave above the corner, near 440 Hz; 660 Hz is three times the corner, so it loses more.',
        'At three times the corner one RC passes 1 / √(1 + 3²), about 0.32 of the voltage.',
        'A tenth would take about ten times the corner. One RC is gentle: the cut grows slowly above the corner.',
      ],
      sliders: [pot, ns],
      buttons: stages.buttons,
      hidden: [row],
      after: () => paint(),
    });
  if (!target) {
    // The guess is asked with the corner on the note itself.
    r = 1 / (2 * Math.PI * 220 * FC);
    pot.set(r);
  }
  paint();
  return f.node;
});

/** The low-pass on a breadboard: the 555's output, R in series, C to ground, then the amplifier. */
export const rcStill = () => {
  const s = still(W, 130);
  s.svg.append(
    small(20, 36, 'pin 3', { fill: COL.out, bold: true }),
    wire([[20, 50], [120, 50]], COL.out, 2),
    ...resistor([120, 50], [180, 50], 'R (the pot)'),
    dot(210, 50, COL.filt),
    wire([[180, 50], [290, 50]], COL.filt, 2),
    ...capacitor([210, 50], [210, 108], 'C 10 nF'),
    ...ground(210, 108),
    ...amp(290, 50, 30, 'amplifier'),
    wire([[320, 50], [380, 50]]),
    small(380, 40, 'to the speaker', { anchor: 'end', fill: COL.soft }),
  );
  return { node: s.node };
};

