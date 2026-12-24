// Lesson 8, a small current steering a big one (its first figure is in
// bjt-switch.ts and the blinker in blinker.ts): a MOSFET switching a pump from
// a microcontroller's 3.3 V; a relay's coil kicking back at the transistor
// that drives it, and the diode that catches it; and a transistor that has
// failed shorted.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import type { Part } from 'circuit-kit/parts';
import { simulate } from 'circuit-kit/sim';
import { solve } from 'circuit-kit/solve';
import { wire } from '../circuit/build';
import { schematic } from '../circuit/schematic';
import { amps, volts, watts } from '../circuit/units';
import { hunt } from './bench';
import { guess } from './guess';
import { COL, figure } from './kit';
import { deep, INK, LOOK, pad } from './look';
import { scope } from './scope';

/** A row of chips, one picked, which calls `pick` with the chosen value. */
function chipRow<T>(values: readonly T[], show: (v: T) => string, at: () => T, pick: (v: T) => void): HTMLElement {
  const row = el('div.chips', { style: 'margin: 4px 0 8px' });
  const paint = () => row.replaceChildren(...values.map((v) => el('button.chip', { type: 'button', className: v === at() ? 'chip on' : 'chip', onclick: () => { pick(v); paint(); } }, show(v))));
  paint();
  return row;
}

// ---------------------------------------------------------------------------
// A MOSFET switching a pump from a microcontroller.

const FETS = {
  standard: { vth: 3, k: 5, name: 'Standard MOSFET' },
  logic: { vth: 1.2, k: 6, name: 'Logic-level MOSFET' },
} as const;
type Fet = keyof typeof FETS;

