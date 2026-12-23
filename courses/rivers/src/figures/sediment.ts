// Lesson 4, Why the river runs brown in November: a river's three loads (a
// still), Hjulström's chart with a grain on the bed below it (live, guess
// first: does clay move at a speed that moves sand?), and the Elwha's delta
// shrinking behind its dams and growing back once they are gone (live, guess
// first, with Play).

import { svg } from 'didactics/dom';
import { arrow, curve, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { Replay, Table, noise } from 'sandtable/table';
import { laidDown, sandLapse, type SandLapse } from './sand';
import { axes } from '../../../../models/diagram-art/src/axes';
import { animate, COL, figure, guessFirst, pick, player, sig, slider, type FigureFactory } from './kit';
import { hachures, INK, LOOK, NIGHT, type Pt } from './look';
import { box, contours, rule, run, soil } from './pieces';

const W = 400;

// ---- What a river carries (a still) -------------------------------------------------------

export function loadsStill() {
  const H = 284;
  const s = LOOK.still(W, H, LOOK.dusk);
  const { cream } = LOOK;
  const rng = makeRng(4);
  const [top, right] = [58, 262];
  const bed = (x: number) => 196 + 40 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 14) / (right - 14))));
  const land = (x: number) => (x < 14 ? 44 : x < 22 ? 44 + (x - 14) * 19 : x > right ? 44 : x > right - 8 ? 44 + (right - x) * 19 : bed(x));
  const under: Pt[] = [];
  for (let x = 14; x <= right; x += 4) under.push([x, bed(x)]);
  const parts: SVGElement[] = [
    // The water, in flat steps of wash.
    ...[[top, '#2f7f92'], [top + 50, '#276f83'], [top + 100, '#1f5f74']].map(([y, c]) => box(14, y as number, right - 14, H - (y as number), c as string)),
    rule(16, top, right - 2, top, '#e9f7f2', 2),
    ...soil(land, 0, right + 8, H, { fill: '#38504f', every: 6 }).map((n, i) => { if (i) n.setAttribute('stroke', '#dbe8d6'); return n; }),
  ];
  // Suspended grains, thickest toward the bed.
  for (let i = 0; i < 190; i++) {
    const x = 28 + rng() * (right - 42);
    const y = top + 10 + rng() ** 0.55 * (bed(x) - top - 24);
    if (Math.hypot(x - 66, y - 104) < 33 || ((x - 85) % 68 < 38 && x < 200 && y > bed(x) - 42)) continue;
    parts.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (1.1 + rng() * 0.9).toFixed(1), fill: SAND_LIT, opacity: 0.85 }));
  }
  // Bed load: stones on the bottom, some on the move.
  for (let i = 0; i < 12; i++) {
    const x = 62 + i * 14.5 + rng() * 4;
    const r = 5 + rng() * 3;
    parts.push(svg('circle', { cx: x, cy: bed(x) - r + 1, r, fill: '#c89a58', stroke: '#2b1f10', 'stroke-width': 0.9 }));
  }
  parts.push(
    ...[90, 158].map((x) => svg('g', {}, svg('path', { d: `M${x},${bed(x) - 15}q12,-26 24,-3`, fill: 'none', stroke: NIGHT.flow, 'stroke-width': 2.4, 'stroke-dasharray': '4 3' }), svg('path', { d: `M${x + 18},${bed(x) - 22}l6.5,5l1,-8`, fill: 'none', stroke: NIGHT.flow, 'stroke-width': 2 }))),
    // The dissolved load, magnified: ions in the water, too small to see.
    svg('circle', { cx: 66, cy: 104, r: 30, fill: '#e9f3ee', stroke: '#ffffff', 'stroke-width': 2 }),
    ...[[52, 94, '+'], [72, 92, '−'], [60, 111, '+'], [80, 110, '−'], [48, 116, '−'], [68, 126, '+']].map(([x, y, c]) => cream(x as number, y as number, c as string, { as: 'title', color: COL.salt })),
    svg('circle', { cx: 24, cy: 22, r: 8, fill: 'none', stroke: NIGHT.flow, 'stroke-width': 2 }),
    svg('path', { d: 'M18.5,16.5l11,11M29.5,16.5l-11,11', stroke: NIGHT.flow, 'stroke-width': 2 }),
    cream(39, 26, 'the current flows away from you', { color: NIGHT.flow }),
    ...LOOK.tag([97, 104], [284, 84], 'Dissolved', ['minerals in', 'solution, invisible'], { dusk: true }).slice(1),
    ...LOOK.tag([236, 146], [284, 146], 'Suspended', ['clay, silt, fine', 'sand held up by', 'eddies: the brown'], { dusk: true, color: SAND_LIT }).slice(1),
    ...LOOK.tag([232, bed(232) - 6], [284, 224], 'Bed load', ['sand and stones', 'rolling, sliding', 'and bouncing'], { dusk: true, color: '#e0b06a' }).slice(1),
  );
  s.svg.append(...parts);
  return { node: s.node };
}
/** Sediment on the dark ground. */
const SAND_LIT = '#e8c48c';

