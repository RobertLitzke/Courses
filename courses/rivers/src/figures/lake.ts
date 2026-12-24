// Lesson 6, Why the bottom of the lake stays cold: the density of fresh water
// by temperature (a still), Lake Washington's temperatures by depth through a
// year with the wind as a cause, and a seiche: the surface and the thermocline
// tilted by the wind and sloshing after it drops.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { BUOY, floorAt, H as ART_H, paintLake, T, TOP as ART_TOP, Y } from './lake-art';
import { COL, figure, frame, guessFirst, pick, player, slider, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, type Pt } from './look';
import { box, patch, rule, run } from './pieces';

const W = 400;

/**
 * The density of fresh water at `t` °C, in kilograms per cubic metre (grams
 * per litre): the Thiesen, Scheel and Diesselhorst formula, good from 0 to
 * 40 °C. Densest at 3.98 °C.
 */
export function density(t: number): number {
  return 999.972 * (1 - ((t + 288.9414) / (508929.2 * (t + 68.12963))) * (t - 3.9863) ** 2);
}

const F = (c: number) => Math.round((c * 9) / 5 + 32);

// ---- Density by temperature (still) -----------------------------------------------------------------

export const densityStill = () => {
  const s = LOOK.still(W, 292);
  const { ink, soft, deep } = LOOK;
  const a = axes(LOOK, {
    x: 52, y: 32, w: 330, h: 204,
    across: { from: 0, to: 25, marks: [0, 4, 10, 15, 20, 25], name: 'temperature, °C' },
    up: { from: 997, to: 1000.7, marks: [[997, '997'], [998, '998'], [999, '999'], [1000, '1,000']], name: 'grams in a liter' },
  });
  const pts = Array.from({ length: 101 }, (_, i) => [i / 4, density(i / 4)] as const);
  const [co, wa, wt] = [deep(COL.cold), deep(COL.warm), deep(COL.water)];
  /** The weight a liter loses over one degree, drawn as a step. */
  const step = (t: number) => svg('path', { d: `M${a.X(t)},${a.Y(density(t))}H${a.X(t + 1)}V${a.Y(density(t + 1))}`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.5 });
  const loss = (t: number) => (density(t) - density(t + 1)).toFixed(2);
  s.svg.append(
    ...a.ground,
    rule(a.X(3.98), 32, a.X(3.98), 236, INK.ink, 1.2, { 'stroke-dasharray': '4 3', opacity: 0.6 }),
    a.curve(pts, wt),
    step(17), step(9), rule(a.X(10), a.Y(density(9)) - 2, 214, 78, INK.ink, 1), rule(a.X(18), a.Y(density(17)) - 2, 314, 126, INK.ink, 1),
    ink(208, 58, 'one degree here:'), soft(208, 73, `${loss(9)} g lighter`),
    ink(392, 106, 'one degree here:', { anchor: 'end' }), soft(392, 121, `${loss(17)} g lighter`, { anchor: 'end' }),
    a.dot(3.98, density(3.98), COL.ink, 5), ink(a.X(4) + 8, a.Y(1000) - 8, 'densest, 4 °C'),
    a.dot(7, density(7), co, 5.5), ink(a.X(7) + 6, a.Y(density(7)) + 23, 'lake bottom, 7 °C', { color: co, anchor: 'end', edge: LOOK.paper[0] }),
    a.dot(22, density(22), wa, 5.5), ink(a.X(22) - 11, a.Y(density(22)) + 7, 'lake top, 22 °C', { color: wa, anchor: 'end' }),
    soft(a.X(4) + 8, 228, 'ice: 917, far below this scale'),
  );
  return { node: s.node };
};

// ---- Lake Washington through a year -------------------------------------------------------------------

/** The lake's greatest depth, metres. */
export const DEPTH = 65;

/** The surface temperature (°C) in the middle of each month, January first: a rough fit to Lake Washington. */
export const SURFACE = [7.4, 6.9, 7.3, 9.5, 13.5, 17.5, 20.5, 22, 19.5, 15.5, 11.5, 8.8];

