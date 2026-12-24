// C1, The falls that went under: the Columbia from Canada to the sea turned
// into a stair of reservoirs (the dams filled one by one, and the one stretch of river left between them); Celilo
// Falls at low water, in the June flood and under the lake (a still); and what
// storage does to the year's hydrograph at The Dalles (live, guess first).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { fallsStill } from './celilo-falls';
import { COL, big, figure, guessFirst, player, slider, type FigureFactory } from './kit';
import { INK, LOOK, tints, type Pt } from './look';
import { box, key, rule } from './pieces';

const W = 400;

// ---- The stair of reservoirs -------------------------------------------------------------------------

/** A dam on the main stem of the Columbia in the United States. */
export interface Dam {
  name: string;
  /** River kilometres from the mouth. */
  km: number;
  /** The year its reservoir first filled (rounded to the year it began to hold water). */
  year: number;
  /** Full-pool height of the reservoir, metres above sea level (rounded). */
  pool: number;
  /** Height of the river just below it, metres above sea level (rounded). */
  tail: number;
  /** Label it on the drawing. */
  named?: boolean;
}

/**
 * The main-stem dams from the sea to Grand Coulee, with their pools and
 * tailwaters rounded from published full-pool levels. Each tailwater is the
 * pool of the dam below it, as on the real river.
 */
export const DAMS: readonly Dam[] = [
  { name: 'Bonneville', km: 235, year: 1938, pool: 23, tail: 4, named: true },
  { name: 'The Dalles', km: 309, year: 1957, pool: 49, tail: 23, named: true },
  { name: 'John Day', km: 348, year: 1968, pool: 81, tail: 49 },
  { name: 'McNary', km: 470, year: 1953, pool: 104, tail: 81, named: true },
  { name: 'Priest Rapids', km: 639, year: 1959, pool: 149, tail: 122 },
  { name: 'Wanapum', km: 668, year: 1963, pool: 174, tail: 149 },
  { name: 'Rock Island', km: 729, year: 1933, pool: 187, tail: 174 },
  { name: 'Rocky Reach', km: 763, year: 1961, pool: 215, tail: 187 },
  { name: 'Wells', km: 830, year: 1967, pool: 238, tail: 215 },
  { name: 'Chief Joseph', km: 877, year: 1955, pool: 291, tail: 238 },
  { name: 'Grand Coulee', km: 961, year: 1942, pool: 393, tail: 291, named: true },
];

/** Where Celilo Falls stood, km from the mouth, and the low-water levels above and below it. */
export const CELILO = { km: 324, above: 40, below: 33 };
/** The Canadian border, km from the mouth. */
export const BORDER = 1199;

/** The river's own low-water surface before the dams: through each dam site's tailwater, with the step at Celilo. */
const NATURAL: readonly Pt[] = [
  [0, 0],
  ...DAMS.slice(0, 2).map((d): Pt => [d.km, d.tail]),
  [CELILO.km - 1, CELILO.below],
  [CELILO.km + 1, CELILO.above],
  ...DAMS.slice(2, 4).map((d): Pt => [d.km, d.tail]),
  // The head of McNary's lake, at Richland: the Hanford Reach runs the 82 km (51 miles) from here to Priest Rapids.
  [557, 104],
  ...DAMS.slice(4).map((d): Pt => [d.km, d.tail]),
  [BORDER, 393],
];

/** The undammed river's surface at `km` from the mouth, metres above sea level. */
export function natural(km: number): number {
  for (let i = 1; i < NATURAL.length; i++) {
    const [x0, y0] = NATURAL[i - 1];
    const [x1, y1] = NATURAL[i];
    if (km <= x1) return y0 + ((km - x0) / (x1 - x0)) * (y1 - y0);
  }
  return NATURAL[NATURAL.length - 1][1];
}

/** The dams holding water in `year`. */
export const damsBy = (year: number) => DAMS.filter((d) => d.year <= year);

/**
 * The surface at `km` in `year`: a reservoir is flat at its dam's pool and
 * reaches upstream until the river's own surface climbs above it.
 */
export function surface(km: number, year: number): number {
  let s = natural(km);
  for (const d of damsBy(year)) if (d.km < km && d.pool > s) s = d.pool;
  return s;
}