// ---- Hjulström's chart ----------------------------------------------------------------------

/** Grains to choose, with a typical size in millimetres. */
export const SIZES = [
  { name: 'Clay', d: 0.002 },
  { name: 'Silt', d: 0.02 },
  { name: 'Fine sand', d: 0.2 },
  { name: 'Coarse sand', d: 1 },
  { name: 'Pebble', d: 10 },
  { name: 'Cobble', d: 100 },
] as const;

/**
 * The mean current (m/s, in water about a metre deep) that starts a loose
 * grain of `d` mm moving off the bed: Hjulström's upper line, redrawn as a
 * smooth model. Weight sets it for large grains, cohesion and the slow layer
 * at the bed for small ones, with the lowest near a quarter of a millimetre.
 */
export function startSpeed(d: number): number {
  return 0.28 * Math.sqrt(d) + 0.0361 * d ** -0.6;
}

/** The mean current (m/s) below which a moving grain of `d` mm settles out: Hjulström's lower line, as a model. */
export function settleSpeed(d: number): number {
  const fine = 0.1 * d;
  const coarse = 0.196 * Math.sqrt(d);
  return (fine ** -3 + coarse ** -3) ** (-1 / 3);
}

/** How fast a quartz grain of `d` mm sinks through still water, m/s (Ferguson and Church's formula; Stokes's law for the smallest). */
export function sinkSpeed(d: number): number {
  const D = d / 1000;
  const R = 1.65;
  const g = 9.81;
  const nu = 1e-6;
  return (R * g * D * D) / (18 * nu + Math.sqrt(0.75 * R * g * D ** 3));
}

export type GrainState = 'rest' | 'bed' | 'suspended';

/**
 * What a grain does in a current of `v` m/s, given whether it was already
 * moving: it starts at startSpeed, keeps going down to settleSpeed, and rides
 * in the water (suspended) when it sinks slower than the eddies lift, about a
 * tenth of the current; otherwise it rolls and hops along the bed.
 */
export function grainState(d: number, v: number, moving: boolean): GrainState {
  const going = moving ? v >= settleSpeed(d) : v >= startSpeed(d);
  if (!going) return 'rest';
  return sinkSpeed(d) < 0.1 * v ? 'suspended' : 'bed';
}

const speedWords = (v: number) => (v >= 1 ? `${sig(v, 2)} m/s` : `${sig(v * 100, 2)} cm/s`);

