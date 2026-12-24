// Lesson 1, A capacitor that fills and empties: the 555 in its astable
// circuit, from ticks to a note and tuned to A 440; the battery that doesn't
// change the note. The circuit itself, inside the chip and out, is in circuits.ts.
//
// For 'astable': working out that a smaller capacitor or resistor fills and
// empties sooner, so ticks crowd together into a pitch. The scope always
// shows three cycles, so under it a fixed second of the same output fills up
// (goal 'note'), or a ruler of pitch shows how far there is to go ('tune').
// For 'battery': working out that the levels fall with the battery, so the
// capacitor has half as far to go at half the speed.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { RATE, speaker } from '../audio';
import { cents, cycle, farads, hz, levels, nearestNote, ohms, render, sizes, spectrum, timing, VCC, type Astable } from '../circuit';
import { bars, COL, figure, guessFirst, names, pick, repeat, scope, slider } from './kit';
import { INK, LOOK } from './look';

const W = 400;

/** The timing capacitors in the parts drawer, biggest first, so the slider runs from ticks to notes. */
export const CAPS = [10e-6, 4.7e-6, 2.2e-6, 1e-6, 470e-9, 220e-9, 100e-9, 47e-9, 22e-9, 10e-9];
export const R1 = 1e3;

/** A note and how far off it is: "440 Hz, an A (2 cents sharp)". */
export function noteWords(f: number): string {
  if (f < 20) return `${hz(f)}: ${f < 2 ? 'a tick' : `${Math.round(f)} ticks`} a second, too slow to be a note`;
  if (f > 20000) return `${hz(f)}, too high to hear`;
  const n = nearestNote(f);
  const off = n.cents === 0 ? 'in tune' : `${Math.abs(n.cents)} cent${Math.abs(n.cents) === 1 ? '' : 's'} ${n.cents > 0 ? 'sharp' : 'flat'}`;
  return `${hz(f)}, nearest note ${n.name} (${off})`;
}

const PEN = [{ text: 'capacitor', color: COL.cap }, { text: 'output, pin 3', color: COL.out }];

/** What the scope shows: three cycles of the capacitor and the output, and the time across. */
function screen(a: Astable, x: number, y: number, w: number, h: number): SVGElement[] {
  const { hi, lo } = levels(a);
  const across = timing(a).period * 3;
  const time = across >= 1 ? `${across.toFixed(1)} s across` : `${(across * 1000).toFixed(across < 0.01 ? 2 : 1)} ms across`;
  return [
    ...scope(x, y, w, h, [
      { v: repeat(cycle(a, 'out', 600), 3), color: COL.out, width: 1.8 },
      { v: repeat(cycle(a, 'cap', 600), 3), color: COL.cap, width: 2.8 },
    ], { levels: [hi, lo], time }),
    ...names(x, y + h + 16, PEN),
  ];
}

/** One second of pin 3, a mark for each time it is high: single ticks, then a crowd, then a solid band. */
function second(a: Astable, x: number, y: number, w: number): SVGElement[] {
  const { freq, width } = timing(a);
  const solid = freq > w / 1.6;
  let d = '';
  if (!solid) for (let k = 0; k / freq < 1; k++) d += `M${(x + (k / freq) * w).toFixed(2)},${y}h${(Math.min(width / freq, 1 - k / freq) * w).toFixed(2)}v22h${(-Math.min(width / freq, 1 - k / freq) * w).toFixed(2)}z`;
  return [
    LOOK.ink(x, y - 7, 'One second of pin 3'),
    LOOK.soft(x + w, y - 7, freq < 20 ? 'ticks you can count' : solid ? 'too fast to draw apart' : 'too fast to count', { anchor: 'end' }),
    svg('rect', { x, y, width: w, height: 22, fill: '#ffffff', opacity: 0.5 }),
    svg('path', { d: d || `M${x},${y}h${w}v22h${-w}z`, fill: COL.out, opacity: solid ? 0.62 : 1 }),
    line(x, y + 22, x + w, y + 22, INK, 1.3),
  ];
}

