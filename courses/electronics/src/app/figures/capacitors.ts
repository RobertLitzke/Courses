// Lesson 6, things that take time: a capacitor
// passing a wiggle and stopping the steady part, rolling off the highs as a
// tone control, holding up a supply rail, a coil kicking back when its
// current is cut, and a coupling capacitor that has shorted. The lesson's first
// figure, a capacitor filling through a resistor, is in rc-charge.ts.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import type { Part } from 'circuit-kit/parts';
import { simulate } from 'circuit-kit/sim';
import { solve } from 'circuit-kit/solve';
import { wire } from '../circuit/build';
import { schematic, type Schematic } from '../circuit/schematic';
import { si, volts } from '../circuit/units';
import { hunt } from './bench';
import { chipRow } from './chips';
import { guess, stars } from './guess';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { animate, COL, figure, slider, type FigureContext } from './kit';
import { deep, INK, LOOK, pad } from './look';
import { capture, height, scope } from './scope';

const farads = (f: number) => si(f, 'F');
const hertz = (f: number) => si(f, 'Hz');
const IN = '#5b9bd5';

// ---------------------------------------------------------------------------
// A coupling capacitor: what gets past?

/**
 * Keep the circuit beside the scope going, from its settled state, `rate`
 * times life's own pace, so its marks run as its current does.
 */
function keepRunning(node: Element, ctx: FigureContext, parts: readonly Part[], sch: () => Schematic, rate: () => number): { again: () => void } {
  let sim = simulate(parts, { settled: true });
  const again = () => {
    sim = simulate(parts, { settled: true });
    sch().show(sim.now);
  };
  animate(node, ctx, (dt) => {
    const r = rate();
    if (r && dt > 0) sch().show(sim.step(dt * r, 3));
  });
  return { again };
}

const WINDOW_AC = 0.01;