export const hjulstromFigure = figure(['clay'], (ctx, t) => {
  const H = 322;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const scene = svg('g');
  f.svg.append(g, scene);
  const { ink, soft, cream, deep } = LOOK;
  let size = 2;
  let v = 0.3;
  let moving = grainState(SIZES[size].d, v, false) !== 'rest';
  let open = false;
  let settledNow = false;
  const ax = axes(LOOK, {
    x: 46, y: 30, w: 334, h: 152,
    across: { from: 0.001, to: 100, log: true, marks: [0.001, 0.01, 0.1, 1, [10, '10'], [100, '100']] },
    up: { from: 0.001, to: 10, log: true, marks: [[0.001, '0.001'], 0.01, 0.1, 1, 10], name: 'current, m/s' },
  });
  const trace = (fn: (d: number) => number): Pt[] => Array.from({ length: 101 }, (_, i) => {
    const lx = -3 + i * 0.05;
    return [10 ** lx, fn(10 ** lx)] as const;
  });
  const bands = [[0.001, 0.004, 'clay'], [0.004, 0.063, 'silt'], [0.063, 2, 'sand'], [2, 100, 'gravel, cobbles']] as const;
  const sceneTop = 232;
  const sceneBed = 306;
  let gx = 40;
  let gy = sceneBed - 4;
  let phase = 0;
  let drift = 0;
  const paint = () => {
    const d = SIZES[size].d;
    const state = grainState(d, v, moving);
    const [fl, se] = [deep(COL.flow), deep(COL.sediment)];
    redraw(g,
      ...ax.ground,
      // Two washes: where any grain is carried, and where only one already moving keeps going.
      ...(open ? [ax.between(trace(() => 10), trace(startSpeed), COL.flow, 0.13), ax.between(trace(startSpeed), trace(settleSpeed).map(([x, y]) => [x, Math.max(0.001, y)] as const), COL.sediment, 0.14)] : []),
      ...bands.map(([a, b, n]) => soft(ax.X(Math.sqrt(a * b)), 218, n, { anchor: 'middle', ...(SIZES[size].d >= a && SIZES[size].d < b + 1 ? { color: INK.ink } : {}) })),
      ...bands.slice(1).map(([a]) => rule(ax.X(a), 206, ax.X(a), 222, INK.soft, 1)),
      ...(open ? [
        ax.curve(trace(startSpeed), fl), ax.curve(trace(settleSpeed).filter(([, y]) => y >= 0.001), se, 2.2, '6 4'),
        ink(ax.X(1.2), ax.Y(startSpeed(1.2)) - 13, 'starts moving', { color: fl, anchor: 'middle' }),
        ink(ax.X(3), ax.Y(settleSpeed(3)) + 17, 'settles out', { color: se }),
        soft(ax.X(0.1), ax.Y(3.4), 'carried away', { anchor: 'middle' }),
        soft(ax.X(0.0013), ax.Y(0.05), 'keeps going, but', {}), soft(ax.X(0.0013), ax.Y(0.05) + 15, 'would not start', {}),
        soft(ax.X(9), ax.Y(0.004), 'lies still', {}),
      ] : []),
      rule(ax.X(d), 30, ax.X(d), 182, INK.ink, 1, { 'stroke-dasharray': '2 3', opacity: 0.6 }),
      rule(46, ax.Y(v), ax.X(d), ax.Y(v), INK.ink, 1, { 'stroke-dasharray': '2 3', opacity: 0.6 }),
      ax.dot(d, v, state === 'rest' ? COL.sediment : COL.flow, 6.5),
      soft(380, 22, 'grain size, mm, along the bottom', { anchor: 'end' }),
      // The river bed below the chart: a window under water.
      box(0, sceneTop, W, H - sceneTop, LOOK.dusk[0]), box(0, sceneTop + 34, W, H - sceneTop - 34, LOOK.dusk[1], { opacity: 0.4 }),
      ...soil(() => sceneBed, 0, W, H, { fill: '#6d5a3c', every: 6 }).slice(0, 1),
      rule(0, sceneBed, W, sceneBed, SAND_LIT, 1.4),
      cream(10, sceneTop + 18, `${SIZES[size].name}, ${d} mm, in a current of ${speedWords(v)}`),
    );
    if (!open) return;
    const name = SIZES[size].name;
    const lower = name.toLowerCase();
    const start = speedWords(startSpeed(d));
    const stop = speedWords(settleSpeed(d));
    f.readout.textContent = state === 'rest'
      ? settledNow
        ? `Too slow to carry it: the ${lower} settles back to the bed. It will not move again until the current reaches ${start}.`
        : `The ${lower} sits on the bed. It needs a current of ${start} to start moving.`
      : v < startSpeed(d)
        ? `Already moving, the ${lower} keeps going in a current too slow to have started it: it needed ${start}, and stays up until the current drops below ${stop}.`
        : state === 'suspended'
          ? `The ${lower} lifts off the bed and rides in the water, held up by the eddies: suspended load. It started moving at ${start}.`
          : `The ${lower} rolls and hops along the bed, too heavy for the eddies to hold up: bed load. It started moving at ${start}.`;
    if (size === 0 && state !== 'rest' && t.goal === 'clay') t.done();
  };
  const update = () => {
    const d = SIZES[size].d;
    const was = moving;
    moving = grainState(d, v, moving) !== 'rest';
    settledNow = was && !moving;
    paint();
  };
  // The grain itself: resting, rolling and hopping, riding in the water, or sinking back.
  animate(f.node, ctx, (dt) => {
    const d = SIZES[size].d;
    const state = grainState(d, v, moving);
    const r = 3.2 + 2 * (Math.log10(d) + 3);
    const floor = sceneBed - r;
    const pace = Math.min(120, 30 + 36 * Math.log10(1 + v * 10));
    phase += dt * 6;
    if (state === 'rest') gy = Math.min(floor, gy + dt * 60);
    else if (state === 'bed') {
      gx += dt * pace * 0.5;
      gy = floor - Math.abs(Math.sin(phase)) * Math.min(10, 3 + v * 4);
    } else {
      gx += dt * pace;
      gy += (sceneTop + 42 + 7 * Math.sin(phase / 2) - gy) * Math.min(1, dt * 2);
    }
    if (gx > W - 10) gx = 20;
    // The current: a line for each lane, longer the faster it runs.
    const long = 14 + Math.min(60, v * 24);
    const streaks = v < 0.02 ? [] : Array.from({ length: 5 }, (_, i) => {
      const x = ((drift + i * 97) % (W + 90)) - 10;
      const y = sceneTop + 30 + i * 9;
      return svg('g', { opacity: 0.75 }, rule(x - long, y, x, y, NIGHT.flow, 1.2), svg('path', { d: `M${x - 4},${y - 3}l5,3l-5,3`, fill: 'none', stroke: NIGHT.flow, 'stroke-width': 1.4 }));
    });
    drift += dt * pace;
    const look = { fill: '#d9a865', stroke: '#2b1f10', 'stroke-width': 1 };
    redraw(scene, ...streaks, size === 0
      // Clay comes as flakes that stick together.
      ? svg('g', {}, ...[[-4, -1, 20], [3, 0, -14], [0, -4, 4]].map(([x, y, a]) => svg('ellipse', { cx: gx + x, cy: gy + y, rx: 5, ry: 1.7, transform: `rotate(${a} ${gx + x} ${gy + y})`, ...look })))
      : svg('circle', { cx: gx, cy: gy, r, ...look }));
  });
  const grains = pick(SIZES.map((s) => s.name), size, (i) => {
    size = i;
    moving = grainState(SIZES[i].d, v, false) !== 'rest';
    settledNow = false;
    paint();
  });
  const s = slider('Current', { min: 0.005, max: 5, scale: 'log', value: v, show: speedWords, onInput: (x) => { v = x; update(); }, color: 'flow' });
  f.controls.append(s.node, grains.node);
  guessFirst(t, f, {
    ask: 'Fine sand, a quarter of a millimetre across, starts moving in a current of about 20 cm/s, a slow walk. Clay grains are a hundred times smaller. Does a current that moves the sand also lift a bed of clay?',
    options: ['Yes, and an even slower one would', 'No, clay needs a faster current', 'Clay never rests on the bed at all'],
    answer: 1,
    sliders: [s],
    buttons: grains.buttons,
    after: () => {
      open = true;
      paint();
      f.readout.textContent = `${f.readout.textContent} Choose clay and find the current that lifts it.`;
    },
  });
  paint();
  return f.node;
});

