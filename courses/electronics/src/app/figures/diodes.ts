// Lesson 7, curved lines: the diode's bent current curve and how it moves
// with temperature, the resistor that keeps an LED alive, a diode guarding
// against a battery put in backwards, a rectifier and its reservoir
// capacitor, diodes clipping a signal, and an LED put in the wrong way round.

import { el, svg } from 'didactics/dom';
import { redraw, small } from 'didactics/draw';
import { e12, type DiodeKind, type Part } from 'circuit-kit/parts';
import { solve } from 'circuit-kit/solve';
import { wire } from '../circuit/build';
import { schematic } from '../circuit/schematic';
import { amps, ohms, si, volts, watts } from '../circuit/units';
import { hunt } from './bench';
import { guess, stars } from './guess';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { gauge } from './gauge';
import { COL, figure, frame, slider } from './kit';
import { deep, INK, LOOK, pad, trace, VELLUM } from './look';
import { capture, scope } from './scope';

const IN = '#5b9bd5';

const NAMES: Record<DiodeKind, string> = {
  silicon: 'Silicon',
  germanium: 'Germanium',
  schottky: 'Schottky',
  'led-red': 'Red LED',
  'led-green': 'Green LED',
  'led-blue': 'Blue LED',
};
const TRACE: Record<DiodeKind, string> = {
  silicon: COL.ink,
  germanium: '#8a6d3b',
  schottky: '#1f8a8a',
  'led-red': '#e5332a',
  'led-green': '#2fbf4a',
  'led-blue': '#3a6ff0',
};

/** A row of chips, one picked, which calls `pick` with the chosen value. */
function chipRow<T>(values: readonly T[], show: (v: T) => string, at: () => T, pick: (v: T) => void): HTMLElement {
  const row = el('div.chips', { style: 'margin: 4px 0 8px' });
  const paint = () => row.replaceChildren(...values.map((v) => el('button.chip', { type: 'button', className: v === at() ? 'chip on' : 'chip', onclick: () => { pick(v); paint(); } }, show(v))));
  paint();
  return row;
}

// ---------------------------------------------------------------------------
// The curve: a diode's current against the voltage across it, and how it moves with temperature.

const IMAX = 0.04;
const VMAX = 4;
const LOG_LO = 1e-6;
const LOG_HI = 0.1;

/** A diode's voltage at each of a run of currents, from the solver itself: a current source pushed through it. */
function curveOf(model: DiodeKind, celsius: number): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k <= 50; k++) {
    const i = LOG_LO * (LOG_HI / LOG_LO) ** (k / 50);
    const s = solve([
      { id: 'i', kind: 'current', a: 'gnd', b: 'a', amps: i },
      { id: 'd', kind: 'diode', a: 'a', b: 'gnd', model },
    ], { celsius });
    out.push([s.v.a, i]);
  }
  return out;
}

