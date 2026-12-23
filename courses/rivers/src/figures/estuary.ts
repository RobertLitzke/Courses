// Lesson 12, Why the Sound stays cold in July: fresher water out on top,
// salty water in below, mixed at the sill of Admiralty Inlet; deep water
// renewed at neap tides; a salt wedge in a river mouth; the drain at the locks.

import { svg } from 'didactics/dom';
import { arrow, line, redraw, small, still, type P } from 'didactics/draw';
import { length } from 'didactics/units';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { boundary, H as ART_H, paintSound, SEA, settles, W as ART_W, Y } from './estuary-art';
import { COL, figure, frame, player, slider, tint, wrapped } from './kit';
import { INK, LOOK, NIGHT } from './look';

// ---- Salt and density ----------------------------------------------------------------------

/** Density of sea water at about 10 °C, kg/m³, from its salinity in grams per kilogram (a straight-line fit, good from 0 to 35). */
export const density = (salinity: number) => 999.7 + 0.775 * salinity;

// ---- The exchange over the sill ------------------------------------------------------------

/** Days from one spring tide to the next. */
export const SPRING_NEAP = 14.77;
/** Salinity of the deep water arriving at Admiralty Inlet from the Strait, g/kg, in the model. */
export const OCEAN = 31.8;

/** Tidal currents at the sill, 1 at springs, about 0.3 at neaps; day 0 is a spring tide. */
export const tideStrength = (day: number) => 0.65 + 0.35 * Math.cos((2 * Math.PI * day) / SPRING_NEAP);

/** Share of the outflowing surface water mixed down at the sill and carried back in: stirring grows as the cube of the current. */
export const reflux = (day: number) => 0.35 + 0.35 * tideStrength(day) ** 3;

/** Salinity of the Sound's surface layer for a river flow `river` times the average, g/kg. */
export const surfaceSalt = (river: number) => 30.6 - 1.0 * river;

/** Salinity of the water crossing the sill inward: ocean water diluted by the refluxed surface water. */
export const inflowSalt = (day: number, river: number) => {
  const r = reflux(day);
  return (1 - r) * OCEAN + r * surfaceSalt(river);
};

export interface SillRun {
  days: number[];
  /** Salinity crossing the sill inward. */
  inflow: number[];
  /** Salinity of the Main Basin's bottom water. */
  bottom: number[];
  /** Whether the inflow is heavier than the bottom water, so it sinks to the floor and renews it. */
  renewing: boolean[];
  /** Days since the bottom water was last renewed. */
  age: number[];
}

/**
 * A month in the model: the inflow sinks to the bottom and replaces the
 * water there whenever it is the denser of the two; otherwise it spreads
 * at mid-depth, and the bottom water is slowly freshened by mixing from
 * above. Spun up for a few cycles first.
 */
export function sillMonth(river: number, days = 30, perDay = 8): SillRun {
  const dt = 1 / perDay;
  const renewT = 3;
  const mixT = 60;
  let bottom = 30.8;
  let age = 30;
  const out: SillRun = { days: [], inflow: [], bottom: [], renewing: [], age: [] };
  const spin = Math.round(4 * SPRING_NEAP * perDay);
  for (let i = -spin; i <= days * perDay; i++) {
    const day = i * dt;
    const sIn = inflowSalt(day, river);
    const renewing = sIn > bottom;
    if (i >= 0) {
      out.days.push(day);
      out.inflow.push(sIn);
      out.bottom.push(bottom);
      out.renewing.push(renewing);
      out.age.push(age);
    }
    if (renewing) {
      bottom += ((sIn - bottom) / renewT) * dt;
      age += (1 - age / renewT) * dt;
    } else {
      bottom -= ((bottom - surfaceSalt(river)) / mixT) * dt;
      age += dt;
    }
  }
  return out;
}

/** The days when the bottom is being renewed, as [start, end] runs. */
export function renewals(run: SillRun): [number, number][] {
  const out: [number, number][] = [];
  run.renewing.forEach((on, i) => {
    if (on && (i === 0 || !run.renewing[i - 1])) out.push([run.days[i], run.days[i]]);
    if (on) out[out.length - 1][1] = run.days[i];
  });
  return out;
}

