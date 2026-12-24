// Lesson 18, Islands that refilled: arrivals against losses on an island
// (MacArthur and Wilson), with species blinking in and out, and Darlington's
// species-area rule on the islands of the West Indies.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { block, chart, deep, key, path, rule, spot, thread } from './chart';
import { COL, figure, guessFirst, player, slider } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** Kinds of insect on the mainland that could reach an island. */
export const POOL = 50;

/** Chance per year that each absent kind arrives, falling with distance (km). */
export const arrival = (km: number) => 0.6 * Math.exp(-km / 0.4);
/** Chance per year that each present kind dies out, falling with size (relative). */
export const loss = (size: number) => 0.25 / size;

/** The balance MacArthur and Wilson predicted: where arrivals equal losses. */
export const balance = (km: number, size: number) => (POOL * arrival(km)) / (arrival(km) + loss(size));

/** Species on an island, year by year, starting from an island emptied in year 0. Seeded, so the same each time. */
export function refill(km: number, size: number, years = 40): { count: number[]; present: boolean[][] } {
  const rng = makeRng(1966);
  let on = Array.from({ length: POOL }, () => false);
  const count = [0];
  const present = [on.slice()];
  // Four steps a year.
  for (let s = 1; s <= years * 4; s++) {
    on = on.map((v) => (v ? rng() > loss(size) / 4 : rng() < arrival(km) / 4));
    if (s % 4 === 0) {
      count.push(on.filter(Boolean).length);
      present.push(on.slice());
    }
  }
  return { count, present };
}

/**
 * What the reader should be able to work out: a far island is reached less
 * often, so it settles at fewer kinds, and the count holds while the kinds
 * change. Each insect drawn is one kind in a place of its own; the green ones
 * were not there ten years before.
 */