export const couplingFigure = figure(['reveal'], (ctx, t) => {
  const f = LOOK.frame(400, 296, 5);
  const sig = { id: 'sig', kind: 'source' as const, a: 'in', b: 'lift', volts: 0, wave: { shape: 'sine' as const, amp: 1, hz: 200 } };
  const lift = { id: 'lift', kind: 'source' as const, a: 'lift', b: 'gnd', volts: 4.5 };
  const w1 = wire('w1', 'in', 'ca');
  const c = { id: 'c', kind: 'capacitor' as const, a: 'ca', b: 'cb', farads: 1e-6 };
  const r = { id: 'r', kind: 'resistor' as const, a: 'out', b: 'rb', ohms: 100000 };
  const w2 = wire('w2', 'cb', 'out');
  const w3 = wire('w3', 'rb', 'gnd');
  const parts: Part[] = [sig, lift, w1, c, w2, r, w3];
  const sch = schematic(ctx, [
    { part: sig, path: [[40, 30], [40, 70]], tag: 'Signal', tagSide: 'left' },
    { part: lift, path: [[40, 70], [40, 112]], tag: '4.5 V', tagSide: 'left' },
    { part: w1, path: [[40, 30], [40, 14], [110, 14], [110, 40], [160, 40]] },
    { part: c, path: [[160, 40], [224, 40]] },
    { part: w2, path: [[224, 40], [310, 40]] },
    { part: r, path: [[310, 40], [310, 116]], tag: '100 kΩ', tagSide: 'left' },
  ], { topVolts: 9, typicalAmps: 0.000005, grounds: [[40, 112], [310, 116]] });
  const scr = scope({ x: 4, y: 152, w: 388, h: 138, vmin: -3, vmax: 7, window: WINDOW_AC, rows: 10 });
  const live = svg('g');
  f.svg.append(sch.node, scr.node, live, LOOK.ink(136, 30, 'in', { anchor: 'middle', color: LOOK.deep(IN) }), LOOK.ink(280, 30, 'out', { anchor: 'middle', color: deep('voltage') }));
  let guessed = false;
  let fresh = false;

  // Slowed down, so the marks can be seen running to and fro on both sides of the gap.
  const running = keepRunning(f.svg, ctx, parts, () => sch, () => (guessed ? 1 / 200 : 0));

  const paint = () => {
    redraw(live, LOOK.ink(192, 72, `C ${farads(c.farads)}`, { anchor: 'middle' }), ...(guessed ? [LOOK.ink(192, 88, 'holds back 4.5 V', { anchor: 'middle', color: deep('voltage') })] : []));
    if (!guessed) {
      scr.hide('Guess first');
      f.readout.textContent = 'A 1 V wiggle riding on a steady 4.5 V goes into a capacitor. A capacitor is two plates with a gap between them, so no current can flow through it.';
      return;
    }
    scr.hide(null);
    const [vin, vout] = capture(parts, [(s) => s.v.ca, (s) => s.v.out], { window: WINDOW_AC, n: 240, settled: true, settle: 0.02 });
    scr.draw([{ volts: vout, colour: COL.voltage, label: 'out' }, { volts: vin, colour: IN, ghost: true, label: 'in' }]);
    const size = (Math.max(...vout) - Math.min(...vout)) / 2;
    const mid = (Math.max(...vout) + Math.min(...vout)) / 2;
    f.readout.textContent =
      (fresh ? `${q.reply()} ` : '') +
      `Out comes a wiggle ${volts(size)} each way around ${volts(Math.abs(mid) < 0.05 ? 0 : mid)}: the steady 4.5 V stays behind on the capacitor. ` +
      (c.farads < 1e-7 ? 'This capacitor is too small to pass much of a note this low; make it smaller still and almost nothing gets through.' : 'Try a smaller capacitor.');
    fresh = false;
    running.again();
  };
  const q = guess({
    question: 'What comes out past the capacitor?',
    options: ['Just the wiggle, around 0 V', 'The wiggle on 4.5 V, unchanged', 'Nothing: it\'s a gap'],
    answer: 0,
    replies: [
      'Right. The steady 4.5 V cannot cross the gap, but every wiggle pushes charge onto one plate and as much off the other, so the wiggle comes out swinging around 0 V.',
      'The steady DC voltage cannot cross the gap: once the capacitor charges up to 4.5 V, steady current stops.',
      'No charge crosses the gap, but each wiggle pushes charge onto one plate and pushes as much off the other.',
    ],
    onLock: () => {
      guessed = fresh = true;
      sch.cover({});
      sizes.style.display = '';
      paint();
      t.done();
    },
  });
  const sizes = chipRow([1e-6, 10e-9, 1e-9], farads, () => c.farads, (v) => { c.farads = v; paint(); });
  sizes.style.display = 'none';
  f.controls.append(q.node, sizes);
  // The colors and the marks would answer the question.
  sch.cover({ colour: true, dots: true });
  sch.show(solve(parts));
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// A low-pass filter: sweep the frequency and find where it is down to 71%.

const R_LP = 10000;
const C_LP = 10e-9;
const F_LO = 50;
const F_HI = 20000;
const freqAt = (k: number) => Number((F_LO * (F_HI / F_LO) ** (k / 100)).toPrecision(2));

export const lowpassFigure = figure(['corner'], (ctx, t) => {
  const f = LOOK.frame(400, 306, 4);
  const sig = { id: 'sig', kind: 'source' as const, a: 'in', b: 'gnd', volts: 0, wave: { shape: 'sine' as const, amp: 1, hz: 200 } };
  const r = { id: 'r', kind: 'resistor' as const, a: 'ra', b: 'out', ohms: R_LP };
  const c = { id: 'c', kind: 'capacitor' as const, a: 'out', b: 'cb', farads: C_LP };
  const w2 = wire('w2', 'cb', 'gnd');
  const w1 = wire('w1', 'in', 'ra');
  const parts: Part[] = [sig, w1, r, c, w2];
  const sch = schematic(ctx, [
    { part: sig, path: [[32, 66], [32, 112]], tag: 'Signal', tagSide: 'left' },
    { part: w1, path: [[32, 66], [32, 28], [56, 28]] },
    { part: r, path: [[56, 28], [164, 28], [164, 60]], tag: '10 kΩ', tagSide: 'right' },
    { part: c, path: [[164, 60], [164, 116]], tag: '10 nF', tagSide: 'right' },
    { part: w2, path: [[164, 116], [164, 134], [32, 134], [32, 112]] },
  ], { topVolts: 1, typicalAmps: 0.0001, grounds: [[32, 134]] });
  // The response: how much comes out, against frequency on a log scale.
  const chart = axes(LOOK, { x: 232, y: 28, w: 154, h: 92,
    across: { from: F_LO, to: F_HI, marks: [100, 1000, 10000].map((hz) => [hz, hertz(hz)] as const), log: true },
    up: { from: 0, to: 1, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']], name: 'how much comes out' } });
  const corner71 = svg('path', { d: `M${chart.X(F_LO)},${chart.Y(0.707)} H${chart.X(F_HI)}`, stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
  const dots = svg('g');
  const scr = scope({ x: 4, y: 164, w: 388, h: 136, vmin: -1.2, vmax: 1.2, window: 0.015 });
  // The scope always shows three waves, so its time scale moves with the slider.
  f.svg.append(sch.node, ...chart.ground, corner71, dots, LOOK.ink(chart.X(F_LO) + 5, chart.Y(0.707) + 15, '71%', { edge: LOOK.paper[0] }), scr.node,
    LOOK.ink(32, 16, 'in', { color: LOOK.deep(IN) }), LOOK.ink(168, 18, 'out', { color: deep('voltage') }));
  const seen = new Map<number, number>();
  let found = false;

  // One wave a second on the drawing, whatever the frequency.
  const running = keepRunning(f.svg, ctx, parts, () => sch, () => 1 / sig.wave.hz);

  const paint = () => {
    const hz = sig.wave.hz;
    const window = 3 / hz;
    const [vin, vout] = capture(parts, [(s) => s.v.in, (s) => s.v.out], { window, n: 240, settled: true, settle: 10 * R_LP * C_LP });
    const gain = (Math.max(...vout) - Math.min(...vout)) / 2;
    seen.set(hz, gain);
    scr.across(window);
    scr.draw([{ volts: vout, colour: COL.voltage, label: 'out' }, { volts: vin, colour: IN, ghost: true, label: 'in' }]);
    const corner = Math.abs(gain - 0.707) < 0.035;
    if (corner) found = true;
    redraw(dots,
      ...(found ? [chart.curve(Array.from({ length: 60 }, (_, k) => { const h = F_LO * (F_HI / F_LO) ** (k / 59); return [h, 1 / Math.hypot(1, h * 2 * Math.PI * R_LP * C_LP)] as const; }), COL.voltage)] : []),
      ...[...seen].filter(([h]) => h !== hz).map(([h, g]) => svg('circle', { cx: chart.X(h), cy: chart.Y(g), r: 3.4, fill: deep('voltage') })),
      pad(chart.X(hz), chart.Y(gain), COL.voltage));
    f.readout.textContent =
      `At ${hertz(hz)}, ${Math.round(gain * 100)}% of the wiggle gets through. ` +
      (corner
        ? 'This is the corner. The loss is gradual at first; well above here, every doubling of the frequency halves what gets through.'
        : gain > 0.9 ? 'Low notes pass almost untouched. Turn it up.' : gain > 0.707 ? 'It is starting to fall.' : 'That is past the corner; sweep back to find where 71% of the signal gets through.');
    running.again();
    if (found) t.done();
  };
  f.controls.append(slider('Frequency', 0, 100, 1, 25, (k) => hertz(freqAt(k)), (k) => { sig.wave.hz = freqAt(k); paint(); }).node);
  sig.wave.hz = freqAt(25);
  sch.show(solve(parts));
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// Decoupling: a load switching on and off pulls the supply down; a capacitor holds it up.

const WINDOW_DC = 0.0003;
const DECOUPLE = [0, 1e-6, 10e-6, 100e-6, 1000e-6];

export const decouplingFigure = figure(['hold'], (ctx, t) => {
  const f = LOOK.frame(400, 312, 4);
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: 9 };
  const lead = wire('lead', 'v9', 'rail', 10);
  const near = wire('near', 'rail', 'mid');
  const on = wire('on', 'mid', 'far');
  const motor = { id: 'motor', kind: 'resistor' as const, a: 'far', b: 'd', ohms: 100 };
  const fet = { id: 'fet', kind: 'mosfet' as const, type: 'n' as const, d: 'd', g: 'g', s: 'gnd', vth: 2, k: 0.5 };
  const drive = { id: 'drive', kind: 'source' as const, a: 'g', b: 'gnd', volts: 2.5, wave: { shape: 'square' as const, amp: 2.5, hz: 10000 } };
  const chip = { id: 'chip', kind: 'resistor' as const, a: 'rail', b: 'gnd', ohms: 10000 };
  const cap = { id: 'cap', kind: 'capacitor' as const, a: 'mid', b: 'cb', farads: 100e-6 };
  const cw = wire('cw', 'cb', 'gnd');
  const parts: Part[] = [bat, lead, near, on, motor, fet, drive, chip, cap, cw];
  /** The capacitor chosen, 0 for none; with none, the part stays in the circuit but too small to matter. */
  let picked = 0;
  const holder = svg('g');
  let sch = schematic(ctx, [], { topVolts: 9, typicalAmps: 0.05 });
  const build = () => {
    sch = schematic(ctx, [
      { part: bat, path: [[26, 76], [26, 126]], tag: '9 V', tagSide: 'left' },
      { part: lead, path: [[26, 76], [26, 30], [124, 30]] },
      { part: chip, path: [[124, 30], [124, 122]], tag: 'Chip', tagSide: 'left' },
      { part: near, path: [[124, 30], [206, 30]] },
      ...(picked ? [{ part: cap, path: [[206, 30], [206, 122]] as [number, number][], tag: 'C', tagSide: 'left' as const }] : []),
      { part: on, path: [[206, 30], [336, 30]] },
      { part: motor, path: [[336, 30], [336, 78]], tag: 'Load', tagSide: 'left' },
      { part: fet, at: [326, 104], leads: { d: [[336, 78], [336, 78]], g: [[300, 104], [276, 104]], s: [[336, 130], [336, 134]] } },
      { part: drive, path: [[276, 104], [276, 146]] },
    ], { topVolts: 9, typicalAmps: 0.05, grounds: [[26, 126], [124, 122], [276, 146], [336, 134], ...(picked ? [[206, 122]] as [number, number][] : [])] });
    holder.replaceChildren(sch.node);
  };
  const scr = scope({ x: 4, y: 176, w: 388, h: 130, vmin: 7.8, vmax: 9.4, window: WINDOW_DC });
  f.svg.append(holder, scr.node, LOOK.soft(75, 16, 'long leads, 10 Ω', { anchor: 'middle' }), LOOK.soft(260, 130, 'on, off', { anchor: 'end' }));
  let done = false;
  let smallest = Infinity;
  const earned = el('div');

  // Slowed down until the load switches about once a second.
  const running = keepRunning(f.svg, ctx, parts, () => sch, () => 1 / 10000);

  const paint = () => {
    cap.farads = picked || 1e-12;
    build();
    const [rail] = capture(parts, [(s) => s.v.rail], { window: WINDOW_DC, n: 240, settled: true, settle: picked ? 0.005 : 0.0002 });
    scr.draw([{ volts: rail, colour: COL.voltage, label: 'the chip\'s supply' }]);
    const dip = Math.max(...rail) - Math.min(...rail);
    redraw(scr.over, ...height(scr.X(0.96), scr.Y(Math.max(...rail)), scr.Y(Math.min(...rail)), `dips ${volts(dip)}`, { side: 'left', at: scr.Y(Math.min(...rail)) + 21 }));
    running.again();
    f.readout.textContent =
      `Every time the load switches on, its current pulls voltage down across the lead resistance, and the chip's supply dips by ${volts(dip)}. ` +
      (!picked ? 'Put a capacitor across the supply, right by the chip.' : dip <= 0.1 ? 'The capacitor supplies the quick bursts of current locally and refills from the battery between pulses, so the chip\'s voltage barely dips.' : 'That helps, but the voltage still dips more than 0.1 V. Try a larger capacitor.');
    if (dip <= 0.1 && picked) {
      smallest = Math.min(smallest, picked);
      done = true;
      t.done();
    }
    if (done) earned.replaceChildren(stars([
      { text: 'The supply holds within 0.1 V', got: true },
      { text: 'With the smallest capacitor that does it', got: smallest <= 100e-6 },
    ]));
  };
  f.controls.append(chipRow(DECOUPLE, (v) => (!v ? 'No capacitor' : v >= 1e-3 ? '1000 µF' : farads(v)), () => picked, (v) => { picked = v; paint(); }), earned);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// Kickback: a coil's current cut off suddenly.

const WINDOW_KB = 0.01;
const SAMPLES_KB = 250;

export const kickbackFigure = figure(['spike'], (ctx, t) => {
  const f = LOOK.frame(400, 306, 6);
  const bat = { id: 'bat', kind: 'source' as const, a: 'v12', b: 'gnd', volts: 12 };
  const sw = { id: 'sw', kind: 'switch' as const, a: 'v12', b: 'k', closed: true };
  // The air between the switch's contacts as they part: not drawn, but it is the only way left for the coil's current.
  const gap = { id: 'gap', kind: 'resistor' as const, a: 'v12', b: 'k', ohms: 4700 };
  const coil = { id: 'coil', kind: 'inductor' as const, a: 'k', b: 'kb', henries: 0.1, ohms: 50 };
  const w2 = wire('w2', 'kb', 'gnd');
  const parts: Part[] = [bat, sw, gap, coil, w2];
  const sch = schematic(ctx, [
    { part: bat, path: [[60, 84], [60, 134]], tag: '12 V', tagSide: 'left' },
    { part: sw, path: [[60, 84], [60, 30], [250, 30], [250, 44]] },
    { part: coil, path: [[250, 44], [250, 126]], tag: 'Relay coil', tagSide: 'left' },
    { part: w2, path: [[250, 126], [250, 148], [60, 148], [60, 134]] },
  ], { topVolts: 12, typicalAmps: 0.2, grounds: [[60, 148]] });
  const scr = scope({ x: 4, y: 184, w: 388, h: 116, vmin: 0, vmax: 1200, window: WINDOW_KB });
  const spark = svg('g');
  f.svg.append(sch.node, spark, scr.node, LOOK.ink(84, 61, 'Switch'), LOOK.soft(388, 177, 'volts across the switch', { anchor: 'end' }));

  const run = () => {
    sw.closed = true;
    const sim = simulate(parts, { settled: true });
    const across: number[] = [];
    const per = WINDOW_KB / SAMPLES_KB;
    // A scope's peak-detect mode: each point on the screen shows the biggest voltage during its slice of time, so a spike too short to sample still shows.
    for (let k = 0; k < SAMPLES_KB; k++) {
      if (k === SAMPLES_KB / 5) sw.closed = false;
      let peak = 0;
      for (let j = 0; j < 40; j++) {
        const s = sim.step(per / 40);
        const v = s.v.v12 - s.v.k;
        if (Math.abs(v) > Math.abs(peak)) peak = v;
      }
      across.push(peak);
    }
    // What little the spark's own path would still pass is left out.
    sch.cover({ dots: true });
    sch.show(sim.now);
    scr.draw([{ volts: across, colour: COL.voltage }]);
    const top = Math.max(...across);
    const [opens, settled] = [scr.X(0.2), scr.X(1) - 6];
    redraw(scr.over,
      LOOK.ink(opens + 12, scr.Y(top) + 26, 'as the switch opens'),
      LOOK.ink(opens + 12, scr.Y(top) + 8, `${volts(Math.round(top / 10) * 10)} for an instant`, { color: deep('voltage') }),
      LOOK.ink(settled, scr.Y(12) - 9, 'then the battery’s 12 V', { anchor: 'end' }));
    // The arc across the contacts as they part.
    redraw(spark,
      svg('path', { d: 'M49,51 l5,3 -1,-7 6,4 3,-6 2,6 7,-3 -3,6 6,3 -6,3 2,6 -6,-3 -3,6 -3,-6 -6,3 1,-6 -6,-2 Z', fill: COL.current, stroke: deep('power'), 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      LOOK.ink(84, 78, 'arcs as it opens', { color: deep('power') }));
    f.readout.textContent = `${q.reply()} For a few microseconds the collapsing magnetic field drives ${volts(Math.round(top / 10) * 10)} across the opening contacts, enough to strike an arc across the gap. Once the field's energy is spent, the open switch simply sits at the battery's 12 V. Those arcs pit switch contacts, and the voltage spike will destroy a transistor switch; lesson 8 adds a diode to stop it.`;
  };
  const q = guess({
    question: 'The coil carries 0.24 A. You open the switch. Across the switch you\'d measure...',
    options: ['far more than 12 V, for an instant', '12 V', '0 V'],
    answer: 0,
    replies: [
      'Right. The coil’s current cannot stop in an instant.',
      '12 V is where it settles afterward, but watch the spike at the instant the contacts open.',
      'Once the field dies out, no current flows and the 12 V supply sits across the open switch, but a big inductive spike happens first.',
    ],
    onLock: () => {
      scr.hide(null);
      run();
      t.done();
    },
  });
  f.controls.append(q.node);
  scr.hide('Guess first');
  sch.show(solve(parts));
  f.readout.textContent = 'A 12 V battery drives 0.24 A through a relay\'s coil, building a magnetic field around it. The scope watches the voltage across the switch.';
  return f.node;
});

// ---------------------------------------------------------------------------
// The fault: a coupling capacitor that has shorted, joining two stages' steady voltages.

export const shortedCapFigure = figure(['find'], (ctx, t) => {
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: 9 };
  const w1 = wire('w1', 'v9', 'rt');
  const r1 = { id: 'r1', kind: 'resistor' as const, a: 'rt', b: 'a', ohms: 100000 };
  const r2 = { id: 'r2', kind: 'resistor' as const, a: 'a', b: 'r2b', ohms: 100000 };
  const w2 = wire('w2', 'r2b', 'gnd');
  const wa = wire('wa', 'a', 'pa');
  const bufA = { id: 'bufA', kind: 'opamp' as const, plus: 'pa', minus: 'oa', out: 'oa', vcc: 'rt', vee: 'gnd' };
  const cDrawn = { id: 'c1', kind: 'capacitor' as const, a: 'oa', b: 'b', farads: 1e-6 };
  // As it really is: the capacitor's insulation has broken down, and it conducts like a wire.
  const cShort = wire('c1', 'oa', 'b', 0.5);
  const r3 = { id: 'r3', kind: 'resistor' as const, a: 'rt', b: 'b', ohms: 100000 };
  const r4 = { id: 'r4', kind: 'resistor' as const, a: 'b', b: 'r4b', ohms: 27000 };
  const w4 = wire('w4', 'r4b', 'gnd');
  const wb = wire('wb', 'b', 'pb');
  const bufB = { id: 'bufB', kind: 'opamp' as const, plus: 'pb', minus: 'ob', out: 'ob', vcc: 'rt', vee: 'gnd' };
  const parts: Part[] = [bat, w1, r1, r2, w2, wa, bufA, cShort, r3, r4, w4, wb, bufB];
  return hunt(ctx, t, {
    parts,
    places: [
      { part: bat, path: [[30, 100], [30, 150]], tag: '9 V', tagSide: 'left' },
      { part: w1, path: [[30, 100], [30, 30], [80, 30], [262, 30]] },
      { part: r1, path: [[80, 30], [80, 95]], tag: 'R1', tagSide: 'right' },
      { part: r2, path: [[80, 95], [80, 160]], tag: 'R2', tagSide: 'left' },
      { part: w2, path: [[80, 160], [80, 200], [30, 200], [30, 150]] },
      { part: wa, path: [[80, 95], [112, 95]] },
      { part: bufA, at: [150, 81], leads: { minus: [[112, 67], [102, 67], [102, 46], [205, 46], [205, 81]], out: [[190, 81], [218, 81]] } },
      { part: cDrawn, path: [[218, 81], [262, 81]], tag: 'C1', tagSide: 'left' },
      { part: r3, path: [[262, 30], [262, 81]], tag: 'R3', tagSide: 'left' },
      { part: r4, path: [[262, 81], [262, 160]], tag: 'R4', tagSide: 'right' },
      { part: w4, path: [[262, 160], [262, 200], [80, 200]] },
      { part: wb, path: [[262, 81], [275, 81], [275, 123], [292, 123]] },
      { part: bufB, at: [330, 109], leads: { minus: [[292, 95], [284, 95], [284, 70], [384, 70], [384, 109]], out: [[370, 109], [392, 109]] } },
    ],
    schematic: { topVolts: 9, typicalAmps: 0.0001, grounds: [[30, 200]] },
    size: [400, 240],
    face: [110, 140],
    brief: 'Two buffers in a row, joined by C1. R1 and R2 (100 kΩ each) bias the first stage at 4.5 V; R3 (100 kΩ) and R4 (27 kΩ) should bias the second at 1.9 V, but it sits at the wrong voltage. Power pins are not drawn.',
    culprit: 'c1',
    found: 'Found it: C1 has failed short. A healthy coupling capacitor would hold 2.6 V across itself, the difference between the two stages\' bias voltages, and pass only the AC signal. Shorted, it measures 0 V across its leads and lets the first buffer drag the second stage\'s input straight to 4.5 V. Capacitors fail like this when pushed past their voltage rating.',
    hints: ['Measure each stage\'s steady voltage to ground, then measure across C1.', 'A coupling capacitor should have the difference between two steady voltages across it.'],
    par: 6,
  });
});
