// Lesson 1, what is actually flowing: the electrons' real pace, a meter
// measuring volts across and amps through, and a resistor sized to hit a
// current. The lesson's first figure (two bulbs in a line) is in
// series-bulbs.ts and its last (a curve tracer) in iv-curve.ts.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { e12, type Part } from 'circuit-kit/parts';
import { solve, type Solution } from 'circuit-kit/solve';
import { schematic, type Placement } from '../circuit/schematic';
import { amps, ohms, si, volts } from '../circuit/units';
import { meterFace, placeTip, probeTip, stars } from './guess';
import { gauge } from './gauge';
import { animate, COL, figure, slider } from './kit';
import { deep, INK, LOOK } from './look';

// ---------------------------------------------------------------------------
// The wire is already full: the same loop at the marks' usual pace, then at
// the electrons' true drift, with a millimeter of the wire magnified.

/** The magnified millimeter: its left end, how wide it is drawn, and its middle. */
const MM = { x: 90, w: 200, y: 108 } as const;
const ELECTRONS = 6;

export const trueSpeedFigure = figure(['slow'], (ctx, t) => {
  const f = LOOK.frame(400, 236, 5);
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 9 };
  const lamp = { id: 'lamp', kind: 'lamp' as const, a: 'l-in', b: 'l-out', ohms: 30, rated: 9 };
  const sw = { id: 'sw', kind: 'switch' as const, a: 'sw-in', b: 'sw-out', closed: false };
  const w = (id: string, a: string, b: string) => ({ id, kind: 'wire' as const, a, b });
  const parts = [bat, w('w1', 'top', 'l-in'), lamp, w('w2', 'l-out', 'sw-in'), sw, w('w3', 'sw-out', 'gnd')];
  const sch = schematic(ctx, [
    { part: bat, path: [[40, 75], [40, 135]], tag: '9 V', tagSide: 'left' },
    { part: parts[1] as Extract<Part, { kind: 'wire' }>, path: [[40, 75], [40, 30], [330, 30], [330, 70]] },
    { part: lamp, path: [[330, 70], [330, 150]], tag: 'Lamp', tagSide: 'left' },
    { part: parts[3] as Extract<Part, { kind: 'wire' }>, path: [[330, 150], [330, 206], [250, 206]] },
    { part: sw, path: [[250, 206], [150, 206]], tag: 'Switch', tagSide: 'right' },
    { part: parts[5] as Extract<Part, { kind: 'wire' }>, path: [[150, 206], [40, 206], [40, 135]] },
  ], {
    topVolts: 9,
    typicalAmps: 0.15,
    onToggle: () => {
      sw.closed = !sw.closed;
      paint();
    },
  });
  const electrons = Array.from({ length: ELECTRONS }, () => svg('g', {},
    svg('circle', { r: 8.5, fill: COL.current, stroke: INK, 'stroke-width': 1.3 }),
    svg('path', { d: 'M-4,0 h8', stroke: INK, 'stroke-width': 1.8 })));
  const glass = svg('g', { display: 'none' },
    svg('path', { d: `M180,33 L${MM.x},${MM.y - 20} M200,33 L${MM.x + MM.w},${MM.y - 20}`, stroke: INK, 'stroke-width': 0.9, 'stroke-dasharray': '3 3' }),
    svg('rect', { x: MM.x, y: MM.y - 20, width: MM.w, height: 40, rx: 3, fill: COL.copper, 'fill-opacity': 0.45, stroke: INK, 'stroke-width': 1.3 }),
    LOOK.ink(190, MM.y - 28, 'a few electrons in this wire', { anchor: 'middle', edge: LOOK.paper[0] }),
    svg('path', { d: `M${MM.x},${MM.y + 26} v8 M${MM.x + MM.w},${MM.y + 26} v8 M${MM.x},${MM.y + 30} h${MM.w}`, fill: 'none', stroke: INK, 'stroke-width': 1.3 }),
    LOOK.soft(190, MM.y + 45, '1 mm, magnified', { anchor: 'middle' }),
    ...electrons);
  f.svg.append(sch.node, glass);

  let real = false;
  /** How far the electrons have drifted, mm, and how fast, mm a second. */
  let gone = 0;
  let pace = 0;
  const place = () => electrons.forEach((e, k) => {
    // They run from − to +, against the arrows.
    const along = 1 - ((k / ELECTRONS + gone) % 1);
    e.setAttribute('transform', `translate(${(MM.x + 10 + (MM.w - 20) * along).toFixed(2)} ${MM.y + (k % 2 ? 7 : -7)})`);
  });
  place();
  animate(glass, ctx, (dt) => {
    if (!real || !sw.closed) return;
    gone += pace * dt;
    place();
  });

  const toggle = el('button.btn.btn-small', { type: 'button' }, 'Show the true pace') as HTMLButtonElement;
  toggle.addEventListener('click', () => {
    real = !real;
    toggle.textContent = real ? 'Back to the usual pace' : 'Show the true pace';
    // At the scale of the loop, taken as a metre round, the true pace is far too slow to see.
    sch.pace(real ? 0.0001 : 1);
    if (real) glass.removeAttribute('display');
    else glass.setAttribute('display', 'none');
    paint();
  });

  const paint = () => {
    const s = solve(parts);
    sch.show(s);
    const i = Math.abs(s.i.lamp);
    // Drift speed v = I / (n q A): copper has 8.5e28 free electrons a cubic metre; the wire is 0.5 mm².
    const drift = i / (8.5e28 * 1.602e-19 * 0.5e-6);
    pace = drift * 1000;
    if (!sw.closed) {
      f.readout.textContent = 'The switch is open: tap it to close the loop. Watch how soon the lamp lights.';
      return;
    }
    if (!real) {
      f.readout.textContent = `The lamp lights the instant the loop closes, with ${amps(i)} flowing. The arrows show which way the current goes and how large it is; no electron travels anywhere near that fast. Try the true pace.`;
      return;
    }
    const hours = 1 / drift / 3600;
    f.readout.textContent =
      `At ${amps(i)} in ordinary hookup wire each electron drifts about ${(drift * 1000).toFixed(2)} mm a second, from − to +. One would take ${hours.toFixed(0)} hours to get around a meter of loop. ` +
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
  const f = LOOK.frame(400, 256, 4);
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
    { part: lamp, path: [[260, 110], [260, 190]], tag: 'Lamp', tagSide: 'left' },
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
  const cutMark = svg('g', { display: 'none' }, svg('circle', { r: 12, fill: '#f8fbf1', stroke: INK, 'stroke-width': 1.6 }), LOOK.ink(0, 4.5, 'A', { anchor: 'middle' }));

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
        ? 'Voltage is always measured between two points. The black probe sits on the battery\'s − end; tap a wire to put the red probe there.'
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
  const f = LOOK.frame(400, 226, 3);
  const values = e12(100, 2200);
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 9 };
  const r = { id: 'r', kind: 'resistor' as const, a: 'r-in', b: 'r-out', ohms: 1000 };
  const w = (id: string, a: string, b: string) => ({ id, kind: 'wire' as const, a, b });
  const parts: Part[] = [bat, w('w1', 'top', 'r-in'), r, w('w2', 'r-out', 'gnd')];
  const sch = schematic(ctx, [
    { part: bat, path: [[34, 88], [34, 148]], tag: '9 V', tagSide: 'left' },
    { part: parts[1] as Extract<Part, { kind: 'wire' }>, path: [[34, 88], [34, 46], [150, 46]] },
    { part: r, path: [[150, 46], [250, 46]] },
    { part: parts[3] as Extract<Part, { kind: 'wire' }>, path: [[250, 46], [366, 46], [366, 196], [34, 196], [34, 148]] },
  ], { topVolts: 9, typicalAmps: 0.02, grounds: [[34, 196]] });
  // Where the current falls against the 20 mA to aim for: the tinted band is 5% either way.
  const scale = gauge({ x0: 92, x1: 312, y: 132, from: 0.004, to: 0.1, unit: 'mA', marks: [5, 10, 20, 40, 90].map((a) => [a / 1000, `${a}`] as const), zone: { from: 0.019, to: 0.021, key: 'good' } });
  const live = svg('g');
  f.svg.append(sch.node, scale.node, live);
  const earned = el('div');
  let done = false;

  const paint = () => {
    const s = solve(parts);
    sch.show(s);
    const i = s.i.r;
    scale.show(i, `${(i * 1000).toFixed(1)} mA`);
    redraw(live,
      LOOK.ink(200, 28, ohms(r.ohms), { anchor: 'middle', color: deep('resistance') }),
      LOOK.ink(200, 74, `9 V / ${ohms(r.ohms)}`, { anchor: 'middle' }));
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