export const islandFigure = figure(['farther'], (ctx, t) => {
  const f = LOOK.frame(W, 268, 3);
  const g = svg('g');
  f.svg.append(g);
  let km = 0.1;
  let size = 1;
  let year = 0;
  const paint = () => {
    const { ink, soft } = LOOK;
    const run = refill(km, size);
    const y = Math.round(year);
    const now = run.present[y];
    const r = 40 + 22 * Math.sqrt(size);
    const before = run.present[Math.max(0, y - 10)];
    const newcomers = y >= 20 ? now.filter((v, i) => v && !before[i]).length : 0;
    const shore = 236;
    const ry = r * 0.62;
    const cx = 92;
    const cy = shore - 12 - ry - km * (shore - 12 - 2 * ry - 26);
    const low = cy + ry;
    const a = chart({ x: 220, y: 46, w: 166, h: 158, across: { from: 0, to: 40, marks: [0, 20, 40], name: 'years' }, up: { from: 0, to: POOL, marks: [0, 25, 50] } });
    const eq = balance(km, size);
    redraw(g,
      block(0, 0, 188, shore, COL.water, { opacity: 0.3 }),
      path(`M0,${shore} q24,-7 48,-2 t48,0 t48,-2 t44,3 V268 H0 Z`, '#a9bf84'),
      ink(cx, 258, 'mainland, 50 kinds', { anchor: 'middle' }),
      path(`M${cx - r},${cy} C${cx - r},${cy - ry * 1.15} ${cx - r * 0.3},${cy - ry * 1.08} ${cx + r * 0.1},${cy - ry} C${cx + r * 0.75},${cy - ry * 0.95} ${cx + r},${cy - ry * 0.4} ${cx + r},${cy + ry * 0.1} C${cx + r},${cy + ry * 1.1} ${cx - r},${cy + ry * 1.15} ${cx - r},${cy} Z`, '#dfe8c2', { stroke: '#8da566', 'stroke-width': 1.6 }),
      // A place for each kind, the same all the time, spread like seeds in a sunflower.
      ...now.flatMap((on, i) => {
        if (!on) return [];
        const k = (i * 7) % POOL;
        const [d, w] = [Math.sqrt((k + 0.5) / POOL) * 0.86, k * 2.39996];
        return [shape('ant', cx + Math.cos(w) * d * r, cy + Math.sin(w) * d * ry, 9 + r * 0.045, y >= 10 && !before[i] ? COL.births : COL.prey, { turn: (i * 47) % 360 })];
      }),
      rule(cx, low + 2, cx, shore - 5, LOOK.color.ink, 1.2, '3 3'),
      soft(cx + 8, Math.min(shore - 8, (low + shore) / 2 + 4), km < 1 ? `${Math.round(km * 1000)} m` : '1 km', { color: LOOK.color.ink }),
      ink(196, 20, `${run.count[y]} kinds on the island`),
      soft(196, 36, `year ${y}`),
      ...a.ground,
      ...a.ridge(run.count.slice(0, y + 1).map((c, i) => [i, c] as const), COL.prey),
      ...(open() ? [a.level(eq, COL.model, '5 4'), soft(385, a.Y(eq) - 6, 'arrivals = losses', { anchor: 'end', color: deep(COL.model), edge: LOOK.paper[0] })] : []),
      a.dot(y, run.count[y], COL.prey),
      ...(y >= 10 ? key(196, 258, [{ text: 'new in the last ten years', color: COL.births, as: 'dot' }]) : []),
    );
    if (!open()) return;
    f.readout.textContent = y < 2
      ? 'An island just emptied of every insect. Press Play.'
      : `Year ${y}: ${run.count[y]} kinds, near the ${Math.round(eq)} where arrivals balance losses.${y >= 20 ? ` ${newcomers} of them were not here ten years ago: the count holds while the list changes.` : ''}`;
    if (km >= 0.4 && y >= 30) t.done();
  };
  const ys = slider('Year', 0, 40, 1, 0, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 10 });
  const dist = slider('Distance from the mainland', 0.02, 1, 0.02, km, (v) => (v < 1 ? `${Math.round(v * 1000)} m` : '1 km'), (v) => { km = v; paint(); }, 'water');
  const big = slider('Island size', 0.5, 4, 0.1, size, (v) => `${v.toFixed(1)}×`, (v) => { size = v; paint(); }, 'plant');
  f.controls.append(play.node, ys.node, dist.node, big.node);
  const open = guessFirst(t, f, {
    ask: 'Move an island of the same size farther from the mainland. Once it settles, how many kinds will it hold?',
    options: ['Fewer: fewer arrive', 'The same: it is the same size', 'More: fewer competitors arrive'],
    answer: 0,
    sliders: [ys, dist, big],
    buttons: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Species and area ------------------------------------------------------------------------

/** Kinds of amphibians and reptiles on islands of the West Indies against area (km²), Darlington's counts as MacArthur and Wilson reprinted them (1967). */
export const DARLINGTON: readonly { name: string; area: number; kinds: number }[] = [
  { name: 'Redonda', area: 1.6, kinds: 3 },
  { name: 'Saba', area: 13, kinds: 5 },
  { name: 'Montserrat', area: 102, kinds: 9 },
  { name: 'Puerto Rico', area: 8900, kinds: 40 },
  { name: 'Jamaica', area: 11000, kinds: 39 },
  { name: 'Hispaniola', area: 76000, kinds: 84 },
  { name: 'Cuba', area: 110000, kinds: 76 },
];

/** The species-area rule, S = c·A^z, with c chosen so the line passes through the middle of the points. */
export function fitLine(z: number): (area: number) => number {
  const lx = DARLINGTON.map((d) => Math.log10(d.area));
  const ly = DARLINGTON.map((d) => Math.log10(d.kinds));
  const mx = lx.reduce((a, b) => a + b, 0) / lx.length;
  const my = ly.reduce((a, b) => a + b, 0) / ly.length;
  return (area) => 10 ** (my + z * (Math.log10(area) - mx));
}

/** How far the line misses the points, on the ratio scale. */
export const misfit = (z: number) => {
  const s = fitLine(z);
  return Math.sqrt(DARLINGTON.reduce((n, d) => n + Math.log10(s(d.area) / d.kinds) ** 2, 0) / DARLINGTON.length);
};

/** Where each island's name goes, from its dot: across, down, and which end is at the dot. */
const NAME_AT: Record<string, readonly [number, number, 'start' | 'end']> = {
  'Puerto Rico': [-9, -5, 'end'], Hispaniola: [-9, -5, 'end'],
};

/**
 * What the reader should be able to work out: ten times the area always buys
 * about the same multiple of kinds, about double, and that multiple is what the
 * steepness z means. The step under the line shows it for one tenfold.
 */
export const areaFigure = figure(['fit'], (_ctx, t) => {
  const f = LOOK.frame(W, 268, 3);
  const g = svg('g');
  f.svg.append(g);
  let z = 0.1;
  const paint = () => {
    const { ink, soft } = LOOK;
    const a = chart({
      x: 38, y: 30, w: 346, h: 184,
      across: { from: 1, to: 1e6, log: true, marks: [[1, '1'], [10, '10'], [100, '100'], [1000, '1,000'], [1e4, '10,000'], [1e5, '100,000']], name: 'island area, km²' },
      up: { from: 1, to: 200, log: true, marks: [1, 10, 100], name: 'Kinds of amphibians and reptiles' },
    });
    const s = fitLine(z);
    const times = 10 ** z;
    const [lo, hi] = [s(100), s(1000)];
    redraw(g,
      ...a.ground,
      a.curve(Array.from({ length: 121 }, (_, i) => 10 ** (i / 20)).map((v) => [v, s(v)] as const).filter((p) => p[1] >= 1 && p[1] <= 200), COL.model),
      thread([[a.X(100), a.Y(lo)], [a.X(100), a.Y(hi)], [a.X(1000), a.Y(hi)]], LOOK.color.ink, 1.3),
      soft(a.X(316), a.Y(hi) - 7, '10 × the area', { anchor: 'middle' }),
      ink(a.X(100) - 7, (a.Y(lo) + a.Y(hi)) / 2 + 2, `${times.toFixed(1)} × the kinds`, { anchor: 'end', color: deep(COL.model) }),
      ...DARLINGTON.flatMap((d) => {
        const [dx, dy, anchor] = NAME_AT[d.name] ?? [8, 14, 'start'];
        return [spot(a.X(d.area), a.Y(d.kinds), 4.6, COL.data, { stroke: LOOK.paper[0], 'stroke-width': 1.4 }), soft(a.X(d.area) + dx, a.Y(d.kinds) + dy, d.name, { anchor, edge: LOOK.paper[0] })];
      }),
    );
    const good = misfit(z) < 0.12;
    f.readout.textContent = `With z = ${z.toFixed(2)}, every tenfold increase in area multiplies the kinds by ${times.toFixed(2)}. ${good ? 'The line runs through the islands: about double the kinds for ten times the area.' : misfit(z) < 0.2 ? 'Close. Fit the line to the dots.' : 'The line misses the dots. Tilt it.'}`;
    if (good) t.done();
  };
  const s = slider('Steepness z', 0, 0.6, 0.01, z, (v) => v.toFixed(2), (v) => { z = v; paint(); }, 'model');
  f.controls.append(s.node);
  paint();
  return f.node;
});
