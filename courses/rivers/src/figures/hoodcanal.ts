// Lesson 13, Why Hood Canal runs out of breath: a basin's residence time and
// the oxygen its deep water keeps, and a year along the canal in which dense
// ocean water lifts the old water and a south wind brings it up.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, player, slider, toggles, type FigureFactory } from './kit';
import { hachures, INK, LOOK, type Pt } from './look';
import { box, patch, rule, run } from './pieces';

const W = 400;

// ---- Residence time and oxygen ------------------------------------------------------------------

/** Hood Canal's volume in cubic kilometres, as the lesson's estimate gives it. */
export const VOLUME_KM3 = 20;

/** The oxygen new water brings over the sill, in mg/L (upwelled water is not full). */
export const O_IN = 7;

/** The level below which water is called hypoxic, mg/L. */
export const HYPOXIC = 2;

/** Days a basin of `km3` cubic kilometres keeps its water when `q` cubic metres a second are exchanged. */
export function residenceDays(km3: number, q: number): number {
  return (km3 * 1e9) / q / 86400;
}

/** Oxygen left in water that came in with `oIn` mg/L and loses `use` mg/L a day, after `days`. */
export function oxygenLeft(oIn: number, use: number, days: number): number {
  return Math.max(0, oIn - use * days);
}