const W = 400;

const RIVER_STEPS = [0.4, 0.7, 1, 1.6, 2.5];
const riverWords = (v: number) => (v < 0.6 ? 'late-summer low' : v < 0.9 ? 'below average' : v < 1.3 ? 'average' : v < 2 ? 'high' : 'winter flood');

/** The moon's phase on a day, day 0 a full moon. */
const moonOn = (day: number) => {
  const quarters = (day / SPRING_NEAP) * 2;
  if (Math.abs(quarters - Math.round(quarters)) > 0.2) return quarters < 2 ? 'waning moon' : 'waxing moon';
  return ['full moon', 'last quarter moon', 'new moon', 'first quarter moon'][Math.round(quarters) % 4];
};

// What it is for: work out why the weak tides, not the strong ones, renew the
// Sound's deep water. Strong currents stir more light water into the inflow,
// and an inflow lighter than the bottom water cannot sink through it.
export const sillFigure = figure(['neap'], (ctx, t) => {
  let river = 1;
  let day = 0;
  let run = sillMonth(river);
  let flowed = 0;
  let sawRenewal = false;
  const now = () => Math.min(run.days.length - 1, Math.round(day * 8));
  /** How much heavier the inflow is than the bottom water, kg/m³. */
  const heavier = (i: number) => density(run.inflow[i]) - density(run.bottom[i]);
  const art: Stage = stage(ART_W, ART_H, (c) => paintSound(c, art, { day, river, tide: tideStrength(day), reflux: reflux(day), heavier: heavier(now()), run: flowed }), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const over = 'rgba(6, 34, 46, 0.62)';

  /** The month under the seabed: the tide's strength, and the two densities whose order decides everything. */
  const month = (i: number): SVGElement[] => {
    const [x0, x1, top, base] = [46, 388, 374, 432];
    const all = [...run.inflow, ...run.bottom].map(density);
    const [lo, hi] = [Math.min(...all) - 0.05, Math.max(...all) + 0.05];
    const X = (d: number) => x0 + ((x1 - x0) * d) / 30;
    const Yd = (v: number) => base - ((v - lo) / (hi - lo)) * (base - top);
    const Yt = (d: number) => 350 - (tideStrength(d) - 0.3) * 30;
    const path = (arr: readonly number[], y: (v: number, j: number) => number) => arr.map((v, j) => `${j ? 'L' : 'M'}${X(run.days[j]).toFixed(1)},${y(v, j).toFixed(1)}`).join('');
    const tide = path(run.days, (d) => Yt(d));
    const step = hi - lo > 0.75 ? 0.5 : 0.2;
    const ticks: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v < hi; v += step) ticks.push(v);
    return [
      cream(8, 346, 'tide', { color: NIGHT.moon }),
      svg('path', { d: `${tide} L${x1},351 L${x0},351 Z`, fill: NIGHT.moon, opacity: 0.16 }),
      svg('path', { d: tide, fill: 'none', stroke: NIGHT.moon, 'stroke-width': 1.6 }),
      ...[0.6, SPRING_NEAP, 29].map((d) => pale(X(d), 347, 'spring', { edge: '#243c50', anchor: d < 1 ? 'start' : d > 20 ? 'end' : 'middle' })),
      ...[0.5, 1.5].map((k) => pale(X(k * SPRING_NEAP), 340, 'neap', { anchor: 'middle', edge: '#0b2c39' })),
      ...renewals(run).filter(([a]) => a <= day).map(([a, b]) => svg('rect', { x: X(a), y: top - 2, width: Math.max(1.5, X(Math.min(b, day)) - X(a)), height: base - top + 2, fill: NIGHT.salt, opacity: 0.24 })),
      ...ticks.flatMap((v) => [svg('path', { d: `M${x0},${Yd(v)}H${x1}`, stroke: INK.pale, 'stroke-width': 0.7, opacity: 0.3 }), pale(x0 - 4, Yd(v) + 4, v.toFixed(1), { anchor: 'end' })]),
      svg('path', { d: `M${x0},${base}H${x1}`, stroke: INK.pale, 'stroke-width': 1 }),
      ...[0, 5, 10, 15, 20, 25, 30].map((d) => pale(X(d), 447, d === 0 ? 'day 0' : `${d}`, { anchor: 'middle' })),
      svg('path', { d: path(run.bottom.slice(0, i + 1), (v) => Yd(density(v))), fill: 'none', stroke: INK.cream, 'stroke-width': 1.8, 'stroke-dasharray': '5 3' }),
      svg('path', { d: path(run.inflow.slice(0, i + 1), (v) => Yd(density(v))), fill: 'none', stroke: '#4fe0d2', 'stroke-width': 2.4 }),
      svg('path', { d: `M${X(day)},328V${base}`, stroke: INK.cream, 'stroke-width': 1, opacity: 0.8 }),
      svg('circle', { cx: X(day), cy: Yt(day), r: 3.6, fill: NIGHT.moon }),
      svg('circle', { cx: X(day), cy: Yd(density(run.bottom[i])), r: 3, fill: INK.cream }),
      svg('circle', { cx: X(day), cy: Yd(density(run.inflow[i])), r: 3.8, fill: '#4fe0d2' }),
      pale(8, 464, 'kg/m³'),
      svg('path', { d: 'M62,460h16', stroke: '#4fe0d2', 'stroke-width': 2.4 }), pale(83, 464, 'water crossing the sill'),
      svg('path', { d: 'M246,460h16', stroke: INK.cream, 'stroke-width': 1.8, 'stroke-dasharray': '5 3' }), pale(267, 464, 'bottom water'),
    ];
  };

  const paint = () => {
    const i = now();
    const renewing = run.renewing[i];
    const share = Math.round(reflux(day) * 100);
    const s = tideStrength(day);
    const phase = s > 0.8 ? 'spring tides' : s < 0.5 ? 'neap tides' : s > tideStrength(day + 0.2) ? 'tides weakening' : 'tides growing';
    const depth = settles(heavier(i));
    const floats = Y(boundary(river) / 2) + 4;
    redraw(g,
      cream(12, 34, `Day ${Math.floor(day)}`, { as: 'figure', edge: over }),
      cream(13, 53, phase, { color: NIGHT.moon, edge: over }),
      pale(330, 20, moonOn(day), { anchor: 'end', edge: over }),
      cream(8, SEA - 8, 'Strait', { edge: over }),
      cream(168, SEA - 8, 'Admiralty Inlet', { anchor: 'middle', edge: over }),
      cream(286, SEA - 8, 'Main Basin', { anchor: 'middle', edge: over }),
      cream(394, 62, 'rivers', { anchor: 'end', color: NIGHT.water, edge: over }),
      ...current(66, floats - 4, 40, floats - 4), cream(72, floats, 'out on top', { color: NIGHT.flow, edge: over }),
      ...current(70, Y(94) - 4, 96, Y(94) - 4), cream(8, Y(94), 'in below', { color: NIGHT.flow, edge: over }),
      ...[50, 100].map((z) => pale(396, Y(z) + (z < 60 ? 6 : 4), `${z} m`, { anchor: 'end', edge: over })),
      cream(161, Y(106), `${share}%`, { as: 'title', anchor: 'middle' }),
      pale(161, Y(121), 'of outflow', { anchor: 'middle' }),
      pale(161, Y(136), 'carried back in', { anchor: 'middle' }),
      ...(renewing
        ? [cream(290, Y(134), 'heavy enough to sink', { anchor: 'middle', edge: over })]
        : [cream(286, Y(depth) - 32, 'too light to sink further', { anchor: 'middle', edge: over }), cream(293, Y(172), 'bottom water', { anchor: 'middle', edge: over }), pale(293, Y(187), `${Math.round(run.age[i])} days old`, { anchor: 'middle', edge: over })]),
      ...month(i),
    );
    art.paint();
    if (renewing) sawRenewal = true;
    const when = s > 0.8 ? 'Near spring tides' : s < 0.5 ? 'Near neap tides' : 'Between springs and neaps';
    f.readout.textContent = `${when}, stirring at the sill mixes ${share}% of the outflow back in. ` + (renewing
      ? 'The inflow is still denser than the bottom water, so it sinks to the floor and lifts the old water.'
      : 'That makes the inflow lighter than the bottom water, so it spreads out partway down.');
    if (sawRenewal && day >= 15 && t.goal === 'neap') t.done();
  };

  const flow = stir(art.node, ctx, (dt) => { flowed += dt * 34; art.flow(); }, 5);
  const ds = slider('Day', 0, 30, 0.125, day, (v) => `${Math.floor(v)}`, (v) => { day = v; paint(); flow.wake(); }, 'moon');
  const play = player(ds, ctx, { seconds: 22 });
  const rs = slider('River flow', { steps: RIVER_STEPS, value: river, show: riverWords, onInput: (v) => { river = v; run = sillMonth(river); paint(); flow.wake(); }, color: 'water' });
  f.controls.append(play.node, ds.node, rs.node);
  paint();
  return f.node;
});

