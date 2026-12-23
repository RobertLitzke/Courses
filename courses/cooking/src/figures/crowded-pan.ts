// Lessons 10 and 16: a pan of mushrooms (or a wok of greens) and where the
// burner's heat goes. An energy budget, stepped each half second:
// - the burner feeds the pan a fixed power (a home burner delivers about
//   1.5 to 2 kW into a pan; a restaurant wok burner well over 10 kW);
// - the food warms; above 60 °C its cells release water into the pan
//   (mushrooms give up about half their weight, greens about a quarter);
// - free water in the pan boils off at 2.26 MJ per kilogram, and while any is
//   left the pan cannot climb far above 100 °C, however hard the burner works;
// - once the pan is dry it climbs, and browning builds at a rate that roughly
//   doubles every 10 °C above about 140 °C.
// Food covers the pan up to one layer; more food piles up without adding
// contact, so crowding adds water without adding area to boil it from.
// Rough coefficients, chosen so that 250 g of mushrooms in a 28 cm pan on a
// home burner browns in about 3 minutes and 500 g in about 7.
//
// What it is for: working out why a pile of food stews where a single layer
// browns. Water boils away only as fast as the burner feeds it, and holds the
// pan near 100 °C until it is gone. A marquee: the pan is cut open
// (crowded-pan-art.ts) over a chart of its temperature, the reader plays the
// time and changes the load (and, in the wok, the burner), and nothing is
// guessed.
// Goals: 'brown' (pan mode: see a load of 200 g or more browning within
// 5 minutes) and 'wok' (wok mode: see 400 g or more of greens browning, with
// the wok never stuck near 100 °C for more than 30 seconds).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { fade } from '../../../../models/diagram-art/src/paint';
import { FRONT, H, painter, W, type Moment } from './crowded-pan-art';
import { COL, figure, frame, player, slider } from './kit';
import { heatGradient, INK, LOOK } from './look';

export const LATENT = 2.26e6;
const DT = 0.5;

export interface PanSetup {
  /** Grams of food. */
  load: number;
  /** Watts the burner puts into the pan. */
  power: number;
  /** Heat capacity of the pan, J/K. */
  panHeat: number;
  /** Fraction of the food's weight it releases as water. */
  wet: number;
  /** Grams that make one layer. */
  layer: number;
  /** Seconds to simulate. */
  seconds: number;
  /** Seconds over which warm food gives up its water. */
  release: number;
  /** Whether browning waits for the food to have given up most of its water (mushrooms) or only for a dry pan (tossed greens). */
  waitsForWater: boolean;
}

export interface PanRun {
  /** Seconds at each sample. */
  t: number[];
  pan: number[];
  /** Grams of free water standing in the pan. */
  water: number[];
  /** Grams of steam leaving a minute. */
  steam: number[];
  /** The share of its water the food has let go, 0 to 1. */
  dried: number[];
  /** How far browning has come: 1 is well under way. */
  brown: number[];
  /** Seconds until browning is well under way, or Infinity. */
  brownAt: number;
  /** Seconds the pan spent at or below 115 °C after the food went in. */
  wetSeconds: number;
}

export function cook(s: PanSetup): PanRun {
  const A = 0.05;
  let pan = 220;
  let food = 20;
  let bound = s.load * s.wet;
  let free = 0;
  let browned = 0;
  const initial = s.load * s.wet;
  const cover = Math.min(1, s.load / s.layer);
  const run: PanRun = { t: [], pan: [], water: [], steam: [], dried: [], brown: [], brownAt: Infinity, wetSeconds: 0 };
  for (let time = 0; time <= s.seconds; time += DT) {
    // Heat into the food until it reaches 100 °C.
    const qFood = food < 100 ? 600 * Math.max(0, pan - food) * A * cover : 0;
    if (food < 100) food += (qFood * DT) / (s.load * 3.8);
    // Cells release water once warm.
    if (food > 60 && bound > 0) {
      const rel = (bound * DT) / s.release;
      bound -= rel;
      free += rel;
    }
    // Free water boils off as fast as the pan can feed it.
    let qBoil = 0;
    if (free > 0) {
      qBoil = Math.min((free / 1000) * LATENT / DT, 6000 * Math.max(0, pan - 100) * A);
      free -= ((qBoil * DT) / LATENT) * 1000;
      if (free < 0) free = 0;
    }
    // A dry pan feeds the food's surface, which stays near 110 °C while water inside keeps steaming out.
    const qDry = free < 1 ? 60 * Math.max(0, pan - 110) * A * cover : 0;
    const loss = 0.6 * (pan - 20);
    pan += ((s.power - qFood - qBoil - qDry - loss) * DT) / s.panHeat;
    pan = Math.min(pan, 290);
    if (food >= 95 && free < 1 && (!s.waitsForWater || bound < 0.25 * initial) && pan > 140) browned += (DT / 60) * Math.pow(2, (pan - 170) / 10);
    if (browned >= 1 && run.brownAt === Infinity) run.brownAt = time;
    if (pan <= 115) run.wetSeconds += DT;
    if (Math.round(time * 2) % 10 === 0) {
      run.t.push(time);
      run.pan.push(pan);
      run.water.push(free);
      run.steam.push((qBoil / LATENT) * 60000);
      run.dried.push(1 - bound / initial);
      run.brown.push(browned);
    }
  }
  return run;
}