// ---- The Elwha's delta --------------------------------------------------------------------

/** The sediment reaching the river mouth in `year`, as a share of the supply before the dams (a model). */
export function supply(year: number, damsOut: boolean): number {
  if (year < 1913) return 1;
  if (year < 1927) return 0.3;
  if (!damsOut || year < 2012) return 0.1;
  const pulse: Record<number, number> = { 2012: 3, 2013: 6, 2014: 5, 2015: 3, 2016: 2 };
  if (pulse[year] !== undefined) return pulse[year];
  return 1 + Math.exp(-(year - 2016) / 4);
}

/** Years over which waves would carry a delta away with nothing coming in. */
export const WAVE_YEARS = 20;

/** The delta's size each year from 1900 (1900 = 1), supply against waves: it grows by what comes in and loses a share each year to the waves. */
export function deltaHistory(damsOut: boolean, to = 2030): number[] {
  const out: number[] = [];
  let size = 1;
  for (let y = 1900; y <= to; y++) {
    out.push(size);
    const steps = 10;
    for (let k = 0; k < steps; k++) size += (supply(y, damsOut) - size) / WAVE_YEARS / steps;
  }
  return out;
}

export const deltaFigure = figure(['grown'], (ctx, t) => {
  const H = 322;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let year = 1900;
  let out = true;
  let open = false;
  const hist = { true: deltaHistory(true), false: deltaHistory(false) };
  const [coast, mouth, foot] = [104, 150, 214];
  const river = curve([mouth, coast + 2], [mouth + 30, 160], [mouth - 6, foot], 30);
  /** Where the river crosses height y. */
  const at = (y: number) => river.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a))[0];
  const paint = () => {
    const h = hist[String(out) as 'true' | 'false'];
    const size = h[year - 1900];
    const sup = supply(year, out);
    const dams = year >= 1913 && (!out || year < 2012);
    const lobe = (k: number, z = 0) => { const [rx, ry] = [18 + 62 * k + z * 1.6, 6 + 30 * k + z]; return `M${mouth - rx},${coast}A${rx},${ry} 0 0 1 ${mouth + rx},${coast}`; };
    const [wo, sed, se] = [deep(COL.works), deep(COL.sediment), '#ffffff'];
    const dam = (y: number, name: string) => [rule(at(y) - 13, y, at(y) + 13, y, '#ffffff', 8), rule(at(y) - 13, y, at(y) + 13, y, wo, 5), ink(at(y) - 19, y + 4, name, { color: wo, anchor: 'end' })];
    const edge = { edge: '#3b6c86' };
    const parts: SVGElement[] = [
      // The Strait, a darker tint further out, with the delta's own shallows round it.
      box(0, 0, W, coast, '#7fa9bb'), svg('path', { d: `${lobe(size, 22)}H${W}V0H0V${coast}Z`, fill: COL.salt, opacity: 0.32, 'fill-rule': 'evenodd' }), box(0, 0, W, 34, COL.salt, { opacity: 0.3 }),
      // The plume, while the river brings more than usual.
      ...(sup > 1.4 ? [1, 0.7, 0.42].map((k) => svg('ellipse', { cx: mouth + 40 * k, cy: coast - 14 - 4 * sup * k, rx: (30 + 18 * sup) * k, ry: (10 + 5 * sup) * k, fill: '#d2ab70', opacity: Math.min(0.42, 0.1 * sup) })) : []),
      svg('path', { d: `${lobe(size)}Z`, fill: '#d9b67c', stroke: sed, 'stroke-width': 2.4 }),
      box(0, coast, W, foot - coast, '#dfe6d6'),
      hachures(() => coast, 4, mouth - 12, { every: 7 }), hachures(() => coast, mouth + 12, W - 4, { every: 7 }),
      rule(0, coast, W, coast, INK.ink, 1.3),
      // The river, and the dams on it when they stand.
      run(river, deep(COL.water), 7), run(river, '#8dbbd9', 4.4),
      ...(dams ? dam(150, 'Elwha Dam') : []),
      ...(dams && year >= 1927 ? dam(192, 'Glines Canyon Dam') : []),
      // Waves come in from the open Strait; the drift carries sand east.
      ...[0, 1, 2].map((i) => svg('path', { d: `M${12 + i * 20},${46 + i * 14}q18,-13 38,-6`, fill: 'none', stroke: '#e4f3ea', 'stroke-width': 2 })),
      ink(12, 93, 'waves', { color: se, ...edge }),
      arrow(262, coast - 9, 388, coast - 9, NIGHT.flow, 2.4),
      ink(388, coast - 18, 'sand drifts to Ediz Hook', { color: se, anchor: 'end', ...edge }),
      ink(mouth, coast - 6, 'delta', { anchor: 'middle', edge: '#d9b67c' }),
      ink(12, 24, `${year}`, { as: 'title', color: se, ...edge }),
    ];
    // The race itself: what the river brings this year against what the waves take, both in the river's old yearly load.
    const [bx, unit] = [236, 23];
    parts.push(
      box(bx, 139, sup * unit, 13, '#d9b67c', { stroke: sed, 'stroke-width': 1.2 }), ink(bx, 134, 'the river brings', { color: sed }),
      box(bx, 177, size * unit, 13, COL.salt), ink(bx, 172, 'the waves take', { color: COL.salt }),
      soft(Math.min(372, bx + sup * unit + 6), 150, sup.toFixed(1), sup * unit > 140 ? { edge: '#d9b67c' } : {}), soft(bx + size * unit + 6, 188, size.toFixed(1)),
      soft(bx, 206, '1 = before the dams'),
    );
    // The delta's size so far, and how the other choice went, dashed.
    const a = axes(LOOK, { x: 46, y: 240, w: 330, h: 54, across: { from: 1900, to: 2030, marks: [[1900, '1900'], [1913, ''], [1927, ''], [1950, '1950'], [2012, '2012'], [2030, '2030']] }, up: { from: 0, to: 1.3, marks: [0, 1], name: 'size of the delta (1 = in 1900)' } });
    const pts = h.slice(0, year - 1900 + 1).map((v, i) => [1900 + i, v] as const);
    parts.push(
      ...a.ground,
      ...[1913, 1927].map((y) => rule(a.X(y), 240, a.X(y), 294, wo, 1.2, { 'stroke-dasharray': '3 3', opacity: 0.8 })),
      soft(a.X(1927) + 5, 252, year < 1913 ? '' : 'two dams', { color: wo }),
      rule(a.X(2012), 240, a.X(2012), 294, wo, 1.2, { 'stroke-dasharray': '3 3', opacity: 0.8 }),
      ...(open && !out && year > 2012 ? [a.curve(hist.true.slice(112, year - 1899).map((v, i) => [2012 + i, v] as const), INK.soft, 1.3, '4 3')] : []),
      ...(pts.length > 1 ? [a.between(pts, [[year, 0], [1900, 0]].slice(0).reverse() as [number, number][], COL.sediment, 0.3), a.curve(pts, sed)] : []),
      a.dot(year, size, sed),
    );
    redraw(g, ...parts);
    if (!open) return;
    f.readout.textContent = year < 1913
      ? 'Before the dams the river brings sand and gravel about as fast as the waves carry it off along the shore, and the delta holds its size.'
      : year < 1927
        ? 'The Elwha Dam (1913) traps the river\'s sand and gravel in Lake Aldwell. The waves keep taking sand from the delta, and the river no longer replaces it.'
        : year < 2012 || !out
          ? `${year < 2012 ? 'Glines Canyon Dam (1927) adds a second trap upstream.' : 'With the dams left in place, nothing changes.'} The delta keeps wearing back, and what is left of the beach turns to cobbles.`
          : year <= 2016
            ? 'The dams are out. A century of stored sediment comes down: mud in a brown plume, and sand and gravel onto the delta faster than the waves can take it away.'
            : 'The pulse is passing and the delta has grown back within a few years. Supply and waves are settling toward a balance, and the extra sand drifts east along the shore.';
    if (out && year >= 2016 && t.goal === 'grown') t.done();
  };
  const s = slider('Year', 1900, 2030, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'sediment');
  const play = player(s, ctx, { seconds: 12 });
  const which = pick(['Dams come out in 2011', 'Dams stay in'], 0, (i) => { out = i === 0; paint(); });
  f.controls.append(play.node, s.node, which.node);
  guessFirst(t, f, {
    ask: 'From 1913 the dams trap the river\'s sand, and the delta wears back for a century. When the dams come out, how long does it take to grow back?',
    options: ['About a century', 'A few years', 'It never does'],
    answer: 1,
    sliders: [s],
    buttons: which.buttons,
    after: () => {
      open = true;
      paint();
      f.readout.textContent = 'Press Play to run the century, or move the year yourself.';
    },
  });
  paint();
  return f.node;
});

