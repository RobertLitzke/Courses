// Lesson 1, A capacitor that fills and empties: the 555 in its astable
// circuit, from ticks to a note and tuned to A 440; the battery that doesn't
// change the note; what is inside the chip; and the circuit on a breadboard.

import { el, svg } from 'didactics/dom';
import { arrow, redraw, small, still } from 'didactics/draw';
import { RATE, speaker } from '../audio';
import { cents, cycle, farads, hz, levels, nearestNote, ohms, render, sizes, spectrum, timing, VCC, type Astable } from '../circuit';
import { amp, bars, capacitor, chip, COL, dot, figure, frame, ground, guessFirst, pick, repeat, resistor, scope, slider, speakerIcon, wire } from './kit';

const W = 400;

/** The timing capacitors in the parts drawer, biggest first, so the slider runs from ticks to notes. */
export const CAPS = [10e-6, 4.7e-6, 2.2e-6, 1e-6, 470e-9, 220e-9, 100e-9, 47e-9, 22e-9, 10e-9];
export const R1 = 1e3;

/** A note and how far off it is: "440 Hz, an A (2 cents sharp)". */
export function noteWords(f: number): string {
  if (f < 20) return `${hz(f)}: ${f < 2 ? 'a tick' : `${Math.round(f)} ticks`} a second, too slow to be a note`;
  const n = nearestNote(f);
  const off = n.cents === 0 ? 'in tune' : `${Math.abs(n.cents)} cents ${n.cents > 0 ? 'sharp' : 'flat'}`;
  return `${hz(f)}, nearest note ${n.name} (${off})`;
}

/** What the scope shows: three cycles of the capacitor and the output, and the time across. */
function screen(a: Astable, x: number, y: number, w: number, h: number): SVGElement[] {
  const tm = timing(a);
  const { hi, lo } = levels(a);
  const across = tm.period * 3;
  const time = across >= 1 ? `${across.toFixed(1)} s across` : `${(across * 1000).toFixed(across < 0.01 ? 2 : 1)} ms across`;
  return [
    ...scope(x, y, w, h, [
      { v: repeat(cycle(a, 'out', 600), 3), color: COL.out, width: 1.6 },
      { v: repeat(cycle(a, 'cap', 600), 3), color: COL.cap, width: 2.4 },
    ], { levels: [hi, lo], time }),
    small(x + w + 3, y + h - (hi / VCC) * h + 4, `${hi.toFixed(1)} V`, { fill: COL.level }),
    small(x + w + 3, y + h - (lo / VCC) * h + 4, `${lo.toFixed(1)} V`, { fill: COL.level }),
  ];
}

type AstableOptions = {
  /** A note to match by ear, in Hz; the readout keeps the frequency back until it is matched. */
  target?: number;
}

