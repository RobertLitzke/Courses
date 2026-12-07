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
// Goals: 'brown' (pan mode: get a load of 200 g or more browning within
// 5 minutes) and 'wok' (wok mode: 400 g or more of greens with the wok never
// stuck near 100 °C for more than 30 seconds).

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, tint } from './kit';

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
  const run: PanRun = { t: [], pan: [], water: [], brownAt: Infinity, wetSeconds: 0 };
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
    }
  }
  return run;
}

export const PAN = { power: 1800, panHeat: 1200, wet: 0.5, layer: 300, seconds: 720, release: 80, waitsForWater: true } as const;
export const WOK = { panHeat: 800, wet: 0.35, layer: 250, seconds: 240, release: 30, waitsForWater: false } as const;

const W = 520;
const H = 230;
const X0 = 56;
const X1 = 480;
const PT = 40;
const PB = 190;
const sayMin = (s: number) => (s === Infinity ? 'not yet' : s < 60 ? `${Math.round(s)} s` : `${(s / 60).toFixed(1)} min`);
const sayG = (g: number) => `${Math.round(g)} g (${(g / 28.35).toFixed(0)} oz)`;
const sayKW = (w: number) => `${(w / 1000).toFixed(1)} kW`;

export const crowdedPanFigure = figure<{ mode?: 'pan' | 'wok' }>(['brown', 'wok'], (_ctx, t, o) => {
  const wok = o?.mode === 'wok';
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let load = wok ? 500 : 250;
  let power = wok ? 2000 : PAN.power;
  let opened = false;

  const setup = (): PanSetup => (wok ? { load, power, ...WOK } : { load, ...PAN });

  const paint = () => {
    const s = setup();
    const run = cook(s);
    const tx = (sec: number) => X0 + (sec / s.seconds) * (X1 - X0);
    const ty = (c: number) => PB - ((c - 20) / (260 - 20)) * (PB - PT);
    const parts: SVGElement[] = [
      label(X0, 20, wok ? `${sayG(load)} of greens in a wok on a ${sayKW(power)} burner` : `${sayG(load)} of mushrooms in a 28 cm (11 in) pan`, { bold: true }),
      line(X0, PB, X1, PB, COL.grid, 1),
      line(X0, ty(100), X1, ty(100), COL.water, 1, { 'stroke-dasharray': '4 3' }),
      label(X0 - 6, ty(100) + 4, '100 °C', { size: 'small', anchor: 'end', fill: COL.water }),
      label(X0 - 6, ty(200) + 4, '200 °C', { size: 'small', anchor: 'end', soft: true }),
      label(X0 - 6, PB + 4, '20 °C', { size: 'small', anchor: 'end', soft: true }),
      label(X0, PB + 18, 'pan temperature over time', { size: 'small', soft: true }),
      label(X1, PB + 18, sayMin(s.seconds), { size: 'small', anchor: 'end', soft: true }),
    ];
    // Standing water, as a band under the curve.
    const maxW = Math.max(20, ...run.water);
    const wpts = run.t.map((sec, i) => `${tx(sec)},${PB - (run.water[i] / maxW) * 40}`);
    parts.push(svg('polygon', { points: `${X0},${PB} ${wpts.join(' ')} ${X1},${PB}`, fill: tint(COL.water, 0.35), stroke: 'none' }));
    parts.push(label(X1 - 4, PB - 6, 'standing water', { size: 'small', anchor: 'end', fill: COL.water }));
    if (run.brownAt !== Infinity) {
      parts.push(
        svg('rect', { x: tx(run.brownAt), y: PT, width: X1 - tx(run.brownAt), height: PB - PT, fill: tint(COL.umami, 0.12) }),
        label(tx(run.brownAt) + 4, PT + 12, 'browning', { size: 'small', fill: COL.umami, bold: true }),
      );
    }
    parts.push(svg('polyline', { points: run.t.map((sec, i) => `${tx(sec)},${ty(run.pan[i])}`).join(' '), fill: 'none', stroke: COL.hot, 'stroke-width': 2.5 }));
    redraw(g, ...parts);
    const piles = load > s.layer ? ` The food is piled ${(load / s.layer).toFixed(1)} layers deep, so it releases more water without adding any pan surface to boil it from.` : '';
    f.readout.textContent = run.brownAt === Infinity
      ? `The pan spends ${sayMin(run.wetSeconds)} at or near 100 °C boiling off water, and browning has not started by the end.${piles}`
      : `The pan spends ${sayMin(run.wetSeconds)} at or near 100 °C boiling off water; browning is well under way at ${sayMin(run.brownAt)}.${piles}`;
    if (opened && !wok && load >= 200 && run.brownAt <= 300) t.done();
    if (opened && wok && load >= 400 && run.wetSeconds <= 30 && run.brownAt <= 180) t.done();
  };

  const sL = slider(wok ? 'Greens in the wok' : 'Mushrooms in the pan', { min: 100, max: 900, step: 25, value: load, show: sayG, onInput: (v) => { load = v; paint(); }, color: 'umami' });
  const sliders = [sL];
  f.controls.append(sL.node);
  if (wok) {
    const sP = slider('Burner power into the wok', { min: 1000, max: 20000, step: 100, value: power, scale: 'log', show: sayKW, onInput: (v) => { power = v; paint(); }, color: 'hot' });
    f.controls.append(sP.node);
    sliders.push(sP);
  }
  paint();
  guessFirst(t, f, wok
    ? {
      ask: 'A home burner puts about 2 kW into a wok. About how much power does it take to stir-fry 500 g of greens without them stewing?',
      options: ['About 3 kW', 'About 6 kW', 'About 12 kW'],
      answer: 1,
      sliders,
      after: () => { opened = true; paint(); },
    }
    : {
      ask: '250 g of mushrooms in this pan start to brown after about 3 minutes. When will 500 g start?',
      options: ['After about 3 minutes', 'After about 7 minutes', 'After about 15 minutes'],
      answer: 1,
      sliders,
      after: () => { opened = true; paint(); },
    });
  return f.node;
});