// ---- A dam on a sand table ---------------------------------------------------------------------

/** The valley on the sand table: mountains at the top, a winding valley, a coast and a sea below. */
export const DAM = { nx: 96, ny: 64, shore: 44, row: 18, out: 50, end: 120, sea: 0.5 } as const;
const damNoise = noise(3, 10, 3);
const valleyAt = (j: number) => 48 + 6 * Math.sin(j / 8);
export function damBed(i: number, j: number): number {
  const r = damNoise(i, j);
  const d = Math.abs(i - valleyAt(j));
  if (j > DAM.shore) return 0.4 - (j - DAM.shore) * 0.08 + (r - 0.5) * 0.15;
  const u = Math.min(1, (DAM.shore - j) / 16);
  const fade = u * u * (3 - 2 * u);
  return 0.4 + (DAM.shore - j) * 0.04 + fade * Math.min(2.5, Math.max(0, d - 3) * 0.15) + (r - 0.5) * 0.3 + 0.05 * Math.min(d, 3);
}
/** The dam's crest, and the cells it stands on (across the valley floor, wherever the ground is lower than the crest). */
export const DAM_TOP = damBed(Math.round(valleyAt(DAM.row)), DAM.row) + 1.2;
const damCells = (t: Table) => {
  const out: number[] = [];
  for (let i = 0; i < DAM.nx; i++) if (damBed(i, DAM.row) < DAM_TOP + 0.2) out.push(t.k(i, DAM.row));
  return out;
};

