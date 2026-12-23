// Lesson 1, what is actually flowing: the electrons' real pace, a meter
// measuring volts across and amps through, and a resistor sized to hit a
// current. The lesson's first figure (two bulbs in a line) is in
// series-bulbs.ts and its last (a curve tracer) in iv-curve.ts.

import { el, svg } from 'didactics/dom';
import { label } from 'didactics/draw';
import { e12, type Part } from 'circuit-kit/parts';
import { solve, type Solution } from 'circuit-kit/solve';
import { schematic, type Placement } from '../circuit/schematic';
import { amps, ohms, si, volts } from '../circuit/units';
import { meterFace, placeTip, probeTip, stars } from './guess';
import { COL, figure, frame, slider } from './kit';

// ---------------------------------------------------------------------------
// The wire is already full: the same loop at the dots' usual pace, then at
// the electrons' true drift.

export const trueSpeedFigure = figure(['slow'], (ctx, t) => {
  const f = frame(400, 220, 4);
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 9 };
  const lamp = { id: 'lamp', kind: 'lamp' as const, a: 'l-in', b: 'l-out', ohms: 30, rated: 9 };
  const sw = { id: 'sw', kind: 'switch' as const, a: 'sw-in', b: 'sw-out', closed: false };
  const w = (id: string, a: string, b: string) => ({ id, kind: 'wire' as const, a, b });
  const parts = [bat, w('w1', 'top', 'l-in'), lamp, w('w2', 'l-out', 'sw-in'), sw, w('w3', 'sw-out', 'gnd')];
  const sch = schematic(ctx, [
    { part: bat, path: [[60, 75], [60, 135]], tag: '9 V', tagSide: 'left' },
    { part: parts[1] as Extract<Part, { kind: 'wire' }>, path: [[60, 75], [60, 30], [340, 30], [340, 70]] },
    { part: lamp, path: [[340, 70], [340, 150]], tag: 'Lamp', tagSide: 'left' },
    { part: parts[3] as Extract<Part, { kind: 'wire' }>, path: [[340, 150], [340, 190], [250, 190]] },
    { part: sw, path: [[250, 190], [150, 190]], tag: 'Switch', tagSide: 'right' },
    { part: parts[5] as Extract<Part, { kind: 'wire' }>, path: [[150, 190], [60, 190], [60, 135]] },
  ], {
    topVolts: 9,
    typicalAmps: 0.15,
    onToggle: () => {
      sw.closed = !sw.closed;
      paint();
    },
  });
  f.svg.append(sch.node);

  let real = false;
  const toggle = el('button.btn.btn-small', { type: 'button' }, 'Show the true pace') as HTMLButtonElement;
  toggle.addEventListener('click', () => {
    real = !real;
    toggle.textContent = real ? 'Back to the usual pace' : 'Show the true pace';
    // The usual pace is 40 px a second; this loop is drawn about a metre round, so 1 px is about 1.4 mm.
    sch.pace(real ? 0.001 : 1);
    paint();
  });

  const paint = () => {
    const s = solve(parts);
    sch.show(s);
    const i = Math.abs(s.i.lamp);
    // Drift speed v = I / (n q A): copper has 8.5e28 free electrons a cubic metre; the wire is 0.5 mm².
    const drift = i / (8.5e28 * 1.602e-19 * 0.5e-6);
    if (!sw.closed) {
      f.readout.textContent = 'The switch is open: tap it to close the loop. Watch how soon the lamp lights.';
      return;
    }
    if (!real) {
      f.readout.textContent = `The lamp lights the instant the loop closes, with ${amps(i)} flowing. The dots here are slowed down to be seen, and they are still much too fast. Try the true pace.`;
      return;
    }
    const hours = 1 / drift / 3600;
    f.readout.textContent =
      `At ${amps(i)} in ordinary hookup wire each electron drifts about ${(drift * 1000).toFixed(2)} mm a second, so one would take ${hours.toFixed(0)} hours to get round a metre of loop. ` +
      'The lamp still lit at once: every electron in the loop started moving together, because the wire was already full of them.';
    t.done();
  };
  f.controls.append(toggle);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// The multimeter: volts across a part, amps through a cut in the loop.

type Mode = 'V' | 'A';

export const meterFigure = figure(['volts', 'amps'], (ctx, t) => {
  const f = frame(400, 260, 4);
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 9 };
  const r = { id: 'r', kind: 'resistor' as const, a: 'r-in', b: 'r-out', ohms: 47 };
  const lamp = { id: 'lamp', kind: 'lamp' as const, a: 'l-in', b: 'l-out', ohms: 60, rated: 6 };
  const w = (id: string, a: string, b: string) => ({ id, kind: 'wire' as const, a, b });
  const parts: Part[] = [bat, w('w1', 'top', 'r-in'), r, w('w2', 'r-out', 'l-in'), lamp, w('w3', 'l-out', 'gnd')];
  const wires = parts.filter((p): p is Extract<Part, { kind: 'wire' }> => p.kind === 'wire');
  const places: Placement[] = [
    { part: bat, path: [[50, 110], [50, 170]], tag: '9 V', tagSide: 'left' },
    { part: wires[0], path: [[50, 110], [50, 60], [110, 60]] },
    { part: r, path: [[110, 60], [210, 60]], tag: 'R 47 Ω', tagSide: 'left' },
    { part: wires[1], path: [[210, 60], [260, 60], [260, 110]] },
    { part: lamp, path: [[260, 110], [260, 190]], tag: 'Lamp', tagSide: 'right' },
    { part: wires[2], path: [[260, 190], [260, 230], [50, 230], [50, 170]] },
  ];

  let mode: Mode = 'V';
  let moving: 'red' | 'black' = 'red';
  let red: string | null = null;
  let black: string | null = 'gnd';
  let cut: string | null = null;
  let blown = false;
  const face = meterFace(290, 14, 92);
  const redTip = probeTip('red');
  const blackTip = probeTip('black');
  const cutMark = svg('g', { display: 'none' }, svg('circle', { r: 11, fill: COL.paper, stroke: COL.ink, 'stroke-width': 1.6 }), label(0, 4, 'A', { anchor: 'middle', bold: true }));

  const sch = schematic(ctx, places, {
    topVolts: 9,
    typicalAmps: 0.08,
    grounds: [[50, 230]],
    onProbe: (node, part) => {
      if (mode === 'V') {
        if (moving === 'red') red = node;
        else black = node;
      } else if (part.kind === 'wire') {
        cut = part.id;
      } else {
        // Amps mode with the probes across a part: the meter is nearly a wire, so it shorts the part out.
        blown = true;
      }
      paint();
    },
  });
  f.svg.append(sch.node, cutMark, redTip, blackTip, face.node);

  const modeRow = el('div.chips');
  const probeRow = el('div.chips');
  const chip = (text: string, on: boolean, click: () => void) => el('button.chip', { type: 'button', className: on ? 'chip on' : 'chip', onclick: click }, text);
  const fuse = el('button.btn.btn-small', { type: 'button', onclick: () => { blown = false; paint(); } }, 'Fit a new fuse');

  const paint = () => {
    const s: Solution = solve(parts);
    sch.show(s);
    modeRow.replaceChildren(
      chip('Volts', mode === 'V', () => { mode = 'V'; paint(); }),
      chip('Amps', mode === 'A', () => { mode = 'A'; paint(); }),
    );
    probeRow.replaceChildren(...(mode === 'V' ? [chip('Tap moves red', moving === 'red', () => { moving = 'red'; paint(); }), chip('Tap moves black', moving === 'black', () => { moving = 'black'; paint(); })] : []));
    fuse.style.display = blown ? '' : 'none';
    placeTip(redTip, mode === 'V' && red ? sch.pointOf(red) : undefined);
    placeTip(blackTip, mode === 'V' && black ? sch.pointOf(black) : undefined);
    const cutWire = cut ? places.find((p) => p.part.id === cut) : undefined;
    if (mode === 'A' && cutWire && 'path' in cutWire && !blown) {
      const [p0, p1] = cutWire.path;
      cutMark.removeAttribute('display');
      cutMark.setAttribute('transform', `translate(${(p0[0] + p1[0]) / 2} ${(p0[1] + p1[1]) / 2})`);
    } else cutMark.setAttribute('display', 'none');

    if (blown) {
      face.show('FUSE', '', 'A');
      f.readout.textContent = 'Pop: the meter\'s fuse blew. In amps mode a meter has nearly zero resistance like a plain wire, so placing it across a part shorts that part out and draws all the current the battery can deliver. Fit a new fuse, then cut a wire to put the meter in series instead.';
      return;
    }
    if (mode === 'V') {
      const reading = red && black ? s.v[red] - s.v[black] : NaN;
      face.show(Number.isFinite(reading) ? reading.toFixed(2) : '----', 'V', 'V');
      const across = red && black && new Set([red, black]);
      const onR = across && (across.has('r-in') || across.has('top')) && (across.has('r-out') || across.has('l-in')) && red !== black;
      f.readout.textContent = !red
        ? 'Voltage is always measured between two points. The black probe sits on the battery\'s - end; tap a wire to put the red probe there.'
        : onR
          ? `${volts(Math.abs(reading))} across the resistor: that is how much electrical push drops across it. Voltage is measured across a part, leaving the circuit intact.`
          : `${volts(reading)} from the black probe to the red. Now measure across the resistor alone: put one probe on each side of it.`;
      if (onR && t.goal === 'volts') t.done();
      return;
    }
    const reading = cut ? s.i[cut] : NaN;
    face.show(cut ? (Math.abs(reading) * 1000).toFixed(1) : '----', 'mA', 'A');
    f.readout.textContent = !cut
      ? 'To count the current, the meter has to become part of the loop, so the current goes through it. Tap a plain wire to cut it and put the meter in the gap.'
      : `${amps(Math.abs(reading))} flows through the meter. Cut any other wire in the loop and you will read the exact same current.`;
    if (cut && t.goal === 'amps') t.done();
  };
  f.controls.append(modeRow, probeRow, fuse);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// Ohm's law as a design: pick the resistor that lets 9 V push 20 mA.

export const ohmTargetFigure = figure(['hit'], (ctx, t) => {
  const f = frame(400, 200, 3);
  const values = e12(100, 2200);
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 9 };
  const r = { id: 'r', kind: 'resistor' as const, a: 'r-in', b: 'r-out', ohms: 1000 };
  const w = (id: string, a: string, b: string) => ({ id, kind: 'wire' as const, a, b });
  const parts: Part[] = [bat, w('w1', 'top', 'r-in'), r, w('w2', 'r-out', 'gnd')];
  const sch = schematic(ctx, [
    { part: bat, path: [[70, 80], [70, 140]], tag: '9 V', tagSide: 'left' },
    { part: parts[1] as Extract<Part, { kind: 'wire' }>, path: [[70, 80], [70, 40], [180, 40]] },
    { part: r, path: [[180, 40], [280, 40]], tag: 'R', tagSide: 'left' },
    { part: parts[3] as Extract<Part, { kind: 'wire' }>, path: [[280, 40], [330, 40], [330, 180], [70, 180], [70, 140]] },
  ], { topVolts: 9, typicalAmps: 0.02, grounds: [[70, 180]] });
  const face = meterFace(160, 110, 90);
  f.svg.append(sch.node, face.node);
  const earned = el('div');
  let done = false;

  const paint = () => {
    const s = solve(parts);
    sch.show(s);
    const i = s.i.r;
    face.show((i * 1000).toFixed(1), 'mA', 'A');
    const off = (i - 0.02) / 0.02;
    f.readout.textContent =
      Math.abs(off) < 0.05
        ? `${amps(i)} through ${ohms(r.ohms)}, which is within 5% of 20 mA. The exact calculation is 9 V / 20 mA = 450 Ω, and ${ohms(r.ohms)} is the closest standard value on the shelf.`
        : `${amps(i)}: ${off > 0 ? 'too much' : 'too little'}. Resistors come in standard E-series values, so you won't hit 20 mA on the nose, but you can get within 5%.`;
    if (Math.abs(off) < 0.05 && !done) {
      done = true;
      earned.replaceChildren(stars([
        { text: 'Within 5% of 20 mA', got: true },
        { text: 'A value you can buy', got: true },
        { text: `Under a quarter-watt resistor's rating (it takes ${si(s.p.r, 'W')})`, got: s.p.r < 0.25 },
      ]));
      t.done();
    }
  };
  f.controls.append(slider('Resistor', { steps: values, value: 1000, show: ohms, onInput: (v) => { r.ohms = v; paint(); }, color: 'resistance' }).node, earned);
  paint();
  return f.node;
});