/** Kilometres of river between Bonneville's site and the border still running free of a reservoir in `year`. */
export function freeKm(year: number, from = DAMS[0].km): number {
  let free = 0;
  for (let km = from; km < BORDER; km += 1) if (surface(km + 0.5, year) - natural(km + 0.5) < 0.05) free += 1;
  return free;
}

const EVENTS: Record<number, string> = {
  1933: 'Rock Island, the first dam across the main stem, near Wenatchee.',
  1938: 'Bonneville, at the Cascade Rapids in the Gorge, with fish ladders for salmon.',
  1942: 'Grand Coulee, the tallest step, with no way past for salmon. Its lake drowned Kettle Falls upstream in 1940 as it filled.',
  1953: 'McNary: its lake backs past the mouth of the Snake.',
  1955: 'Chief Joseph, below Grand Coulee.',
  1957: 'The Dalles. Its gates close on 10 March, and within hours Celilo Falls is under the new lake.',
  1959: 'Priest Rapids: the rapids it was named for go under.',
  1961: 'Rocky Reach, above Wenatchee.',
  1963: 'Wanapum.',
  1967: 'Wells.',
  1968: 'John Day, the last step between the Gorge and the Snake.',
};

/** The dams in the order they filled, and the stretch of river above each: up to the next dam, or the border. */
export const FILLED = [...DAMS].sort((a, b) => a.year - b.year);
export const STRETCHES = DAMS.map((d, i) => ({ dam: d, from: d.km, to: DAMS[i + 1]?.km ?? BORDER, above: DAMS[i + 1]?.name }));
/** The dam whose lake stops short of the next one: the Hanford Reach lies above it. */
const SHORT_LAKE = 'McNary';