export type DamCase = 'none' | 'stays' | 'out';

/** The table for one case: the river comes in at the top carrying sand, and a dam (if any) stands from the start with its lake full. */
export function damTable(c: DamCase): Table {
  const t = new Table({ nx: DAM.nx, ny: DAM.ny, bed: damBed,
    // Below the dam the river runs on cobbles and rock: it can cut only a little way into its bed.
    floor: (i, j) => (j > DAM.row ? damBed(i, j) - 0.02 : -1e9),
    erodibility: () => 0.12,
    sea: (_i, j) => j === DAM.ny - 1, params: { carry: 0.6, pickUp: 0.4, settle: 1.5, start: 0.2, sea: DAM.sea, drag: 0.15 } });
  t.sources.push({ k: t.k(Math.round(valleyAt(0)), 0), flow: 1, sand: 0.04 });
  if (c !== 'none') {
    t.build(damCells(t), DAM_TOP);
    for (let j = 0; j < DAM.row; j++) for (let i = 0; i < DAM.nx; i++) {
      const k = t.k(i, j);
      if (t.z[k] < DAM_TOP && Math.abs(i - valleyAt(j)) < 20) t.h[k] = DAM_TOP - t.z[k];
    }
  }
  return t;
}

/** What changes with time: the dam comes out halfway through, in the "out" case. */
export const damSchedule = (c: DamCase) => (t: Table, time: number) => {
  if (c === 'out' && time >= DAM.out && t.works.some((w) => w > 0)) t.remove(damCells(t));
};