export const diodeIvFigure = figure(['curves'], (ctx, t) => {
  const f = LOOK.frame(400, 276, 4);
  const sup = { id: 'sup', kind: 'source' as const, a: 'top', b: 'gnd', volts: 0 };
  // The tester's own 10 Ω, so a diode pushed past its knee doesn't take an endless current.
  const guard = { id: 'guard', kind: 'resistor' as const, a: 'top', b: 'd-in', ohms: 10 };
  const d: Extract<Part, { kind: 'diode' }> = { id: 'd', kind: 'diode', a: 'd-in', b: 'd-out', model: 'silicon' };
  const w2 = wire('w2', 'd-out', 'gnd');
  const parts: Part[] = [sup, guard, d, w2];
  const holder = svg('g');
  let sch = schematic(ctx, [], { topVolts: 4, typicalAmps: 0.01, dress: VELLUM });
  const build = () => {
    sch = schematic(ctx, [
      { part: sup, path: [[24, 110], [24, 170]] },
      { part: guard, path: [[24, 110], [24, 62], [98, 62], [98, 88]], tag: '10 Ω', tagSide: 'right' },
      { part: d, path: [[98, 88], [98, 168]] },
      { part: w2, path: [[98, 168], [98, 226], [24, 226], [24, 170]] },
    ], { topVolts: 4, typicalAmps: 0.01, grounds: [[24, 226]], dress: VELLUM });
    holder.replaceChildren(sch.node);
  };
  build();

  const panel = { x: 178, y: 72, w: 208, h: 152 };
  const across = { from: 0, to: VMAX, marks: [0, 1, 2, 3, 4], name: 'volts across the diode' };
  const plain = axes(LOOK, { ...panel, across, up: { from: 0, to: IMAX, marks: [0, 0.01, 0.02, 0.03, 0.04].map((i) => [i, si(i, 'A')] as const) } });
  const logs = axes(LOOK, { ...panel, across, up: { from: LOG_LO, to: LOG_HI, marks: [1e-6, 1e-4, 1e-2].map((i) => [i, si(i, 'A')] as const), log: true } });
  let log = false;
  let celsius = 25;
  const ground = svg('g');
  const curves = svg('g');
  const live = svg('g');
  f.svg.append(holder, ground, curves, live);
  const tried = new Set<DiodeKind>();
  let guessed = false;
  let fresh = false;

  const paint = () => {
    const a = log ? logs : plain;
    const top = log ? LOG_HI : IMAX;
    const here = d.model as DiodeKind;
    if (guessed) tried.add(here);
    redraw(ground, ...a.ground);
    // Every kind tried so far stays on the chart, with its name in the key above it: the one in the tester is the heavy line.
    redraw(curves, ...(guessed ? [...[...tried].filter((m) => m !== here), here].map((m) => {
      const run = curveOf(m, celsius);
      const past = run.findIndex(([, i]) => i > top);
      const pts = (past < 0 ? run : run.slice(0, past)).map(([v, i]): [number, number] => [a.X(v), a.Y(i)]);
      // The last stretch ends exactly at the top of the chart.
      if (past > 0) {
        const [[v0, i0], [v1, i1]] = [run[past - 1], run[past]];
        pts.push([a.X(v0 + ((v1 - v0) * (top - i0)) / (i1 - i0)), a.Y(top)]);
      }
      return m === here ? trace(pts, TRACE[m], 2.4) : svg('polyline', { points: pts.map((p) => p.map((c) => c.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: TRACE[m], 'stroke-width': 1.8 });
    }) : []),
    ...(guessed ? (Object.keys(NAMES) as DiodeKind[]).filter((m) => tried.has(m)).flatMap((m) => {
      const k = Object.keys(NAMES).indexOf(m);
      const [x, y] = [122 + (k % 3) * 94, 22 + Math.floor(k / 3) * 20];
      return [
        svg('path', { d: `M${x},${y - 4} h16`, stroke: TRACE[m], 'stroke-width': m === here ? 5 : 2.4, 'stroke-linecap': 'round' }),
        (m === here ? LOOK.ink : LOOK.soft)(x + 23, y, NAMES[m]),
      ];
    }) : [LOOK.ink(a.X(2), a.Y(log ? 1e-4 : 0.02) + 4, 'Guess first', { anchor: 'middle' })]));
    const s = solve(parts, { celsius });
    sch.show(s);
    const vd = s.v['d-in'] - s.v['d-out'];
    const i = s.i.d;
    const off = i > top;
    redraw(live,
      LOOK.ink(39, 144, volts(sup.volts), { color: deep('voltage') }),
      LOOK.ink(61, 50, amps(i), { anchor: 'middle' }),
      ...(guessed ? [
        ...(off ? [] : [svg('path', { d: `M${a.X(vd)},${a.Y(log ? LOG_LO : 0)} V${a.Y(Math.max(i, log ? LOG_LO : 0))}`, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 3' })]),
        // Off the top of the chart the reading is an arrow.
        off ? svg('path', { d: `M${a.X(vd)},${a.Y(top) - 9} l-6,9 h12 Z`, fill: COL.current, stroke: INK, 'stroke-width': 1.2 })
          : pad(a.X(Math.max(0, vd)), a.Y(Math.max(i, log ? LOG_LO : 0)), COL.current),
      ] : []));
    if (!guessed) {
      f.readout.textContent = 'A silicon diode on a curve tracer. You will raise the voltage across it from 0 to 1 V and watch the current through it.';
      return;
    }
    const name = NAMES[here];
    f.readout.textContent =
      (fresh ? `${q.reply()} ` : '') +
      `${name}, at ${celsius} °C: ${volts(vd)} across it, ${amps(i)} through it. ` +
      (i < 1e-4 ? 'Almost nothing flows because the diode has not reached its knee yet.' : i > IMAX ? 'Far past its knee: connected straight across a supply without a resistor, it would burn out.' : 'Past the knee, a small rise in voltage causes a large rise in current.');
    fresh = false;
    const lit = [...tried];
    if (lit.includes('silicon') && lit.includes('germanium') && lit.some((m) => m.startsWith('led-'))) t.done();
  };
  const q = guess({
    question: 'As the voltage goes from 0 to 1 V, the current...',
    options: ['stays near zero, then shoots up', 'rises steadily, like a resistor\'s', 'flows from the start, then stops'],
    answer: 0,
    replies: [
      'Right: current stays tiny until the knee, then shoots up.',
      'A resistor gives a straight line, whereas a diode\'s curve stays flat and then bends sharply upward.',
      'It works the other way round: almost nothing flows at first, and then the current shoots up past the knee.',
    ],
    onLock: () => {
      guessed = fresh = true;
      knobs.style.display = '';
      sv.set(0.75);
      paint();
    },
  });
  const sv = slider('Supply', 0, 4, 0.05, 0, (v) => volts(v), (v) => { sup.volts = v; paint(); }, 'voltage');
  const temp = slider('Temperature', -20, 80, 5, 25, (c) => `${c} °C`, (c) => { celsius = c; paint(); }, 'power');
  const kinds = chipRow(Object.keys(NAMES) as DiodeKind[], (m) => NAMES[m], () => d.model as DiodeKind, (m) => { d.model = m; build(); paint(); });
  const scale = chipRow([false, true], (l) => (l ? 'Log scale' : 'Plain scale'), () => log, (l) => { log = l; paint(); });
  const knobs = el('div', {}, sv.node, temp.node, kinds, scale);
  knobs.style.display = 'none';
  f.controls.append(q.node, knobs);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// An LED and its resistor: choose one for 10 to 20 mA.

const LED_RS = e12(47, 4700);

export const ledResistorFigure = figure(['design'], (ctx, t) => {
  const f = LOOK.frame(400, 236, 4);
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: 9, ohms: 1 };
  const w1 = wire('w1', 'v9', 'r-in');
  const r = { id: 'r', kind: 'resistor' as const, a: 'r-in', b: 'l', ohms: 47 };
  const led = { id: 'led', kind: 'diode' as const, a: 'l', b: 'lb', model: 'led-red' as DiodeKind };
  const w2 = wire('w2', 'lb', 'gnd');
  const parts: Part[] = [bat, w1, r, led, w2];
  const sch = schematic(ctx, [
    { part: bat, path: [[30, 94], [30, 154]], tag: '9 V', tagSide: 'left' },
    { part: w1, path: [[30, 94], [30, 42], [150, 42]] },
    { part: r, path: [[150, 42], [230, 42], [306, 42], [306, 84]] },
    { part: led, path: [[306, 84], [306, 164]] },
    { part: w2, path: [[306, 164], [306, 206], [30, 206], [30, 154]] },
  ], { topVolts: 9, typicalAmps: 0.015, grounds: [[30, 206]], dress: VELLUM });
  // Where the current falls against the 10 to 20 mA the LED wants.
  const scale = gauge({ x0: 84, x1: 254, y: 138, from: 0.001, to: 0.2, unit: 'mA', marks: [1, 5, 10, 20, 50, 100].map((a) => [a / 1000, `${a}`] as const), zone: { from: 0.01, to: 0.02, key: 'good' } });
  const live = svg('g');
  f.svg.append(sch.node, scale.node, live);
  const earned = el('div');
  let best: { got: boolean }[] | null = null;
  let k = 0;

  const paint = () => {
    r.ohms = LED_RS[k];
    const s = solve(parts);
    sch.show(s);
    const i = s.i.led;
    const vf = s.v.l - s.v.lb;
    const pr = s.p.r;
    scale.show(i, amps(i));
    redraw(live,
      LOOK.ink(190, 24, ohms(r.ohms), { anchor: 'middle', color: deep('resistance') }),
      LOOK.ink(190, 70, `drops ${volts(i * r.ohms)}`, { anchor: 'middle', color: deep('voltage') }),
      LOOK.ink(320, 156, 'Red LED'),
      LOOK.ink(320, 172, `drops ${volts(vf)}`, { color: deep('voltage') }));
    const ok = i >= 0.01 && i <= 0.02;
    f.readout.textContent =
      `${ohms(r.ohms)}: ${amps(i)} through the LED, which drops ${volts(vf)}; the resistor drops ${volts(i * r.ohms)} and turns ${watts(pr)} into heat. ` +
      (i > 0.03 ? 'Far too much current: an ordinary indicator LED is rated for about 20 mA, and this one would soon fail.' : i > 0.02 ? 'A bit high for an ordinary 20 mA indicator LED.' : i < 0.01 ? (i < 0.002 ? 'The current is so low that the LED is barely glowing.' : 'The LED lights, though it is dimmer than it would be at 10 to 20 mA.') : 'A good operating current for an ordinary indicator LED.');
    if (ok) {
      const now = [
        { text: 'Between 10 and 20 mA', got: true },
        { text: 'The resistor stays well within its 1/4 W rating', got: pr < 0.125 },
        { text: 'Close to 15 mA, the middle of the range', got: Math.abs(i - 0.015) < 0.0015 },
      ];
      if (!best || now.filter((x) => x.got).length > best.filter((x) => x.got).length) best = now;
      earned.replaceChildren(stars(best as { text: string; got: boolean }[]));
      t.done();
    }
  };
  f.controls.append(slider('Resistor', 0, LED_RS.length - 1, 1, 0, (x) => ohms(LED_RS[x]), (x) => { k = x; paint(); }, 'resistance').node, earned);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// Reverse protection: a battery in backwards.

type Guard = 'none' | 'silicon' | 'schottky';

export const reverseFigure = figure(['protect'], (ctx, t) => {
  const f = LOOK.frame(400, 236, 4);
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: 9 };
  const w1 = wire('w1', 'v9', 'g-in');
  const dGuard: Extract<Part, { kind: 'diode' }> = { id: 'guard', kind: 'diode', a: 'g-in', b: 'p', model: 'silicon' };
  const wGuard = wire('guard', 'g-in', 'p');
  const pedal = { id: 'pedal', kind: 'resistor' as const, a: 'p', b: 'pb', ohms: 1000 };
  const w2 = wire('w2', 'pb', 'gnd');
  let kind: Guard = 'none';
  let backwards = false;
  const holder = svg('g');
  let sch = schematic(ctx, [], { topVolts: 9, typicalAmps: 0.009, dress: VELLUM });
  const build = () => {
    const g = kind === 'none' ? wGuard : dGuard;
    sch = schematic(ctx, [
      // Turned round, its long plate, +, is at the bottom.
      { part: backwards ? { ...bat, a: 'gnd', b: 'v9', volts: 9 } : bat, path: backwards ? [[60, 154], [60, 94]] : [[60, 94], [60, 154]] },
      { part: w1, path: [[60, 94], [60, 44], [110, 44]] },
      { part: g, path: [[110, 44], [200, 44], [282, 44], [282, 84]] },
      { part: pedal, path: [[282, 84], [282, 154]] },
      { part: w2, path: [[282, 154], [282, 206], [60, 206], [60, 154]] },
    ], { topVolts: 9, typicalAmps: 0.009, grounds: [[60, 206]], dress: VELLUM });
    holder.replaceChildren(sch.node);
  };
  const box = svg('rect', { x: 252, y: 76, width: 60, height: 86, rx: 7, stroke: INK, 'stroke-width': 1.6 });
  const live = svg('g');
  f.svg.append(box, holder, live);
  const seen = new Set<string>();

  const paint = () => {
    bat.volts = backwards ? -9 : 9;
    if (kind !== 'none') dGuard.model = kind;
    build();
    const s = solve([bat, w1, kind === 'none' ? wGuard : dGuard, pedal, w2]);
    sch.show({ ...s, i: { ...s.i, bat: backwards ? -s.i.bat : s.i.bat } });
    const vp = Math.abs(s.v.p - s.v.pb) < 1e-3 ? 0 : s.v.p - s.v.pb;
    seen.add(`${kind}:${backwards}`);
    const dead = vp < -1;
    const lost = Math.abs((backwards ? -9 : 9) - vp);
    box.setAttribute('fill', dead ? '#eeb3a4' : '#f8fbf1');
    const minus = (v: number) => volts(v).replace('-', '−');
    redraw(live,
      LOOK.ink(78, 121, '9 V'), ...(backwards ? [LOOK.ink(78, 137, 'backwards')] : []),
      LOOK.ink(322, 104, 'Pedal'),
      LOOK.ink(322, 122, `gets ${minus(vp)}`, { color: deep(dead ? 'power' : 'voltage') }),
      ...(dead ? [LOOK.ink(322, 140, 'destroyed', { color: deep('power') })] : []),
      ...(kind === 'none' ? [LOOK.soft(156, 28, 'no diode', { anchor: 'middle' })] : [
        LOOK.ink(156, 24, NAMES[kind], { anchor: 'middle' }),
        LOOK.ink(156, 74, backwards ? 'blocks all 9 V' : `takes ${volts(lost)}`, { anchor: 'middle', color: deep('voltage') }),
      ]));
    f.readout.textContent = backwards
      ? kind === 'none'
        ? `With the battery in backwards, the pedal gets ${volts(vp)}. Its chips and electrolytic capacitors are built for one way round only, and this kills them.`
        : `The diode blocks reverse current, so the pedal gets ${volts(vp)} and nothing is harmed. Put the battery in the right way round.`
      : kind === 'none'
        ? `The pedal gets the full ${volts(vp)}. Now put the battery in backwards.`
        : `The pedal gets ${volts(vp)}: the diode takes ${volts(9 - vp)} of the battery's 9 V. ${kind === 'silicon' ? 'A Schottky diode costs less.' : 'A Schottky’s knee is lower, so it costs less than silicon.'}`;
    if (seen.has('silicon:true') || seen.has('schottky:true')) t.done();
  };
  f.controls.append(
    chipRow([false, true], (b) => (b ? 'Battery in backwards' : 'Battery the right way'), () => backwards, (b) => { backwards = b; paint(); }),
    chipRow<Guard>(['none', 'silicon', 'schottky'], (g) => (g === 'none' ? 'No diode' : `${NAMES[g]} diode`), () => kind, (g) => { kind = g; paint(); }),
  );
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// A rectifier: AC in, a diode, and a reservoir capacitor.

const WINDOW_RECT = 0.06;
const RESERVOIRS = [0, 10e-6, 100e-6, 1000e-6];

export const rectifierFigure = figure(['smooth'], (ctx, t) => {
  const f = frame(400, 290, 4);
  const ac = { id: 'ac', kind: 'source' as const, a: 'in', b: 'gnd', volts: 0, wave: { shape: 'sine' as const, amp: 12, hz: 50 } };
  const d = { id: 'd', kind: 'diode' as const, a: 'in', b: 'out', model: 'silicon' as DiodeKind };
  const cap = { id: 'cap', kind: 'capacitor' as const, a: 'out', b: 'cb', farads: 1e-12 };
  const cw = wire('cw', 'cb', 'gnd');
  const load = { id: 'load', kind: 'resistor' as const, a: 'out', b: 'lb', ohms: 1000 };
  const lw = wire('lw', 'lb', 'gnd');
  const parts: Part[] = [ac, d, cap, cw, load, lw];
  const sch = schematic(ctx, [
    { part: ac, path: [[40, 70], [40, 120]], tag: '12 V AC', tagSide: 'left' },
    { part: d, path: [[40, 70], [40, 30], [110, 30], [150, 30], [200, 30]], tag: 'Diode', tagSide: 'right' },
    { part: cap, path: [[200, 30], [200, 120]], tag: 'C', tagSide: 'left' },
    { part: load, path: [[200, 30], [300, 30], [300, 120]], tag: '1 kΩ load', tagSide: 'left' },
  ], { topVolts: 12, typicalAmps: 0.01, grounds: [[40, 120], [200, 120], [300, 120]] });
  const scr = scope({ x: 14, y: 150, w: 372, h: 125, vmin: -13, vmax: 13, window: WINDOW_RECT });
  f.svg.append(sch.node, scr.node);
  let picked = 0;
  let done = false;

  const paint = () => {
    cap.farads = picked || 1e-12;
    const [vin, vout] = capture(parts, [(s) => s.v.in, (s) => s.v.out], { window: WINDOW_RECT, n: 240, settle: 0.1 });
    scr.draw([{ volts: vout, colour: COL.voltage, label: 'out' }, { volts: vin, colour: IN, ghost: true }]);
    sch.show(solve(parts, { t: 0.005 }));
    const tail = vout.slice(80);
    const ripple = Math.max(...tail) - Math.min(...tail);
    f.readout.textContent = !picked
      ? `The diode passes only the forward half of each wave, minus its 0.7 V drop, leaving bumps of DC that peak at ${volts(Math.max(...vout))} with nothing between them. Add a reservoir capacitor.`
      : `The capacitor fills at each peak and feeds the load between them, so the output only sags by ${volts(ripple)} before the next peak tops it up. ` + (ripple < 0.5 ? 'The ripple is under 0.5 V, smooth enough to run a circuit.' : 'There is still a lot of ripple; a larger capacitor will hold the voltage up longer between peaks.');
    if (picked && ripple < 0.5 && !done) {
      done = true;
      t.done();
    }
  };
  f.controls.append(chipRow(RESERVOIRS, (v) => (v ? (v >= 1e-3 ? '1000 µF' : si(v, 'F')) : 'No capacitor'), () => picked, (v) => { picked = v; paint(); }));
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// Clipping: two diodes back to back across a signal.

const WINDOW_CLIP = 0.01;

export const clipperFigure = figure(['clip'], (ctx, t) => {
  const f = frame(400, 290, 4);
  const sig = { id: 'sig', kind: 'source' as const, a: 'in', b: 'gnd', volts: 0, wave: { shape: 'sine' as const, amp: 3, hz: 200 } };
  const r = { id: 'r', kind: 'resistor' as const, a: 'in', b: 'out', ohms: 10000 };
  const up: Extract<Part, { kind: 'diode' }> = { id: 'up', kind: 'diode', a: 'out', b: 'gnd', model: 'silicon' };
  const down: Extract<Part, { kind: 'diode' }> = { id: 'down', kind: 'diode', a: 'dn', b: 'out', model: 'silicon' };
  const wd = wire('wd', 'gnd', 'dn');
  const parts: Part[] = [sig, r, up, down, wd];
  const sch = schematic(ctx, [
    { part: sig, path: [[40, 70], [40, 120]], tag: 'Signal', tagSide: 'left' },
    { part: r, path: [[40, 70], [40, 30], [100, 30], [180, 30]], tag: '10 kΩ', tagSide: 'right' },
    { part: up, path: [[180, 30], [180, 120]] },
    { part: down, path: [[260, 120], [260, 30], [180, 30]] },
    { part: wd, path: [[180, 120], [260, 120]] },
  ], { topVolts: 3, typicalAmps: 0.0003, grounds: [[40, 120], [180, 120]] });
  const scr = scope({ x: 14, y: 150, w: 372, h: 125, vmin: -4, vmax: 4, window: WINDOW_CLIP });
  f.svg.append(sch.node, scr.node, small(275, 80, 'two diodes,', { soft: true }), small(275, 92, 'opposite ways', { soft: true }));
  let guessed = false;
  let fresh = false;
  const tried = new Set<DiodeKind>();

  const paint = () => {
    if (!guessed) {
      scr.hide('Guess first');
      f.readout.textContent = 'A signal swinging 3 V each way, through a resistor, with two silicon diodes across the output: one pointing down to ground, one pointing up from it.';
      return;
    }
    scr.hide(null);
    const [vin, vout] = capture(parts, [(s) => s.v.in, (s) => s.v.out], { window: WINDOW_CLIP, n: 240 });
    scr.draw([{ volts: vout, colour: COL.current, label: 'out' }, { volts: vin, colour: IN, ghost: true }]);
    tried.add(up.model as DiodeKind);
    f.readout.textContent =
      (fresh ? `${q.reply()} ` : '') +
      `${NAMES[up.model as DiodeKind]} diodes: the output stops at about ${volts(Math.max(...vout))} each way, wherever the diodes reach their knee, and the rest of the wave drops across the resistor. ` +
      (tried.size < 3 ? 'Try the other kinds.' : 'Lower knees clip harder and sooner; higher knees let more through, louder.');
    fresh = false;
    if (tried.size >= 3) t.done();
  };
  const q = guess({
    question: 'What comes out?',
    options: ['The wave, cut flat at under a volt each way', 'The same wave, smaller', 'Only the top half'],
    answer: 0,
    replies: [
      'Right: once the wave passes a diode’s knee, that diode conducts and holds it there, so both peaks are cut flat at under a volt.',
      'A resistor divider scales the whole wave down, whereas diodes clamp the peaks once the signal reaches their knee.',
      'A single diode clips only one half of the wave; the second diode, facing the opposite way, clips the other half too.',
    ],
    onLock: () => {
      guessed = fresh = true;
      kinds.style.display = '';
      paint();
    },
  });
  const kinds = chipRow<DiodeKind>(['silicon', 'germanium', 'led-red'], (m) => NAMES[m], () => up.model as DiodeKind, (m) => { up.model = down.model = m; paint(); });
  kinds.style.display = 'none';
  f.controls.append(q.node, kinds);
  sch.show(solve(parts));
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// The fault: one LED of two is dark, because it is in backwards.

export const backwardsLedFigure = figure(['find'], (ctx, t) => {
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: 9 };
  const w1 = wire('w1', 'v9', 'top');
  const r1 = { id: 'r1', kind: 'resistor' as const, a: 'top', b: 'l1', ohms: 470 };
  const led1 = { id: 'led1', kind: 'diode' as const, a: 'l1', b: 'l1b', model: 'led-green' as DiodeKind };
  const w3 = wire('w3', 'l1b', 'gnd');
  const r2 = { id: 'r2', kind: 'resistor' as const, a: 'top', b: 'l2', ohms: 470 };
  const led2Drawn = { id: 'led2', kind: 'diode' as const, a: 'l2', b: 'l2b', model: 'led-green' as DiodeKind };
  // As it really is: soldered in the wrong way round.
  const led2 = { ...led2Drawn, a: 'l2b', b: 'l2' };
  const w4 = wire('w4', 'l2b', 'gnd');
  const parts: Part[] = [bat, w1, r1, led1, w3, r2, led2, w4];
  return hunt(ctx, t, {
    parts,
    places: [
      { part: bat, path: [[40, 100], [40, 150]], tag: '9 V', tagSide: 'left' },
      { part: w1, path: [[40, 100], [40, 30], [150, 30], [290, 30]] },
      { part: r1, path: [[150, 30], [150, 100]], tag: 'R1', tagSide: 'left' },
      { part: led1, path: [[150, 100], [150, 170]], tag: 'LED 1', tagSide: 'left' },
      { part: w3, path: [[150, 170], [150, 205], [40, 205], [40, 150]] },
      { part: r2, path: [[290, 30], [290, 100]], tag: 'R2', tagSide: 'left' },
      { part: led2Drawn, path: [[290, 100], [290, 170]], tag: 'LED 2', tagSide: 'left' },
      { part: w4, path: [[290, 170], [290, 205], [150, 205]] },
    ],
    schematic: { topVolts: 9, typicalAmps: 0.015, grounds: [[40, 205]] },
    size: [400, 240],
    face: [180, 150],
    brief: 'Two green LEDs, each with a 470 Ω resistor, should both light. LED 2 is dark.',
    culprit: 'led2',
    found: 'Found it: LED 2 is in backwards. A reverse-biased diode blocks current, so no current flows in its branch, R2 drops 0 V, and the full 9 V appears across the LED, exceeding the 5 V reverse rating of a typical LED. On the board, the flat edge marking its cathode faces the wrong way.',
    hints: ['Compare the voltages along the two branches, part by part.', 'A lit LED drops about 2 V. What does LED 2 drop?'],
    par: 6,
  });
});