// What it is for: work out that the deep water runs short of oxygen when it is
// replaced more slowly than decay uses the oxygen up.
const flushFigure = figure(['hypoxic'], (_ctx, t) => {
  const f = LOOK.frame(W, 238, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const [green, red, blue] = [deep(COL.oxygen), deep(COL.bad), deep(COL.salt)];
  let q = 6000;
  let use = 0.03;
  const ax = axes(LOOK, { x: 36, y: 36, w: 346, h: 152, across: { from: 0, to: 365, marks: [0, 60, 120, 180, 240, 300, [360, '360']], name: 'days since the water crossed the sill' }, up: { from: 0, to: 10, marks: [0, 2, 4, 6, 8, 10] } });
  const paint = () => {
    const tau = residenceDays(VOLUME_KM3, q);
    const left = oxygenLeft(O_IN, use, tau);
    const shown = tau <= 365;
    const end = Math.min(365, tau);
    const line = (from: number, to: number): Pt[] => {
      const empty = O_IN / use;
      return [from, ...(empty > from && empty < to ? [empty] : []), to].map((d) => [d, oxygenLeft(O_IN, use, d)] as Pt);
    };
    const flip = ax.X(end) > 225;
    redraw(g,
      ink(12, 21, 'Oxygen in the deep water, mg/L'),
      ...ax.ground,
      box(ax.X(0), ax.Y(HYPOXIC), 346, ax.Y(0) - ax.Y(HYPOXIC), COL.bad, { opacity: 0.15 }),
      rule(ax.X(0), ax.Y(HYPOXIC), ax.X(365), ax.Y(HYPOXIC), red, 1.2, { 'stroke-dasharray': '5 3' }),
      ink(end > 200 ? ax.X(0) + 6 : ax.X(365) - 5, ax.Y(HYPOXIC) + 14, 'hypoxic, below 2', { anchor: end > 200 ? 'start' : 'end', color: red }),
      ax.between(line(0, end), [[0, 0], [end, 0]], COL.oxygen, 0.16),
      ax.curve(line(0, end), green, 2.8),
      ...(shown ? [ax.curve(line(end, 365), green, 1.4, '3 4')] : []),
      ...(end > 100 ? [soft(ax.X(0) + 14, ax.Y(O_IN) - 3, 'arrives with 7')] : []),
      rule(ax.X(end), ax.Y(0), ax.X(end), ax.Y(10), blue, 1.4, { 'stroke-dasharray': '5 3' }),
      ink(ax.X(end) + (flip ? -7 : 7), ax.Y(10) + 13, shown ? `replaced after ${Math.round(tau)} days` : 'not replaced within a year', { anchor: flip ? 'end' : 'start', color: blue }),
      ax.dot(end, oxygenLeft(O_IN, use, end), left < HYPOXIC ? red : green, 6),
      ink(ax.X(end) + (flip ? -9 : 10), Math.min(ax.Y(oxygenLeft(O_IN, use, end)) - 8, ax.Y(0) - 8), `${oxygenLeft(O_IN, use, end).toFixed(1)} left`, { anchor: flip ? 'end' : 'start', color: left < HYPOXIC ? red : green, edge: LOOK.paper[0] }),
    );
    const months = tau / 30.4;
    const say = tau < 45 ? `${Math.round(tau)} days` : tau < 365 ? `about ${months.toFixed(1)} months` : `about ${(tau / 365).toFixed(1)} years`;
    f.readout.textContent = left < HYPOXIC
      ? `Residence time ${say}. The deep water is down to ${left.toFixed(1)} mg/L before it is replaced: hypoxic. Fish leave or die.`
      : left < 4.5
        ? `Residence time ${say}. The deep water keeps ${left.toFixed(1)} mg/L: low enough to stress fish.`
        : `Residence time ${say}. The deep water is replaced while it still has ${left.toFixed(1)} mg/L of oxygen.`;
    if (left < HYPOXIC) t.done();
  };
  const ex = slider('Exchange', { min: 300, max: 20000, scale: 'log', step: 10, value: q, color: 'salt', show: (v) => `${Math.round(v).toLocaleString('en-US')} m³/s`, onInput: (v) => { q = v; paint(); } });
  const dec = slider('Decay', 0.01, 0.05, 0.005, use, (v) => `${v.toFixed(3)} mg/L a day`, (v) => { use = v; paint(); }, 'leaf');
  f.controls.append(ex.node, dec.node);
  paint();
  return f.node;
});

// ---- A year along the canal -------------------------------------------------------------------

/** The floor along the canal, x from 0 at the mouth to 1 at Lynch Cove: [x, depth in metres]. A simplified profile. */
const BED: readonly [number, number][] = [[0, 80], [0.06, 50], [0.15, 120], [0.3, 175], [0.5, 180], [0.68, 150], [0.8, 120], [0.9, 60], [1, 20]];

/** Where along the section the places sit. */
export const PLACES = { sill: 0.06, hoodsport: 0.72, greatBend: 0.88, lynch: 1 } as const;

/** Depth of the floor at x (0 the mouth, 1 Lynch Cove), metres. */
export function bedDepth(x: number): number {
  for (let i = 1; i < BED.length; i++) {
    const [x0, d0] = BED[i - 1];
    const [x1, d1] = BED[i];
    if (x <= x1) return d0 + ((x - x0) / (x1 - x0)) * (d1 - d0);
  }
  return BED[BED.length - 1][1];
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Thickness of the fresh surface layer in week `w`, metres: thin in winter, thicker in summer. */
export const lidDepth = (w: number) => 5 + 6 * smooth(12, 22, w) * (1 - smooth(42, 50, w));

/** The south wind's strength in week `w` (0 to 1): an event in mid-September. */
export const windAt = (w: number) => smooth(35.5, 36.2, w) * (1 - smooth(37.8, 38.5, w));

/** How far the new dense water has lifted the old at x in week `w`, metres. */
export function liftAt(x: number, w: number): number {
  const most = Math.min(70, 0.5 * bedDepth(x));
  return most * smooth(0, 3, w - 31 - 3 * x);
}

/** Oxygen of the old bottom water that sat at depth z0 at x, by week `w`, mg/L. Decay starts with the spring bloom. */
function oldWater(x: number, z0: number, w: number): number {
  const d = clamp01(z0 / 180);
  const start = 7 - d;
  const rate = 0.004 + 0.034 * Math.sqrt(d) * (0.4 + 0.8 * x);
  return Math.max(0.2, start - rate * Math.max(0, w - 12) * 7);
}

/** New ocean water's oxygen, mg/L: upwelled, so not full. */
export const O_NEW = 5.5;

/**
 * Oxygen at x (0 the mouth, 1 Lynch Cove) and depth z metres in week `w`,
 * mg/L: a model. Decay draws the deep water down through summer; with
 * `inflow`, dense water arrives from week 31 and lifts the old water; with
 * `wind`, a south wind in mid-September pushes the surface layer north and
 * water from below wells up at the south end; autumn storms restore it.
 */
export function oxygenAt(x: number, z: number, w: number, inflow: boolean, wind: boolean): number {
  const bed = bedDepth(x);
  const blow = wind ? windAt(w) : 0;
  const south = clamp01((x - 0.5) / 0.3) * blow;
  const lid = lidDepth(w) * (1 - south) * (1 + 0.6 * blow * clamp01((0.5 - x) / 0.5));
  let o: number;
  if (z < lid) o = 9;
  else {
    const zz = Math.min(bed, z + 35 * south);
    const lift = inflow ? liftAt(x, w) : 0;
    if (zz > bed - lift) o = O_NEW;
    else o = oldWater(x, Math.min(bed, zz + lift), w);
  }
  const rec = smooth(42, 50, w) * (inflow ? 1 : clamp01((60 - z) / 40));
  return o * (1 - rec) + 7.5 * rec;
}

/** The least oxygen at the surface along the south end (Hoodsport to the Great Bend) in week `w`. */
export function southSurface(w: number, inflow: boolean, wind: boolean): number {
  let least = Infinity;
  for (let x = 0.66; x <= 0.86; x += 0.02) least = Math.min(least, oxygenAt(x, 0.5, w, inflow, wind));
  return least;
}

/** The oxygen just under the lid at Hoodsport: where the fish are squeezed. */
export function underLid(w: number, inflow: boolean): number {
  return oxygenAt(PLACES.hoodsport, lidDepth(w) + 3, w, inflow, false);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (w: number) => MONTHS[Math.min(11, Math.floor((w / 52) * 12))];

/** A colour for an oxygen level, from the palette: bad (none) through paper to oxygen (full). */
function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a: string, b: string, k: number) => {
  const p = hex(a);
  const q = hex(b);
  return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * clamp01(k))).join(',')})`;
};
export const oxygenColor = (o: number) => (o < 3 ? mix(COL.bad, '#f3eedc', o / 3) : mix('#f3eedc', COL.oxygen, (o - 3) / 5.5));


// What it is for: work out that new water arriving along the floor lifts the
// old, oxygen-poor water toward the fish, and that a south wind then brings it
// up where they are. Oxygen is laid in flat steps of 1 mg/L; the chart in the
// rock keeps what the fish at the surface have had to breathe.
const yearFigure = figure(['kill'], (ctx, t) => {
  const H = 296;
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const { cream, pale } = LOOK;
  const [X0, X1, Y0, DEPTH, SCALE] = [8, 392, 66, 190, 0.62];
  const [NX, NZ] = [96, 95];
  const xs = (x: number) => X0 + x * (X1 - X0);
  const ys = (z: number) => Y0 + z * SCALE;
  const steps = Array.from({ length: 10 }, (_, o) => svg('path', { fill: oxygenColor(o + 0.5) }));
  const low = svg('path', { fill: 'none', stroke: '#7d1512', 'stroke-width': 1.6 });
  const water = svg('g', { 'shape-rendering': 'crispEdges' }, ...steps, low);
  const bed: Pt[] = [];
  for (let k = 0; k <= 80; k++) bed.push([xs(k / 80), ys(bedDepth(k / 80))]);
  const live = svg('g');
  const bedAt = (x: number) => ys(bedDepth(clamp01((x - X0) / (X1 - X0))));
  const chart = axes(LOOK, { dusk: true, x: 34, y: 230, w: 354, h: 44, across: { from: 0, to: 52, marks: [2, 6.3, 10.7, 15, 19.5, 23.8, 28.2, 32.5, 37, 41.2, 45.5, 50].map((w, i) => [w, 'JFMAMJJASOND'[i]] as const) }, up: { from: 0, to: 10, marks: [[0, '0'], [9, '9']] } });
  f.svg.append(water,
    patch([[0, H], [0, bed[0][1]], ...bed, [W, bed[80][1]], [W, H]], '#33545a'), hachures(bedAt, 4, 396, { color: INK.pale, every: 7, long: 8 }), run([[0, bed[0][1]], ...bed, [W, bed[80][1]]], INK.cream, 1.3),
    ...[50, 100, 150].map((z) => pale(394, ys(z) + (z < 60 ? 15 : 4), `${z} m`, { anchor: 'end' })),
    // The key lies in the rock under the sill and the south end.
    cream(xs(0.02), 210, 'oxygen, mg/L'),
    ...Array.from({ length: 9 }, (_, o) => box(108 + o * 21, 200, 21, 12, oxygenColor(o + 0.5))),
    ...[0, 2, 4, 6, 8].map((o) => svg('path', { d: `M${108 + o * 21},200v15`, stroke: INK.cream, 'stroke-width': 0.8 })),
    ...[0, 2, 4, 6, 8].map((o) => pale(110 + o * 21, 211, `${o}`, { color: o < 2 ? '#ffffff' : INK.ink })),
    pale(304, 210, 'red line: 2'),
    live);
  let week = 0;
  let inflow = true;
  let wind = false;
  const fish = (x: number, y: number, dead: boolean) => svg('path', {
    d: 'M-8,0C-4,-5 4,-4.6 7,-0.6L12,-4.6V4.6L7,0.8C4,4.6 -4,5 -8,0Z',
    transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})${dead ? ' scale(1 -1) rotate(8)' : ''}`,
    fill: dead ? '#ffd9d2' : INK.ink, stroke: dead ? COL.bad : '#ffffff', 'stroke-width': dead ? 1.8 : 1,
  });
  const band = () => {
    const d = Array.from({ length: 10 }, () => '');
    const [cw, ch] = [(X1 - X0) / NX, (DEPTH / NZ) * SCALE];
    let edge = '';
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * cw;
      let from = 0;
      let was = -1;
      for (let j = 0; j <= NZ; j++) {
        const o = j === NZ ? -2 : Math.min(9, Math.floor(oxygenAt((i + 0.5) / NX, ((j + 0.5) * DEPTH) / NZ, week, inflow, wind)));
        if (o === was) continue;
        if (was >= 0) d[was] += `M${x.toFixed(1)},${(Y0 + from * ch).toFixed(1)}h${(cw + 0.3).toFixed(1)}v${((j - from) * ch + 0.3).toFixed(1)}h${(-cw - 0.3).toFixed(1)}z`;
        if (was >= 0 && o >= 0 && was < HYPOXIC !== o < HYPOXIC && ys((j * DEPTH) / NZ) < ys(bedDepth((i + 0.5) / NX))) edge += `M${x.toFixed(1)},${(Y0 + j * ch).toFixed(1)}h${cw.toFixed(1)}`;
        was = o;
        from = j;
      }
    }
    steps.forEach((p, i) => p.setAttribute('d', d[i] || 'M0,0'));
    low.setAttribute('d', edge || 'M0,0');
  };
  const paint = () => {
    band();
    const surf = southSurface(week, inflow, wind);
    const squeezed = inflow && underLid(week, true) < 3;
    const kill = surf < HYPOXIC;
    // Where the fish at Hoodsport can be: the deepest water with 4 mg/L or more, near the top.
    let deep = 0;
    for (let z = 1; z < 40; z += 1) if (oxygenAt(PLACES.hoodsport, z, week, inflow, wind) >= 4) deep = z; else break;
    const fy = kill ? Y0 + 2 : ys(Math.min(32, Math.max(9, deep * 0.7)));
    const coming = inflow && week >= 30.5 && week <= 38;
    const blow = wind ? windAt(week) : 0;
    const past: Pt[] = [];
    for (let w = 0; w <= week; w += 0.5) past.push([w, southSurface(w, inflow, wind)]);
    past.push([week, surf]);
    redraw(live,
      cream(200, 21, `${monthOf(week)}, week ${Math.floor(week) + 1}`, { as: 'title', anchor: 'middle' }),
      pale(8, 21, '◀ north'), pale(392, 21, 'south ▶', { anchor: 'end' }),
      cream(xs(PLACES.sill), Y0 - 10, 'sill', { anchor: 'middle' }), cream(xs(PLACES.hoodsport), Y0 - 10, 'Hoodsport', { anchor: 'middle' }), cream(392, Y0 - 10, 'Lynch Cove', { anchor: 'end' }),
      rule(0, Y0, W, Y0, '#e3f4f2', 1.6),
      ...[[0.665, 0], [0.735, 5], [0.8, -1]].map(([x, dy]) => fish(xs(x), fy + (kill ? 0 : dy), kill)),
      ...(coming ? [
        svg('path', { d: `M${xs(0)},${ys(38)}L${xs(0.055)},${ys(40)}Q${xs(0.13)},${ys(66)} ${xs(0.19)},${ys(118)}`, fill: 'none', stroke: '#083445', 'stroke-width': 3.4 }),
        arrow(xs(0.185), ys(113), xs(0.215), ys(134), '#083445', 3.4),
        cream(xs(0.25), ys(152), 'dense inflow', { color: '#062732' }),
        ...(week > 31.5 ? [0.36, 0.5, 0.64].map((x) => arrow(xs(x), ys(112), xs(x), ys(78), '#083445', 2.2)) : []),
      ] : []),
      ...(blow > 0.05 ? [arrow(xs(0.6), Y0 - 24, xs(0.32), Y0 - 24, '#a5d6a0', 3), cream(xs(0.3), Y0 - 9, 'south wind', { color: '#a5d6a0' })] : []),
      ...chart.ground,
      cream(34, 226, "mg/L at the south end's surface"),
      rule(34, chart.Y(HYPOXIC), 388, chart.Y(HYPOXIC), '#ff9d8c', 1.1, { 'stroke-dasharray': '4 3' }),
      chart.curve(past, '#8fe0a8', 2.2), chart.dot(week, surf, kill ? '#ff9d8c' : '#8fe0a8', 4.2),
    );
    if (!open()) return;
    f.readout.textContent = kill
      ? `The south wind has pushed the surface layer north, and the lifted old water wells up at the south end: ${surf.toFixed(1)} mg/L at the surface. The fish have nowhere to go.`
      : blow > 0.05 && !inflow
        ? 'A south wind pushes the surface layer north and water from below wells up at the south end. Without an inflow it is water from mid-depth that still holds some oxygen, and the fish survive.'
        : squeezed && week < 44
          ? 'The new water has lifted the old water to just under the fresh lid. At the south end the fish are squeezed into the top few metres.'
          : coming
            ? 'Dense ocean water spills over the sill, sinks and runs south along the floor, lifting the old water above it.'
            : week >= 42 && !inflow
              ? 'No new water came this year. Storms refresh the top, but the old water stays on the floor, still losing oxygen.'
              : week >= 42
                ? 'Autumn storms stir the canal, the old water is carried out, and the new water on the floor holds the oxygen it brought.'
                : week >= 13
                  ? 'Spring and summer: plankton bloom, die and sink, and their decay draws the deep water down, worst at the bottom and toward the south.'
                  : 'Winter: the canal holds its oxygen. A thin fresh layer from the rivers lies on top.';
    if (kill && t.goal === 'kill') t.done();
  };
  const tg = toggles(['Dense inflow', 'South wind'], [inflow, wind], (on) => { inflow = on[0]; wind = on[1]; paint(); });
  const wk = slider('Week', 0, 52, 0.25, week, (v) => monthOf(v).slice(0, 3), (v) => { week = v; paint(); }, 'moon');
  const play = player(wk, ctx, { seconds: 16 });
  const row = document.createElement('div');
  row.className = 'fig-row';
  row.append(wk.node, play.node);
  f.controls.append(tg.node, row);
  const open = guessFirst(t, f, {
    ask: 'In late summer, dense new ocean water spills over the sill. That week, does it help or hurt the fish at the south end, near Hoodsport?',
    options: ['Helps: it brings oxygen', 'Hurts: it lifts the old water', 'Neither: it stays at the sill'],
    answer: 1,
    sliders: [wk],
    buttons: tg.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'hoodcanal-flush': flushFigure,
  'hoodcanal-year': yearFigure,
};
