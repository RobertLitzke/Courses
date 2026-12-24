// Lesson 4, where the energy goes (its first figure, a resistor run up to
// its rating, is in heat.ts): a battery's watt-hours, a long cable to a pump, the fuse that protects the
// cable, the matched load that wastes half, and a joint that has gone bad.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { blend } from '../../../../../models/diagram-art/src/tone';
import type { Part } from 'circuit-kit/parts';
import { solve, type Solution } from 'circuit-kit/solve';
import { wire, type Wire } from '../circuit/build';
import { schematic, type Placement, type Schematic } from '../circuit/schematic';
import { amps, ohms, volts, watts } from '../circuit/units';
import { hunt } from './bench';
import { guess, meterFace, stars } from './guess';
import { gauge } from './gauge';
import { COL, figure, slider } from './kit';
import { deep, INK, LOOK, pad } from './look';

/** A cable's jacket along a run of wire, under the schematic: as thick as the cable, and redder the hotter it gets, 0 to 1. */
function jacket(points: string) {
  const node = svg('polyline', { points, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  return {
    node,
    set(width: number, heat: number) {
      node.setAttribute('stroke-width', width.toFixed(1));
      node.setAttribute('stroke', blend('#a9bdae', COL.power, Math.max(0, Math.min(1, heat))));
    },
  };
}

// ---------------------------------------------------------------------------
// Watts and watt-hours: how long does a battery run a load?
// What it is for: feeling that a battery's label is a promise about one
// particular drain. Seven amp-hours is seven hours at one amp; a load that
// draws more empties it sooner, and one that draws less makes it last.

/** Two taps drawn to one scale before the guess: what the label counts on, and what the load takes. */
const tap = (y: number, name: string, a: number, color: string) => {
  const wide = 15 * a;
  return [svg('path', { d: `M139,${y - wide / 2} H196 V${y - wide / 2 - 6} L${214},${y} L196,${y + wide / 2 + 6} V${y + wide / 2} H139 Z`, fill: color }),
    LOOK.ink(224, y - 2, amps(a)), LOOK.soft(224, y + 14, name)];
};

const LOADS = [
  { name: 'LED lights', watts: 5 },
  { name: 'Water pump', watts: 20 },
  { name: 'Fridge', watts: 60 },
];

export const batteryTimeFigure = figure(['hours'], (_ctx, t) => {
  const f = LOOK.frame(400, 214, 4);
  const draw = svg('g');
  f.svg.append(draw);
  let load = 1;
  let revealed = false;
  const row = el('div.chips');
  const [X, Y, W, H] = [22, 42, 116, 150];

  /** The stored energy cut into what the load takes each hour, and one cell of the clock for each slice. */
  const slices = (w: number, hours: number) => {
    const slice = (H * w) / 84;
    const cells = Array.from({ length: 24 }, (_, k) => {
      const [x, y] = [170 + (k % 12) * 18, 96 + Math.floor(k / 12) * 36];
      const full = Math.max(0, Math.min(1, hours - k));
      return svg('g', {},
        svg('rect', { x, y, width: 15, height: 28, rx: 2, fill: '#ffffff', 'fill-opacity': 0.55, stroke: LOOK.color.soft, 'stroke-width': 1 }),
        ...(full > 0 ? [svg('rect', { x: x + 1, y: y + 1, width: 13 * full, height: 26, rx: 1.5, fill: COL.power, 'fill-opacity': k % 2 ? 0.5 : 0.72 })] : []));
    });
    return [
      ...Array.from({ length: Math.ceil(hours) }, (_, k) => {
        const top = Math.max(Y, Y + H - (k + 1) * slice);
        return svg('rect', { x: X, y: top, width: W, height: Y + H - k * slice - top, fill: COL.power, 'fill-opacity': k % 2 ? 0.5 : 0.72 });
      }),
      ...cells,
      LOOK.soft(170, 88, `each cell an hour, ${w} Wh`),
      LOOK.ink(384, 186, `${hours.toFixed(1)} hours`, { as: 'title', anchor: 'end' }),
    ];
  };

  const paint = () => {
    const wh = 12 * 7;
    const w = LOADS[load].watts;
    const hours = wh / w;
    const plate = (y: number, text: string) => LOOK.ink(X + W / 2, y, text, { anchor: 'middle', edge: '#f3ece0' });
    redraw(draw,
      svg('rect', { x: X, y: Y, width: W, height: H, fill: '#f8fbf1' }),
      ...(revealed ? slices(w, hours) : [
        svg('rect', { x: X, y: Y, width: W, height: H, fill: COL.power, 'fill-opacity': 0.6 }),
        ...tap(88, 'the label: 7 hours of this', 1, '#8a9a90'), ...tap(150, 'what the pump draws', w / 12, COL.power),
      ]),
      svg('rect', { x: X, y: Y, width: W, height: H, rx: 6, fill: 'none', stroke: INK, 'stroke-width': 2.4 }),
      svg('rect', { x: X + 20, y: Y - 10, width: 18, height: 10, fill: INK }),
      svg('rect', { x: X + W - 38, y: Y - 10, width: 18, height: 10, fill: INK }),
      plate(Y + 58, '12 V x 7 Ah'),
      plate(Y + 76, '= 84 Wh'),
      LOOK.ink(170, 34, `${LOADS[load].name}: ${w} W`, { as: 'title' }),
      ...(revealed ? [LOOK.soft(170, 52, `draws ${amps(w / 12)} at 12 V`)] : []));
    row.style.display = revealed ? '' : 'none';
    row.replaceChildren(...LOADS.map((l, k) => el('button.chip', { type: 'button', className: k === load ? 'chip on' : 'chip', disabled: !revealed, onclick: () => { load = k; paint(); } }, l.name)));
    f.readout.textContent = !revealed
      ? 'The label says 7 Ah: this battery can give 1 amp for 7 hours. The arrows set that 1 amp beside what the pump draws.'
      : `${q.reply()} The ${LOADS[load].name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} ${load === 0 ? 'last' : 'lasts'} about ${hours < 2 ? 'an hour and a half' : `${Math.round(hours)} hours`}: 12 V x 7 Ah is 84 watt-hours, and ${load === 0 ? 'they use' : 'it uses'} ${w} of them each hour. ${load === 0 ? 'They draw' : 'It draws'} ${load === 0 ? 'less' : 'more'} than the label’s 1 amp, so ${load === 0 ? 'they run longer' : 'it runs for less'} than 7 hours.`;
  };
  const q = guess({
    question: 'Will the pump run for 7 hours, as the label says?',
    options: ['No, for less', 'Yes, for about 7', 'It will run longer'],
    answer: 0,
    replies: [
      'Right.',
      'Seven hours is for a load of 1 amp, and the pump draws more.',
      'The pump draws more than 1 amp, so it empties the battery sooner.',
    ],
    onLock: () => {
      revealed = true;
      paint();
      t.done();
    },
  });
  f.controls.append(q.node, row);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// A pump 20 m from the battery: choose the cable, or raise the voltage.

const GAUGES = [0.5, 1.5, 2.5, 4, 6, 10];
/** Copper's resistance, ohms for a metre of 1 mm². */
const COPPER = 0.0172;
/** Cost in dollars of a meter of twin cable, by cross-section, roughly, for the stars. */
const COST: Record<number, number> = { 0.5: 0.5, 1.5: 1.1, 2.5: 1.75, 4: 2.75, 6: 4, 10: 6.9 };

export const longWireFigure = figure(['pump'], (ctx, t) => {
  const f = LOOK.frame(400, 246, 4);
  let gauge = 0.5;
  let system = 12;
  const SEGS = 4;
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 12, ohms: 0.02 };
  const pump = { id: 'pump', kind: 'load' as const, a: 'p-in', b: 'p-out', watts: 60, min: 10 };
  const out: Wire[] = [];
  const back: Wire[] = [];
  for (let k = 0; k < SEGS; k++) {
    out.push(wire(`o${k}`, k ? `o${k}` : 'top', k === SEGS - 1 ? 'p-in' : `o${k + 1}`, 1));
    back.push(wire(`b${k}`, k ? `b${k}` : 'p-out', k === SEGS - 1 ? 'gnd' : `b${k + 1}`, 1));
  }
  const parts: Part[] = [bat, ...out, pump, ...back];
  // The cable runs out along the top in four stretches and back along the bottom in four, so its colour fades as it drops.
  const xs = [135, 200, 265];
  const places: Placement[] = [
    { part: bat, path: [[40, 90], [40, 150]] },
    { part: out[0], path: [[40, 90], [40, 40], [xs[0], 40]] },
    { part: out[1], path: [[xs[0], 40], [xs[1], 40]] },
    { part: out[2], path: [[xs[1], 40], [xs[2], 40]] },
    { part: out[3], path: [[xs[2], 40], [330, 40], [330, 75]] },
    { part: pump, path: [[330, 75], [330, 155]] },
    { part: back[0], path: [[330, 155], [330, 200], [xs[2], 200]] },
    { part: back[1], path: [[xs[2], 200], [xs[1], 200]] },
    { part: back[2], path: [[xs[1], 200], [xs[0], 200]] },
    { part: back[3], path: [[xs[0], 200], [40, 200], [40, 150]] },
  ];
  // The colours run to the system voltage, so 12 V and 48 V both read from blue to orange.
  const scale = { topVolts: 12, typicalAmps: 2, grounds: [[40, 200]] as [number, number][] };
  const sch: Schematic = schematic(ctx, places, scale);
  const face = meterFace(136, 94, 92);
  const jackets = [jacket('60,40 330,40 330,80'), jacket('330,150 330,200 60,200')];
  const words = svg('g');
  f.svg.append(...jackets.map((j) => j.node), sch.node, face.node, words);
  const earned = el('div');
  let done = false;

  const gaugeRow = el('div.chips');
  const voltRow = el('div.chips');
  const paint = () => {
    bat.volts = system;
    pump.min = system * (10 / 12);
    const each = (COPPER * 20) / gauge / SEGS;
    for (const w of [...out, ...back]) w.ohms = each;
    const s: Solution = solve(parts);
    scale.topVolts = system;
    sch.show(s);
    const vPump = s.v['p-in'] - s.v['p-out'];
    const runs = vPump >= pump.min;
    const drop = (system - vPump) / system;
    face.show(vPump.toFixed(1), 'V', 'at the pump');
    const i = s.i.pump;
    const lost = i * i * each * SEGS * 2;
    // Twice the width for sixteen times the copper: the drawing keeps the order, not the scale.
    for (const j of jackets) j.set(7 + 5 * Math.sqrt(gauge), lost / 20);
    const each1 = volts((system - vPump) / 2);
    redraw(words,
      LOOK.ink(56, 124, `${system} V`),
      LOOK.ink(350, 111, 'Pump'), LOOK.soft(350, 127, runs ? '60 W' : 'stalled'),
      LOOK.soft(195, 19, `20 m out: loses ${each1}`, { anchor: 'middle' }),
      LOOK.soft(195, 232, `20 m back: loses ${each1}`, { anchor: 'middle' }),
      LOOK.ink(56, 66, amps(i)));
    gaugeRow.replaceChildren(...GAUGES.map((g) => el('button.chip', { type: 'button', className: g === gauge ? 'chip on' : 'chip', onclick: () => { gauge = g; paint(); } }, `${g} mm²`)));
    voltRow.replaceChildren(...[12, 24, 48].map((v) => el('button.chip', { type: 'button', className: v === system ? 'chip on' : 'chip', onclick: () => { system = v; paint(); } }, `${v} V system`)));
    f.readout.textContent = runs
      ? `The pump receives ${volts(vPump)}, which is ${Math.round(drop * 100)}% below the battery voltage, and draws ${amps(i)}. The cable turns ${watts(lost)} into heat along the way.`
      : `The pump stalls because it receives only ${volts(vPump)}. The thin cable acts as unwanted series resistance, and ${amps(i)} flowing through it drops the remaining voltage.`;
    const ok = runs && drop <= 0.03;
    if (ok && !done) {
      done = true;
      earned.replaceChildren(stars([
        { text: 'The pump gets within 3% of the battery voltage', got: true },
        { text: `The cable costs under $50 (this one about $${Math.round(COST[gauge] * 20)})`, got: COST[gauge] * 20 < 50 },
        { text: 'Under 2 W lost in the cable', got: lost < 2 },
      ]));
      t.done();
    }
  };
  f.controls.append(gaugeRow, voltRow, earned);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// A fuse protects the wire: pick the rating, then test it.

type Trouble = 'normal' | 'jammed' | 'short';
const FUSES = [5, 15, 30, 60];

export const fuseFigure = figure(['protect'], (ctx, t) => {
  const f = LOOK.frame(400, 236, 4);
  let rating = 60;
  let trouble: Trouble = 'normal';
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 12, ohms: 0.02 };
  const fuse: Extract<Part, { kind: 'fuse' }> = { id: 'fuse', kind: 'fuse', a: 'f-in', b: 'f-out', amps: 60, blown: false };
  const run = wire('run', 'f-out', 'm-in', 0.03);
  const motor = { id: 'motor', kind: 'resistor' as const, a: 'm-in', b: 'm-out', ohms: 1.5 };
  const w1 = wire('w1', 'top', 'f-in');
  const back = wire('back', 'm-out', 'gnd', 0.03);
  const parts: Part[] = [bat, w1, fuse, run, motor, back];
  const cable = [jacket('136,34 340,34 340,84'), jacket('340,156 340,200 60,200')];
  const sch = schematic(ctx, [
    { part: bat, path: [[40, 90], [40, 150]], tag: '12 V', tagSide: 'left' },
    { part: w1, path: [[40, 90], [40, 34], [60, 34]] },
    { part: fuse, path: [[60, 34], [130, 34]], tag: 'Fuse', tagSide: 'left' },
    { part: run, path: [[130, 34], [340, 34], [340, 80]] },
    { part: motor, path: [[340, 80], [340, 160]], tag: 'Motor', tagSide: 'left' },
    { part: back, path: [[340, 160], [340, 200], [40, 200], [40, 150]] },
  ], { topVolts: 12, typicalAmps: 8, grounds: [[40, 200]] });
  const scale = gauge({ x0: 92, x1: 292, y: 124, from: 4, to: 150, unit: 'A', marks: [5, 10, 20, 50, 100].map((a) => [a, `${a}`] as const), zone: { from: 20, to: 150, key: 'power' } });
  f.svg.append(...cable.map((c) => c.node), sch.node, LOOK.soft(238, 20, 'cable rated for 20 A', { anchor: 'middle' }), scale.node);
  const verdicts: Partial<Record<Trouble, boolean>> = {};
  const fuseRow = el('div.chips');
  const troubleRow = el('div.chips');

  const paint = () => {
    fuse.amps = rating;
    fuse.blown = false;
    motor.ohms = trouble === 'normal' ? 1.5 : trouble === 'jammed' ? 0.45 : 0.001;
    let s = solve(parts);
    const surge = Math.abs(s.i.fuse);
    const blows = surge > rating;
    if (blows) {
      fuse.blown = true;
      s = solve(parts);
    }
    sch.show(s);
    const cableHot = !blows && surge > 20;
    for (const c of cable) c.set(11, cableHot ? 1 : 0);
    const x = scale.X(rating);
    scale.show(surge, `current ${amps(surge)}`,
      svg('path', { d: `M${x},152 v7`, stroke: INK, 'stroke-width': 1.3 }),
      LOOK.ink(rating < 10 ? x - 4 : x, 173, `${rating} A fuse${blows ? ': blown' : ''}`, { anchor: rating < 10 ? 'start' : 'middle' }));
    // Good: holds in normal use, blows before the cable overheats otherwise.
    const good = trouble === 'normal' ? !blows : blows;
    verdicts[trouble] = good;
    fuseRow.replaceChildren(...FUSES.map((a) => el('button.chip', { type: 'button', className: a === rating ? 'chip on' : 'chip', onclick: () => { rating = a; for (const k of Object.keys(verdicts)) delete verdicts[k as Trouble]; paint(); } }, `${a} A fuse`)));
    troubleRow.replaceChildren(...(['normal', 'jammed', 'short'] as const).map((k) => el('button.chip', { type: 'button', className: k === trouble ? 'chip on' : 'chip', onclick: () => { trouble = k; paint(); } }, { normal: 'Running', jammed: 'Motor jams', short: 'Cable shorts' }[k])));
    const what = trouble === 'normal' ? 'Running normally' : trouble === 'jammed' ? 'With the motor jammed' : 'With the cable shorted';
    f.readout.textContent =
      `${what}, ${amps(surge)} would flow. ` +
      (blows
        ? trouble === 'normal' ? `The ${rating} A fuse blows during normal operation because its rating is below the motor's running current.` : `The ${rating} A fuse blows, which protects the 20 A cable from overheating.`
        : cableHot ? `The ${rating} A fuse fails to blow in time, allowing the 20 A cable to overheat and melt its insulation. Always pick a fuse rated at or below the cable's ampacity.` : `The ${rating} A fuse holds steady under normal load.`) +
      ' Test all three operating conditions.';
    if (verdicts.normal && verdicts.jammed && verdicts.short) t.done();
  };
  f.controls.append(fuseRow, troubleRow);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// The matched load: the most power out of a source, and half of it wasted.

export const matchingFigure = figure(['peak'], (ctx, t) => {
  const f = LOOK.frame(400, 246, 5);
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 12, ohms: 4 };
  const load = { id: 'load', kind: 'resistor' as const, a: 'l-in', b: 'l-out', ohms: 1 };
  const w1 = wire('w1', 'top', 'l-in');
  const w2 = wire('w2', 'l-out', 'gnd');
  const parts: Part[] = [bat, w1, load, w2];
  const sch = schematic(ctx, [
    { part: bat, path: [[26, 90], [26, 150]] },
    { part: w1, path: [[26, 90], [26, 40], [130, 40], [130, 80]] },
    { part: load, path: [[130, 80], [130, 160]] },
    { part: w2, path: [[130, 160], [130, 206], [26, 206], [26, 150]] },
  ], { topVolts: 12, typicalAmps: 1.5, grounds: [[26, 206]] });
  const RMAX = 20;
  const a = axes(LOOK, { x: 184, y: 40, w: 168, h: 160,
    up: { from: 0, to: 10, marks: [0, 5, 10] },
    across: { from: 0, to: RMAX, marks: [0, 4, 8, 12, 16, 20], name: 'load, ohms' } });
  const power = (r: number) => (144 * r) / ((r + 4) * (r + 4));
  const share = (r: number) => (10 * r) / (r + 4);
  const rs = Array.from({ length: 101 }, (_, k) => (k * RMAX) / 100);
  const live = svg('g');
  f.svg.append(
    sch.node,
    ...a.ground,
    a.curve(rs.map((r) => [r, share(r)]), deep('good'), 1.8, '5 3.5'),
    a.curve(rs.map((r) => [r, power(r)]), COL.power),
    LOOK.ink(184, 16, 'watts into the load', { color: deep('power') }),
    LOOK.ink(352, 32, 'share not wasted', { anchor: 'end', color: deep('good') }),
    ...[0, 5, 10].map((v) => LOOK.soft(357, a.Y(v) + 4, v ? `${v * 10}%` : '0', { color: deep('good') })),
    LOOK.ink(41, 124, '12 V'), LOOK.soft(41, 140, '4 Ω inside'),
    live,
  );
  let atPeak = false;
  const paint = () => {
    const s = solve(parts);
    sch.show(s);
    const pLoad = s.p.load;
    // Everything the source makes: its full 12 V times the current, some lost inside before it reaches the terminals.
    const pAll = bat.volts * s.i.load;
    redraw(live,
      svg('path', { d: `M${a.X(load.ohms)},${a.Y(0)} V${a.Y(Math.max(pLoad, share(load.ohms)))}`, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 3' }),
      a.dot(load.ohms, share(load.ohms), COL.good), pad(a.X(load.ohms), a.Y(pLoad), COL.power),
      LOOK.ink(120, 86, 'Load', { anchor: 'end' }), LOOK.ink(120, 102, ohms(load.ohms), { anchor: 'end', color: deep('resistance') }),
      LOOK.ink(78, 30, amps(s.i.load), { anchor: 'middle' }));
    if (Math.abs(load.ohms - 4) < 0.26) atPeak = true;
    f.readout.textContent =
      `${watts(pLoad)} reaches the load and ${watts(pAll - pLoad)} turns into heat inside the source, so ${Math.round((pLoad / pAll) * 100)}% of the total energy does useful work. ` +
      (Math.abs(load.ohms - 4) < 0.26
        ? 'This is the most the source can give: the load matches the 4 Ω inside it. A battery bank or a power grid could not afford to lose half.'
        : 'Find the load that gets the most power.');
    if (atPeak) t.done();
  };
  f.controls.append(slider('Load', 0.5, 20, 0.25, 1, (x) => ohms(x), (x) => { load.ohms = x; paint(); }, 'resistance').node);
  paint();
  return f.node;
});

// ---------------------------------------------------------------------------
// The fault: a dim lamp, and a joint that has gone bad.

export const badJointFigure = figure(['find'], (ctx, t) => {
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: 12, ohms: 0.02 };
  const lamp = { id: 'lamp', kind: 'lamp' as const, a: 'l-in', b: 'l-out', ohms: 6, rated: 12 };
  const w1 = wire('w1', 'top', 'sw');
  const joint = wire('joint', 'sw', 'run', 6);
  const run = wire('run', 'run', 'l-in', 0.05);
  const back = wire('back', 'l-out', 'gnd', 0.05);
  const parts: Part[] = [bat, w1, joint, run, lamp, back];
  return hunt(ctx, t, {
    parts,
    places: [
      { part: bat, path: [[50, 95], [50, 155]], tag: '12 V', tagSide: 'left' },
      { part: w1, path: [[50, 95], [50, 40], [130, 40]] },
      { part: joint, path: [[130, 40], [190, 40]] },
      { part: run, path: [[190, 40], [300, 40], [300, 85]] },
      { part: lamp, path: [[300, 85], [300, 165]], tag: '24 W', tagSide: 'right' },
      { part: back, path: [[300, 165], [300, 205], [50, 205], [50, 155]] },
    ],
    schematic: { topVolts: 12, typicalAmps: 1, grounds: [[50, 205]] },
    size: [400, 240],
    face: [120, 90],
    brief: 'A 12 V lamp at the end of a cable, glowing dull orange.',
    culprit: 'joint',
    found: 'You found the fault: the crimp connector near the battery has developed high resistance. When current flows, a loose or corroded joint drops voltage that should reach the lamp and turns that lost power into concentrated heat right inside the connector, which can melt the housing.',
    hints: ['A sound wire or tight crimp drops almost no voltage. Probe across short sections of the circuit one at a time while the lamp is on.', 'The bad stretch is near the battery.'],
    par: 6,
  });
});