// What it is for: see a river turn into a stair of lakes, and find the one
// place where a river is left. The reader fills the dams one by one, then
// hunts for the stretch whose surface still slopes along the old river. The bar
// under the chart, on the same scale, adds it up once it is found.
export const stairFigure = figure(['end'], (ctx, t) => {
  const f = LOOK.frame(W, 334, 4);
  const [g, taps] = [svg('g'), svg('g')];
  f.svg.append(g, taps);
  const { ink, soft, deep } = LOOK;
  const [blue, works, orange] = [COL.water, COL.works, COL.flow].map(deep);
  const ax = axes(LOOK, { x: 40, y: 50, w: 338, h: 193, across: { from: 0, to: 1210, marks: [[0, 'sea'], [200, '200 km'], 400, 600, 800, [1000, '1,000'], [1199, 'border']] }, up: { from: 0, to: 420, marks: [0, 100, 200, 300, 400] } });
  const nat: Pt[] = [];
  for (let km = 0; km <= BORDER; km += 2) nat.push([km, natural(km)]);
  const labels: Record<string, [number, number, 'start' | 'middle' | 'end']> = { Bonneville: [17, -40, 'end'], 'The Dalles': [6, -62, 'end'], McNary: [0, -30, 'middle'], 'Grand Coulee': [-8, -4, 'end'] };
  let filled = 0;
  let found = !!t.restored;
  /** The stretch last tapped, when it was the wrong one; TIDAL is the river below Bonneville. */
  let wrong = -1;
  const TIDAL = STRETCHES.length;
  const all = () => filled === DAMS.length;
  const paint = () => {
    const year = filled ? FILLED[filled - 1].year : 1930;
    const pts: Pt[] = [];
    for (let km = 0; km <= BORDER; km += 2) pts.push([km, surface(km, year)]);
    const built = damsBy(year);
    const drowned = year >= 1957;
    const free = freeKm(year);
    // The free stretches between Bonneville and the border, as runs of km.
    const runs: [number, number][] = [];
    for (let km = DAMS[0].km; km < BORDER; km += 1) if (surface(km + 0.5, year) - natural(km + 0.5) < 0.05) { const last = runs[runs.length - 1]; if (last && last[1] === km) last[1] = km + 1; else runs.push([km, km + 1]); }
    const long = runs.filter(([p, q]) => q - p > 3);
    const miss = STRETCHES[wrong];
    redraw(g,
      ink(12, 20, 'Meters above the sea'), ink(388, 21, filled ? String(year) : 'before the dams', { as: 'title', anchor: 'end' }),
      ...key(40, 38, 'the old river', blue, { dash: true }), ...key(182, 38, 'the water now', blue, { line: true }),
      ...ax.ground,
      tints(pts.map(([x, y]) => [ax.X(x), ax.Y(y)]), ax.Y(0), [100, 200, 300].map(ax.Y), COL.water),
      ax.between(pts, nat, COL.water, 0.62),
      ax.curve(nat, blue, 1.3, '4 3'),
      ...(miss ? [box(ax.X(miss.from), ax.Y(420), ax.X(miss.to) - ax.X(miss.from), ax.Y(0) - ax.Y(420), COL.works, { opacity: 0.2 })] : []),
      ...built.map((d) => box(ax.X(d.km) - 2.6, ax.Y(d.pool) - 3, 5.2, ax.Y(d.tail) - ax.Y(d.pool) + 6, COL.works, { stroke: '#ffffff', 'stroke-width': 0.7 })),
      ...built.filter((d) => d.named).flatMap((d) => { const [dx, dy, anchor] = labels[d.name]; const [x, y] = [ax.X(d.km), ax.Y(d.pool)]; return [...(d.name === 'Grand Coulee' ? [] : [rule(x, y + dy + 4, x, y - 4, works, 1)]), ink(x + dx, y + dy, d.name, { anchor, color: works, edge: LOOK.paper[0] })]; }),
      // Celilo: a dot on the old river, open once it is drowned.
      rule(ax.X(CELILO.km) + 3, ax.Y(CELILO.above) + 4, ax.X(CELILO.km) + 16, ax.Y(12) - 5, INK.ink, 1),
      svg('circle', { cx: ax.X(CELILO.km), cy: ax.Y(CELILO.above), r: 5, fill: drowned ? '#ffffff' : COL.flow, stroke: drowned ? orange : '#ffffff', 'stroke-width': 1.8 }),
      ink(ax.X(CELILO.km) + 19, ax.Y(9), drowned ? 'Celilo Falls, under the lake' : 'Celilo Falls', { color: orange, edge: '#e3eef0' }),
      ...(found && year >= 1959 ? [rule(ax.X(565), ax.Y(78), ax.X(639), ax.Y(78), orange, 3), ink(ax.X(645), ax.Y(78) + 4, 'Hanford Reach', { color: orange, edge: '#e3eef0' })] : []),
      ...(found ? [
        ink(12, 290, 'Still a river, above the tide'), ink(ax.X(BORDER), 290, `${big(free)} km`, { anchor: 'end', color: blue }),
        box(ax.X(DAMS[0].km), 298, ax.X(BORDER) - ax.X(DAMS[0].km), 14, COL.works, { opacity: 0.32 }),
        ...long.map(([p, q]) => box(ax.X(p), 298, ax.X(q) - ax.X(p), 14, COL.water)),
        soft(ax.X(DAMS[0].km) - 6, 309, 'tide below', { anchor: 'end' }), ...key(ax.X(DAMS[0].km) - 4, 328, 'free river', COL.water), ...key(ax.X(DAMS[0].km) + 92, 328, 'a reservoir', '#d3bfcf'),
      ] : [
        soft(ax.X(1210), 286, 'km from the mouth', { anchor: 'end' }),
        ...(all() ? [ink(12, 308, 'One stretch is still a river.', { as: 'title' }), ink(12, 326, 'Tap it on the chart.')] : []),
      ]),
    );
    taps.style.display = all() && !found ? '' : 'none';
    const last = FILLED[filled - 1];
    const left = Math.round((100 * free) / (BORDER - DAMS[0].km));
    f.readout.textContent = all() && !found
      ? wrong === TIDAL
        ? 'Below Bonneville the water runs free, but this far down it rises and falls with the tide. Look above that dam, for water that still slopes.'
        : miss
        ? `No: the lake behind ${miss.dam.name} is flat and reaches ${miss.above ? `the foot of ${miss.above}` : 'the border'}. A river slopes. Look for water that still follows the old dashed line.`
        : 'All 11 dams hold water, and lake after lake reaches the foot of the next dam. One stretch still slopes the way the old river did. Where is it?'
      : found && all()
        ? `The Hanford Reach: McNary’s lake runs out below it, and Priest Rapids stands above it. It is ${big(free)} km of river, out of the ${big(BORDER - DAMS[0].km)} km between the tide and the border: less than a tenth.`
        : `${last ? `${last.year}: ${EVENTS[last.year]}` : 'Before the dams: rapids and falls the whole way, and salmon running to Canada. Fill the dams one by one.'}${found && filled ? ` ${left}% of the river above the tide still runs free.` : ''}`;
  };
  [...STRETCHES, { dam: { name: 'the sea' }, from: 0, to: DAMS[0].km, above: DAMS[0].name }].forEach((s, i) => {
    const hit = box(ax.X(s.from), ax.Y(420), ax.X(s.to) - ax.X(s.from), ax.Y(0) - ax.Y(420), '#000000', { 'fill-opacity': 0, role: 'button', tabindex: 0, 'aria-label': `The river from ${s.dam.name} to ${s.above ?? 'the border'}`, style: 'cursor:pointer' });
    const tap = () => {
      if (!all() || found) return;
      found = s.dam.name === SHORT_LAKE;
      wrong = found ? -1 : i;
      paint();
      if (found) t.done();
    };
    hit.addEventListener('click', tap);
    hit.addEventListener('keydown', (e) => { if (e instanceof KeyboardEvent && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(); } });
    taps.append(hit);
  });
  const dams = slider('Dams filled', 0, DAMS.length, 1, 0, (v) => `${v} of ${DAMS.length}`, (v) => { filled = v; wrong = -1; paint(); }, 'works');
  const play = player(dams, ctx, { seconds: 14 });
  f.controls.append(play.node, dams.node);
  paint();
  return f.node;
});