/** The surface temperature at month `m` (0 = 1 January, 12 = 31 December), smoothly between the monthly values. */
export function surfaceTemp(m: number): number {
  const x = ((m - 0.5) % 12 + 12) % 12;
  const i = Math.floor(x);
  const k = x - i;
  const a = SURFACE[i];
  const b = SURFACE[(i + 1) % 12];
  return a + (b - a) * (1 - Math.cos(Math.PI * k)) / 2;
}

/**
 * How deep the wind mixes, metres, when the stirred top layer is at `top` °C
 * and the water under it at `bottom` °C, for a wind of `wind` metres a second.
 * The wind's stirring goes with its speed to the 3/2 power, and the work of
 * lifting the cold water with the square root of the density difference, so
 * depth ∝ wind^1.5 / √Δρ; calibrated to about 10 m in August at 5 m/s. Mixed
 * through (the full depth) when the top is as dense as the bottom or denser.
 */
export function mixedDepth(top: number, bottom: number, wind: number): number {
  const d = density(bottom) - density(top);
  if (d <= 0) return DEPTH;
  return Math.max(1.5, Math.min(DEPTH, (1.25 * wind ** 1.5) / Math.sqrt(d)));
}

export interface LakeState {
  month: number;
  top: number;
  bottom: number;
  /** Depth of the stirred layer, metres; DEPTH when the lake is mixed through. */
  mixed: number;
}

/**
 * A year of the lake in steps of `dt` months, starting mixed on 1 January.
 * While mixed, the whole lake follows the surface; once layered, the bottom
 * keeps its temperature, warming only very slowly. A strong wind can hold the
 * layers off until May, with the whole lake colder than the season; its top then
 * catches up over a few weeks, not at once.
 */
export function lakeYear(wind: number, dt = 0.02): LakeState[] {
  const out: LakeState[] = [];
  let bottom = surfaceTemp(0);
  let last = bottom;
  let [behind, since] = [0, 0]; // how far the top lagged the season when the layers set, and when
  for (let i = 0; i * dt <= 12 + 1e-9; i++) {
    const m = i * dt;
    const top = surfaceTemp(m);
    let mixed = mixedDepth(top, bottom, wind);
    const was = out[i - 1];
    if (mixed >= DEPTH && was?.mixed < DEPTH && was.month > 6) {
      // The fall turnover: the stirring reaches the bottom, and the two layers' heat is shared by the depth each filled.
      bottom = Math.min(top, was.bottom + ((was.top - was.bottom) * was.mixed) / DEPTH);
      mixed = DEPTH;
    } else if (mixed >= DEPTH) {
      // Mixed through: cooling sinks to the bottom at once, while warming is
      // shared with the whole depth, so the deep water warms only a seventh as fast.
      bottom = top <= bottom ? top : bottom + Math.max(0, top - last) / 7;
      mixed = top - bottom < 0.05 ? DEPTH : mixedDepth(top, bottom, wind);
    } else bottom += 0.12 * dt;
    last = top;
    if (mixed >= DEPTH) [behind, since] = [Math.max(0, top - bottom), m];
    out.push({ month: m, top: mixed >= DEPTH ? bottom : top - behind * Math.exp((since - m) / 0.35), bottom, mixed });
  }
  return out;
}

/** The temperature at depth `z` metres. */
export function tempAt(s: LakeState, z: number): number {
  if (s.mixed >= DEPTH) return s.top;
  const w = Math.max(1.5, 0.25 * s.mixed);
  const warm = (d: number) => 1 - Math.tanh((d - s.mixed) / w);
  return s.bottom + ((s.top - s.bottom) * (warm(z) - warm(DEPTH))) / (warm(0) - warm(DEPTH));
}

