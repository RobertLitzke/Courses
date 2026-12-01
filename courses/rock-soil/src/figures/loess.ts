// Lesson 3, Soil that blew in: silt blown downwind from a source of bare
// sediment, settling by size (each size falls out over a distance set by the
// wind and how fast it falls), with or without floods that scoured the ground
// near the source. Guessed first: which cut has the coarser grains.

import { svg } from 'didactics/dom';
import { label, line, polyline, redraw, small, type P } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, toggles, tint } from './kit';

const W = 400;
const MAX_KM = 300;

/** The silt sizes the model carries: a typical diameter in mm, its falling speed in air (m/s, Stokes) and its share of the dust. */
export const SIZES = [
  { name: 'coarse silt', mm: 0.04, fall: 0.13, share: 0.45, color: '#5d6b40' },
  { name: 'medium silt', mm: 0.02, fall: 0.032, share: 0.35, color: '#7c8a5c' },
  { name: 'fine silt', mm: 0.008, fall: 0.0052, share: 0.2, color: '#b3bf95' },
] as const;

/** Kilometres over which a size falls out in a wind of `wind` m/s (a model: proportional to wind over falling speed). */
export const fallLength = (fall: number, wind: number) => 0.36 * wind / fall;

/** Share of the loess the floods left at `km` from the source (scoured near it, untouched far off). */
export const kept = (km: number, floods: boolean) => (floods ? 1 / (1 + Math.exp(-(km - 70) / 12)) : 1);

/** Loess thickness in metres from each size at `km` downwind, for a wind of `wind` m/s. */
export function deposit(km: number, wind: number, floods: boolean): number[] {
  const scale = 75 / 1.2; // tuned so the thickest Palouse-like loess is tens of metres
  return SIZES.map((s) => {
    const L = fallLength(s.fall, wind);
    return scale * s.share * (30 / L) * Math.exp(-km / L) * kept(km, floods);
  });
}

/** The mean grain size (mm) of the loess at `km`, weighted by thickness. */
export function meanSize(km: number, wind: number): number {
  const d = deposit(km, wind, false);
  const t = d.reduce((a, b) => a + b, 0);
  return SIZES.reduce((a, s, i) => a + s.mm * d[i], 0) / t;
}

/** Where the loess is thickest, in km from the source. */
export function thickest(wind: number, floods: boolean): number {
  let best = 0;
  let at = 0;
  for (let km = 0; km <= MAX_KM; km += 1) {
    const t = deposit(km, wind, floods).reduce((a, b) => a + b, 0);
    if (t > best) { best = t; at = km; }
  }
  return at;
}

