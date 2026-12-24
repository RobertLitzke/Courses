// Lesson 8's blinker: two transistors that switch each other on and off
// through a pair of capacitors, lighting two LEDs in turn. What the reader
// should be able to work out: that a capacitor passes one collector's sudden
// fall straight to the other's base, which stays off until the capacitor has
// charged back up, so the capacitors set the time.

import { el } from 'didactics/dom';
import type { Part } from 'circuit-kit/parts';
import { simulate } from 'circuit-kit/sim';
import { wire } from '../circuit/build';
import { schematic } from '../circuit/schematic';
import { si } from '../circuit/units';
import { guess, stars } from './guess';
import { animate, COL, figure, slider } from './kit';
import { LOOK } from './look';
import { scope } from './scope';

const seconds = (s: number) => si(s, 's');

const BLINK_CS = [4.7e-6, 10e-6, 15e-6, 22e-6, 47e-6];
const WINDOW_BLINK = 3;
const BASE_TRACE = COL.ground;

/** The blinker's parts, with C1 and C2 given, and the nudge that starts it: C1 a little charged, so one side wins the race. */
export function blinker(c1: number, c2: number) {
  const parts = {
    bat: { id: 'bat', kind: 'source' as const, a: 'v', b: 'gnd', volts: 9 },
    w0: wire('w0', 'v', 't1'),
    w1: wire('w1', 't1', 't2'),
    w2: wire('w2', 't2', 't3'),
    w3: wire('w3', 't3', 't4'),
    r1: { id: 'r1', kind: 'resistor' as const, a: 't1', b: 'l1', ohms: 470 },
    led1: { id: 'led1', kind: 'diode' as const, a: 'l1', b: 'k1', model: 'led-red' as const },
    rb1: { id: 'rb1', kind: 'resistor' as const, a: 't2', b: 'b1', ohms: 47000 },
    rb2: { id: 'rb2', kind: 'resistor' as const, a: 't3', b: 'b2', ohms: 47000 },
    r2: { id: 'r2', kind: 'resistor' as const, a: 't4', b: 'l2', ohms: 470 },
    led2: { id: 'led2', kind: 'diode' as const, a: 'l2', b: 'k2', model: 'led-green' as const },
    // The cross that makes it go: C1 from Q1's collector to Q2's base, C2 from Q2's collector to Q1's base.
    c1: { id: 'c1', kind: 'capacitor' as const, a: 'k1', b: 'b2', farads: c1 },
    c2: { id: 'c2', kind: 'capacitor' as const, a: 'k2', b: 'b1', farads: c2 },
    q1: { id: 'q1', kind: 'bjt' as const, type: 'npn' as const, c: 'k1', b: 'b1', e: 'gnd', beta: 200 },
    q2: { id: 'q2', kind: 'bjt' as const, type: 'npn' as const, c: 'k2', b: 'b2', e: 'gnd', beta: 200 },
  };
  // Perfectly matched, both transistors would turn on together and stay on. A real one never is: C1 starting a
  // volt charged settles which side goes first.
  return { ...parts, list: Object.values(parts) as Part[], start: { charged: { c1: -1 } } };
}

/**
 * How long each LED stays lit with these capacitors: run a blinker on its own,
 * let it flip once to get going, then time a full cycle by Q1's collector,
 * which is low while LED 1 is lit.
 */
export function blinkTimes(c1: number, c2: number): { on1: number; on2: number } {
  const b = blinker(c1, c2);
  const sim = simulate(b.list, b.start);
  const flips: { t: number; low: boolean }[] = [];
  let low = sim.now.v.k1 < 4;
  while (flips.length < 4 && sim.t < 20) {
    const now = sim.step(0.002).v.k1 < 4;
    if (now !== low) flips.push({ t: sim.t, low: now });
    low = now;
  }
  const [, f1, f2, f3] = flips;
  // From f1 to f2 Q1's collector is f1.low, then the other way until f3.
  const first = f2.t - f1.t;
  const second = f3.t - f2.t;
  return f1.low ? { on1: first, on2: second } : { on1: second, on2: first };
}

