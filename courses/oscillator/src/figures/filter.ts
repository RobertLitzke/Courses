// Lesson 3, A filter made of two parts: the 555's square through an RC
// low-pass (or two or four in a row), its corner on a pot, and the note's own
// pitch on a slider, so a low note and a high note can go through the same
// filter.
//
// For: feeling that a filter stays put while the notes move through it, so the
// same knob dulls a high note more than a low one. The chart is laid out by
// frequency: the filter's curve stays where the knob put it and the note's
// harmonics slide up under it. The guess is about that slide, and everything
// it takes to judge it is on the screen from the start.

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
function chart(note: number, raw: readonly number[], after: { sizes: readonly number[]; corner: number; gain: (f: number) => number }): SVGElement[] {
  const floor = BOX.y + BOX.h;
  const tall = (v: number) => (v / raw[0]) * BOX.h;
  const wide = (k: number) => Math.min(13, (X((k + 1) * note) - X(k * note)) * 0.72);
  const bar = (k: number, v: number, attrs: Record<string, string | number>) => svg('rect', { x: (X(k * note) - wide(k) / 2).toFixed(1), y: (floor - tall(v)).toFixed(1), width: wide(k).toFixed(1), height: tall(v).toFixed(1), ...attrs });
  const curve = Array.from({ length: 120 }, (_, i): P => [BOX.x + (BOX.w * i) / 119, floor - after.gain(50 * (12000 / 50) ** (i / 119)) * BOX.h]);
  return [
    svg('rect', { x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h, fill: '#000000', opacity: 0.22 }),
    ...[100, 1000, 10000].flatMap((f) => [line(X(f), BOX.y, X(f), floor, LOOK.color.pale, 0.7, { opacity: 0.25 }), LOOK.pale(f > 5000 ? BOX.x + BOX.w : X(f), floor + 16, f < 1000 ? `${f} Hz` : `${f / 1000} kHz`, { anchor: f > 5000 ? 'end' : 'middle' })]),
    ...raw.map((v, i) => bar(i + 1, v, { fill: LIT.out, 'fill-opacity': 0.12, stroke: LIT.out, 'stroke-width': 1, 'stroke-opacity': 0.75 })),
    ...after.sizes.map((v, i) => bar(i + 1, v, { fill: LIT.filt })),
    line(X(after.corner), BOX.y, X(after.corner), floor, LIT.filt, 1.2, { opacity: 0.7 }),
    polyline(curve, LIT.filt, 2, { 'stroke-dasharray': '6 4' }),
    note >= after.corner * 0.95
      ? LOOK.cream(X(after.corner) - 10, floor - 34, 'corner', { color: LIT.filt, anchor: 'end' })
      : LOOK.cream(Math.min(BOX.x + BOX.w - 48, X(after.corner) + 5), BOX.y + 26, 'corner', { color: LIT.filt, edge: '#17142a' }),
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
  const f = LOOK.frame(W, 284, 4, LOOK.dusk);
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
    redraw(g,
      ...scope(38, 12, 350, 100, [
        { v: repeat(rawWave, 3), color: LIT.out, width: 1.6, faint: true },
        { v: repeat(outWave, 3), color: LIT.filt, width: 2.6 },
      ], { dusk: true }),
      ...names(38, 130, [{ text: 'into the filter', color: LIT.out }, { text: 'out of it', color: LIT.filt }], true),
      LOOK.pale(388, 130, 'three cycles', { anchor: 'end' }),
      ...chart(note, sizes(raw), { sizes: sizes(out), corner: fc(), gain: (hzAt) => lowpassGain(hzAt, cs, n) }),
    );
    if (!open()) return;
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
    f.readout.textContent = `Corner ${hz(fc())}, ${n === 1 ? 'one stage' : `${n} stages`}. The ${hz(note)} note keeps ${keep(1)} of its 1st harmonic, ${keep(3)} of its 3rd and ${keep(9)} of its 9th${high / low < 4 ? '' : note > 440 ? ': a high note loses nearly all its brightness' : note < 110 ? ': a low note stays bright' : ''}.`;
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
  const pot = slider('Cutoff knob, R', { min: 1e3, max: 100e3, value: r, scale: 'log', show: (v) => `${ohms(v)}: ${hz(corner(v, FC))}`, onInput: (v) => { r = v; low = note; high = note; paint(); }, color: 'filt' });
  const ns = slider('The note', { min: 55, max: 880, value: note, scale: 'log', show: (v) => hz(v), onInput: (v) => { note = v; paint(); }, color: 'out' });
  const stages = pick(['One RC', 'Two', 'Four'], 0, (i) => { si = i; paint(); });
  const speak = speaker(() => play(note, fc(), STAGES[si]), ctx.closed);
  const row = el('div.chips', {}, speak.node);
  if (target) row.prepend(speaker(() => play(target.note, corner(target.r, FC), target.stages), ctx.closed, 'Target').node);
  // One row for the stages and Listen, so the drawing and all its controls fit a phone's screen.
  const top = el('div.chips', {}, ...(target ? [] : [stages.node, row]));
  f.controls.append(...(target ? [stages.node, row] : [top]), pot.node, ns.node);
  // Only the first of the lesson's three figures asks: the second is about more stages, the third is matched by ear.
  const open = target || t.goal === 'steep'
    ? () => true
    : guessFirst(t, f, {
      ask: 'Outlines are the harmonics going in, solid bars what comes out. Leave the filter alone and play a much higher note: all the bars slide right. What happens to its sound?',
      options: ['It gets brighter', 'It gets duller', 'It stays as bright'],
      answer: 1,
      why: [
        'The pitch is higher, but the harmonics that would make it bright have slid out where the dashed curve is lowest.',
        'The curve stays where it is, so a higher note pushes its harmonics down the slope and loses more of each.',
        'It would if the curve moved with the note. This one stays put, so the harmonics slide down its slope.',
      ],
      sliders: [pot, ns],
      buttons: stages.buttons,
      hidden: [row],
      version: 2,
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
