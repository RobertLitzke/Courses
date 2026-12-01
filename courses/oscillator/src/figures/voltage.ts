// Lesson 4, Pitch from a voltage: pin 5 moving the levels, how the 555's
// pitch follows that voltage against a synth's one volt per octave, and a
// second, slow 555 driving pin 5 for a siren or a vibrato.

import { el, svg } from 'didactics/dom';
import { line, redraw, small, still } from 'didactics/draw';
import { RATE, speaker } from '../audio';
import { cents, cycle, hz, levels, ohms, render, sirenCv, sirenPitch, sirenSound, timing, VCC, type Astable, type Siren, type Tap } from '../circuit';
import { axes, COL, figure, frame, guessFirst, legend, pick, repeat, scope, slider } from './kit';

const W = 400;

/** The audio 555 of this lesson: R1 large and R2 small, so most of each cycle is filling, and pin 5 has a long leg to work on. */
export const FAST: Astable = { r1: 10e3, r2: 1e3, c: 470e-9 };

/** The pitch with pin 5 at `cv` volts. */
export const pitchAt = (cv: number) => timing({ ...FAST, cv }).freq;

/** Pin 5 left alone. */
export const OWN = (2 / 3) * VCC;

export const cvFigure = figure(['octave'], (ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let cv = OWN;
  const plot = axes({ x: 250, y: 22, w: 130, h: 120, xmin: 1, xmax: 8, ymin: 100, ymax: 1600, ylog: true, xticks: [2, 4, 6, 8], yticks: [100, 200, 400, 800, 1600], xfmt: (v) => `${v} V`, yfmt: (v) => String(v), ink: COL.ink, grid: COL.grid });
  const curve: [number, number][] = [];
  for (let v = 1; v <= 8; v += 0.05) curve.push([v, pitchAt(v)]);
  const paint = () => {
    const a: Astable = { ...FAST, cv };
    const tm = timing(a);
    const { hi, lo } = levels(a);
    redraw(g,
      ...scope(30, 22, 190, 120, [
        { v: repeat(cycle(a, 'out', 400), 3), color: COL.out, width: 1.2 },
        { v: repeat(cycle(a, 'cap', 400), 3), color: COL.cap, width: 2.4 },
      ], { levels: [hi, lo], time: 'three cycles' }),
      line(30, 22 + 120 - (cv / VCC) * 120, 220, 22 + 120 - (cv / VCC) * 120, COL.cv, 1.5),
      small(30, 166, `pin 5 at ${cv.toFixed(2)} V`, { fill: COL.cv, bold: true }),
      ...plot.parts,
      plot.path(curve, COL.ink, 1.6),
      ...plot.dots([[cv, tm.freq]], COL.cv, 4.5),
      small(250, 166, 'pitch (Hz) against pin 5', { fill: COL.soft }),
      ...legend(30, 200, [{ text: 'capacitor', color: COL.cap }, { text: 'output, pin 3', color: COL.out }, { text: 'pin 5', color: COL.cv }]),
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
    ask: 'Pin 5 sits at 6 V, two thirds of the battery, where the chip holds it by itself. Pull it down to 3 V. What happens to the note?',
    options: ['Up less than an octave', 'Up exactly an octave', 'Up more than an octave', 'Down'],
    answer: 2,
    why: [
      'With R2 small, almost the whole cycle is filling, and filling gets much quicker, so the note rises further than that.',
      'Halving the levels does not halve the time: the capacitor also fills faster when the levels are far below the battery.',
      'The capacitor has half as far to climb, and it climbs faster because the levels are now far below the 9 V it is filling towards.',
      'Lower levels mean a shorter climb, so the note goes up.',
    ],
    sliders: [s],
    hidden: [row],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** Pitch against control voltage: the 555's pin 5, and a synth's one volt per octave, on a pitch axis where each octave is the same height. */
export const octavesStill = () => {
  const s = still(W, 230);
  const ax = axes({ x: 50, y: 16, w: 320, h: 170, xmin: 0, xmax: 8, ymin: 55, ymax: 3520, ylog: true, xticks: [0, 1, 2, 3, 4, 5, 6, 7, 8], yticks: [55, 110, 220, 440, 880, 1760, 3520], xfmt: (v) => `${v} V`, yfmt: (v) => String(v), ink: COL.ink, grid: COL.grid });
  const ours: [number, number][] = [];
  for (let v = 1; v <= 8; v += 0.05) ours.push([v, pitchAt(v)]);
  const voct: [number, number][] = [[0, 55], [6, 55 * 64]];
  s.svg.append(
    ...ax.parts,
    ax.path(voct, COL.cv, 2.4),
    ax.path(ours, COL.out, 2.4),
    small(64, 30, 'Hz (each step up is an octave)', { fill: COL.soft }),
    small(60, 76, 'one volt per octave', { fill: COL.cv, bold: true }),
    small(232, 172, "the 555's pin 5", { fill: COL.out, bold: true }),
    small(210, 222, 'control voltage', { anchor: 'middle', fill: COL.soft }),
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

type SirenOptions = {
  target?: { from: Tap; r2: number; rm: number; name: string };
}

export const sirenFigure = figure<SirenOptions>(['both', 'match'], (ctx, t, o) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  const target = o?.target;
  let from: Tap = 'out';
  let r2 = 47e3;
  let rm = 4.7e3;
  const tried = new Set<Tap>();
  const paint = () => {
    const sr = siren(from, r2, rm);
    const T = timing(sr.slow).period;
    const n = 300;
    const cvs: number[] = [];
    const pitches: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const tt = (i / (n - 1)) * 2 * T;
      cvs.push(sirenCv(sr, tt));
      pitches.push([tt, sirenPitch(sr, tt)]);
    }
    const ax = axes({ x: 40, y: 150, w: 330, h: 70, xmin: 0, xmax: 2 * T, ymin: 150, ymax: 1200, ylog: true, yticks: [200, 400, 800], xticks: [], yfmt: (v) => String(v), ink: COL.ink, grid: COL.grid });
    redraw(g,
      ...scope(40, 18, 330, 90, [{ v: cvs, color: COL.cv, width: 2.4 }], { label: 'pin 5 of the fast 555', time: `two cycles of the slow 555: ${T.toFixed(2)} s each` }),
      ...ax.parts,
      ax.path(pitches, COL.out, 2.2),
      small(40, 144, 'the note it plays (Hz)', { fill: COL.out, bold: true }),
    );
    const sw = swing(sr);
    tried.add(from);
    if (target) {
      const ts = swing(siren(target.from, target.r2, target.rm));
      const rate = timing(sr.slow).freq / timing(slowAt(target.r2)).freq;
      const close = from === target.from && rate > 0.75 && rate < 1.33 && Math.abs(sw.semitones - ts.semitones) < Math.max(1, ts.semitones * 0.3);
      f.readout.textContent = close
        ? `Matched: the slow 555's ${from === 'out' ? 'output' : 'capacitor'}, ${timing(sr.slow).freq.toFixed(1)} times a second, swinging ${sw.semitones.toFixed(1)} semitones.`
        : 'Play the target, then yours. Does the note jump or slide? How fast, and how far? Set the source, the rate and the depth to match.';
      if (close) t.done();
      speak.update();
      return;
    }
    f.readout.textContent = `Pin 5 swings from ${sw.cvLow.toFixed(1)} to ${sw.cvHigh.toFixed(1)} V, ${timing(sr.slow).freq.toFixed(1)} times a second, and the note from ${hz(sw.low)} to ${hz(sw.high)}: ${sw.semitones.toFixed(1)} semitones.`;
    if (t.goal === 'both' && tried.size === 2) t.done();
    speak.update();
  };
  const source = pick(["Slow 555's output", "Slow 555's capacitor"], 0, (i) => { from = i ? 'cap' : 'out'; paint(); });
  const rate = slider('Rate: the slow 555’s R2', { min: 4.7e3, max: 150e3, value: r2, scale: 'log', show: (v) => `${ohms(v)}: ${timing(slowAt(v)).freq.toFixed(1)} a second`, onInput: (v) => { r2 = v; paint(); }, color: 'cv' });
  const depth = slider('Depth: the resistor into pin 5', { min: 1e3, max: 100e3, value: rm, scale: 'log', show: (v) => ohms(v), onInput: (v) => { rm = v; paint(); }, color: 'cv' });
  const speak = speaker(() => sirenSound(siren(from, r2, rm), RATE), ctx.closed);
  const row = el('div.chips', {}, speak.node);
  if (target) row.prepend(speaker(() => sirenSound(siren(target.from, target.r2, target.rm), RATE), ctx.closed, 'Target').node);
  f.controls.append(source.node, row, rate.node, depth.node);
  paint();
  return f.node;
});