// ---- What storage does to the year (live) ----------------------------------------------------------------

/** A typical year at The Dalles before the dams, monthly mean flows in m³/s from October (a model rounded from the old record). */
export const NATURAL_MONTHS = [2300, 2400, 2500, 2500, 2700, 3100, 5700, 11300, 13600, 8500, 4200, 2700] as const;
const MONTHS = ['O', 'N', 'D', 'J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S'];
const DAYS = 365;
const SECONDS = 86400;
/** m³/s to cubic feet a second. */
export const CFS = 35.3147;

/** The natural flow on each day of the water year (from 1 October), by straight lines between mid-month means. */
export function naturalYear(months: readonly number[] = NATURAL_MONTHS): number[] {
  const out: number[] = [];
  for (let d = 0; d < DAYS; d++) {
    const m = (d / DAYS) * 12 - 0.5;
    const i = Math.floor(m);
    const a = months[(i + 12) % 12];
    const b = months[(i + 1) % 12];
    out.push(a + (b - a) * (m - i));
  }
  return out;
}

/** Cubic kilometres of water a year of daily flows carries. */
export const yearVolume = (q: readonly number[]) => (q.reduce((s, v) => s + v, 0) * SECONDS) / 1e9;

/** km³ held back by cutting every flow above `cap` to `cap`. */
const cutAbove = (q: readonly number[], cap: number) => (q.reduce((s, v) => s + Math.max(0, v - cap), 0) * SECONDS) / 1e9;
/** km³ needed to raise every flow below `floor` to `floor`. */
const addBelow = (q: readonly number[], floor: number) => (q.reduce((s, v) => s + Math.max(0, floor - v), 0) * SECONDS) / 1e9;

/**
 * The year with `storage` km³ of reservoirs run to even out the flow: the
 * highest flows are cut to a cap while the lakes fill, and the same volume is
 * let out to lift the lowest flows to a floor. Returns the regulated flows,
 * the cap and the floor, and the volume moved.
 */
