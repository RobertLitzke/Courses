// Lesson 6, The accidental bell: FM. A sine (the carrier) has its pitch swung
// by another sine (the modulator) hundreds of times a second. The spectrum
// grows sidebands either side of the carrier, spaced by the modulator's
// frequency, with heights from Bessel functions of the index (how far it swings).
//
// For: working out why one ratio sounds like a note and another like a bell:
// whether the new lines land on the note's harmonics or between them.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { sounder } from '../audio/tone';
import { choices, figure, hz, slider, trace } from './kit';
import { beamLine, LIT, LOOK, TONE } from './look';
import { rule } from './parts';

const W = 400;
const H = 286;
const CARRIER = 220;
export const RATIOS = [1, 2, 3.5, 1.4];

/** The Bessel function of the first kind, J_n(x), by its series (plenty for x up to 8). */
export function bessel(n: number, x: number): number {
  const m = Math.abs(n);
  let sum = 0;
  let term = Math.pow(x / 2, m);
  for (let k = 1; k <= m; k++) term /= k;
  for (let k = 0; k < 40; k++) {
    sum += term;
    term *= (-(x * x) / 4) / ((k + 1) * (k + 1 + m));
  }
  return n < 0 && m % 2 ? -sum : sum;
}

/** The spectrum of FM: each line's frequency (as a multiple of the carrier) and size, sidebands folded from below zero and added where they land together. */
export function fmSpectrum(ratio: number, index: number): { at: number; size: number }[] {
  const lines = new Map<string, number>();
  for (let k = -12; k <= 12; k++) {
    const at = Math.abs(1 + k * ratio);
    const amp = bessel(k, index) * (1 + k * ratio < 0 ? -1 : 1);
    const key = at.toFixed(3);
    lines.set(key, (lines.get(key) ?? 0) + amp);
  }
  return [...lines].map(([at, a]) => ({ at: Number(at), size: Math.abs(a) })).filter((l) => l.size > 0.01 && l.at > 0 && l.at <= 8);
}

/** Do all the lines sit on harmonics of one note? A whole-number ratio, near enough. */
export const harmonic = (ratio: number) => Math.abs(ratio - Math.round(ratio)) < 1e-6;

const X0 = 18;
const X1 = 382;
const BASE = 236;
const TALL = 104;
const xOf = (m: number) => X0 + ((X1 - X0) * m) / 8;

export const sidebandsFigure = figure(['clang'], (ctx, t) => {
  const f = LOOK.frame(W, H, 5, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  let ratio = 1;
  let index = 0;
  const sound = sounder(ctx, (ac, out) => {
    const car = ac.createOscillator();
    const mod = ac.createOscillator();
    const depth = ac.createGain();
    car.frequency.value = CARRIER;
    const set = () => {
      mod.frequency.setTargetAtTime(CARRIER * ratio, ac.currentTime, 0.02);
      // The index is the swing in hertz over the modulator's frequency.
      depth.gain.setTargetAtTime(index * CARRIER * ratio, ac.currentTime, 0.02);
    };
    set();
    mod.connect(depth).connect(car.frequency);
    car.connect(out);
    mod.start();
    car.start();
    return { update: set, stop: () => { car.stop(); mod.stop(); } };
  });
  const paint = () => {
    const spec = fmSpectrum(ratio, index);
    const { cream, pale } = LOOK;
    // The first pair's distance from the carrier, and the tallest line that came back up from below zero.
    const [from, to] = [xOf(1), xOf(1 + ratio)];
    const under = index === 0 || harmonic(ratio) ? [] : [-1, -2, -3].map((k) => 1 + k * ratio).filter((m) => m < 0)
      .map((m) => spec.find((l) => Math.abs(l.at + m) < 1e-3)).filter((l) => l !== undefined && l.size > 0.08);
    const fold = under.sort((a, b) => b!.size - a!.size)[0];
    const wave = (x: number) => Math.sin(2 * Math.PI * 5 * x + index * Math.sin(2 * Math.PI * 5 * ratio * x));
    redraw(g,
      cream(X0, 22, 'The wave', { color: LIT.wave }),
      pale(X1, 22, `five cycles of a ${hz(CARRIER)} carrier`, { anchor: 'end' }),
      beamLine(trace(wave, X0, 54, X1 - X0, 21, 900), LIT.wave, 1.8),
      cream(X0, 101, 'Its spectrum', { color: LIT.harmonic }),
      pale(X1, 101, `modulator ×${ratio}, index ${index}`, { anchor: 'end' }),
      ...Array.from({ length: 8 }, (_, i) => rule(xOf(i + 1), BASE - TALL - 6, xOf(i + 1), BASE, TONE.pale, 1.2, '2 4', 0.55)),
      ...spec.map((l) => beamLine(`M${xOf(l.at).toFixed(1)},${BASE - 1}V${(BASE - Math.max(2, l.size * TALL)).toFixed(1)}`, Math.abs(l.at - 1) < 1e-6 ? LIT.wave : LIT.harmonic, 3.4)),
      rule(X0, BASE, X1, BASE, TONE.pale, 1.2),
      ...(index > 0 ? [
        svg('path', { d: `M${from + 5},${BASE - TALL - 15}l-5,4l5,4M${from},${BASE - TALL - 11}H${to}m-5,-4l5,4l-5,4`, fill: 'none', stroke: TONE.cream, 'stroke-width': 1.3 }),
        cream(to + 7, BASE - TALL - 7, `${hz(CARRIER * ratio)} apart`),
      ] : []),
      // Its name stands clear above it, with a line straight down to it.
      ...(fold ? [
        rule(xOf(fold.at), BASE - TALL + 26, xOf(fold.at), BASE - fold.size * TALL - 6, TONE.cream, 1.3),
        cream(Math.max(X0, xOf(fold.at) - 34), BASE - TALL + 20, 'folded back', { edge: '#1b1730' }),
      ] : []),
      ...[1, 2, 3, 4, 6, 8].map((m) => pale(xOf(m), BASE + 17, m < 6 ? `${CARRIER * m}` : `${(CARRIER * m).toLocaleString('en-US')}${m === 8 ? ' Hz' : ''}`, { anchor: m === 8 ? 'end' : 'middle' })),
      pale(X0, BASE + 38, 'dotted lines: the harmonics of the note'),
    );
    f.readout.textContent = index === 0
      ? 'With no modulation the carrier is a plain sine: one line. Turn up the index.'
      : harmonic(ratio)
        ? `The sidebands sit ${hz(CARRIER * ratio)} apart, so with a whole-number ratio they land on the dotted harmonics: it still sounds like a note${ratio === 2 ? ', and a hollow one, with only the odd harmonics' : ''}. More index, more lines: brighter.`
        : `At ×${ratio} the sidebands fall between the harmonics, and some fold back from below zero. No single note has all these lines: the ear hears a clang, the sound of a bell or a struck bar.`;
    sound.update();
    if (!harmonic(ratio) && index >= 2) t.done();
  };
  const idx = slider('Index (how far it swings)', 0, 6, 0.5, index, (v) => `${v}`, (v) => { index = v; paint(); }, 'harmonic');
  const pick = choices(RATIOS.map((r) => `×${r}`), (i) => { ratio = RATIOS[i]; paint(); });
  pick.pick(0);
  f.controls.append(pick.node, idx.node, sound.button);
  paint();
  return f.node;
});
