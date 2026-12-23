// Lesson 3, Soil that blew in: silt blown downwind from a source of bare
// sediment, settling by size (each size falls out over a distance set by the
// wind and how fast it falls), with or without floods that scoured the ground
// near the source. Guessed first: which cut has the coarser grains.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { bed, LOOK, slab } from './look';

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

/** The two road cuts the question is about, in km from the source. */
const CUTS = [20, 150] as const;

export const plumeFigure = figure(['downwind'], (_ctx, t) => {
  const f = LOOK.frame(W, 338, 4);
  let wind = 10;
  let floods = true;
  let movedWind = false;
  let sawNoFloods = false;
  const ks = Array.from({ length: 101 }, (_, i) => i * 3);
  const a = axes(LOOK, { x: 52, y: 38, w: 336, h: 76, across: { from: 0, to: MAX_KM, marks: [] }, up: { from: 0, to: 0.04, marks: [[0, '0'], [0.02, '0.02'], [0.04, '0.04']], name: 'Average grain, mm' } });
  const b = axes(LOOK, { x: 52, y: 166, w: 336, h: 104, across: { from: 0, to: MAX_KM, marks: [[0, '0 km'], [100, '100'], [200, '200'], [300, '300']] }, up: { from: 0, to: 1, marks: [], name: 'How thick the loess is' } });
  const floor = b.Y(0);
  const sizes = svg('g');
  const pile = svg('g', { 'clip-path': 'url(#loess-panel)' });
  const g = svg('g');
  f.svg.append(...a.ground, ...b.ground, svg('clipPath', { id: 'loess-panel' }, svg('rect', { x: 52, y: 166, width: 336, height: 105 })), sizes, pile, slab(6, floor, 46, 9, '#cfc79f', 2), LOOK.ink(6, floor - 6, 'source'), LOOK.soft(388, 157, 'height not to scale', { anchor: 'end' }), g);
  const paint = () => {
    const ready = open();
    const stacks = ks.map((km) => deposit(km, wind, floods));
    const sum = (d: readonly number[]) => d.reduce((x, y) => x + y, 0);
    const most = Math.max(1, ...stacks.map(sum)) / 0.78;
    const at = (i: number, v: number) => [b.X(ks[i]), b.Y(v / most)] as const;
    let below = ks.map(() => 0);
    const layers = SIZES.map((s, i) => {
      const upper = ks.map((_, j) => below[j] + stacks[j][i]);
      const shape = bed(upper.map((v, j) => at(j, v)), below.map((v, j) => at(j, v)), ready ? s.color : '#97a277', i + 3, i === 2 || !ready ? 1 : 0.4);
      below = upper;
      return shape;
    });
    const thick = thickest(wind, floods);
    // What would lie there had no flood come, on the same scale.
    const whole = ks.map((km, i) => at(i, sum(deposit(km, wind, false))));
    redraw(pile, ...layers.reverse(), ...(floods ? [svg('polyline', { points: whole.map((p) => p.join(',')).join(' '), fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' })] : []));
    redraw(sizes, ...(ready ? [a.curve(ks.map((km) => [km, meanSize(km, wind)] as const), LOOK.color.ink)] : [LOOK.ink(a.X(150), a.Y(0.012), '?', { as: 'figure', anchor: 'middle', color: LOOK.deep(COL.silt) })]));
    const peak = b.Y(sum(deposit(thick, wind, floods)) / most);
    const orange = LOOK.deep(COL.air);
    const sandy = 8 + wind * 1.5;
    redraw(g,
      ...CUTS.flatMap((km) => [
        svg('path', { d: `M${b.X(km)},${ready ? a.Y(meanSize(km, wind)) : 40}V${a.Y(0)}M${b.X(km)},166V${floor}`, stroke: LOOK.color.ink, 'stroke-width': 1.3, 'stroke-dasharray': '2 3' }),
        LOOK.ink(b.X(km) + 5, 129, `cut at ${km} km`, { edge: '#f6eedf' }),
        ...(ready ? [a.dot(km, meanSize(km, wind), LOOK.color.ink), LOOK.ink(a.X(km) + 8, a.Y(meanSize(km, wind)) + (km < 100 ? 28 : -9), `${meanSize(km, wind).toFixed(3)} mm`)] : [])]),
      LOOK.ink(388, 22, `wind ${wind} m/s`, { anchor: 'end', color: orange }), svg('path', { d: `M${286 - wind * 4},17.5H288m0,-6l14,6l-14,6Z`, stroke: orange, 'stroke-width': 2 + wind * 0.12, fill: orange, 'stroke-linejoin': 'round' }),
      LOOK.ink(b.X(thick) + (thick < 20 ? 8 : 0), peak - 7, 'thickest', { anchor: thick < 20 ? 'start' : 'middle', edge: '#f6eedf' }),
      // Hopping sand never gets far; the floods bared the ground beyond it.
      ...Array.from({ length: Math.floor((sandy - 2) / 5) + 1 }, (_, i) => svg('path', { d: `M${b.X(2 + i * 5) - 1},${floor}q4,-${7 + wind * 0.3} 6,0Z`, fill: LOOK.deep(COL.sand) })), LOOK.ink(52, floor + 36, `sand dunes, to ${Math.round(sandy)} km`, { color: LOOK.deep(COL.sand) }),
      ...(floods ? [svg('rect', { x: 52, y: floor + 1, width: b.X(60) - 52, height: 5, fill: COL.water, opacity: 0.75 }), LOOK.ink(388, floor + 36, 'blue: scoured by the floods', { anchor: 'end', color: LOOK.deep(COL.water) })] : []),
      ...(ready ? SIZES.flatMap((s, i) => [svg('rect', { x: 52 + i * 112, y: 318, width: 11, height: 11, fill: s.color }), LOOK.soft(68 + i * 112, 328, s.name)]) : []),
      ...(floods ? [LOOK.soft(388, 181, 'dashed: with no floods', { anchor: 'end' })] : []));
    if (!ready) return;
    f.readout.textContent = `Grains average ${meanSize(20, wind).toFixed(3)} mm at 20 km and ${meanSize(150, wind).toFixed(3)} mm at 150 km: coarse silt falls out first. ` + (floods
      ? `The floods stripped the loess near the source, so it is thickest about ${thick} km downwind.`
      : 'With no floods to scour it, the loess is thickest right beside the source.');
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
