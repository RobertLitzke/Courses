// Lesson 2, Square, saw and their harmonics: one 555 with R1 + 2 R2 held
// fixed (so the note stays put), the share between R1 and R2 on a slider, and
// both of its waves, the output and the capacitor, with their harmonics.
//
// For: seeing that the share between R1 and R2 sets how long the output stays
// high and how fast the capacitor drops, and that this decides the harmonics.
// The wave being listened to burns bright, the other faint.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { RATE, speaker } from '../audio';
import { cycle, levels, ohms, R1_MIN, render, sizes, spectrum, timing, type Astable, type Tap } from '../circuit';
import { noteWords } from './timer';
import { bars, figure, names, pick, repeat, scope, slider } from './kit';
import { LIT, LOOK } from './look';

const W = 400;
/** The capacitor, and R1 + 2 R2, chosen for A 220. */
export const C = 100e-9;
export const SUM = 1 / (Math.LN2 * 220 * C);

/** The circuit with R1 set and R2 making up the rest of the fixed sum. */
export const withR1 = (r1: number): Astable => ({ r1, r2: (SUM - r1) / 2, c: C });

/** Which harmonic a pulse of this width leaves out, if it is close to a simple share (1/n or 1 - 1/n). */
export function missing(width: number): number | null {
  for (let n = 2; n <= 8; n++) if (Math.abs(width - 1 / n) < 0.008 || Math.abs(width - (1 - 1 / n)) < 0.008) return n;
  return null;
}

type TiltOptions = {
  /** A sound to match by ear: which wave, and R1. */
  target?: { tap: Tap; r1: number; name: string };
}

export const tiltFigure = figure<TiltOptions>(['ramp', 'thirds', 'match'], (ctx, t, o) => {
  const f = LOOK.frame(W, 278, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const target = o?.target;
  let r1 = R1_MIN;
  let tap: Tap = 'out';
  const paint = () => {
    const a = withR1(r1);
    const tm = timing(a);
    const { hi, lo } = levels(a);
    const outS = sizes(spectrum(cycle(a, 'out', 2048), 12));
    const capS = sizes(spectrum(cycle(a, 'cap', 2048), 12));
    redraw(g,
      ...scope(38, 14, 322, 122, [
        { v: repeat(cycle(a, 'out', 600), 3), color: LIT.out, width: tap === 'out' ? 2.6 : 1.6, faint: tap !== 'out' },
        { v: repeat(cycle(a, 'cap', 600), 3), color: LIT.cap, width: tap === 'cap' ? 2.8 : 1.8, faint: tap !== 'cap' },
      ], { levels: [hi, lo], dusk: true }),
      ...names(38, 154, [{ text: 'capacitor', color: LIT.cap }, { text: 'output, pin 3', color: LIT.out }], true),
      LOOK.pale(360, 154, 'three cycles', { anchor: 'end' }),
      ...bars(16, 194, 174, 60, outS, LIT.out, { label: 'Output: harmonics', dusk: true }),
      ...bars(210, 194, 174, 60, capS, LIT.cap, { label: 'Capacitor: harmonics', dusk: true }),
    );
    const width = tm.width;
    const gap = missing(width);
    const fall = tm.drain / tm.period;
    if (target) {
      const want = timing(withR1(target.r1)).width;
      const close = tap === target.tap && Math.abs(width - want) < 0.03;
      f.readout.textContent = close
        ? `Matched: the ${tap === 'out' ? 'output' : 'capacitor'} with R1 at ${ohms(r1)} and R2 at ${ohms(a.r2)}, high for ${Math.round(width * 100)}% of each cycle.`
        : 'Play the target, then yours. Which wave is it, the output or the capacitor? Then move the share between R1 and R2 until they sound alike.';
      if (close) t.done();
      speak.update();
      return;
    }
    f.readout.textContent = `R1 ${ohms(r1)}, R2 ${ohms(a.r2)}: ${noteWords(tm.freq).split(',')[0]}. The output is high ${Math.round(width * 100)}% of each cycle${gap ? `, which leaves out every ${ord(gap)} harmonic` : ''}. The capacitor drains in ${Math.round(fall * 100)}% of the cycle.`;
    if (t.goal === 'ramp' && width >= 0.9 && tap === 'cap') t.done();
    if (t.goal === 'thirds' && gap === 3 && width > 0.5) t.done();
    speak.update();
  };
  const share = slider('R1 (R2 makes up the rest)', { min: R1_MIN, max: 60e3, value: r1, scale: 'log', show: (v) => ohms(v), onInput: (v) => { r1 = v; paint(); }, color: 'ink' });
  const which = pick(['Listen to the output', 'Listen to the capacitor'], 0, (i) => { tap = i ? 'cap' : 'out'; paint(); });
  const speak = speaker(() => render(withR1(r1), tap, RATE), ctx.closed);
  const row = el('div.chips', {}, speak.node);
  if (target) row.prepend(speaker(() => render(withR1(target.r1), target.tap, RATE), ctx.closed, 'Target').node);
  f.controls.append(which.node, row, share.node);
  paint();
  return f.node;
});

const ord = (n: number) => ({ 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth' } as Record<number, string>)[n] ?? `${n}th`;