export const mosfetSwitchFigure = figure(['logic'], (ctx, t) => {
  const f = LOOK.frame(400, 246, 4);
  const bat = { id: 'bat', kind: 'source' as const, a: 'v12', b: 'gnd', volts: 12 };
  const w1 = wire('w1', 'v12', 'pt');
  const pump = { id: 'pump', kind: 'resistor' as const, a: 'pt', b: 'd', ohms: 6 };
  const gate = { id: 'gate', kind: 'source' as const, a: 'g', b: 'gnd', volts: 3.3 };
  const fet = { id: 'fet', kind: 'mosfet' as const, type: 'n' as const, d: 'd', g: 'g', s: 'gnd', vth: 3, k: 5 };
  const parts: Part[] = [bat, w1, pump, gate, fet];
  const sch = schematic(ctx, [
    { part: bat, path: [[184, 95], [184, 155]] },
    { part: w1, path: [[184, 95], [184, 36], [116, 36], [116, 54]] },
    { part: pump, path: [[116, 54], [116, 120]], tag: 'Pump', tagSide: 'right' },
    { part: fet, at: [106, 146], leads: { d: [[116, 120]], g: [[80, 146], [30, 146]], s: [[116, 172], [116, 200]] } },
    { part: gate, path: [[30, 146], [30, 200]] },
  ], { topVolts: 12, typicalAmps: 1, grounds: [[30, 200], [116, 200], [184, 155]] });
  // What the transistor lets through for each gate voltage, from the same solve as the drawing.
  const chart = axes(LOOK, { x: 246, y: 44, w: 138, h: 152,
    up: { from: 0, to: 2.2, marks: [0, 1, 2], name: 'amps it lets through' },
    across: { from: 0, to: 10, marks: [0, 5, 10], name: 'volts on the gate' } });
  const curveFor = (k: Fet) => Array.from({ length: 41 }, (_, n): [number, number] => {
    const g = n / 4;
    return [g, solve([bat, w1, pump, { ...gate, volts: g }, { ...fet, vth: FETS[k].vth, k: FETS[k].k }]).i.fet];
  });
  const curves = { standard: curveFor('standard'), logic: curveFor('logic') };
  const hot = svg('circle', { cx: 108, cy: 146, r: 27, fill: COL.power, opacity: 0 });
  const live = svg('g');
  f.svg.append(hot, sch.node, LOOK.ink(200, 129, '12 V'), ...chart.ground, live);
  let kind: Fet = 'standard';
  let guessed = false;
  let fresh = false;

  const paint = () => {
    Object.assign(fet, { vth: FETS[kind].vth, k: FETS[kind].k });
    const s = solve(parts);
    sch.show(s);
    const id = s.i.fet;
    const vp = s.v.pt - s.v.d;
    const pf = s.v.d * id;
    if (!guessed) {
      sch.cover({ colour: true, dots: true });
      redraw(live, LOOK.ink(46, 177, '3.3 V'), LOOK.ink(315, 124, 'Guess first', { anchor: 'middle' }));
      f.readout.textContent = 'A MOSFET\'s gate is insulated, so it draws no steady current and responds to voltage alone. Here a microcontroller puts 3.3 V on the gate of a standard MOSFET to switch a 12 V, 2 A pump.';
      return;
    }
    sch.cover({});
    const full = vp > 11.5;
    hot.setAttribute('opacity', Math.min(0.5, pf / 8).toFixed(2));
    const other: Fet = kind === 'standard' ? 'logic' : 'standard';
    redraw(live,
      LOOK.ink(46, 177, volts(gate.volts)),
      LOOK.ink(150, 26, amps(id), { anchor: 'middle' }),
      LOOK.ink(98, 104, volts(vp), { anchor: 'end', color: deep('voltage') }),
      LOOK.ink(132, 190, `${watts(pf)} of heat`, { color: deep('power') }),
      chart.curve(curves[other], LOOK.color.soft, 1.6, '5 3.5'),
      chart.curve(curves[kind], COL.current, 5.2), chart.curve(curves[kind], INK, 1.2),
      LOOK.ink(chart.X(1.9), chart.Y(1.52), 'logic', { anchor: 'middle', edge: LOOK.paper[0] }),
      LOOK.ink(chart.X(4.3), chart.Y(0.9), 'standard', { edge: LOOK.paper[0] }),
      pad(chart.X(gate.volts), chart.Y(id), COL.current));
    f.readout.textContent =
      (fresh ? `${q.reply()} ` : '') +
      `${FETS[kind].name}, ${volts(gate.volts)} on its gate: ${amps(id)} flows, the pump gets ${volts(vp)}, and the MOSFET turns ${watts(pf)} into heat. ` +
      (full ? (kind === 'standard' && gate.volts === 5 ? 'That is enough for 2 A in this typical one, but a standard MOSFET is only promised to be fully on at 10 V.' : pf < 0.5 ? 'Fully on, and cool.' : 'Fully on.') : id < 0.05 ? 'Off.' : 'Only partly on, so the MOSFET drops several volts and overheats.');
    fresh = false;
    if (full && gate.volts === 3.3) t.done();
  };
  const q = guess({
    question: 'The pump...',
    options: ['runs weakly, and the MOSFET gets hot', 'runs fully', 'doesn\'t run at all'],
    answer: 0,
    replies: [
      'Right.',
      'A standard MOSFET is rated with about 10 V on its gate; 3.3 V is barely past its threshold voltage.',
      'At 3.3 V the gate is just above this MOSFET\'s threshold, so it lets some current through, but far too little to run the pump properly.',
    ],
    onLock: () => {
      guessed = fresh = true;
      knobs.style.display = '';
      paint();
    },
  });
  const knobs = el('div', {},
    chipRow([3.3, 5, 10], (v) => `${v} V gate`, () => gate.volts, (v) => { gate.volts = v; paint(); }),
    chipRow(Object.keys(FETS) as Fet[], (k) => FETS[k].name, () => kind, (k) => { kind = k; paint(); }),
  );
  knobs.style.display = 'none';
  f.controls.append(q.node, knobs);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// A relay driven by a transistor: the kick when it turns off, and the diode that catches it.

const WINDOW_RELAY = 0.01;
const SAMPLES_RELAY = 200;

export const relayFigure = figure(['safe'], (ctx, t) => {
  const f = LOOK.frame(400, 334, 5);
  const bat = { id: 'bat', kind: 'source' as const, a: 'v12', b: 'gnd', volts: 12 };
  const w1 = wire('w1', 'v12', 'kt');
  const coil = { id: 'coil', kind: 'inductor' as const, a: 'kt', b: 'c', henries: 0.1, ohms: 120 };
  const ctl = { id: 'ctl', kind: 'source' as const, a: 'ctl', b: 'gnd', volts: 5 };
  const rb = { id: 'rb', kind: 'resistor' as const, a: 'ctl', b: 'b', ohms: 2200 };
  const q = { id: 'q', kind: 'bjt' as const, type: 'npn' as const, c: 'c', b: 'b', e: 'gnd', beta: 200 };
  // A real transistor's collector breaks down past its rating and conducts: not drawn, but it is where the coil's current goes without the diode.
  const breakdown = { id: 'breakdown', kind: 'resistor' as const, a: 'c', b: 'gnd', ohms: 4700 };
  const diode = { id: 'flyback', kind: 'diode' as const, a: 'c', b: 'kt', model: 'silicon' as const };
  const base: Part[] = [bat, w1, coil, ctl, rb, q, breakdown];
  let withDiode = false;
  const sch = schematic(ctx, [
    { part: bat, path: [[360, 95], [360, 140]], tag: '12 V', tagSide: 'right' },
    { part: w1, path: [[360, 95], [360, 24], [260, 24], [260, 40]] },
    { part: coil, path: [[260, 40], [260, 100], [260, 110]], tag: 'Relay coil', tagSide: 'left' },
    { part: q, at: [250, 136], leads: { c: [[260, 110]], b: [[224, 136], [160, 136]], e: [[260, 162], [260, 172]] } },
    { part: rb, path: [[160, 136], [70, 136]], tag: '2.2 kΩ', tagSide: 'left' },
    { part: ctl, path: [[70, 136], [70, 180]], tag: 'Control', tagSide: 'right' },
  ], { topVolts: 12, typicalAmps: 0.1, grounds: [[70, 180], [260, 172], [360, 140]] });
  const diodeDraw = schematic(ctx, [{ part: diode, path: [[260, 110], [215, 110], [215, 40], [260, 40]] }], { topVolts: 12, typicalAmps: 0.1 });
  const scr = scope({ x: 8, y: 218, w: 380, h: 112, vmin: 0, vmax: 400, window: WINDOW_RELAY });
  f.svg.append(sch.node, diodeDraw.node, scr.node, LOOK.ink(388, 212, 'volts on the collector', { anchor: 'end' }), LOOK.soft(46, 212, 'switched off here'),
    svg('path', { d: 'M114.8,216 V313', stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 3' }));
  const seen = new Set<boolean>();

  const run = () => {
    const parts = withDiode ? [...base, diode] : base;
    ctl.volts = 5;
    const sim = simulate(parts, { settled: true });
    const trace: number[] = [];
    const per = WINDOW_RELAY / SAMPLES_RELAY;
    // Peak detect, as in lesson 6: each point shows the highest voltage in its slice of time.
    for (let k = 0; k < SAMPLES_RELAY; k++) {
      if (k === SAMPLES_RELAY / 5) ctl.volts = 0;
      let peak = -Infinity;
      for (let j = 0; j < 20; j++) peak = Math.max(peak, sim.step(per / 20).v.c);
      trace.push(peak);
    }
    sch.show(sim.now);
    diodeDraw.show(sim.now);
    scr.range(0, withDiode ? 48 : 400);
    scr.draw([{ volts: trace, colour: COL.voltage }, { volts: [40, 40], colour: COL.power, ghost: true, label: 'transistor rated 40 V', onLine: true }]);
    const top = Math.max(...trace);
    seen.add(withDiode);
    f.readout.textContent = withDiode
      ? `With the diode in place, the coil's current has a path around the loop through the diode and back into the coil, decaying over a few milliseconds. The collector only rises to ${volts(top)}, one diode drop above the supply. The transistor is safe, and the relay armature releases a little more slowly.`
      : `When the transistor turns off, the coil keeps pushing current and drives the collector to ${volts(Math.round(top))}, well past a typical 40 V transistor rating. A real transistor breaks down under that spike, and after repeated hits it fails permanently, usually as a collector-to-emitter short.`;
    if (seen.has(true) && seen.has(false)) t.done();
  };
  const paintDiode = () => (diodeDraw.node.style.display = withDiode ? '' : 'none');
  const offBtn = el('button.btn.btn-small', { type: 'button', onclick: run }, 'Switch the relay off') as HTMLButtonElement;
  f.controls.append(chipRow([false, true], (d) => (d ? 'Flyback diode' : 'No diode'), () => withDiode, (d) => { withDiode = d; paintDiode(); }), el('div.fig-buttons', {}, offBtn));
  paintDiode();
  sch.show(solve(base));
  scr.hide('Switch it off to see');
  const unhide = () => scr.hide(null);
  offBtn.addEventListener('click', unhide);
  f.readout.textContent = 'A transistor drives a relay\'s coil from 12 V while 0.1 A builds its magnetic field. The scope watches the transistor\'s collector as the control switches it off.';
  return f.node;
});

// ---------------------------------------------------------------------------
// The fault: the lamp stays on with the control off.

export const shortedTransistorFigure = figure(['find'], (ctx, t) => {
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: 9 };
  const w1 = wire('w1', 'v9', 'lt');
  const lamp = { id: 'lamp', kind: 'lamp' as const, a: 'lt', b: 'c', ohms: 90, rated: 9 };
  const ctl = { id: 'ctl', kind: 'source' as const, a: 'ctl', b: 'gnd', volts: 5 };
  const sw = { id: 'sw', kind: 'switch' as const, a: 'ctl', b: 's', closed: false };
  const rb = { id: 'rb', kind: 'resistor' as const, a: 's', b: 'b', ohms: 4700 };
  const q = { id: 'q', kind: 'bjt' as const, type: 'npn' as const, c: 'c', b: 'b', e: 'e', beta: 200 };
  const we = wire('we', 'e', 'gnd');
  // As it really is: the transistor has failed, its collector joined to its emitter inside.
  const inside = wire('inside', 'c', 'e', 0.2);
  const parts: Part[] = [bat, w1, lamp, ctl, sw, rb, q, we, inside];
  return hunt(ctx, t, {
    parts,
    places: [
      { part: bat, path: [[350, 95], [350, 155]], tag: '9 V', tagSide: 'right' },
      { part: w1, path: [[350, 95], [350, 30], [260, 30], [260, 50]] },
      { part: lamp, path: [[260, 50], [260, 120]], tag: 'Lamp', tagSide: 'left' },
      { part: q, at: [250, 146], leads: { c: [[260, 120]], b: [[224, 146], [190, 146]], e: [[260, 172], [260, 182]] } },
      { part: we, path: [[260, 182], [260, 205], [350, 205], [350, 155]] },
      { part: rb, path: [[190, 146], [130, 146]], tag: '4.7 kΩ', tagSide: 'left' },
      { part: sw, path: [[130, 146], [90, 146], [60, 146]] },
      { part: ctl, path: [[60, 146], [60, 200]], tag: '5 V', tagSide: 'right' },
    ],
    schematic: { topVolts: 9, typicalAmps: 0.05, grounds: [[60, 200], [350, 205]] },
    size: [400, 240],
    face: [20, 20],
    brief: 'The control switch is open, so the transistor should be off and the lamp dark. The lamp is lit.',
    culprit: 'q',
    found: 'Found it: the transistor has failed shorted from collector to emitter. Its base is at 0 V, so it should be off, yet it drops almost no voltage while carrying the full lamp current. Transistors that switch relay coils without a flyback diode often fail in just this way.',
    hints: ['Is the base getting any voltage to turn it on?', 'With no base voltage, what should the collector read?'],
    par: 5,
  });
});