export const blinkerFigure = figure(['second'], (ctx, t) => {
  const f = LOOK.frame(400, 336, 5);
  const b = blinker(10e-6, 10e-6);
  const top = 22;
  const sch = schematic(ctx, [
    { part: b.bat, path: [[26, 100], [26, 150]], tag: '9 V', tagSide: 'left' },
    { part: b.w0, path: [[26, 100], [26, top], [75, top]] },
    { part: b.w1, path: [[75, top], [165, top]] },
    { part: b.w2, path: [[165, top], [245, top]] },
    { part: b.w3, path: [[245, top], [330, top]] },
    { part: b.r1, path: [[75, top], [75, 70]], tag: '470 Ω', tagSide: 'left' },
    { part: b.led1, path: [[75, 70], [75, 118]], tag: 'LED 1', tagSide: 'left' },
    { part: b.rb1, path: [[165, top], [165, 80], [165, 136], [165, 170]], tag: '47 kΩ', tagSide: 'left' },
    { part: b.rb2, path: [[245, top], [245, 80], [245, 118], [245, 170]], tag: '47 kΩ', tagSide: 'left' },
    { part: b.r2, path: [[330, top], [330, 70]], tag: '470 Ω', tagSide: 'left' },
    { part: b.led2, path: [[330, 70], [330, 118]], tag: 'LED 2', tagSide: 'left' },
    { part: b.c1, path: [[75, 118], [130, 118], [245, 118]], tag: 'C1', tagSide: 'right' },
    { part: b.c2, path: [[330, 136], [275, 136], [165, 136]], tag: 'C2', tagSide: 'right' },
    { part: b.q1, at: [85, 170], flip: true, leads: { c: [[75, 144], [75, 118]], b: [[111, 170], [165, 170]], e: [[75, 196], [75, 202]] }, tag: 'Q1' },
    { part: b.q2, at: [320, 170], leads: { c: [[330, 144], [330, 136], [330, 118]], b: [[294, 170], [245, 170]], e: [[330, 196], [330, 202]] }, tag: 'Q2' },
  ], { topVolts: 9, typicalAmps: 0.01, grounds: [[26, 150], [75, 202], [330, 202]] });
  const scr = scope({ x: 4, y: 226, w: 388, h: 106, vmin: -8, vmax: 12, window: WINDOW_BLINK, rows: 10 });
  f.svg.append(sch.node, scr.node);
  let sim = simulate(b.list, b.start);
  let base: number[] = [];
  let coll: number[] = [];
  let swept = 0;
  let guessed = false;
  let fresh = false;
  const won = new Set<string>();
  const earned = el('div');

  const paint = () => {
    if (!guessed) {
      scr.hide('Guess first');
      f.readout.textContent = 'Two transistor switches each drive an LED, with each collector coupled to the other\'s base through a capacitor. When Q1 switches on, its collector drops about 7 V, from 7.4 V to nearly 0 V. C1\'s other plate is connected to Q2\'s base, sitting at 0.7 V.';
      return;
    }
    scr.hide(null);
    const { on1, on2 } = blinkTimes(b.c1.farads, b.c2.farads);
    const cycle = on1 + on2;
    const once = Math.abs(cycle - 1) < 0.2;
    const ratio = Math.max(on1, on2) / Math.min(on1, on2);
    if (once) {
      won.add('once');
      if (ratio < 1.15) won.add('even');
      if (ratio > 1.8) won.add('lopsided');
    }
    f.readout.textContent =
      (fresh ? `${q.reply()} ` : '') +
      `One collector falls 7 V and takes the other base down with it, to −6.5 V. That transistor stays off until its 47 kΩ charges the capacitor back up to 0.6 V, and then they swap. ` +
      `LED 1 is lit ${seconds(on1)}, LED 2 ${seconds(on2)}: a blink every ${seconds(cycle)}.` +
      (once ? '' : ' Make it once a second.');
    fresh = false;
    if (once) {
      t.done();
      earned.replaceChildren(stars([
        { text: 'Blinking about once a second', got: true },
        { text: 'Once a second, with both LEDs lit for the same time', got: won.has('even') },
        { text: 'Once a second, with one LED lit at least twice as long as the other', got: won.has('lopsided') },
      ]));
    }
  };
  const q = guess({
    question: 'When Q1 switches on, Q2\'s base...',
    options: ['drops 7 V with it, to well below ground', 'drops to 0 V and stops there', 'stays at 0.7 V'],
    answer: 0,
    replies: [
      'Right.',
      'Because the voltage across a capacitor cannot change instantaneously, the full 7 V step couples through C1 and pulls the base well below 0 V.',
      'The base was sitting at 0.7 V, and because the voltage across C1 cannot change in an instant, the 7 V drop at the collector pulls the base down by 7 V with it.',
    ],
    onLock: () => {
      guessed = fresh = true;
      knobs.hidden = false;
      paint();
    },
  });
  const knob = (name: string, part: { farads: number }) =>
    slider(name, { steps: BLINK_CS, value: part.farads, show: (v) => si(v, 'F'), onInput: (v) => { part.farads = v; paint(); }, color: 'ink' }).node;
  const knobs = el('div', { hidden: true }, knob('C1, for LED 1', b.c1), knob('C2, for LED 2', b.c2));
  f.controls.append(q.node, knobs, earned);

  // It runs in real time. The capacitors can be changed while it runs: the charge they hold carries on.
  animate(f.svg, ctx, (dt) => {
    if (sim.t > 600) sim = simulate(b.list, b.start);
    sim.step(dt, 4);
    swept += dt / WINDOW_BLINK;
    if (swept >= 1) {
      swept = 0;
      base = [];
      coll = [];
    }
    // Q2's base, because C1 ties it to Q1's collector: the pair the question is about.
    base.push(sim.now.v.b2);
    coll.push(sim.now.v.k1);
    if (guessed) {
      scr.draw([
        { volts: coll, colour: COL.voltage, label: 'Q1 collector', span: swept },
        { volts: base, colour: BASE_TRACE, label: 'Q2 base', span: swept },
      ]);
      scr.beam(swept);
    }
    sch.show(sim.now);
  });
  sch.show(sim.now);
  paint();
  return f.node;
});