export function regulate(q: readonly number[], storage: number): { flows: number[]; cap: number; floor: number; moved: number } {
  const mean = q.reduce((s, v) => s + v, 0) / q.length;
  const most = cutAbove(q, mean);
  const moved = Math.min(storage, most, addBelow(q, mean));
  const solve = (f: (x: number) => number, lo: number, hi: number, increasing: boolean) => {
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if ((f(mid) < moved) === increasing) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const top = Math.max(...q);
  const bottom = Math.min(...q);
  const cap = moved <= 0 ? top : solve((c) => cutAbove(q, c), mean, top, false);
  const floor = moved <= 0 ? bottom : solve((c) => addBelow(q, c), bottom, mean, true);
  return { flows: q.map((v) => Math.min(cap, Math.max(floor, v))), cap, floor, moved };
}

/**
 * Roughly how much the dams hold back from an ordinary spring today, km³. The
 * reservoirs could hold over twice this; the rest is kept for floods, dry
 * years, power in winter and water for fish.
 */
export const TODAY = 20;

// What it is for: work out that water held back in June has to come out later,
// so the winter river runs higher than it did.
export const damsFigure = figure(['today'], (_ctx, t) => {
  const f = LOOK.frame(W, 250, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, deep } = LOOK;
  const [blue, works] = [deep(COL.water), deep(COL.works)];
  const nat = naturalYear();
  const total = yearVolume(nat);
  const ax = axes(LOOK, { x: 52, y: 54, w: 334, h: 168, across: { from: 0, to: DAYS, marks: MONTHS.map((m, i) => [(i + 0.5) * (DAYS / 12), m] as const) }, up: { from: 0, to: 15000, marks: [0, 5000, 10000, 15000] } });
  let storage = 0;
  const paint = () => {
    const r = regulate(nat, storage);
    const at = (q: readonly number[]) => q.map((v, d): Pt => [d, v]);
    redraw(g,
      ink(12, 20, 'Flow at The Dalles, m³/s'),
      ...key(48, 40, 'before the dams', blue, { dash: true }), ...key(192, 40, 'with the lakes', works, { line: true }),
      ...ax.ground,
      ax.between(at(nat), at(nat.map((v, d) => Math.min(v, r.flows[d]))), COL.water, 0.4),
      ax.between(at(nat.map((v, d) => Math.max(v, r.flows[d]))), at(nat), COL.works, 0.42),
      ax.curve(at(nat), blue, 2, '6 4'),
      ax.curve(at(r.flows), works, 2.8),
      ...(storage > 0 ? [
        ink(ax.X(196), ax.Y(13300), 'held back in the lakes', { anchor: 'end', color: blue }), rule(ax.X(200), ax.Y(13000), ax.X(247), ax.Y(Math.min(12700, (Math.max(...nat) + r.cap) / 2)), blue, 1.2),
        ink(ax.X(66), ax.Y(r.floor) - 8, 'let out in winter', { anchor: 'middle', color: works }),
      ] : []),
    );
    if (!open()) return;
    const r100 = (v: number) => Math.round(v / 100) * 100;
    const peak = r100(Math.max(...r.flows));
    const low = r100(Math.min(...r.flows));
    const natPeak = r100(Math.max(...nat));
    const natLow = r100(Math.min(...nat));
    const share = Math.round((100 * r.moved) / total);
    f.readout.textContent = storage === 0
      ? `No storage: the river runs as the snow melts, from about ${big(natLow)} m³/s in winter to ${big(natPeak)} m³/s (${big((natPeak * CFS) / 1000)},000 cfs) in June.`
      : `${big(r.moved)} km³ moved, ${share}% of a year's flow. June peak ${big(peak)} m³/s instead of ${big(natPeak)}; the lowest flow ${big(low)} instead of ${big(natLow)}.${storage >= TODAY && storage < TODAY + 10 ? ' About what the dams hold back in an ordinary year now.' : ''}`;
    if (storage >= TODAY) t.done();
  };
  const store = slider('Held back in spring', 0, 45, 5, storage, (v) => `${v} km³`, (v) => { storage = v; paint(); }, 'works');
  f.controls.append(store.node);
  const open = guessFirst(t, f, {
    ask: 'Lakes behind the dams fill in spring and are drawn down later. Once they are working, in which part of the year does the river at The Dalles run higher than it used to?',
    options: ['June, at the snowmelt', 'Winter', 'No part: dams only hold water back'],
    answer: 1,
    sliders: [store],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'celilo-stair': stairFigure,
  'celilo-falls': fallsStill,
  'celilo-dams': damsFigure,
};
