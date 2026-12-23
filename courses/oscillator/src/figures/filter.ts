// Lesson 3, A filter made of two parts: the 555's square through an RC
// low-pass (or two or four in a row), its corner on a pot, and the note's own
// pitch on a slider, so a low note and a high note can go through the same
// filter.
//
// For: working out how much of each harmonic passes a fixed corner. The chart
// is laid out by frequency, so the filter's curve stays where the knob put it
// and the note's harmonics slide up under it.

import { el, svg } from 'didactics/dom';
import { line, polyline, redraw, type P } from 'didactics/draw';
import { RATE, speaker } from '../audio';
import { audible, corner, cycle, filtered, hz, lowpassGain, ohms, rebuild, sizes, spectrum, tone, type Astable, type Spectrum } from '../circuit';
import { R1 } from './timer';
import { figure, guessFirst, names, pick, repeat, scope, slider } from './kit';
import { LIT, LOOK } from './look';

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

/** The harmonics chart: from 50 Hz to 12 kHz, an octave to each equal step. */
const BOX = { x: 14, y: 162, w: 374, h: 86 };
const X = (f: number) => BOX.x + (Math.log(f / 50) / Math.log(12000 / 50)) * BOX.w;

/** The note's first twelve harmonics where they lie in hertz: outlined as they go in, solid as they come out, under the filter's own curve. */
function chart(note: number, raw: readonly number[], after?: { sizes: readonly number[]; corner: number; gain: (f: number) => number }): SVGElement[] {
  const floor = BOX.y + BOX.h;
  const tall = (v: number) => (v / raw[0]) * BOX.h;
  const wide = (k: number) => Math.min(13, (X((k + 1) * note) - X(k * note)) * 0.72);
  const bar = (k: number, v: number, attrs: Record<string, string | number>) => svg('rect', { x: (X(k * note) - wide(k) / 2).toFixed(1), y: (floor - tall(v)).toFixed(1), width: wide(k).toFixed(1), height: tall(v).toFixed(1), ...attrs });
  const curve = after && Array.from({ length: 120 }, (_, i): P => [BOX.x + (BOX.w * i) / 119, floor - after.gain(50 * (12000 / 50) ** (i / 119)) * BOX.h]);
  return [
    svg('rect', { x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h, fill: '#000000', opacity: 0.22 }),
    ...[100, 1000, 10000].flatMap((f) => [line(X(f), BOX.y, X(f), floor, LOOK.color.pale, 0.7, { opacity: 0.25 }), LOOK.pale(f > 5000 ? BOX.x + BOX.w : X(f), floor + 16, f < 1000 ? `${f} Hz` : `${f / 1000} kHz`, { anchor: f > 5000 ? 'end' : 'middle' })]),
    ...raw.map((v, i) => bar(i + 1, v, { fill: LIT.out, 'fill-opacity': after ? 0.12 : 0.75, stroke: LIT.out, 'stroke-width': 1, 'stroke-opacity': 0.75 })),
    ...(after ? after.sizes.map((v, i) => bar(i + 1, v, { fill: LIT.filt })) : []),
    ...(curve ? [
      line(X(after!.corner), BOX.y, X(after!.corner), floor, LIT.filt, 1.2, { opacity: 0.7 }),
      polyline(curve, LIT.filt, 2, { 'stroke-dasharray': '6 4' }),
      note >= after!.corner * 0.95
        ? LOOK.cream(X(after!.corner) - 10, floor - 34, 'corner', { color: LIT.filt, anchor: 'end' })
        : LOOK.cream(Math.min(BOX.x + BOX.w - 48, X(after!.corner) + 5), BOX.y + 26, 'corner', { color: LIT.filt, edge: '#17142a' }),
    ] : []),
    line(BOX.x, floor, BOX.x + BOX.w, floor, LOOK.color.pale, 1.3),
    ...[1, 3].map((k) => LOOK.cream(X(k * note), Math.max(BOX.y - 2, floor - tall(raw[k - 1]) - 4), k === 1 ? '1st' : '3rd', { anchor: 'middle', edge: '#17142a' })),
    LOOK.cream(BOX.x + BOX.w, BOX.y - 8, 'harmonics, by frequency', { anchor: 'end' }),
  ];
}

type RcOptions = {
  /** A sound to match by ear. */
  target?: { r: number; stages: number; note: number; name: string };
}

export const rcFigure = figure<RcOptions>(['track', 'steep', 'match'], (ctx, t, o) => {
  const f = LOOK.frame(W, 284, 3, LOOK.dusk);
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
      ...scope(38, 12, 350, 100, [
        { v: repeat(rawWave, 3), color: LIT.out, width: guessing ? 2.4 : 1.6, faint: !guessing },
        ...(guessing ? [] : [{ v: repeat(outWave, 3), color: LIT.filt, width: 2.6 }]),
      ], { dusk: true }),
      ...names(38, 130, [{ text: 'into the filter', color: LIT.out }, { text: 'out of it', color: LIT.filt }], true),
      LOOK.pale(388, 130, 'three cycles', { anchor: 'end' }),
      ...chart(note, sizes(raw), guessing ? undefined : { sizes: sizes(out), corner: fc(), gain: (hzAt) => lowpassGain(hzAt, cs, n) }),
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