export const plumeFigure = figure(['downwind'], (_ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let wind = 10;
  let floods = true;
  let movedWind = false;
  let sawNoFloods = false;
  const X0 = 40;
  const X1 = 380;
  const BASE = 200;
  const xOf = (km: number) => X0 + (km / MAX_KM) * (X1 - X0);
  const paint = () => {
    const parts: SVGElement[] = [];
    // The thickness of each size, stacked, along the way.
    const stepKm = 3;
    const ks: number[] = [];
    for (let km = 0; km <= MAX_KM; km += stepKm) ks.push(km);
    const stacks = ks.map((km) => deposit(km, wind, floods));
    const top = Math.max(1, ...stacks.map((d) => d.reduce((a, b) => a + b, 0)));
    const vscale = 90 / top;
    let below = ks.map(() => 0);
    SIZES.forEach((s, i) => {
      const upper = ks.map((_, j) => below[j] + stacks[j][i]);
      const pts: P[] = [...ks.map((km, j) => [xOf(km), BASE - upper[j] * vscale] as P), ...[...ks].reverse().map((km, j) => [xOf(km), BASE - below[ks.length - 1 - j] * vscale] as P)];
      parts.push(svg('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill: s.color }));
      below = upper;
    });
    // The source, and sand near it: dunes within the reach of hopping sand.
    parts.push(svg('rect', { x: X0 - 30, y: BASE - 6, width: 30, height: 6, fill: COL.siltPale, stroke: COL.soft, 'stroke-width': 0.6 }));
    parts.push(small(X0 - 30, BASE - 12, 'source', { bold: true }));
    const sandKm = 8 + wind * 1.5;
    for (let km = 2; km < sandKm; km += 4) parts.push(svg('path', { d: `M${xOf(km) - 4},${BASE} q4,-${6 + wind * 0.3} 8,0 z`, fill: COL.sand }));
    if (floods) {
      parts.push(svg('rect', { x: X0, y: BASE + 2, width: xOf(60) - X0, height: 5, fill: tint(COL.water, 0.4) }));
      parts.push(small(X0 + 2, BASE + 30, 'scoured by floods: sand and bare basalt', { fill: COL.water }));
    }
    // The ground and the distance axis.
    parts.push(line(X0 - 30, BASE, X1, BASE, COL.ink, 1.2));
    parts.push(small(X1, BASE - 70, 'thickness, not to scale', { anchor: 'end', soft: true }));
    for (const km of [0, 100, 200, 300]) parts.push(line(xOf(km), BASE, xOf(km), BASE + 4, COL.ink, 1), small(xOf(km), BASE + 16, `${km} km`, { anchor: 'middle', soft: true }));
    // Mean grain size along the way: a dashed line, finer to the right.
    const mean: P[] = ks.filter((km) => km >= 10).map((km) => [xOf(km), 44 + (0.04 - meanSize(km, wind)) / 0.032 * 34] as P);
    parts.push(polyline(mean, COL.ink, 1.2, { 'stroke-dasharray': '4 3', fill: 'none' }));
    parts.push(small(xOf(12), 34, 'average grain size (higher is coarser)', { soft: true }));
    // Wind arrow and key.
    parts.push(label(X1, 20, `wind ${wind} m/s →`, { anchor: 'end', bold: true }));
    SIZES.forEach((s, i) => parts.push(svg('rect', { x: 250, y: 30 + i * 13, width: 9, height: 9, fill: s.color }), small(263, 38 + i * 13, s.name, { soft: true })));
    const at = thickest(wind, floods);
    const tAt = deposit(at, wind, floods).reduce((a, b) => a + b, 0);
    parts.push(line(xOf(at), BASE - tAt * vscale - 4, xOf(at), BASE - tAt * vscale - 14, COL.ink, 1), small(xOf(at), BASE - tAt * vscale - 18, 'thickest', { anchor: 'middle', bold: true }));
    redraw(g, ...parts);
    if (!open()) return;
    const m20 = meanSize(20, wind);
    const m150 = meanSize(150, wind);
    f.readout.textContent = `Grains average ${m20.toFixed(3)} mm at 20 km and ${m150.toFixed(3)} mm at 150 km: coarse silt falls out first. ` + (floods
      ? `The floods stripped the loess near the source, so it is thickest about ${at} km downwind.`
      : `With no floods to scour it, the loess is thickest right beside the source.`);
    if (movedWind && sawNoFloods) t.done();
  };
  const ws = slider('Wind', 5, 20, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; movedWind = true; paint(); }, 'air');
  const fl = toggles(['Floods scoured near the source'], [floods], (v) => { floods = v[0]; if (!floods) sawNoFloods = true; paint(); });
  f.controls.append(ws.node, fl.node);
  const open = guessFirst(t, f, {
    ask: 'Two loess road cuts lie 20 km and 150 km downwind of the same source of silt. Which has the coarser grains?',
    options: ['The cut at 20 km', 'The cut at 150 km', 'Neither: wind mixes them evenly'],
    answer: 0,
    why: [
      'Coarse silt falls through the air fastest, so it settles out first, nearest the source.',
      'Fine silt stays aloft longest and travels farthest, so the far cut is the finer one.',
      'Wind does mix the dust as it rises, but grains of different sizes fall out at different speeds, so they separate downwind.',
    ],
    sliders: [ws],
    buttons: fl.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