export const PAN = { power: 1800, panHeat: 1200, wet: 0.5, layer: 300, seconds: 720, release: 80, waitsForWater: true } as const;
export const WOK = { panHeat: 800, wet: 0.35, layer: 250, seconds: 240, release: 30, waitsForWater: false } as const;

const X0 = 50;
const X1 = 388;
const PT = FRONT + 22;
const PB = H - 26;
const TOP = 300;
/** A temperature on the heat ramp, which is full red at 250 °C. */
const warm = (c: number) => (c - 20) / 230;
const mins = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${(s / 60).toFixed(1)} min`);
const sayG = (g: number) => `${Math.round(g)} g (${(g / 28.35).toFixed(0)} oz)`;
const sayKW = (w: number) => `${(w / 1000).toFixed(1)} kW`;
const { cream, pale } = LOOK;
let count = 0;

export const crowdedPanFigure = figure<{ mode?: 'pan' | 'wok' }>(['brown', 'wok'], (ctx, t, o) => {
  const wok = o?.mode === 'wok';
  const food = wok ? 'greens' : 'mushrooms';
  const pot = wok ? 'wok' : 'pan';
  let load = 500;
  let power = wok ? 2000 : PAN.power;
  let now = wok ? 75 : 240;
  let run: PanRun;
  const span = wok ? WOK.seconds : PAN.seconds;
  const setup = (g = load, w = power): PanSetup => (wok ? { load: g, power: w, ...WOK } : { load: g, ...PAN });
  /** The dashed line to compare with: a batch that fits this pan on a home burner. */
  const small = cook(wok ? setup(200, 2000) : setup(250));
  const smallName = wok ? '200 g on 2 kW' : '250 g';

  const paintPan = painter(wok);
  let stirred = 0;
  const art: Stage = stage(W, H, (c: Ctx) => paintPan(c, art, moment()), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const id = `pan-heat-${++count}`;
  const [chart, over] = [svg('g'), svg('g')];
  const seen = svg('rect', { x: X0, y: PT - 6, width: 0, height: PB - PT + 6 });
  const tx = (sec: number) => X0 + (sec / span) * (X1 - X0);
  const ty = (c: number) => PB - ((c - 20) / (TOP - 20)) * (PB - PT);
  art.svg.append(svg('defs', {}, heatGradient(id, [0, PB], [0, PT], (k) => warm(20 + k * (TOP - 20))), svg('clipPath', { id: `${id}-seen` }, seen)), chart, over);

  /** A series read at `now`, between its samples. */
  const at = (xs: readonly number[]) => {
    const i = Math.min(xs.length - 1, now / 5);
    const a = Math.floor(i);
    return xs[a] + ((xs[a + 1] ?? xs[a]) - xs[a]) * (i - a);
  };
  const moment = (): Moment => ({ pan: at(run.pan), warmth: warm(at(run.pan)), load, water: at(run.water), steam: at(run.steam), dried: at(run.dried), brown: Math.min(1, at(run.brown) / 1.4), power, run: stirred });

  const drawChart = () => {
    const pts = (r: PanRun) => r.t.map((sec, i) => `${tx(sec).toFixed(1)},${ty(r.pan[i]).toFixed(1)}`).join(' ');
    // Water in grams on one scale for every load, so a bigger puddle looks bigger.
    const wy = (g: number) => PB - (g / 300) * (PB - PT) * 0.55;
    const water = `${X0},${PB} ${run.t.map((sec, i) => `${tx(sec).toFixed(1)},${wy(run.water[i]).toFixed(1)}`).join(' ')} ${X1},${PB}`;
    const browns = run.brownAt !== Infinity;
    const most = Math.max(...run.water);
    const peak = run.t[run.water.indexOf(most)];
    redraw(chart,
      ...(browns ? [svg('rect', { x: tx(run.brownAt), y: PT, width: X1 - tx(run.brownAt), height: PB - PT, fill: fade(COL.umami, 0.5) })] : []),
      svg('path', { d: `M${X0},${PB} H${X1}`, stroke: INK.pale, 'stroke-width': 1.2, opacity: 0.7 }),
      svg('path', { d: `M${X0},${ty(200)} H${X1}`, stroke: INK.pale, 'stroke-width': 1, opacity: 0.22 }),
      svg('polygon', { points: water, fill: fade(COL.water, 0.75) }),
      svg('path', { d: `M${X0},${ty(100)} H${X1}`, stroke: '#8fc0de', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }),
      ...(load === (wok ? 200 : 250) && power <= 2000 ? [] : [svg('polyline', { points: pts(small), fill: 'none', stroke: INK.cream, 'stroke-width': 1.3, 'stroke-dasharray': '2 4', 'stroke-linecap': 'round', opacity: 0.8 })]),
      svg('polyline', { points: pts(run), fill: 'none', stroke: `url(#${id})`, 'stroke-width': 2, opacity: 0.45 }),
      svg('polyline', { points: pts(run), fill: 'none', stroke: `url(#${id})`, 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'clip-path': `url(#${id}-seen)` }),
      pale(X0 - 6, ty(200) + 4, '200 °C', { anchor: 'end' }), pale(X0 - 6, ty(100) + 4, '100 °C', { anchor: 'end', color: '#a5d0e8' }), pale(X0 - 6, PB + 4, '20 °C', { anchor: 'end' }),
      cream(X0, FRONT + 15, `The ${pot}'s temperature`), pale(X1, FRONT + 15, `dotted: ${smallName}`, { anchor: 'end' }),
      ...(browns && tx(run.brownAt) < X1 - 58 ? [cream(X1 - 6, PB - 7, 'browning', { anchor: 'end', color: '#f0c08e' })] : []),
      ...(most > 60 ? [pale(Math.min(X1 - 90, tx(peak) + 4), PB - 6, 'water', { color: '#d8eef6' })] : []),
      ...(wok ? [0, 1, 2, 3, 4] : [0, 3, 6, 9, 12]).map((m) => pale(tx(m * 60), PB + 17, m ? `${m}${m * 60 === span ? ' min' : ''}` : '0', { anchor: m * 60 === span ? 'end' : 'middle' })),
    );
  };

  const drawNow = () => {
    const m = moment();
    const left = run.brownAt - now;
    const state = left <= 0 ? 'Browning' : m.water >= 1 ? 'Stewing' : m.dried < 0.02 ? 'Warming the food' : m.steam > 5 ? 'Steaming dry' : 'Dry and heating';
    seen.setAttribute('width', String(tx(now) - X0));
    redraw(over,
      svg('path', { d: `M${tx(now)},${PT - 4} V${PB}`, stroke: INK.cream, 'stroke-width': 1.2, opacity: 0.75 }),
      svg('circle', { cx: tx(now), cy: ty(m.pan), r: 5, fill: INK.cream, stroke: '#20240f', 'stroke-width': 1.5 }),
      cream(14, 36, `${Math.round(m.pan)} °C`, { as: 'figure' }),
      pale(14, 54, `the ${pot} (${Math.round(m.pan * 1.8 + 32)} °F), ${mins(now)} in`),
      cream(W - 14, 26, state, { as: 'title', anchor: 'end' }),
      pale(W - 14, 43, m.water >= 1 ? `${Math.round(m.water)} g of water standing` : 'no water standing', { anchor: 'end' }),
      pale(W - 14, 59, `${Math.round(m.steam)} g of steam a minute`, { anchor: 'end' }),
    );
    const deep = load / setup().layer;
    const here = left <= 0
      ? `The ${pot} is dry, and browning got going at ${mins(run.brownAt)}.`
      : m.water >= 1
        ? `Water holds the ${pot} at ${Math.round(m.pan)} °C, and browning needs 140 °C.`
        : m.dried < 0.02 ? `The cold ${food} pull heat out of the ${pot}.` : m.steam > 5 ? `Water boils off as fast as the ${food} release it, so none collects.` : `The ${pot} is dry, and can climb past 140 °C.`;
    const all = run.brownAt === Infinity ? ` This batch sits near 100 °C for ${mins(run.wetSeconds)} and is not brown by the end.` : left > 0 ? ` This batch ${run.wetSeconds ? `sits near 100 °C for ${mins(run.wetSeconds)} and` : ''} browns at ${mins(run.brownAt)}.` : run.wetSeconds ? ` The batch first spent ${mins(run.wetSeconds)} near 100 °C.` : ` The ${pot} never got stuck near 100 °C.`;
    f.readout.textContent = here + all + (deep > 1 ? ` At ${deep.toFixed(1)} layers it adds water but no hot metal.` : '');
    art.paint();
    if (left <= 0 && !wok && load >= 200 && run.brownAt <= 300) t.done();
    if (left <= 0 && wok && load >= 400 && run.wetSeconds <= 30 && run.brownAt <= 180) t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { stirred += dt; art.flow(); });
  const change = () => { run = cook(setup()); drawChart(); drawNow(); motion.wake(); };

  const sL = slider(wok ? 'Greens in the wok' : 'Mushrooms in the pan', { min: 100, max: 900, step: 25, value: load, show: sayG, onInput: (v) => { load = v; change(); }, color: 'umami' });
  f.controls.append(sL.node);
  if (wok) f.controls.append(slider('Burner power into the wok', { min: 1000, max: 20000, step: 100, value: power, scale: 'log', show: sayKW, onInput: (v) => { power = v; change(); }, color: 'hot' }).node);
  let last = now;
  const sT = slider('Time since the food went in', { min: 0, max: span, step: 1, value: now, show: mins, onInput: (v) => {
    now = v;
    // Time that runs moves the steam and the flames with it.
    stirred += Math.min(0.05, Math.abs(now - last) / 40);
    last = now;
    drawNow();
    motion.wake();
  }, color: 'rich' });
  f.controls.append(player(sT, ctx, { seconds: 12 }).node, sT.node);
  change();
  return f.node;
});
