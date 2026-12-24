// Lesson 10, The way home: Egyptian fruit bats tracked by GPS after being
// carried to places they had never seen, big brown bats whose compass is set
// by the sunset, and wind turbines that start later on calm nights.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { COL, figure, guessFirst, named, pick, player, slider, type FigureFactory } from './kit';
import { LOOK } from './look';
import { sunsetFigure } from './compass';
import { batAbove, chart, key } from './parts';

const W = 400;

// ---- Fruit bats over Israel -----------------------------------------------------------------------

/** Kilometres east and north of the colony's cave (Sgafim cave, about 31.67° N, 34.90° E). */
type Km = readonly [number, number];

/** A degree of latitude and of longitude here, in kilometres. */
const KM_LAT = 111;
const KM_LON = 111.32 * Math.cos((31.4 * Math.PI) / 180);
/** A place given in degrees, in kilometres from the cave. */
export const fromCave = (lat: number, lon: number): Km => [(lon - 34.9) * KM_LON, (lat - 31.667) * KM_LAT];

export const PLACES = {
  cave: fromCave(31.667, 34.9),
  tree: fromCave(31.56, 34.82),
  negev: fromCave(31.27, 34.93),
  crater: fromCave(30.93, 35.02),
  rim: fromCave(30.97, 34.99),
  jerusalem: fromCave(31.78, 35.22),
  beersheba: fromCave(31.25, 34.79),
} as const;

export const dist = (a: Km, b: Km) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** How straight a track is: the distance from start to end over the length flown (1 is a straight line). */
export function straightness(track: readonly Km[]): number {
  let flown = 0;
  for (let i = 1; i < track.length; i++) flown += dist(track[i - 1], track[i]);
  return flown ? dist(track[0], track[track.length - 1]) / flown : 1;
}

/** A line from a to b in `n` steps, wavering sideways by up to `wobble` km. */
function leg(a: Km, b: Km, n: number, wobble: number, phase = 0): Km[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n;
    const side = wobble * Math.sin(k * Math.PI) * Math.sin(phase + k * 17);
    return [a[0] + dx * k - (dy / len) * side, a[1] + dy * k + (dx / len) * side] as Km;
  });
}

/** Loops inside the crater, about 34 km of them, before the bat climbs out to the north. */
function craterLoops(): Km[] {
  const [cx, cy] = PLACES.crater;
  const out: Km[] = [];
  for (let k = 0; k <= 70; k++) {
    const a = k * 0.5;
    const r = 0.35 + 0.65 * Math.abs(Math.sin(k * 0.23));
    // An ellipse 9 km by 4, its long axis running north-east.
    const u = 4.5 * r * Math.cos(a);
    const v = 2 * r * Math.sin(a);
    out.push([cx + u * 0.6 - v * 0.8, cy + u * 0.8 + v * 0.6]);
  }
  return out;
}

/** The four flights, drawn from the published distances and straightness (Tsoar et al. 2011); each a schematic track. */
export const FLIGHTS: readonly { name: string; track: Km[]; text: string }[] = [
  {
    name: 'A night out',
    track: [...leg(PLACES.cave, PLACES.tree, 20, 0.5), ...leg(PLACES.tree, [PLACES.tree[0] + 0.6, PLACES.tree[1] - 0.4], 4, 0.3), ...leg([PLACES.tree[0] + 0.6, PLACES.tree[1] - 0.4], PLACES.cave, 20, 0.6, 2)],
    text: 'An ordinary night: out of the cave at dusk, about 15 km in a nearly straight line to one particular tree, and straight back before dawn. Night after night most bats went back to the same tree.',
  },
  {
    name: '44 km south',
    track: [...leg(PLACES.negev, [PLACES.negev[0] + 1.5, PLACES.negev[1] + 2], 6, 0.8), ...leg([PLACES.negev[0] + 1.5, PLACES.negev[1] + 2], PLACES.cave, 30, 2.2, 1)],
    text: 'Carried in a closed box 44 km south into the desert and let go at night: the bats flew fast and fairly straight, home to the cave, or to their usual tree if they had not been fed.',
  },
  {
    name: 'Crater floor',
    track: [...craterLoops(), ...leg(craterLoops().at(-1)!, PLACES.cave, 40, 2.5, 3)],
    text: 'Let go on the floor of a deep crater, walled in by cliffs, 84 km from home. They flew in loops for a long time, one for 34 km, before climbing out. Every one left heading north, toward home.',
  },
  {
    name: 'Crater rim',
    track: leg(PLACES.rim, PLACES.cave, 40, 3.5, 5),
    text: 'Let go on the rim of the same crater, 79 km away and only a few kilometers from the floor site, where distant hills and lights are in view: they turned north at once and flew almost straight.',
  },
];

