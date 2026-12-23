// Lesson 1's curve tracer: sweep the voltage across a part and plot the
// current. What the reader should be able to work out: that V / I stays put
// for a resistor and climbs for a lamp, so a lamp's curve bends over and
// Ohm's law with one fixed R does not describe it.
//
// The dashed line from zero to the reading is V / I at that moment: for the
// resistor it lies on the curve, for the lamp it leans over as the filament heats.

import { el, svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import type { Part } from 'circuit-kit/parts';
import { solve } from 'circuit-kit/solve';
import { schematic } from '../circuit/schematic';
import { amps, ohms, volts } from '../circuit/units';
import { guess } from './guess';
import { COL, figure, slider } from './kit';
import { deep, INK, LOOK, pad, trace, VELLUM } from './look';

const W = 400;
const H = 268;
// The plot: volts across, amps up.
const [X0, X1, Y0, Y1] = [194, 386, 220, 34];
const VMAX = 12;
const IMAX = 0.32;
const px = (v: number) => X0 + (v / VMAX) * (X1 - X0);
const py = (i: number) => Y0 - (i / IMAX) * (Y0 - Y1);
type Which = 'resistor' | 'lamp';

export const ivCurveFigure = figure(['lamp'], (ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const supply = { id: 'sup', kind: 'source' as const, a: 'top', b: 'gnd', volts: 0 };
  const resistor = { id: 'dut', kind: 'resistor' as const, a: 'd-in', b: 'd-out', ohms: 40 };
  const lamp = { id: 'dut', kind: 'lamp' as const, a: 'd-in', b: 'd-out', ohms: 40, rated: VMAX };
  const w1 = { id: 'w1', kind: 'wire' as const, a: 'top', b: 'd-in' };
  const w2 = { id: 'w2', kind: 'wire' as const, a: 'd-out', b: 'gnd' };
  let which: Which = 'resistor';
  const partsFor = (): Part[] => [supply, w1, which === 'resistor' ? resistor : lamp, w2];
  /** The current through a part at any voltage, from the same solve as the drawing. */
  const through = (kind: Which, v: number) => solve([{ ...supply, volts: v }, w1, kind === 'resistor' ? resistor : lamp, w2]).i.dut;

  const holder = svg('g');
  const build = () => {
    const sch = schematic(ctx, [
      { part: supply, path: [[30, 100], [30, 160]] },
      { part: w1, path: [[30, 100], [30, 56], [112, 56], [112, 90]] },
      { part: which === 'resistor' ? resistor : lamp, path: [[112, 90], [112, 170]], tag: which === 'resistor' ? '40 Ω' : 'Lamp', tagSide: 'left' },
      { part: w2, path: [[112, 170], [112, 212], [30, 212], [30, 160]] },
    ], { topVolts: VMAX, typicalAmps: 0.15, grounds: [[30, 212]], dress: VELLUM });
    holder.replaceChildren(sch.node);
    return sch;
  };
  let sch = build();

  const grid = Array.from({ length: 13 }, (_, k) => svg('path', { d: `M${px(k)},${Y0} V${Y1}`, 'stroke-opacity': k % 3 ? 0.13 : 0.34 }))
    .concat(Array.from({ length: 7 }, (_, k) => svg('path', { d: `M${X0},${py(k * 0.05)} H${X1}`, 'stroke-opacity': k % 2 ? 0.13 : 0.34 })));
  const axes = svg('g', {},
    svg('g', { stroke: '#2f7a5a', 'stroke-width': 0.8, fill: 'none' }, ...grid),
    svg('path', { d: `M${X0},${Y1 - 4} V${Y0} H${X1 + 4}`, fill: 'none', stroke: INK, 'stroke-width': 1.4 }),
    ...[0, 3, 6, 9, 12].map((v) => LOOK.soft(px(v), Y0 + 16, `${v}`, { anchor: 'middle' })),
    ...[100, 200, 300].map((i) => LOOK.soft(X0 - 5, py(i / 1000) + 4, `${i}`, { anchor: 'end' })),
    LOOK.soft(X1 + 4, Y0 + 33, 'volts across it', { anchor: 'end' }),
    LOOK.soft(X0 - 26, 18, 'milliamps through it'),
  );
  const live = svg('g');
  const curves = svg('g');
  f.svg.append(holder, axes, curves, live);

  /** The highest voltage each part has been swept to. */
  const reached: Record<Which, number> = { resistor: 0, lamp: 0 };
  let asking = false;

  /** While the guess is open: the three answers, sketched. They share both ends, since the lamp is 40 Ω at 12 V. */
  const sketch = () => [[1, 'straight', 0.55, -20, 16], [0.45, 'over', 0.42, -8, -8], [2.2, 'up', 0.62, 12, 14]].flatMap(([power, name, at, dx, dy]) => {
    const pts = Array.from({ length: 25 }, (_, k) => [px(k / 2), py(0.3 * (k / 24) ** Number(power))]);
    const v = Number(at) * 12;
    return power === 1 ? [] : [
      svg('polyline', { points: pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }),
      LOOK.ink(px(v) + Number(dx), py(0.3 * Number(at) ** Number(power)) + Number(dy), `bends ${name}`, { anchor: power === 0.45 ? 'end' : 'start' }),
    ];
  });

  const paint = () => {
    const s = solve(partsFor());
    sch.show(s);
    const v = supply.volts;
    const i = s.i.dut;
    if (v > reached[which]) reached[which] = v;
    const line = (kind: Which): P[] => Array.from({ length: Math.round(reached[kind] * 4) + 1 }, (_, k) => [px(k / 4), py(through(kind, k / 4))]);
    // The resistor's name keeps clear of the reading's dotted line.
    redraw(curves,
      ...(reached.resistor ? [trace(line('resistor'), COL.resistance)] : []),
      ...(reached.lamp ? [trace(line('lamp'), COL.current)] : []),
      ...(reached.resistor >= 8 && !asking ? [LOOK.ink(px(v > 8 ? 4.7 : 8.4), py(v > 8 ? 0.07 : 0.158), 'resistor', { color: deep('resistance'), edge: LOOK.paper[1] })] : []),
      ...(reached.lamp >= 5 ? [LOOK.ink(px(3.6), py(0.185), 'lamp', { anchor: 'middle' })] : []));
    const [x, y] = [px(v), py(i)];
    const rNow = i > 1e-6 ? v / i : which === 'resistor' ? resistor.ohms : lamp.ohms / 10;
    redraw(live, ...(asking ? sketch() : [
      ...(v > 0 ? [
        svg('path', { d: `M${x},${Y0} V${y} H${X0}`, fill: 'none', stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 3', 'stroke-opacity': 0.7 }),
        svg('path', { d: `M${X0},${Y0} L${x},${y}`, stroke: deep('resistance'), 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }),
      ] : []),
      pad(x, y, which === 'lamp' ? COL.current : COL.resistance),
      LOOK.soft(X1 - 4, Y0 - 34, 'V / I', { anchor: 'end' }),
      LOOK.ink(X1 - 4, Y0 - 14, ohms(rNow), { as: 'title', anchor: 'end', color: deep('resistance') }),
    ]),
      LOOK.ink(56, 134, volts(v), { color: deep('voltage') }),
      LOOK.ink(71, 42, amps(i), { anchor: 'middle' }));

    if (which === 'resistor') {
      f.readout.textContent = asking
        ? 'Swept to 12 V, the lamp ends where the resistor did: 300 mA, or 40 Ω. The dashed lines are two other ways it could get there.'
        : reached.resistor < 3
          ? `${volts(v)} across, ${amps(i)} through. Slide the supply up to trace the resistor's curve.`
          : `${volts(v)} across, ${amps(i)} through. A straight line: doubling the voltage doubles the current, and V / I stays at ${ohms(rNow)} all the way. That constant ratio is Ohm's law.`;
    } else {
      f.readout.textContent = `${v === 0 ? `${q.reply()} Sweep the supply to trace it.` : `${volts(v)} across, ${amps(i)} through, so V / I = ${ohms(rNow)}. ${reached.lamp < 6 ? 'Keep going, and watch V / I climb.' : 'The filament heats as the current rises, and hot tungsten resists more, so the curve bends over.'}`}`;
      if (reached.lamp >= 10) t.done();
    }
    lampChip.disabled = reached.resistor < 3 || which === 'lamp';
  };

  const lampChip = el('button.btn.btn-small', { type: 'button' }, 'Swap in the lamp') as HTMLButtonElement;
  const q = guess({
    question: 'The lamp is also 40 Ω when fully lit at 12 V. What will it draw on the way there?',
    options: ['The same straight line', 'A line that bends over', 'A line that bends up'],
    answer: 1,
    replies: [
      'A straight line was a fair guess, since a fixed resistance gives one, but the lamp\'s resistance changes as its filament heats up.',
      'Right, the curve bends over: cold tungsten resists little, and it resists more as it heats up.',
      'It bends the other way: the cold filament lets more through than the resistor did, then resists more as it heats up.',
    ],
    onLock: () => {
      asking = false;
      which = 'lamp';
      sch = build();
      volt.input.disabled = false;
      volt.set(0);
    },
  });
  q.node.style.display = 'none';
  lampChip.addEventListener('click', () => {
    volt.set(VMAX);
    asking = true;
    q.node.style.display = '';
    lampChip.style.display = 'none';
    volt.input.disabled = true;
    paint();
  });
  const volt = slider('Supply', 0, VMAX, 0.5, 0, volts, (x) => { supply.volts = x; paint(); }, 'voltage');
  f.controls.append(volt.node, lampChip, q.node);
  paint();
  return f.node;
});