/** A ruler of pitch, an octave to each equal step, with the A to reach marked. */
function ruler(freq: number, x: number, y: number, w: number): SVGElement[] {
  const X = (f: number) => x + (Math.log2(Math.max(55, Math.min(3520, f)) / 55) / 6) * w;
  const off = freq < 55 || freq > 3520;
  return [
    LOOK.ink(x, y - 12, 'The note'), LOOK.soft(x + w, y - 12, 'Hz, an octave to a step', { anchor: 'end' }),
    line(x, y + 10, x + w, y + 10, INK, 1.3),
    ...[55, 110, 220, 440, 880, 1760, 3520].flatMap((f) => [line(X(f), y + (f === 440 ? -4 : 4), X(f), y + 14, INK, f === 440 ? 2.4 : 1.2), (f === 440 ? LOOK.ink : LOOK.soft)(X(f), y + 29, String(f), { anchor: f === 3520 ? 'end' : f === 55 ? 'start' : 'middle' })]),
    svg('path', { d: `M${X(freq).toFixed(1)},${y + 9}l-6,-11h12z`, fill: off ? 'none' : COL.out, stroke: INK, 'stroke-width': 1.2 }),
  ];
}

type AstableOptions = {
  /** A note to match by ear, in Hz; the readout keeps the frequency back until it is matched. */
  target?: number;
}

export const astableFigure = figure<AstableOptions>(['note', 'tune', 'match'], (ctx, t, o) => {
  const f = LOOK.frame(W, 297, 3);
  const g = svg('g');
  f.svg.append(g);
  const target = o?.target;
  let ci = target ? 6 : 0;
  let r2 = target ? 22e3 : 68e3;
  const part = (): Astable => ({ r1: R1, r2, c: CAPS[ci] });
  const paint = () => {
    const a = part();
    const tm = timing(a);
    redraw(g,
      ...screen(a, 38, 14, 320, 124),
      ...(target ? [] : t.goal === 'tune' ? ruler(tm.freq, 38, 189, 320) : second(a, 38, 183, 320)),
      ...(target
        ? bars(38, 192, 320, 72, sizes(spectrum(cycle(a, 'out', 1024), 12)), COL.out, { label: 'Harmonics of the output' })
        : bars(38, 244, 320, 30, sizes(spectrum(cycle(a, 'out', 1024), 12)), COL.out, { label: 'Its harmonics' })),
    );
    const off = target ? cents(tm.freq, target) : 0;
    if (target) {
      if (Math.abs(off) <= 10) {
        f.readout.textContent = `Matched: ${noteWords(tm.freq)}. With C at ${farads(a.c)}, R2 ended at ${ohms(r2)}.`;
        t.done();
      } else if (Math.abs(off) <= 60) f.readout.textContent = `Close: your note is ${Math.round(Math.abs(off))} cents ${off > 0 ? 'above' : 'below'} the target. Listen to both again.`;
      else f.readout.textContent = 'Play the target, then yours, and turn the pot (or change the capacitor) until the two sound the same.';
      speak.update();
      return;
    }
    f.readout.textContent = `C = ${farads(a.c)}, R2 = ${ohms(r2)}. ${noteWords(tm.freq)}. Each cycle: filling ${ms(tm.fill)}, draining ${ms(tm.drain)}.`;
    if (t.goal === 'note' && tm.freq >= 100) t.done();
    if (t.goal === 'tune' && Math.abs(cents(tm.freq, 440)) <= 10) t.done();
    speak.update();
  };
  const cs = slider('C, the timing capacitor', { min: 0, max: CAPS.length - 1, step: 1, value: ci, show: (v) => farads(CAPS[v]), onInput: (v) => { ci = v; paint(); }, color: 'cap' });
  const rs = slider('R2, a 100 kΩ pot', { min: 1e3, max: 100e3, value: r2, scale: 'log', show: (v) => ohms(v), onInput: (v) => { r2 = v; paint(); }, color: 'ink' });
  const speak = speaker(() => render(part(), 'out', RATE), ctx.closed);
  const row = el('div.chips', {}, speak.node);
  if (target) {
    const want: Astable = { r1: R1, r2: 1, c: 1 };
    const ref = speaker(() => {
      // The target: a square at exactly the target pitch, from the same circuit.
      const c = CAPS[6];
      const r = (1 / (target * 0.693 * c) - R1) / 2;
      Object.assign(want, { r2: r, c });
      return render(want, 'out', RATE);
    }, ctx.closed, 'Target');
    row.prepend(ref.node);
  }
  f.controls.append(row, cs.node, rs.node);
  paint();
  return f.node;
});