// What the reader should be able to work out: a bat let go in a place it has
// never been still heads for home, so it carries a map; and it loses its way
// only down in a crater, where the hills and lights it steers by are hidden.
export const gpsFigure = figure(['all'], (ctx, t) => {
  const H = 330;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  // 2.9 units a kilometer; the cave at (178, 56).
  const S = 2.9;
  const X = (k: Km | readonly number[]) => 178 + k[0] * S;
  const Y = (k: Km | readonly number[]) => 58 - k[1] * S;
  const at = (k: Km): P => [X(k), Y(k)];
  let which = 2;
  let progress = 0;
  const seen = FLIGHTS.map(() => false);
  const sea: Km[] = [[-70, 30], [-17, 30], [-17.1, 20.3], [-23.8, 14.8], [-32.3, 0.3], [-42.8, -16.3], [-50.4, -29.6], [-60, -45], [-70, -45]];
  const dead: Km[] = [[58.9, 10.3], [54.2, -7.4], [49.4, -29.6], [47.5, -51.8], [49.4, -68.5], [55.1, -74], [61, -72], [63, -30], [65, 5], [62, 12]];
  const crater = craterOutline();
  const EDGE = LOOK.paper[0];
  const water = LOOK.deep(COL.water);
  const paint = () => {
    const fl = FLIGHTS[which];
    // The part of the track flown so far.
    const n = Math.max(2, Math.round(fl.track.length * progress));
    const shown = fl.track.slice(0, n).map(at);
    const [e1, e0] = [shown[shown.length - 1], shown[Math.max(0, shown.length - 3)]];
    const played = seen.filter(Boolean).length + (progress >= 1 && !seen[which] ? 1 : 0);
    const [cx, cy] = at(PLACES.cave);
    const [rx, ry] = at(PLACES.crater);
    const town = (p: Km, name: string, left: boolean) => [
      svg('circle', { cx: X(p), cy: Y(p), r: 3, fill: LOOK.color.soft }),
      LOOK.soft(X(p) + (left ? -8 : 8), Y(p) + 4, name, { anchor: left ? 'end' : 'start', edge: EDGE }),
    ];
    redraw(g,
      svg('path', { d: pathOf(sea.map(at), true), fill: COL.water, opacity: 0.26 }),
      svg('path', { d: pathOf(dead.map(at), true), fill: COL.water, opacity: 0.36 }),
      // The crater, its cliffs marked inward.
      svg('path', { d: pathOf(crater.map(at), true), fill: COL.rock, 'fill-opacity': 0.4, stroke: '#6d6455', 'stroke-width': 1.6 }),
      svg('path', { d: crater.map((k) => { const [x, y] = at(k); const l = Math.hypot(rx - x, ry - y) || 1; return `M${x.toFixed(1)},${y.toFixed(1)} l${(((rx - x) / l) * 3.5).toFixed(1)},${(((ry - y) / l) * 3.5).toFixed(1)}`; }).join(''), stroke: '#6d6455', 'stroke-width': 1.1 }),
      LOOK.soft(12, 150, 'Mediterranean', { color: water }),
      LOOK.soft(X([56, 0]) + 2, Y([56, -34]), 'Dead Sea', { color: water, anchor: 'middle', edge: EDGE }),
      ...town(PLACES.jerusalem, 'Jerusalem', false), ...town(PLACES.beersheba, 'Beersheba', true),
      LOOK.ink(rx + 20, ry + 14, 'the crater', { edge: EDGE }),
      svg('circle', { cx: X(PLACES.tree), cy: Y(PLACES.tree), r: 6, fill: COL.plant, stroke: '#ffffff', 'stroke-width': 1.4 }),
      svg('path', { d: pathOf(shown), fill: 'none', stroke: EDGE, 'stroke-width': 5, opacity: 0.7, 'stroke-linejoin': 'round' }),
      svg('path', { d: pathOf(shown), fill: 'none', stroke: COL.bat, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
      svg('circle', { cx: X(fl.track[0]), cy: Y(fl.track[0]), r: 5, fill: '#ffffff', stroke: COL.bat, 'stroke-width': 2.2 }),
      svg('path', { d: `M${cx - 9},${cy + 6} Q${cx - 8},${cy - 9} ${cx},${cy - 9} Q${cx + 8},${cy - 9} ${cx + 9},${cy + 6} Z`, fill: LOOK.color.ink, stroke: EDGE, 'stroke-width': 1.4 }),
      LOOK.ink(cx + 20, cy - 3, 'cave', { edge: EDGE }),
      open() ? batAbove(e1[0], e1[1], 0.66, progress > 0 ? Math.atan2(e1[1] - e0[1], e1[0] - e0[0]) : -Math.PI / 2, false) : svg('g'),
      svg('path', { d: `M378,46 V24 m-4.5,6 l4.5,-7 l4.5,7`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.8 }), LOOK.ink(378, 18, 'N', { anchor: 'middle' }),
      svg('path', { d: `M${388 - 20 * S},308 v-5 v2.5 h${20 * S} v-2.5 v5`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.6 }), LOOK.soft(388 - 10 * S, 299, '20 km', { anchor: 'middle', edge: EDGE }),
      ...key(12, 321, [{ text: 'fruit tree', color: COL.plant, as: 'dot' }, { text: 'GPS track, schematic', color: COL.bat }]),
      ...(open() && which === 2 ? closer(shown, crater.map(at), at(PLACES.crater)) : []),
      open() ? LOOK.ink(12, 24, `${played} of 4 played to the end`, { edge: EDGE }) : svg('g'),
    );
    if (!open()) return;
    f.readout.textContent = progress === 0 ? `${fl.name}: press Play.` : fl.text;
    if (progress >= 1) seen[which] = true;
    if (seen.every(Boolean)) t.done();
  };
  const flights = named(pick(FLIGHTS.map((x) => x.name), which, (i) => { which = i; prog.set(0); }), 'Flight:');
  const prog = slider('Progress', 0, 100, 1, 0, (v) => `${v}%`, (v) => { progress = v / 100; paint(); }, 'bat');
  const play = player(prog, ctx, { seconds: 6 });
  f.controls.append(flights.node, play.node, prog.node);
  const open = guessFirst(t, f, {
    ask: 'Bats are carried in a closed box to the floor of a deep crater 84 km from home, a place they have never been, and let go at night. What do they do?',
    options: ['Fly straight home', 'Fly in loops, then head home', 'Never find their way back'],
    answer: 1,
    sliders: [prog],
    buttons: flights.buttons,
    hidden: [flights.node, play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** The crater and the track in it, four times closer, in a round glass at the lower left. */
function closer(track: readonly P[], rim: readonly P[], [cx, cy]: P): SVGElement[] {
  const [gx, gy, r, k] = [62, 248, 48, 3.6];
  const near = (p: P): P => [gx + (p[0] - cx) * k, gy + (p[1] - cy) * k];
  return [
    svg('path', { d: `M${gx + r},${gy + 6} L${cx - 14},${cy + 2}`, stroke: LOOK.color.ink, 'stroke-width': 1.3, opacity: 0.6 }),
    svg('defs', {}, svg('clipPath', { id: 'crater-glass' }, svg('circle', { cx: gx, cy: gy, r }))),
    svg('circle', { cx: gx, cy: gy, r, fill: LOOK.paper[0] }),
    svg('g', { 'clip-path': 'url(#crater-glass)' },
      svg('path', { d: pathOf(rim.map(near), true), fill: COL.rock, 'fill-opacity': 0.4, stroke: '#6d6455', 'stroke-width': 2.4 }),
      svg('path', { d: pathOf(track.map(near)), fill: 'none', stroke: COL.bat, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
      svg('circle', { cx: near(track[0])[0], cy: near(track[0])[1], r: 4.5, fill: '#ffffff', stroke: COL.bat, 'stroke-width': 2 })),
    svg('circle', { cx: gx, cy: gy, r, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.6 }),
    LOOK.soft(gx + r + 4, gy - 22, 'closer', { edge: LOOK.paper[0] }),
  ];
}

/** The crater's outline: an oval about 10 km by 5, its long axis north-east. */
function craterOutline(): Km[] {
  const [cx, cy] = PLACES.crater;
  return Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * 2 * Math.PI;
    const u = 5.5 * Math.cos(a);
    const v = 2.6 * Math.sin(a);
    return [cx + u * 0.6 - v * 0.8, cy + u * 0.8 + v * 0.6] as Km;
  });
}

// ---- Turbines that wait for the wind --------------------------------------------------------------

/** Share of night hours with hub-height wind of `v` m/s: a Weibull spread, shape 2, scale 7 m/s. */
export const windShare = (v: number): number => (v <= 0 ? 0 : (2 / 7) * (v / 7) * Math.exp(-((v / 7) ** 2)));

/** A turbine's output as a share of its rated power, cutting in at 3.5 m/s and full at 12. */
export const power = (v: number, cutIn = 3.5): number => (v < cutIn || v > 25 ? 0 : v >= 12 ? 1 : (v ** 3 - 3.5 ** 3) / (12 ** 3 - 3.5 ** 3));

/** Bats flying at rotor height in wind `v`, relative: most on calm nights, few above 6 or 7 m/s. */
export const batsAloft = (v: number): number => Math.exp(-v / 1.6);

/** The nights when turbines are slowed: late summer and autumn, when tree bats migrate (11 weeks, nights only). */
export const SEASON = (11 * 7 * 11) / 8760;

const integrate = (fn: (v: number) => number, a: number, b: number, n = 400) => {
  let s = 0;
  const h = (b - a) / n;
  for (let i = 0; i < n; i++) s += fn(a + (i + 0.5) * h) * h;
  return s;
};

/**
 * Raising the cut-in speed from 3.5 m/s to `cutIn` on migration-season
 * nights: the share of bat kills prevented (kills need the blades turning
 * with bats about) and the share of the whole year's power given up. An
 * illustrative model scaled to Arnett et al. (2011): kills down by half or
 * more, about 1% of the year's power or less.
 */
export function curtail(cutIn: number): { saved: number; lost: number } {
  const kills = (c: number) => integrate((v) => windShare(v) * batsAloft(v), c, 25);
  const saved = 1 - kills(cutIn) / kills(3.5);
  const year = integrate((v) => windShare(v) * power(v), 0, 25);
  const lost = (SEASON * integrate((v) => windShare(v) * power(v), 3.5, Math.max(3.5, cutIn))) / year;
  return { saved, lost };
}

// What the reader should be able to work out: bats fly on calm nights and
// electricity is made on windy ones, so holding the blades still in light
// wind saves most of the bats for very little power.
export const turbineFigure = figure(['half'], (_ctx, t) => {
  const f = LOOK.frame(W, 296, 5);
  const g = svg('g');
  f.svg.append(g);
  let cutIn = 3.5;
  const ax = chart({
    x: 14, y: 66, w: 374, h: 158,
    across: { from: 0, to: 16, marks: [0, 2, 4, 6, 8, 10, 12, 14, 16], name: 'wind speed at the rotor, m/s' },
    up: { from: 0, to: 1, marks: [] },
  });
  const vs = Array.from({ length: 161 }, (_, i) => i / 10);
  const windMax = windShare(7 / Math.SQRT2);
  const raw = vs.map((v) => windShare(v) * batsAloft(v));
  const peakBat = Math.max(...raw);
  const bats = vs.map((v, i) => [v, (raw[i] / peakBat) * 0.85] as const);
  const paint = () => {
    const c = curtail(cutIn);
    const out = vs.map((v) => [v, power(v, cutIn) * 0.95] as const);
    const flat = (pts: readonly (readonly [number, number])[]) => [[pts[0][0], 0], [pts[pts.length - 1][0], 0]] as const;
    const turning = out.filter(([v]) => v >= cutIn - 0.01);
    const risk = bats.filter(([v]) => v >= cutIn - 0.01);
    const x = ax.X(cutIn);
    const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
    redraw(g,
      svg('rect', { x: 14, y: 66, width: x - 14, height: 158, fill: COL.cold, opacity: 0.2 }),
      ...ax.ground,
      // Bats in the wind while the blades turn: the ones at risk.
      ax.between(risk, flat(risk), COL.bad, 0.45),
      ax.between(turning, flat(turning), COL.fat, 0.2),
      ax.curve(vs.map((v) => [v, (windShare(v) / windMax) * 0.9] as const), LOOK.deep(COL.water), 2, '6 4'),
      ax.curve(out, LOOK.deep(COL.fat), 2.6),
      ax.curve(bats, COL.bat, 3),
      svg('path', { d: `M${x},${66} V${224}`, stroke: LOOK.color.ink, 'stroke-width': 2.4 }),
      LOOK.ink(x < 120 ? x + 6 : x, 60, `blades start at ${cutIn.toFixed(1)} m/s`, { anchor: x < 120 ? 'start' : 'middle' }),
      LOOK.ink(x - 7, 82, cutIn < 4.4 ? 'still' : 'blades still', { anchor: 'end', color: LOOK.deep(COL.cold), edge: LOOK.paper[0] }),
      ...(open() ? [
        LOOK.ink(12, 24, `${Math.round(c.saved * 100)}% of bats saved`, { as: 'title', color: LOOK.deep(c.saved >= 0.5 ? COL.good : COL.bat) }),
        LOOK.ink(388, 24, `${c.lost < 0.0005 ? '0%' : pct(c.lost, c.lost < 0.01 ? 1 : 0)} of the year’s power lost`, { as: 'title', anchor: 'end' }),
      ] : []),
      ...key(14, 272, [{ text: 'bats at rotor height', color: COL.bat }, { text: 'turbine output', color: LOOK.deep(COL.fat) }]),
      ...key(14, 289, [{ text: 'hours of wind', color: LOOK.deep(COL.water), as: 'dash' }, { text: 'bats flying while the blades turn', color: '#d58087', as: 'box' }]),
    );
    if (!open()) return;
    f.readout.textContent = cutIn <= 3.6
      ? 'Normal running: the blades turn from 3.5 m/s, just when most bats are flying. Raise the speed at which they start, on late-summer and autumn nights only.'
      : `Starting at ${cutIn.toFixed(1)} m/s on migration-season nights: about ${pct(c.saved)} fewer bats killed, for ${pct(c.lost, c.lost < 0.01 ? 1 : 0)} of the year's power. The calm hours given up make little electricity, since output grows with the cube of wind speed.`;
    if (c.saved >= 0.5 && c.lost <= 0.011) t.done();
  };
  const s = slider('Speed the blades start at', 3.5, 8, 0.5, cutIn, (v) => `${v.toFixed(1)} m/s`, (v) => { cutIn = v; paint(); }, 'cost');
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'A wind farm raises the speed at which its blades start turning, from 3.5 to 6.5 m/s, but only on late-summer and autumn nights. How much of the year’s electricity does it give up?',
    options: ['About 1%', 'About 10%', 'About a quarter'],
    answer: 0,
    sliders: [s],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export { homeHeading } from './compass';

export const FIGS: Record<string, FigureFactory> = {
  'fruitbat-gps': gpsFigure,
  'sunset-compass': sunsetFigure,
  'turbine-cutin': turbineFigure,
};
