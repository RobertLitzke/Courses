// C3, The bar at the mouth: swell steepening as it meets the ebb over the
// Columbia bar, through a tide, with the bar open, rough or breaking (a
// marquee, painted in bar-art.ts); and a plan of the mouth with its jetties,
// spits and channel (a still, bar-mouth.ts).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { BAR_X, H as ART_H, paintBar, SEA, W as ART_W, Y, type Column } from './bar-art';
import { mouthStill } from './bar-mouth';
import { figure, frame, player, slider, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, type Pt } from './look';

const G = 9.81;

// ---- Waves on a current ------------------------------------------------------------------------------

/** The wave's frequency relative to the moving water, for wavenumber k in depth h: σ² = g k tanh(kh). */
const sigma = (k: number, h: number) => Math.sqrt(G * k * Math.tanh(k * h));
/** Group speed relative to the water: how fast a wave's energy moves through it. */
export function groupSpeed(k: number, h: number): number {
  const kh = k * h;
  const n = 0.5 * (1 + (2 * kh) / Math.sinh(2 * kh));
  return n * (sigma(k, h) / k);
}

/**
 * The wavenumber (radians per metre) of a wave of period T seconds in water h
 * metres deep running at U m/s along the wave's direction (negative: against
 * it, as the ebb meets incoming swell). The frequency seen from the ground
 * stays the same: ω = σ + kU. Returns null when the current is strong enough
 * to stop the waves' energy from getting through (the waves are blocked and
 * break).
 */
export function waveNumber(T: number, h: number, U: number): number | null {
  const w = (2 * Math.PI) / T;
  const f = (k: number) => sigma(k, h) + k * U - w;
  // Against a current, f rises, peaks where the energy stands still (cg + U = 0), then falls.
  let top = 50;
  if (U < 0) {
    let lo = 1e-6;
    let hi = 50;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (groupSpeed(mid, h) + U > 0) lo = mid;
      else hi = mid;
    }
    top = lo;
    if (f(top) < 0) return null;
  }
  let lo = 1e-6;
  let hi = top;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface BarWaves {
  /** Wave height over the bar, m (the significant height, as forecasts give it). */
  height: number;
  /** Crest to crest, m. */
  length: number;
  /** Height over length. */
  steepness: number;
  /** The steepest a wave can be here before it breaks (Miche: 0.142 tanh kh). */
  limit: number;
  /** The biggest waves (about 1.8 times the significant height) as a share of the breaking limit. */
  big: number;
  blocked: boolean;
}

/** How much bigger than the significant height the highest waves in a few hundred run. */
export const BIGGEST = 1.8;

/**
 * Swell of height H0 and period T arriving from deep water with no current,
 * crossing water h deep that runs at U. Its energy flux, counted as wave
 * action (energy over the relative frequency, carried at cg + U), is kept,
 * so a wave slowed by an opposing current grows.
 */
export function overBar(H0: number, T: number, h: number, U: number): BarWaves {
  const w = (2 * Math.PI) / T;
  const cg0 = (G * T) / (4 * Math.PI);
  const k = waveNumber(T, h, U);
  if (k === null) return { height: Infinity, length: 0, steepness: Infinity, limit: 0, big: Infinity, blocked: true };
  const s = sigma(k, h);
  const cg = groupSpeed(k, h);
  const height = H0 * Math.sqrt((cg0 / w) / ((cg + U) / s));
  const length = (2 * Math.PI) / k;
  const limit = 0.142 * Math.tanh(k * h);
  const steepness = height / length;
  // The biggest waves break on steepness, or on depth (about 0.78 of it).
  const big = Math.max((BIGGEST * steepness) / limit, (BIGGEST * height) / (0.78 * h));
  return { height, length, steepness, limit, big, blocked: false };
}

/** What the bar is like for a small boat, from the biggest waves' share of the breaking limit. */
export function barState(b: Pick<BarWaves, 'big' | 'blocked'>): 'open' | 'rough' | 'breaking' {
  if (b.blocked || b.big >= 1) return 'breaking';
  if (b.big >= 0.6) return 'rough';
  return 'open';
}

/** The model bar: its depth (m), the swell's period (s), the tide's own current (m/s) and the tide's length (h). */
export const BAR = { depth: 12, period: 10, tide: 1.8, hours: 12.4 };