/** The first month of autumn (after August) when the lake is mixed through, or -1. */
export function mixingMonth(year: LakeState[]): number {
  const s = year.find((x) => x.month > 8 && x.mixed >= DEPTH);
  return s ? s.month : -1;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const when = (m: number) => {
  const i = Math.min(11, Math.floor(m));
  const part = m - i;
  return `${part < 0.33 ? 'early' : part < 0.67 ? 'mid' : 'late'} ${MONTHS[i]}`;
};

/** The wind's color, light enough to read on the dark ground. */
const WIND = '#cdebc2';
/** Where the left shore meets the water at a depth. */
const shoreAt = (z: number) => { let x = 16; while (floorAt(x) < z && x < BUOY) x += 1; return x; };

// What it is for: work out when the lake mixes top to bottom. The two lines in
// the lakebed are the top's temperature and the bottom's; the lake turns over
// where they meet, which is in early winter, long after the air has cooled.
export const yearFigure = figure(['mixed'], (ctx, t) => {
  let wind = 5;
  let month = 7.5;
  let turn = 0;
  let year = lakeYear(wind);
  let sawLayers = false;
  const state = () => year[Math.min(year.length - 1, Math.round(month / 0.02))];
  const art: Stage = stage(W, ART_H, (c) => {
    const s = state();
    paintLake(c, art, { month, wind, mixed: s.mixed, temp: (z) => tempAt(s, z), turn });
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale, lit } = LOOK;
  const edge = { edge: 'rgba(6, 34, 46, 0.62)' };
  const [hot, cold] = [lit(COL.warm), NIGHT.water];

  /** The year under the lakebed: the top's temperature against the bottom's, as far as the reader has gone. */
  const record = (): SVGElement[] => {
    const a = axes(LOOK, { dusk: true, x: 40, y: 366, w: 348, h: 54, across: { from: 0, to: 12, marks: MONTHS.map((m, i) => [i + 0.5, m[0]] as const) }, up: { from: 5, to: 23, marks: [[5, '5°'], [20, '20°']] } });
    const seen = year.filter((x, i) => x.month <= month + 1e-6 && i % 5 === 0);
    const [tops, bottoms] = [seen.map((x) => [x.month, tempAt(x, 0)] as const), seen.map((x) => [x.month, tempAt(x, DEPTH)] as const)];
    const s = state();
    return [
      ...a.ground,
      ...(seen.length > 1 ? [a.between(tops, bottoms, hot, 0.26), a.curve(tops, hot), a.curve(bottoms, cold)] : []),
      a.dot(s.month, tempAt(s, DEPTH), cold, 4.6), a.dot(s.month, tempAt(s, 0), hot, 4.6),
      cream(40, 359, 'top', { color: hot }), cream(66, 359, 'and bottom', { color: cold }), pale(141, 359, 'through the year, mixed where they meet'),
    ];
  };

  const paint = () => {
    const s = state();
    const mixed = s.mixed >= DEPTH;
    const [top, bottom] = [tempAt(s, 0), tempAt(s, DEPTH)];
    // The names of the layers, kept apart however thin the top one is.
    const upper = Math.max(ART_TOP + 15, Y(s.mixed / 2) + 4);
    // Under its line, or over it once the stirring nears the bottom and the cold layer is almost gone.
    const middle = s.mixed > 44 ? Y(s.mixed) - 6 : Math.max(upper + 17, Y(s.mixed) + 14);
    const lower = Math.min(Y(60), Math.max(middle + 22, Y(Math.max(s.mixed + 14, 36))));
    const name = when(month);
    redraw(g,
      cream(12, 34, name[0].toUpperCase() + name.slice(1), { as: 'figure', ...edge }),
      cream(13, 53, wind > 0 ? `wind ${wind} m/s` : 'no wind', { color: WIND, ...edge }),
      mixed ? null : cream(13, 69, `top ${(top - bottom).toFixed(1)}° warmer`, edge),
      ...(mixed
        ? [cream(108, Y(30), 'mixed', { anchor: 'middle', ...edge }), cream(108, Y(30) + 16, 'top to bottom', { anchor: 'middle', ...edge })]
        : [
          cream(62, upper, 'epilimnion', edge),
          svg('path', { d: `M${shoreAt(s.mixed) + 2},${Y(s.mixed)} H${BUOY - 6}`, stroke: INK.cream, 'stroke-width': 1.4, opacity: 0.9 }),
          cream(62, middle, 'thermocline', edge),
          s.mixed < 54 ? cream(76, lower, 'hypolimnion', edge) : null,
        ]),
      ...[20, 40, 60].map((z) => cream(BUOY - 7, Y(z) + 4, `${z} m`, { anchor: 'end', ...edge })),
      ...[5, 10, 15, 20].map((v) => pale(T(v), 327, `${v}°`, { anchor: 'middle' })),
      pale(T(20) + 16, 327, 'C'),
      cream(Math.max(T(top), BUOY + 34), ART_TOP - 9, `${top.toFixed(1)}°`, { anchor: 'middle', ...edge }),
      mixed ? null : cream(T(bottom) + 9, Y(62), `${bottom.toFixed(1)}°`, edge),
      ...record(),
    );
    art.paint();
    const bot = bottom;
    if (!mixed && month > 5 && month < 10) sawLayers = true;
    const said = mixed
      ? month > 6
        ? `${when(month)}: top and bottom are both ${bot.toFixed(1)} °C (${F(bot)} °F): the whole lake is one temperature. The wind now stirs all 65 metres, and will until spring.`
        : `${when(month)}: mixed top to bottom at ${s.top.toFixed(1)} °C (${F(s.top)} °F). The top and bottom weigh the same, so the wind stirs the whole lake.`
      : `${when(month)}: ${top.toFixed(1)} °C (${F(top)} °F) at the top, ${bot.toFixed(1)} °C (${F(bot)} °F) at the bottom. The wind mixes the top ${Math.round(s.mixed)} m; below the thermocline the water keeps the temperature it had when the layers set in spring.`;
    f.readout.textContent = said[0].toUpperCase() + said.slice(1);
    if (mixed && month > 9 && sawLayers && t.goal === 'mixed') t.done();
  };
  const waves = stir(art.node, ctx, (dt) => { turn += dt * (0.6 + wind * 0.3); art.flow(); }, 3);
  const ms = slider('Month', 0, 12, 0.02, month, (v) => when(v), (v) => { month = v; paint(); waves.wake(); }, 'sun');
  const play = player(ms, ctx, { seconds: 16 });
  const ws = slider('Wind', 0, 12, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; year = lakeYear(wind); paint(); waves.wake(); }, 'wind');
  f.controls.append(play.node, ms.node, ws.node);
  paint();
  return f.node;
});

// ---- A seiche ---------------------------------------------------------------------------------------

/** The model lake: length, mean depth and top-layer thickness in metres, and its two layers' temperatures. */
export const BASIN = { length: 35000, depth: 33, top: 10, warm: 21, cold: 8 } as const;

const G = 9.81;

/** Reduced gravity across the thermocline, m/s²: g times the layers' difference in density over density. */
export const reducedGravity = () => (G * (density(BASIN.cold) - density(BASIN.warm))) / density(BASIN.cold);

/** Periods in hours of the surface seiche and the internal seiche (the first, one-node mode of each). */
export function seichePeriods(): { surface: number; internal: number } {
  const L = BASIN.length;
  const h1 = BASIN.top;
  const h2 = BASIN.depth - BASIN.top;
  const cs = Math.sqrt(G * BASIN.depth);
  const ci = Math.sqrt((reducedGravity() * h1 * h2) / (h1 + h2));
  return { surface: (2 * L) / cs / 3600, internal: (2 * L) / ci / 3600 };
}

/**
 * After a steady wind of `wind` m/s has blown along the lake long enough,
 * how far the surface stands above its level at the downwind end, and how far
 * the thermocline is pushed down there (and up at the other end), in metres.
 * The wind's drag (air density 1.2, drag coefficient 0.0013) balances the
 * tilt: half the lake's length times the stress over ρ g h for each.
 */
export function windSetup(wind: number): { surface: number; thermocline: number } {
  const ustar2 = (1.2 * 0.0013 * wind * wind) / 1000;
  const L = BASIN.length;
  return { surface: (L * ustar2) / (2 * G * BASIN.depth), thermocline: (L * ustar2) / (2 * reducedGravity() * BASIN.top) };
}

const VIEWS = [
  { name: 'The first 3 hours', hours: 3 },
  { name: 'The first 4 days', hours: 96 },
] as const;

export const seicheFigure = figure(['slosh'], (ctx, t) => {
  const f = LOOK.frame(W, 312, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale } = LOOK;
  let wind = 6;
  let view = 1;
  let hours = 0;
  let sawSwing = false;
  const per = seichePeriods();
  const paint = () => {
    // Until the guess is in, the lake lies flat, so the drawing gives nothing away.
    const set = open() ? windSetup(wind) : { surface: 0, thermocline: 0 };
    const th = Math.min(BASIN.top, set.thermocline);
    const upwell = set.thermocline >= BASIN.top;
    // Each mode is a cosine along the lake, swinging with its period and dying away slowly.
    const surf = set.surface * Math.cos((2 * Math.PI * hours) / per.surface) * Math.exp(-hours / 6);
    const inner = th * Math.cos((2 * Math.PI * hours) / per.internal) * Math.exp(-hours / 80);
    const [x0, x1, top, tall] = [16, 384, 62, 122];
    const Y = (z: number) => top + (z / BASIN.depth) * tall;
    const xs = Array.from({ length: 49 }, (_, i) => x0 + ((x1 - x0) * i) / 48);
    // Shape: up at the downwind (right) end for the surface, down there for the thermocline.
    const shape = (x: number) => -Math.cos((Math.PI * (x - x0)) / (x1 - x0));
    const surfLine = xs.map((x) => [x, top - 200 * surf * shape(x) * (tall / BASIN.depth)] as Pt);
    const thLine = xs.map((x, i) => [x, Math.max(surfLine[i][1], Y(BASIN.top + inner * shape(x)))] as Pt);
    const edge = { edge: 'rgba(6, 34, 46, 0.62)' };
    const floor = Y(BASIN.depth);
    // The record under the lake: the end where the wind piled the water, as far as the reader has gone.
    const span = VIEWS[view].hours;
    const [unit, reach] = view ? [th, 10] : [set.surface * 100, 4];
    const a = axes(LOOK, { dusk: true, x: 40, y: 224, w: 344, h: 54, across: { from: 0, to: span, marks: view ? [[0, 'day 0'], [24, '1'], [48, '2'], [72, '3'], [96, '4']] : [[0, '0 h'], [1, '1'], [2, '2'], [3, '3']] }, up: { from: -reach, to: reach, marks: [[-reach, `−${reach}`], [0, '0'], [reach, `+${reach}`]] } });
    const swing = (h: number) => (view ? -unit * Math.cos((2 * Math.PI * h) / per.internal) * Math.exp(-h / 80) : unit * Math.cos((2 * Math.PI * h) / per.surface) * Math.exp(-h / 6));
    const steps = Math.max(1, Math.round((hours / span) * 120));
    const seen = Array.from({ length: steps + 1 }, (_, i) => { const h = (hours * i) / steps; return [h, swing(h)] as const; });
    const tone = view ? '#ffc08a' : NIGHT.water;
    redraw(g,
      // Warm over cold, each in flat washes.
      patch([...thLine, [x1, floor], [x0, floor]], '#2f78a8'), patch([...thLine.map(([x, y]) => [x, Math.max(y, Y(22))] as Pt), [x1, floor], [x0, floor]], '#255f8c'),
      patch([...surfLine, ...[...thLine].reverse()], '#d9874f'),
      run(thLine, '#ffe3c2', 2.4), run(surfLine, '#f4fbf4', 2),
      rule(x0, top, x1, top, INK.cream, 1, { 'stroke-dasharray': '4 3', opacity: 0.75 }),
      rule(x0, Y(BASIN.top), x1, Y(BASIN.top), INK.cream, 1, { 'stroke-dasharray': '4 3', opacity: 0.75 }),
      box(0, floor, W, 8, '#48605f'), box(0, 40, x0, floor - 32, '#48605f'), box(x1, 40, W - x1, floor - 32, '#48605f'),
      run([[x0, 40], [x0, floor], [x1, floor], [x1, 40]], '#dbe8d6', 1.3),
      ...(hours === 0 && wind > 0 && open() ? [arrow(118, 22, 130 + wind * 6, 22, WIND, 2.8), cream(112, 26, `wind ${wind} m/s`, { anchor: 'end', color: WIND })] : [cream(24, 26, hours === 0 ? 'no wind' : 'wind dropped', { color: WIND })]),
      cream(388, 26, hours < 48 ? `${hours.toFixed(1)} hours after` : `${(hours / 24).toFixed(1)} days after`, { anchor: 'end', as: 'title' }),
      pale(x0 + 6, 48, 'upwind end', edge), pale(x1 - 6, 48, 'downwind end', { anchor: 'end', ...edge }),
      cream(W / 2, Y(4) + 6, `warm, ${BASIN.warm}°`, { anchor: 'middle', ...edge }), cream(W / 2, Y(26), `cold, ${BASIN.cold}°`, { anchor: 'middle', color: NIGHT.water, ...edge }),
      pale(x1 - 8, floor - 7, '35 km long, 33 m deep', { anchor: 'end', ...edge }),
      cream(16, 214, view ? 'Thermocline at the downwind end, meters' : 'Surface at the downwind end, centimeters', { color: tone }),
      ...a.ground, ...(open() ? [a.curve(seen, tone), a.dot(hours, swing(hours), tone, 5)] : []),
      ...(view ? [pale(388, 306, 'down on the chart is deeper', { anchor: 'end' })] : []),
    );
    if (!open()) return;
    const endS = surf * 100;
    const endT = inner;
    if (view === 1 && hours >= per.internal / 2 && wind >= 3) sawSwing = true;
    f.readout.textContent = wind === 0
      ? 'No wind, no tilt: the surface and the thermocline lie flat, and nothing sloshes.'
      : hours === 0
        ? `After a day of wind the surface stands ${set.surface * 100 < 1 ? `${(set.surface * 1000).toFixed(0)} mm` : `${(set.surface * 100).toFixed(1)} cm`} higher at the downwind end, and the thermocline sits ${th.toFixed(1)} m deeper there and higher at the upwind end.${upwell ? ' At the upwind end it reaches the surface: cold water comes up.' : ''}`
        : view === 0
          ? `The surface sloshes once every ${Math.round(per.surface * 60)} minutes (now ${endS >= 0 ? '+' : ''}${endS.toFixed(1)} cm at the downwind end), but the thermocline has barely started to move.`
          : `The thermocline swings once every ${per.internal.toFixed(0)} hours or so (now ${Math.abs(endT).toFixed(1)} m ${endT >= 0 ? 'down' : 'up'} at the downwind end). The surface settled within hours.`;
    if (sawSwing && t.goal === 'slosh') t.done();
  };
  const ws = slider('Wind for a day before', 0, 12, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; hours = 0; hs.set(0); }, 'wind');
  const hs = slider('Time after it drops', 0, 1, 0.002, 0, (v) => `${Math.round(v * 100)}%`, (v) => { hours = v * VIEWS[view].hours; paint(); }, 'soft');
  const play = player(hs, ctx, { seconds: 12 });
  const vp = pick(VIEWS.map((v) => v.name), view, (i) => { view = i; hs.set(0); });
  f.controls.append(vp.node, ws.node, play.node, hs.node);
  const open = guessFirst(t, f, {
    ask: 'A steady wind blows along a layered lake, piling the surface water up at the downwind end. Where does the thermocline sit deeper?',
    options: ['Deeper upwind', 'Deeper downwind', 'It stays flat'],
    answer: 1,
    sliders: [ws, hs],
    buttons: [...vp.buttons, play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'lake-density': densityStill,
  'lake-year': yearFigure,
  'lake-seiche': seicheFigure,
};
