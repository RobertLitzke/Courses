// Lesson 12, The forest that was cut on purpose: two valleys at Hubbard Brook,
// one cut, and a nitrogen cycle the reader can break at a step.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block, chart, flow, key, path, rule, spot } from './chart';
import { COL, figure, guessFirst, player, slider, toggles } from './kit';
import { LIT, LOOK } from './look';

const W = 400;

/** Nitrate in the uncut valley's stream, mg per litre. */
export const BASE_NITRATE = 1.3;
/** Stream water from the uncut valley in an average year, cm. */
export const BASE_RUNOFF = 85;
/** Wetter and drier years, the same in both valleys (the reason for a valley left uncut). */
const WEATHER: Record<number, number> = { 1963: -6, 1964: -14, 1965: -10, 1966: 4, 1967: 9, 1968: 2, 1969: 12, 1970: -3, 1971: 5, 1972: 10, 1973: 14, 1974: 1, 1975: 3 };

export interface Valley {
  /** Trees regrowing in the cut valley: how much of the forest's uptake is back, 0 to 1. */
  plants: number;
  nitrate: number;
  runoff: number;
  /** Nitrogen carried out as nitrate, kg per hectare that year. */
  lost: number;
}

/** Nitrate (mg/L) times runoff (cm) as kg of nitrogen per hectare: nitrate is 22.6% nitrogen by weight. */
export const kgN = (nitrate: number, runoff: number) => nitrate * 0.226 * (runoff / 100) * 10;

/**
 * The cut valley in a given year, a model shaped to the published record: the
 * trees felled in the winter of 1965–66 and, with `herbicide`, kept from
 * regrowing until 1969. Rot of the fallen wood and leaves sends a pulse of
 * nitrate that peaks about 1967–68; whatever regrows takes it up again and
 * puts the water back into the air.
 */
export function cutValley(year: number, herbicide: boolean): Valley {
  const s = year + 0.5 - 1966;
  const wet = WEATHER[year] ?? 0;
  if (s < 0) return { plants: 1, nitrate: BASE_NITRATE, runoff: BASE_RUNOFF + wet, lost: kgN(BASE_NITRATE, BASE_RUNOFF + wet) };
  const plants = herbicide ? (s < 3.5 ? 0 : 1 - Math.exp(-(s - 3.5) / 2.5)) : 1 - Math.exp(-s / 1.8);
  const pulse = (s / 1.7) * Math.exp(1 - s / 1.7);
  const nitrate = BASE_NITRATE + 52 * pulse * (1 - plants);
  const runoff = BASE_RUNOFF + wet + 34 * (1 - plants);
  return { plants, nitrate, runoff, lost: kgN(nitrate, runoff) };
}

export const uncutValley = (year: number): Valley => {
  const runoff = BASE_RUNOFF + (WEATHER[year] ?? 0);
  return { plants: 1, nitrate: BASE_NITRATE, runoff, lost: kgN(BASE_NITRATE, runoff) };
};

/** A small valley seen from above: a bowl of hardwoods, its stream as wide as the water it carries, and the weir at its foot. */
function valleyDrawing(x: number, name: string, standing: number, felled: boolean, runoff: number): SVGElement[] {
  const c = x + 86;
  const wide = 1.4 + (runoff - 70) / 9;
  const out: SVGElement[] = [
    path(`M${x},22 Q${c},2 ${x + 172},22 Q${x + 164},74 ${c + 26},112 L${c - 26},112 Q${x + 8},74 ${x},22 Z`, '#c3cda9'),
    path(`M${x + 8},25 Q${c},8 ${x + 164},25 Q${x + 154},72 ${c + 18},110 L${c - 18},110 Q${x + 18},72 ${x + 8},25 Z`, '#d7dec0'),
    path(`M${c},22 Q${c - 7},64 ${c},112 V126`, 'none', { stroke: COL.water, 'stroke-width': wide }),
    block(c - 14, 112, 28, 7, LOOK.color.ink, { rx: 1 }),
    LOOK.soft(c + 20, 124, 'weir'),
    LOOK.ink(c, 145, name, { anchor: 'middle' }),
  ];
  let k = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8 - row; col++) {
      const tx = x + 24 + row * 9 + col * 17.4 + (row % 2) * 3;
      const ty = 30 + row * 16;
      if (Math.abs(tx - c + 3) < 9) continue;
      k++;
      const up = (k * 37) % 100 < standing * 100;
      if (up) out.push(spot(tx, ty, 8, COL.plant), spot(tx - 2, ty - 2.4, 4, '#76ab5c'));
      else if (felled) out.push(rule(tx - 7, ty + 4, tx + 7, ty - 3, COL.soil, 3), rule(tx - 7, ty + 3.2, tx + 7, ty - 3.8, '#b89a72', 0.9));
    }
  }
  return out;
}