/** The surface current over the bar at `hour` after low water (positive: flood, running in), with the river's outflow `river` m/s added to the ebb. */
export const barCurrent = (hour: number, river: number) => BAR.tide * Math.sin((2 * Math.PI * hour) / BAR.hours) - river;

/** The river's push on the surface current over the bar, m/s, for a flow in m³/s (a model: the fresh water spreads out over the salt in a thin layer). */
export const riverPush = (q: number) => q / 20000;

/** m/s to knots. */
export const KNOTS = 1.9438;

/** Depth along the section, m: offshore at the left, up over the bar, then a little deeper inside the mouth. */
export const depthAt = (x: number) => (x < BAR_X
  ? 26 - (26 - BAR.depth) * Math.min(1, Math.max(0, (x - 40) / (BAR_X - 40))) ** 1.4
  : BAR.depth + (18 - BAR.depth) * Math.min(1, (x - BAR_X) / 120));
/** The ebb or flood runs strongest in the mouth and fades offshore. */
const share = (x: number) => Math.min(1, Math.max(0, (x - 60) / 190));
/** Meters of sea to one unit across the drawing. */
const PER = 2.4;

// What it is for: work out that the same swell is a hill on the flood and a
// breaking wall on the ebb, because water running against the waves shortens
// and lifts them. The chart keeps the whole tide, so the bad hours show at once.
export const barFigure = figure(['closed'], (ctx, t) => {
  let hour = 2;
  let swell = 2;
  let river = 7000;
  let phase = 0;
  let drift = 0;
  let columns: Column[] = [];
  const now = () => barCurrent(hour, riverPush(river));
  const art: Stage = stage(ART_W, ART_H, (c) => paintBar(c, art, { columns, phase, drift, current: now(), share, depthAt }), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const over = { edge: 'rgba(6, 34, 46, 0.66)' };
  const red = '#ff9d8c';
  /** The wave at every place along the section, from the depth and current there. */
  const measure = () => {
    const U = now();
    let turn = 0;
    let last = 0;
    let gone = false;
    columns = [];
    for (let x = 0; x <= ART_W; x += 2) {
      const [h, u] = [depthAt(x), U * share(x)];
      const b = overBar(swell, BAR.period, h, u);
      const k = waveNumber(BAR.period, h, u);
      if (k === null || b.blocked) gone = true;
      last = k ?? last;
      turn += last * PER * 2;
      const breaking = gone || barState(b) === 'breaking';
      columns.push({ x, turn, breaking, height: gone ? 0.4 : breaking ? Math.min(b.height, (b.limit * b.length) / 1.2) : b.height });
    }
  };
  const tide = (): SVGElement[] => {
    const hours = Array.from({ length: 63 }, (_, i) => i / 5);
    const at = (h: number) => barCurrent(h, riverPush(river));
    const load = (h: number) => Math.min(1.5, overBar(swell, BAR.period, BAR.depth, at(h)).big);
    const strip = axes(LOOK, { dusk: true, x: 62, y: 284, w: 326, h: 44, across: { from: 0, to: BAR.hours, marks: [] }, up: { from: -5.4, to: 3.6, marks: [] } });
    const a = axes(LOOK, { dusk: true, x: 62, y: 351, w: 326, h: 66, across: { from: 0, to: BAR.hours, marks: [0, 3, 6, 9, 12] }, up: { from: 0, to: 1.5, marks: [[0.6, 'rough'], [1, 'breaking']] } });
    const run = hours.map((h): Pt => [h, at(h) * KNOTS]);
    const zero = hours.map((h): Pt => [h, 0]);
    const loads = hours.map((h): Pt => [h, load(h)]);
    return [
      cream(62, 278, 'The current, through one tide'),
      strip.ground[0], strip.between(run, zero, NIGHT.flow, 0.24), strip.curve(zero, INK.pale, 0.9), strip.curve(run, NIGHT.flow, 2.2),
      pale(56, strip.Y(2), 'flood', { anchor: 'end' }), pale(56, strip.Y(-3.6), 'ebb', { anchor: 'end' }),
      cream(62, 345, 'The biggest waves on the bar, through one tide'),
      ...a.ground, a.between(loads.map(([h, v]): Pt => [h, Math.max(1, v)]), loads.map(([h]): Pt => [h, 1]), red, 0.45),
      a.curve([[0, 1], [BAR.hours, 1]], red, 1.3, '5 3'), a.curve(loads, '#f4fbf4', 2.4),
      svg('path', { d: `M${a.X(hour)},284V417`, stroke: INK.cream, 'stroke-width': 1, opacity: 0.8 }),
      strip.dot(hour, at(hour) * KNOTS, NIGHT.flow, 4.4), a.dot(hour, load(hour), load(hour) >= 1 ? red : '#f4fbf4', 5),
      pale(225, 449, 'hours after low water', { anchor: 'middle' }),
    ];
  };
  const paint = () => {
    measure();
    const U = now();
    const b = overBar(swell, BAR.period, BAR.depth, U);
    const state = barState(b);
    const knots = (Math.abs(U) * KNOTS).toFixed(1);
    const slack = Math.abs(U) < 0.15;
    art.paint();
    redraw(g,
      cream(12, 33, state === 'open' ? 'Bar open' : state === 'rough' ? 'Rough' : 'Breaking', { as: 'figure', color: state === 'breaking' ? red : INK.cream, ...over }),
      pale(13, 51, `hour ${hour.toFixed(1)} after low water`, over),
      cream(388, 26, slack ? 'slack water' : `${U > 0 ? 'flood' : 'ebb'}, ${knots} knots`, { anchor: 'end', color: NIGHT.flow, ...over }),
      pale(388, 42, slack ? '' : U > 0 ? 'running in \u2192' : '\u2190 running out', { anchor: 'end', ...over }),
      cream(12, 72, `${swell.toFixed(1)} m swell \u2192`, over),
      cream(BAR_X, 70, b.blocked ? 'stopped by the ebb' : `${b.height.toFixed(1)} m`, { anchor: 'middle', as: 'title', color: state === 'breaking' ? red : INK.cream, ...over }),
      ...(b.blocked ? [] : [pale(BAR_X, 85, `${Math.round(b.length)} m apart`, { anchor: 'middle', ...over })]),
      cream(12, SEA + 104, 'Pacific', over), cream(388, SEA + 106, 'river mouth', { anchor: 'end', ...over }),
      cream(BAR_X, Y(BAR.depth) + 26, 'the bar', { as: 'title', anchor: 'middle', ...over }), pale(BAR_X, Y(BAR.depth) + 42, `${BAR.depth} m down`, { anchor: 'middle', ...over }),
      ...tide(),
    );
    const flowing = slack ? 'slack water' : U > 0 ? `flood tide running in at ${knots} knots` : `ebb tide running out at ${knots} knots`;
    const waves = b.blocked ? 'the ebb stops the swell outright and it breaks' : `the ${swell.toFixed(1)} m swell is ${b.height.toFixed(1)} m over the bar, ${Math.round(b.length)} m crest to crest`;
    const verdict = state === 'open' ? 'Bar open.' : state === 'rough' ? 'Rough: small boats should wait.' : 'Breaking: the bar is closed to small boats.';
    f.readout.textContent = `Hour ${hour.toFixed(1)} after low water, ${flowing}: ${waves}. ${verdict}`;
    if (state === 'breaking' && swell <= 3 && t.goal === 'closed') t.done();
  };
  // The sea runs ten times faster than life: a crest passes every second.
  const sea = stir(art.node, ctx, (dt) => {
    phase -= 2 * Math.PI * dt;
    drift += now() * dt * 62;
    art.flow();
  }, 6);
  const hours = slider('Hours after low water', 0, 12.4, 0.2, hour, (v) => v.toFixed(1), (v) => { hour = v; paint(); sea.wake(); }, 'flow');
  const play = player(hours, ctx, { seconds: 14 });
  const sw = slider('Swell offshore', 0.5, 6, 0.5, swell, (v) => `${v.toFixed(1)} m`, (v) => { swell = v; paint(); sea.wake(); }, 'wind');
  const rv = slider('River', 3000, 15000, 1000, river, (v) => `${(v / 1000).toFixed(0)},000 m³/s`, (v) => { river = v; paint(); sea.wake(); }, 'water');
  f.controls.append(play.node, hours.node, sw.node, rv.node);
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'bar-waves': barFigure,
  'bar-mouth': mouthStill,
};