const ms = (s: number) => (s >= 1 ? `${s.toFixed(2)} s` : s >= 0.01 ? `${(s * 1000).toFixed(0)} ms` : `${(s * 1000).toFixed(2)} ms`);

export const batteryFigure = figure(['same'], (ctx, t) => {
  const f = LOOK.frame(W, 204, 4);
  const g = svg('g');
  f.svg.append(g);
  let vcc = VCC;
  let saw45 = false;
  const part = (): Astable => ({ r1: R1, r2: 15.9e3, c: 100e-9, vcc });
  const paint = () => {
    const a = part();
    const tm = timing(a);
    // The 9 V waves stay behind, faint, to compare with.
    const was: Astable = { ...a, vcc: VCC };
    const Y = (v: number) => 14 + 140 - (v / 9) * 140;
    redraw(g,
      ...screen(a, 38, 14, 320, 140),
      ...(vcc < VCC ? [svg('polyline', { points: Array.from(repeat(cycle(was, 'cap', 300), 3), (v, i) => `${(38 + (i / 359) * 320).toFixed(1)},${Y(v).toFixed(1)}`).join(' '), fill: 'none', stroke: LOOK.deep(COL.cap), 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }), LOOK.soft(44, 38, 'dashed: on 9 V')] : []),
      line(38, Y(vcc), 358, Y(vcc), COL.bad, 2.4),
      LOOK.ink(352, vcc < VCC ? 38 : Y(vcc) + 14, `${vcc < VCC ? 'red line: ' : ''}the battery, ${vcc} V`, { anchor: 'end', color: LOOK.deep(COL.bad), edge: '#f4f8ee' }),
    );
    if (!open()) return;
    if (vcc < VCC) saw45 = true;
    f.readout.textContent = vcc < VCC
      ? `On 4.5 V the levels are 1.5 V and 3 V, half what they were, and the capacitor fills toward a supply half as high. Each leg still halves the gap: ${noteWords(tm.freq)}, the same note. It is only quieter.`
      : `On 9 V the capacitor fills from 3 V to 6 V and drains back: ${noteWords(tm.freq)}.`;
    if (saw45) t.done();
    speak.update();
  };
  const speak = speaker(() => render(part(), 'out', RATE), ctx.closed);
  const which = pick(['9 V', '4.5 V'], 0, (i) => { vcc = i ? 4.5 : VCC; paint(); });
  f.controls.append(which.node, el('div.chips', {}, speak.node));
  const open = guessFirst(t, f, {
    ask: 'This 555 plays an A at 440 Hz on a 9 V battery. Swap in a 4.5 V battery and change nothing else. What happens to the note?',
    options: ['It stays the same', 'It drops an octave', 'It goes up'],
    answer: 0,
    why: [
      'The levels the chip watches are fixed fractions of the battery, so on half the battery the capacitor has half as far to go and fills half as fast.',
      'Half the voltage does not slow the filling down by half on its own: the levels the chip watches fall by half as well.',
      'Less voltage fills the capacitor more slowly, but the levels it fills toward are lower by the same factor, so the two cancel.',
    ],
    sliders: [],
    buttons: which.buttons,
    hidden: [speak.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});