/** A current's arrow on the dark ground. */
const current = (x1: number, y1: number, x2: number, y2: number): SVGElement[] => {
  const s = Math.sign(x2 - x1) * 6;
  const d = `M${x1},${y1}H${x2}M${x2 - s},${y1 - 4.5}L${x2},${y2}L${x2 - s},${y1 + 4.5}`;
  return ['rgba(6, 34, 46, 0.62)', NIGHT.flow].map((stroke, i) => svg('path', { d, fill: 'none', stroke, 'stroke-width': i ? 2 : 4.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
};

// ---- A salt wedge in a river mouth ------------------------------------------------------------

export const WEDGE = {
  /** Channel width, m. */
  width: 100,
  /** Channel depth, m. */
  depth: 10,
  /** Reduced gravity for river water over sea water, m/s² (2 percent of g). */
  gPrime: 0.2,
  /** Friction between the layers, set so an average flow holds the wedge some kilometres up. */
  friction: 0.06,
  /** How far up the channel the wedge can reach before the bed rises, m. */
  reach: 12000,
};

/** The river's densimetric Froude number: its speed against the speed of a wave on the boundary between the layers. */
export const froude = (q: number) => q / (WEDGE.width * WEDGE.depth) / Math.sqrt(WEDGE.gPrime * WEDGE.depth);

/** How far a salt wedge reaches up a channel against a river of `q` m³/s (Schijf and Schönfeld's arrested wedge, capped at the channel's reach), m. */
export function wedgeLength(q: number): number {
  const F = froude(q);
  if (F >= 1) return 0;
  const L = (WEDGE.depth / (4 * WEDGE.friction)) * (1 / (5 * F * F) - 2 + 3 * F ** (2 / 3) - 1.2 * F ** (4 / 3));
  return Math.max(0, Math.min(WEDGE.reach, L));
}

export const wedgeFigure = figure(['pushed'], (ctx, t) => {
  const units = ctx.save.units;
  const f = frame(W, 212, 2);
  const g = svg('g');
  f.svg.append(g);
  let q = 40;
  let sawFar = false;
  let sawNear = false;
  const x0 = 30;
  const xw = 360;
  const X = (m: number) => x0 + (m / 14000) * xw;
  const top = 50;
  const bed = 150;
  const paint = () => {
    const L = wedgeLength(q);
    const F = froude(q);
    const mouthTop = top + (bed - top) * Math.min(0.85, F ** (2 / 3) + 0.15);
    const iface: P[] = [];
    for (let k = 0; k <= 40; k++) {
      const m = (L * k) / 40;
      const frac = L > 0 ? (1 - m / L) ** 0.45 : 0;
      iface.push([X(m), bed - (bed - mouthTop) * frac]);
    }
    const wedge = `M${X(0)},${bed} ` + iface.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ` L${X(L)},${bed} Z`;
    const aw = 1.5 + Math.log10(q) * 1.5;
    redraw(g,
      svg('rect', { x: 0, y: top, width: x0, height: bed - top + 10, fill: tint(COL.salt, 0.5) }),
      svg('rect', { x: x0, y: top, width: xw, height: bed - top, fill: tint(COL.water, 0.35) }),
      svg('path', { d: wedge, fill: tint(COL.salt, 0.7) }),
      svg('path', { d: `M${x0},${bed} L${X(12000)},${bed} L${X(14000)},${top + 30} L${X(14000)},${bed + 20} L${x0},${bed + 20} Z`, fill: COL.rock }),
      line(0, top, W, top, COL.salt, 1.5),
      small(10, top - 8, 'the Sound', { bold: true, fill: COL.salt }),
      small(X(14000) - 8, top - 8, 'river', { bold: true, fill: COL.water, anchor: 'end' }),
      arrow(X(11000), top + 12, X(11000) - 30 - aw * 8, top + 12, COL.flow, aw),
      small(X(11000) - 34 - aw * 8, top + 16, `${Math.round(q)} m³/s`, { anchor: 'end', fill: COL.flow, bold: true }),
      ...(L > 1500 ? [small((X(0) + X(L)) / 2, bed - 8, 'salt wedge', { anchor: 'middle', bold: true, fill: COL.paper })] : []),
      ...(L > 0 ? [line(X(L), bed + 2, X(L), bed + 22, COL.paper, 2), small(Math.max(X(L), x0 + 20), bed + 34, `toe, ${length(L, units)}`, { anchor: 'middle', bold: true, fill: COL.salt, halo: COL.paper })] : []),
      ...[0, 4000, 8000, 12000].map((m) => small(X(m), 206, m ? length(m, units) : 'mouth', { anchor: 'middle', soft: true })),
    );
    if (L >= 6000) sawFar = true;
    if (L <= 1000) sawNear = true;
    f.readout.textContent = L <= 0
      ? 'The river is strong enough to push the salt water right out of the channel.'
      : `Salt water reaches ${length(L, units)} up the channel along the bottom, under the river water flowing out on top.` + (L >= WEDGE.reach ? ' At low flow it reaches the head of the deep channel.' : '');
    if (sawFar && sawNear && t.goal === 'pushed') t.done();
  };
  const s = slider('River flow', { min: 10, max: 600, scale: 'log', value: q, show: (v) => `${Math.round(v)} m³/s`, onInput: (v) => { q = v; paint(); }, color: 'water' });
  f.controls.append(s.node);
  paint();
  return f.node;
});

// ---- The drain at the locks (still) -------------------------------------------------------------

export const locksStill = () => {
  const s = still(W, 210);
  const lake = 50;
  const sound = 80;
  const bed = 150;
  const pipeY = bed + 26;
  const pipe = `M308,${bed + 14} L308,${pipeY} L80,${pipeY} L80,${bed}`;
  s.svg.append(
    svg('rect', { x: 0, y: sound, width: 150, height: bed - sound, fill: tint(COL.salt, 0.5) }),
    svg('rect', { x: 150, y: 30, width: 70, height: bed - 30 + 10, fill: COL.works, opacity: 0.85 }),
    svg('rect', { x: 162, y: lake, width: 46, height: bed - lake, fill: tint(COL.salt, 0.45) }),
    svg('rect', { x: 220, y: lake, width: 180, height: bed - lake, fill: tint(COL.water, 0.35) }),
    svg('path', { d: `M220,${bed} L220,${bed - 12} C250,${bed - 12} 270,${bed - 5} 300,${bed - 3} L300,${bed} Z`, fill: tint(COL.salt, 0.7) }),
    svg('rect', { x: 0, y: bed, width: W, height: 60, fill: COL.rock }),
    svg('path', { d: pipe, fill: 'none', stroke: COL.works, 'stroke-width': 9, 'stroke-linejoin': 'round' }),
    svg('path', { d: pipe, fill: 'none', stroke: tint(COL.salt, 0.9), 'stroke-width': 4, 'stroke-linejoin': 'round' }),
    svg('rect', { x: 298, y: bed, width: 20, height: 14, fill: tint(COL.salt, 0.8), stroke: COL.works, 'stroke-width': 2 }),
    arrow(140, pipeY, 100, pipeY, COL.paper, 2),
    line(0, sound, 150, sound, COL.salt, 1.5),
    line(220, lake, W, lake, COL.water, 1.5),
    small(10, sound - 8, 'Salmon Bay, the Sound', { bold: true, fill: COL.salt }),
    small(185, 24, 'the large lock', { anchor: 'middle', bold: true, fill: COL.works }),
    small(W - 12, lake - 8, 'ship canal, toward Lake Union', { anchor: 'end', bold: true, fill: COL.water }),
    ...wrapped(232, bed - 52, 'salt water let out with each opening slides along the bottom', 34, { fill: COL.salt }),
    small(324, bed + 12, 'drain', { bold: true, fill: COL.paper }),
    small(200, pipeY + 20, 'salt water returned below the locks', { anchor: 'middle', bold: true, fill: COL.paper }),
  );
  return { node: s.node };
};

// ---- Internal waves and slicks (still) --------------------------------------------------------

export const slicksStill = () => {
  const s = still(W, 190);
  const sea = 40;
  const mid = 110;
  const wave = (x: number) => mid + 22 * Math.sin(((x - 20) / 180) * 2 * Math.PI);
  const pts: P[] = [];
  for (let x = 0; x <= W; x += 4) pts.push([x, wave(x)]);
  const iface = pts.map((p) => p.join(',')).join(' ');
  // Slicks sit where the surface water converges: just ahead of each trough, for a wave travelling right.
  const slickAt = [110, 290];
  const parts: SVGElement[] = [
    svg('rect', { x: 0, y: sea, width: W, height: 150, fill: tint(COL.salt, 0.5) }),
    svg('polygon', { points: `0,${sea} ${iface} ${W},${sea}`, fill: tint(COL.water, 0.4) }),
    svg('polyline', { points: iface, fill: 'none', stroke: COL.salt, 'stroke-width': 2 }),
    line(0, sea, W, sea, COL.salt, 1.5),
  ];
  // Ripples everywhere except over the slicks.
  for (let x = 8; x < W; x += 12) {
    if (slickAt.some((c) => Math.abs(x - c) < 24)) continue;
    parts.push(svg('path', { d: `M${x},${sea} q3,-4 6,0`, fill: 'none', stroke: COL.salt, 'stroke-width': 1.2 }));
  }
  for (const c of slickAt) {
    parts.push(
      svg('rect', { x: c - 24, y: sea - 3, width: 48, height: 4, rx: 2, fill: COL.paper, stroke: COL.soft, 'stroke-width': 0.8 }),
      arrow(c - 52, sea + 9, c - 28, sea + 9, COL.flow, 1.5),
      arrow(c + 52, sea + 9, c + 28, sea + 9, COL.flow, 1.5),
      small(c, sea - 10, 'slick', { anchor: 'middle', bold: true }),
    );
  }
  parts.push(
    small(W - 12, 16, 'ripples elsewhere', { anchor: 'end', soft: true }),
    small(10, 16, 'surface water squeezed together under each slick', { fill: COL.flow }),
    small(10, sea + 26, 'fresher layer', { bold: true, fill: COL.salt }),
    small(10, 176, 'salty layer', { bold: true, fill: COL.paper }),
    small(W - 12, wave(W - 12) + 22, 'internal wave on the boundary', { anchor: 'end', bold: true, fill: COL.paper }),
    arrow(300, 160, 360, 160, COL.ink, 1.5),
    small(296, 164, 'travels', { anchor: 'end', fill: COL.paper }),
  );
  s.svg.append(...parts);
  return { node: s.node };
};

export const figures = {
  'estuary-sill': sillFigure,
  'estuary-wedge': wedgeFigure,
  'estuary-locks': locksStill,
  'estuary-slicks': slicksStill,
};