/** Sand laid down behind the dam (in its lake) and beyond the old shore (the delta). */
export function damStock(t: Table): { behind: number; delta: number } {
  return {
    behind: laidDown(t, (i, j) => j < DAM.row && Math.abs(i - valleyAt(j)) < 20),
    delta: laidDown(t, (_i, j) => j > DAM.shore - 2),
  };
}

/** Run a case to model time `to` and say what is where. */
export function damRun(c: DamCase, to: number = DAM.end): { behind: number; delta: number } {
  const r = new Replay(() => damTable(c), { every: 1000, schedule: damSchedule(c) });
  return damStock(r.to(to));
}

/** The valley's contour lines, traced once. */
let DAM_LINES = '';

export const damFigure = figure(['trap', 'release'], (ctx, t) => {
  let which: DamCase = t.goal === 'release' ? 'out' : 'stays';
  const bars = svg('g');
  let lapse: SandLapse;
  const paint = (tb: Table) => {
    const { behind, delta } = damStock(tb);
    const now = lapse.now();
    const top = 12;
    const full = 60;
    const scale = (v: number) => Math.min(full, (v / 30) * full);
    const bx = 312;
    const dam = tb.works.some((w) => w > 0);
    const [lx, ly] = lapse.view.xy(Math.round(valleyAt(DAM.row)) + 11, DAM.row);
    const shore = lapse.view.xy(0, DAM.shore)[1];
    const { ink, soft, deep } = LOOK;
    const wo = deep(COL.works);
    redraw(bars,
      svg('path', { d: DAM_LINES ||= contours(DAM.nx, DAM.ny, damBed, [1.2, 1.9, 2.6, 3.3], lapse.view.xy), fill: 'none', stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.28 }),
      rule(0, shore, W, shore, INK.ink, 1.2, { 'stroke-dasharray': '5 4', opacity: 0.7 }),
      ink(8, shore - 7, 'first shoreline', { edge: 'rgba(246, 250, 245, 0.85)' }),
      ink(8, lapse.view.h - 10, 'the sea', { color: '#ffffff', edge: COL.salt }),
      box(bx - 10, top - 4, 92, full + 42, LOOK.paper[0], { rx: 4, opacity: 0.94 }),
      box(bx, top + full - scale(behind), 28, scale(behind), COL.sediment),
      box(bx + 44, top + full - scale(delta), 28, scale(delta), COL.sediment),
      rule(bx - 4, top + full, bx + 76, top + full),
      ink(bx + 14, top + full + 15, 'lake', { anchor: 'middle' }),
      ink(bx + 58, top + full + 15, 'delta', { anchor: 'middle' }),
      soft(bx + 36, top + full + 31, 'sand laid down', { anchor: 'middle' }),
      ...(dam ? [ink(lx, ly + 4, 'dam', { color: wo, edge: LOOK.paper[0] })] : []),
    );
    const share = behind + delta > 0.5 ? behind / (behind + delta) : 0;
    lapse.readout.textContent = now < 2
      ? (which === 'none'
        ? 'No dam: the river runs from the mountains to the sea, carrying sand. Press Play.'
        : 'The dam stands across the valley and its lake is full of water. The river brings sand down from the mountains. Press Play.')
      : !dam && which === 'out' && now >= DAM.out
        ? `The dam is out. The river cuts down through the sand that filled the lake and carries it on, and the delta ${delta > 60 ? 'grows fast' : 'starts to grow'}.`
        : which === 'none'
          ? `With nothing in the way, the river lays its sand down where it slows, at the sea: a delta builds out from the shore.`
          : `The river slows in the lake and drops its sand there (${Math.round(share * 100)}% of all the sand laid down so far). Below the dam it runs clear, and the delta ${delta < 5 ? 'gets far less than with no dam' : 'grows only slowly'}.`;
    if (now >= DAM.end - 0.5) {
      if (t.goal === 'trap' && which === 'stays') t.done();
      if (t.goal === 'release' && which === 'out') t.done();
    }
  };
  lapse = sandLapse(ctx, {
    make: () => damTable(which),
    schedule: (tb, time) => damSchedule(which)(tb, time),
    end: DAM.end,
    lines: 3,
    show: (v) => (v >= DAM.out && which === 'out' ? `${Math.round(v)} (dam out)` : `${Math.round(v)}`),
    paint: (tb) => paint(tb),
    heights: [0, 3],
  });
  lapse.view.overlay.append(bars);
  const cases: DamCase[] = ['none', 'stays', 'out'];
  const choose = pick(['No dam', 'Dam stays', 'Dam comes out'], cases.indexOf(which), (i) => {
    which = cases[i];
    lapse.restart();
  });
  lapse.controls.append(choose.node);
  lapse.draw();
  return lapse.node;
});

export const figures: Record<string, FigureFactory> = {
  'sediment-loads': loadsStill,
  'sediment-hjulstrom': hjulstromFigure,
  'sediment-delta': deltaFigure,
  'sediment-table': damFigure,
};