/**
 * What the reader should be able to work out: with no trees to drink it, more
 * water leaves the valley, and with no roots to hold it, the nitrogen goes with
 * it. The uncut valley is the control that takes the weather out.
 */
export const weirFigure = figure(['cut'], (ctx, t) => {
  const f = LOOK.frame(W, 330, 4);
  const g = svg('g');
  f.svg.append(g);
  let year = 1963;
  let herbicide = true;
  const paint = () => {
    const { ink, soft } = LOOK;
    const cut = cutValley(year, herbicide);
    const ctl = uncutValley(year);
    const across = { from: 1963, to: 1975, marks: [1963, 1969, 1975].map((y): [number, string] => [y, String(y)]) };
    const a = chart({ x: 34, y: 198, w: 138, h: 84, across, up: { from: 0, to: 60, marks: [0, 30, 60] } });
    const b = chart({ x: 240, y: 198, w: 138, h: 84, across, up: { from: 60, to: 140, marks: [60, 100, 140] } });
    const ys = Array.from({ length: year - 1963 + 1 }, (_, i) => 1963 + i);
    const at = (pick: (y: number) => number) => ys.map((y) => [y, pick(y)] as const);
    redraw(g,
      ...valleyDrawing(14, 'Left standing', 1, false, ctl.runoff),
      ...valleyDrawing(214, year >= 1966 ? 'Cut, winter 1965–66' : 'To be cut', year < 1966 ? 1 : cut.plants, year >= 1966, cut.runoff),
      ink(8, 168, 'Nitrate in the stream'),
      soft(8, 183, 'mg per liter'),
      ink(210, 168, 'Water in the stream'),
      soft(210, 183, 'cm a year, from 60 up'),
      ...a.ground, ...b.ground,
      ...(year >= 1966 ? [a.moment(1966, LOOK.color.ink), b.moment(1966, LOOK.color.ink), soft(a.X(1966) - 4, 211, 'cut', { anchor: 'end' }), soft(b.X(1966) - 4, 211, 'cut', { anchor: 'end' })] : []),
      a.curve(at((y) => uncutValley(y).nitrate), COL.plant),
      a.curve(at((y) => cutValley(y, herbicide).nitrate), COL.deaths),
      b.curve(at((y) => uncutValley(y).runoff), COL.plant),
      b.curve(at((y) => cutValley(y, herbicide).runoff), COL.water),
      a.dot(year, ctl.nitrate, COL.plant), a.dot(year, cut.nitrate, COL.deaths),
      b.dot(year, ctl.runoff, COL.plant), b.dot(year, cut.runoff, COL.water),
      ...key(34, 321, [{ text: 'uncut', color: COL.plant }, { text: 'cut: nitrate', color: COL.deaths }, { text: 'cut: water', color: COL.water }], { gap: 18 }),
    );
    if (!open()) return;
    const times = cut.nitrate / ctl.nitrate;
    f.readout.textContent = year < 1966
      ? `${year}: the two valleys match. Wet years and dry years change both streams the same way. Press Play.`
      : `${year}: the cut valley's stream carries ${Math.round(cut.runoff - ctl.runoff)} cm more water than the uncut one and ${times < 1.5 ? 'about the same nitrate' : `${Math.round(times)} times the nitrate`}, about ${Math.round(cut.lost)} kg of nitrogen per hectare that year against ${Math.round(ctl.lost)}.${herbicide && year >= 1966 && year < 1969 ? ' Herbicide keeps anything from regrowing.' : cut.plants > 0.3 ? ' Regrowth is taking the nitrogen back up.' : ''}`;
    if (year >= 1969) t.done();
  };
  const ys = slider('Year', 1963, 1975, 1, 1963, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 10 });
  const sw = toggles(['Herbicide keeps regrowth down until 1969'], [true], (on) => { herbicide = on[0]; paint(); });
  f.controls.append(play.node, ys.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'Every tree in the right-hand valley is felled and left lying. Does its stream carry more water than before, less, or the same?',
    options: ['More water', 'Less water', 'The same'],
    answer: 0,
    sliders: [ys],
    buttons: [play.node, ...sw.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- A nitrogen cycle to break -----------------------------------------------------------------

export interface Breaks {
  fixers: boolean;
  decomposers: boolean;
  waterlogged: boolean;
  plants: boolean;
}

export interface Soil {
  /** Nitrogen in living plants, dead matter, ammonium and nitrate, kg per hectare. */
  plants: number;
  dead: number;
  ammonium: number;
  nitrate: number;
  /** Flows in kg per hectare a year. */
  fixed: number;
  rotted: number;
  taken: number;
  leached: number;
  toAir: number;
}

const START: Soil = { plants: 500, dead: 4000, ammonium: 8.5, nitrate: 3.2, fixed: 0, rotted: 0, taken: 0, leached: 0, toAir: 0 };

/**
 * A forest's nitrogen, stepped every 0.01 year for `years` years with some
 * steps broken (each break is true when that step still works). Rain brings
 * 6 kg a year. A model with round numbers, near a New England hardwood forest's.
 */
export function soil(b: Breaks, years = 25): Soil {
  let s = { ...START };
  const dt = 0.01;
  for (let i = 0; i < years / dt; i++) {
    const fixed = b.fixers ? 5 : 0;
    const litter = (b.plants ? 0.12 : 0.4) * s.plants;
    const rotted = (b.decomposers ? 0.015 : 0.0015) * s.dead;
    const nitrified = 2 * s.ammonium;
    const upA = b.plants ? 6 * s.ammonium : 0;
    const upN = b.plants ? 6 * s.nitrate : 0;
    const leached = 0.15 * s.nitrate;
    const toAir = (b.waterlogged ? 2.5 : 0.05) * s.nitrate;
    s = {
      plants: s.plants + dt * (upA + upN - litter),
      dead: s.dead + dt * (litter - rotted),
      ammonium: s.ammonium + dt * (3 + fixed + rotted - nitrified - upA),
      nitrate: s.nitrate + dt * (3 + nitrified - upN - leached - toAir),
      fixed, rotted, taken: upA + upN, leached, toAir,
    };
  }
  return s;
}

const BREAKS = ['No nitrogen fixers', 'No decomposers', 'Waterlogged soil', 'No plants'];

/**
 * What the reader should be able to work out: nitrogen goes round, and each
 * step that breaks makes it pile up in the store before it and leak from
 * there. Arrows are as wide as the flows, and a store says how far it has
 * moved from the unbroken forest's.
 */
export const ncycleFigure = figure(['leak'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale } = LOOK;
  const tried = new Set<number>();
  let on = [false, false, false, false];
  const AMBER = LOOK.lit(COL.prey);
  const RUST = LOOK.lit(COL.deaths);
  const EARTH = LOOK.lit(COL.soil);
  const paint = () => {
    const b: Breaks = { fixers: !on[0], decomposers: !on[1], waterlogged: on[2], plants: !on[3] };
    const s = soil(b);
    const n = soil({ fixers: true, decomposers: true, waterlogged: false, plants: true });
    const say = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1));
    const box = (x: number, y: number, name: string, v: number, was: number, color: string) => {
      const moved = Math.abs(v - was) / was;
      return [
        block(x, y, 112, 58, color, { rx: 5, 'fill-opacity': 0.2, stroke: color, 'stroke-width': moved > 0.25 ? 2.4 : 1.3 }),
        cream(x + 56, y + 18, name, { anchor: 'middle' }),
        cream(x + 56, y + 34, `${say(v)} kg`, { anchor: 'middle', color }),
        pale(x + 56, y + 50, moved > 0.02 ? `${v > was ? '▲' : '▼'} from ${say(was)}` : 'as unbroken', { anchor: 'middle' }),
      ];
    };
    const go = (x1: number, y1: number, x2: number, y2: number, v: number, color: string, words: string, lx: number, ly: number, anchor: 'start' | 'end' | 'middle' = 'start') => [
      v > 0.3 ? flow(x1, y1, x2, y2, Math.min(15, 1.6 + Math.sqrt(v) * 1.25), color, { opacity: 0.9 }) : rule(x1, y1, x2, y2, LOOK.color.pale, 1, '3 4'),
      pale(lx, ly, `${words} ${v < 0.05 ? 0 : v < 10 ? v.toFixed(1) : Math.round(v)}`, { anchor, color: v > 0.3 ? color : LOOK.color.pale }),
    ];
    redraw(g,
      block(116, 8, 168, 26, LIT.water, { rx: 5, 'fill-opacity': 0.14, stroke: LIT.water, 'stroke-width': 1 }),
      cream(200, 26, 'Nitrogen gas in the air', { anchor: 'middle' }),
      ...box(8, 70, 'Living plants', s.plants, n.plants, LIT.plant),
      ...box(280, 70, 'Dead matter', s.dead, n.dead, EARTH),
      ...box(8, 190, 'Nitrate', s.nitrate, n.nitrate, RUST),
      ...box(280, 190, 'Ammonium', s.ammonium, n.ammonium, AMBER),
      ...go(124, 90, 276, 90, (b.plants ? 0.12 : 0.4) * s.plants, LIT.plant, 'leaves fall', 202, 113, 'middle'),
      ...go(352, 131, 352, 187, s.rotted, EARTH, 'rot', 338, 163, 'end'),
      ...go(276, 226, 124, 226, 2 * s.ammonium, AMBER, 'bacteria', 200, 246, 'middle'),
      ...go(38, 187, 38, 131, s.taken, LIT.plant, 'roots', 52, 155),
      ...go(120, 187, 166, 38, s.toAir, LIT.water, 'to air', 143, 140),
      ...go(234, 38, 288, 187, s.fixed, LOOK.lit(COL.births), 'fixed', 268, 168, 'end'),
      ...go(38, 251, 38, 292, s.leached, LIT.water, 'washed out to the stream', 54, 280),
      pale(392, 304, 'flows in kg a year', { anchor: 'end' }),
    );
    const leak = s.leached;
    const what = on[3] ? 'With no plants, nothing takes up the nitrate the bacteria keep making, and it washes out.'
      : on[1] ? 'With no decomposers, nitrogen piles up in dead leaves and wood, and the plants go short.'
      : on[2] ? 'In waterlogged soil, bacteria with no oxygen turn nitrate back into nitrogen gas, and it is lost to the air.'
      : on[0] ? 'Without fixers the forest loses a little more than the rain brings, and runs down slowly.'
      : 'An unbroken cycle: almost everything the bacteria release is taken back up by roots.';
    f.readout.textContent = `${what} Nitrate to the stream: ${leak < 10 ? leak.toFixed(1) : Math.round(leak)} kg per hectare a year (unbroken: ${n.leached.toFixed(1)}).`;
    if (tried.size === 4) t.done();
  };
  const sw = toggles(BREAKS, on, (now) => {
    now.forEach((v, i) => { if (v) tried.add(i); });
    on = now;
    paint();
  });
  f.controls.append(sw.node);
  paint();
  return f.node;
});