export const astableFigure = figure<AstableOptions>(['note', 'tune', 'match'], (ctx, t, o) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  const target = o?.target;
  let ci = target ? 6 : 0;
  let r2 = target ? 22e3 : 68e3;
  const part = (): Astable => ({ r1: R1, r2, c: CAPS[ci] });
  const paint = () => {
    const a = part();
    const tm = timing(a);
    const parts = [
      ...screen(a, 40, 16, 316, 130),
      small(40, 172, 'capacitor', { fill: COL.cap, bold: true }),
      small(110, 172, 'output, pin 3', { fill: COL.out, bold: true }),
      ...bars(40, 192, 330, 40, [{ sizes: sizes(spectrum(cycle(a, 'out', 1024), 12)), color: COL.out }], {}),
      small(370, 186, 'harmonics of the output', { anchor: 'end', fill: COL.soft }),
    ];
    redraw(g, ...parts);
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
  const f = frame(W, 190, 3);
  const g = svg('g');
  f.svg.append(g);
  let vcc = VCC;
  let saw45 = false;
  const part = (): Astable => ({ r1: R1, r2: 15.9e3, c: 100e-9, vcc });
  const paint = () => {
    const a = part();
    const tm = timing(a);
    redraw(g,
      ...screen(a, 40, 16, 316, 130),
      small(40, 172, 'capacitor', { fill: COL.cap, bold: true }),
      small(110, 172, 'output, pin 3', { fill: COL.out, bold: true }),
      small(370, 172, `${vcc} V battery`, { anchor: 'end', bold: true }),
    );
    if (!open()) return;
    if (vcc < VCC) saw45 = true;
    f.readout.textContent = vcc < VCC
      ? `On 4.5 V the levels are 1.5 V and 3 V, half what they were, and the capacitor fills towards a supply half as high. Each leg still halves the gap: ${noteWords(tm.freq)}, the same note. It is only quieter.`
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
      'Less voltage fills the capacitor more slowly, but the levels it fills towards are lower by the same factor, so the two cancel.',
    ],
    sliders: [],
    buttons: which.buttons,
    hidden: [speak.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** Inside the 555: the three equal resistors, the two comparators, the flip-flop and the discharge switch. */
export const insideStill = () => {
  const s = still(W, 262);
  const X = 44;
  const n6 = 86;
  const n3 = 146;
  const bus = 118;
  /** A comparator whose upper input is at y and lower input at y + 18. */
  const comparator = (y: number) => svg('polygon', { points: `150,${y - 8} 186,${y + 9} 150,${y + 26}`, fill: '#fff', stroke: COL.wire, 'stroke-width': 1.6 });
  s.svg.append(
    svg('rect', { x: 8, y: 8, width: 384, height: 246, rx: 8, fill: 'none', stroke: COL.soft, 'stroke-dasharray': '5 4' }),
    small(386, 24, 'inside the 555', { anchor: 'end', fill: COL.soft, bold: true }),
    // The divider: three 5 kΩ resistors from the supply to ground.
    small(X, 26, '+9 V', { anchor: 'middle', fill: COL.ink, bold: true }),
    ...resistor([X, 32], [X, n6], '5 kΩ'),
    ...resistor([X, n6], [X, n3], '5 kΩ'),
    ...resistor([X, n3], [X, 204], '5 kΩ'),
    ...ground(X, 204),
    dot(X, n6, COL.level), dot(X, n3, COL.level),
    small(X + 8, n6 - 5, '6 V', { fill: COL.level, bold: true }),
    small(X + 8, n3 - 5, '3 V', { fill: COL.level, bold: true }),
    wire([[X, n6], [150, n6]], COL.level),
    wire([[X, n3], [150, n3]], COL.level),
    // The capacitor's voltage comes in on pins 6 and 2, to the comparators' other inputs.
    wire([[bus, 232], [bus, n6 + 18], [150, n6 + 18]], COL.cap, 2),
    wire([[bus, n3 + 18], [150, n3 + 18]], COL.cap, 2),
    dot(bus, n3 + 18, COL.cap),
    small(bus + 6, 240, 'from the capacitor, pins 6 and 2', { fill: COL.cap, bold: true }),
    comparator(n6), comparator(n3),
    small(168, n6 - 14, 'above 6 V?', { anchor: 'middle', fill: COL.ink }),
    small(168, n3 + 40, 'below 3 V?', { anchor: 'middle', fill: COL.ink }),
    // The flip-flop.
    svg('rect', { x: 214, y: n6 - 4, width: 78, height: n3 - n6 + 26, rx: 4, fill: '#fff', stroke: COL.wire, 'stroke-width': 1.6 }),
    small(253, n6 + 16, 'flip-flop', { anchor: 'middle', fill: COL.ink, bold: true }),
    small(253, n6 + 32, 'remembers:', { anchor: 'middle', fill: COL.soft }),
    small(253, n6 + 46, 'filling or', { anchor: 'middle', fill: COL.soft }),
    small(253, n6 + 60, 'draining', { anchor: 'middle', fill: COL.soft }),
    arrow(186, n6 + 9, 214, n6 + 9, COL.wire, 1.5),
    arrow(186, n3 + 9, 214, n3 + 9, COL.wire, 1.5),
    small(200, n6 + 3, 'drain', { anchor: 'middle', fill: COL.soft }),
    small(200, n3 + 3, 'fill', { anchor: 'middle', fill: COL.soft }),
    // Output, pin 3.
    wire([[292, n6 + 10], [388, n6 + 10]], COL.out, 2.2),
    small(388, n6 + 2, 'pin 3, output', { anchor: 'end', fill: COL.out, bold: true }),
    small(388, n6 + 24, 'high while filling', { anchor: 'end', fill: COL.out }),
    // The discharge switch, pin 7.
    wire([[253, n3 + 22], [253, 212], [272, 212]]),
    svg('circle', { cx: 284, cy: 212, r: 12, fill: '#fff', stroke: COL.wire, 'stroke-width': 1.6 }),
    small(284, 216, 'T', { anchor: 'middle', fill: COL.ink, bold: true }),
    wire([[284, 200], [284, 184], [388, 184]]),
    ...ground(284, 224),
    small(388, 178, 'pin 7, discharge', { anchor: 'end', fill: COL.ink, bold: true }),
    small(388, 204, 'shorted to ground', { anchor: 'end', fill: COL.soft }),
    small(388, 218, 'while draining', { anchor: 'end', fill: COL.soft }),
  );
  return { node: s.node };
};

/** The whole circuit, as a schematic: the timing parts on the left, the speaker on the right. */
export const circuitStill = () => {
  const s = still(W, 250);
  const rail = 22;
  const cx = 160;
  const cy = 78;
  const cw = 96;
  const ch = 112;
  const p7 = cy + 22;
  const p6 = cy + 54;
  const p2 = cy + 86;
  const xa = 104;
  const nb = (p6 + p2) / 2;
  s.svg.append(
    wire([[30, rail], [380, rail]], COL.wire, 2),
    small(30, rail - 6, '+9 V', { fill: COL.ink, bold: true }),
    ...resistor([xa, rail], [xa, p7], 'R1 1 kΩ'),
    dot(xa, p7),
    wire([[xa, p7], [cx, p7]]),
    ...resistor([xa, p7], [xa, nb], 'R2'),
    dot(xa, nb, COL.cap),
    wire([[xa, nb], [136, nb], [136, p6], [cx, p6]], COL.cap, 2),
    wire([[136, nb], [136, p2], [cx, p2]], COL.cap, 2),
    ...capacitor([xa, nb], [xa, 222], 'C', COL.cap),
    ...ground(xa, 222),
    ...chip(cx, cy, cw, ch, [
      { n: 7, name: 'DIS', side: 'l', at: p7 - cy },
      { n: 6, name: 'THR', side: 'l', at: p6 - cy },
      { n: 2, name: 'TRIG', side: 'l', at: p2 - cy },
      { n: 8, name: 'VCC', side: 't', at: 24 },
      { n: 4, name: 'RST', side: 't', at: 72 },
      { n: 3, name: 'OUT', side: 'r', at: 30 },
      { n: 5, name: 'CV', side: 'r', at: 82 },
      { n: 1, name: 'GND', side: 'b', at: 48 },
    ]),
    wire([[cx + 24, cy], [cx + 24, rail]]),
    wire([[cx + 72, cy], [cx + 72, rail]]),
    dot(cx + 24, rail), dot(cx + 72, rail), dot(xa, rail),
    ...ground(cx + 48, cy + ch),
    // Pin 5: a small capacitor to ground keeps it quiet.
    wire([[cx + cw, cy + 82], [290, cy + 82]]),
    ...capacitor([290, cy + 82], [290, 222], '10 nF'),
    ...ground(290, 222),
    // Pin 3 to the speaker: a resistor to limit the current, and a big coupling capacitor.
    wire([[cx + cw, cy + 30], [262, cy + 30]], COL.out, 2),
    ...resistor([262, cy + 30], [306, cy + 30], '100 Ω'),
    ...capacitor([306, cy + 30], [340, cy + 30], '470 µF'),
    ...speakerIcon(342, cy + 30),
    wire([[346, cy + 37], [346, 200]]),
    ...ground(346, 200),
    small(372, cy + 64, '8 Ω', { anchor: 'middle', fill: COL.soft }),
  );
  return { node: s.node };
};

/** The same circuit with an amplifier, for the capacitor's own voltage or a filter's output (lessons 2 and 3). */
export const ampStill = () => {
  const s = still(W, 120);
  s.svg.append(
    small(20, 24, 'a weak signal', { fill: COL.cap, bold: true }),
    wire([[20, 60], [150, 60]], COL.cap, 2),
    ...amp(150, 60, 36, 'amplifier'),
    wire([[186, 60], [240, 60]], COL.wire, 2),
    ...capacitor([240, 60], [280, 60], '470 µF'),
    ...speakerIcon(282, 60),
    small(20, 104, 'An LM386 board, or a pair of powered computer speakers, takes almost no current from the signal.', { fill: COL.soft }),
  );
  return { node: s.node };
};
