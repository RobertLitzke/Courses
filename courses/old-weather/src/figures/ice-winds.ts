// Lesson 3, Ice-age winds: how far each size of dust travels before it
// settles, and the column of loess and buried soils a road cut shows.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, slider } from './kit';
import { bed, gust, LOOK, slab } from './look';

const W = 400;

/**
 * How fast a quartz grain of `um` micrometres falls through still air, in
 * m/s: Stokes's law, (density difference) g d² / (18 × air's viscosity).
 * Good for silt; it overstates the speed of sand, which falls too fast for
 * the law to hold.
 */
export const settling = (um: number) => ((2650 - 1.2) * 9.81 * (um * 1e-6) ** 2) / (18 * 1.8e-5);

/** The grain sizes the wind lifts off a silty flood plain, in micrometres, and how much of each (a share of the mass). */
export const SOURCE = [
  { um: 8, share: 0.12 },
  { um: 15, share: 0.18 },
  { um: 25, share: 0.22 },
  { um: 40, share: 0.22 },
  { um: 60, share: 0.16 },
  { um: 90, share: 0.1 },
] as const;

/** How high turbulence carries dust before it starts to fall out, in metres: a single number for a sketch. */
const LIFT = 300;

/**
 * The dust laid down `km` downwind of the source, per unit of supply, for a
 * wind of `wind` m/s: each size falls out at a rate set by its settling speed
 * against the wind's carry, so its deposit thins exponentially with distance
 * over a length of wind × lift ÷ settling speed.
 */
export function deposit(km: number, wind: number): { total: number; median: number } {
  const parts = SOURCE.map((s) => {
    const reach = (wind * LIFT) / settling(s.um) / 1000; // km
    return { um: s.um, mass: (s.share / reach) * Math.exp(-km / reach) };
  });
  const total = parts.reduce((a, p) => a + p.mass, 0);
  let acc = 0;
  let median: number = parts[parts.length - 1].um;
  for (const p of parts) {
    acc += p.mass;
    if (acc >= total / 2) {
      median = p.um;
      break;
    }
  }
  return { total, median };
}

/**
 * The average grain in the loess `km` downwind, by mass. It changes smoothly
 * with distance, where `deposit`'s middle grain jumps from one of the six
 * sizes to the next.
 */
export function averageGrain(km: number, wind: number): number {
  let [mass, sum] = [0, 0];
  for (const s of SOURCE) {
    const reach = (wind * LIFT) / settling(s.um) / 1000;
    const m = (s.share / reach) * Math.exp(-km / reach);
    mass += m;
    sum += m * s.um;
  }
  return sum / mass;
}

export const dustFallFigure = figure(['far'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  let wind = 8;
  let supply = 1;
  const kms = Array.from({ length: 76 }, (_, i) => i * 2);
  const ref = deposit(5, 8).total;
  const thick = (km: number, w: number, s: number) => (deposit(km, w).total / ref) * s * 100;
  const across = { from: 0, to: 150, marks: [[0, ''], [50, ''], [100, ''], [150, '']] as const };
  const a = axes(LOOK, { x: 48, y: 34, w: 340, h: 88, across, up: { from: 0, to: 150, marks: [[0, ''], [50, '50'], [100, '100']], name: 'Thickness of the loess' } });
  const b = axes(LOOK, { x: 48, y: 158, w: 340, h: 94, across: { from: 0, to: 150, marks: [[0, '0 km'], [50, '50'], [100, '100'], [150, '150']], name: 'distance downwind (north-east)' }, up: { from: 0, to: 70, marks: [0, 25, 50], name: 'Average grain size, µm' } });
  const g = svg('g');
  const pile = svg('g', { 'clip-path': 'url(#dust-panel)' });
  const floor = a.Y(0);
  f.svg.append(
    ...a.ground, ...b.ground, LOOK.soft(388, 26, '100 is 5 km out at 8 m/s', { anchor: 'end' }),
    slab(8, floor, 40, 10, COL.dust, 3), LOOK.soft(8, floor + 25, 'silt'),
    svg('line', { x1: a.X(100), y1: 34, x2: a.X(100), y2: b.Y(0), stroke: LOOK.color.ink, 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: 0.6 }), svg('clipPath', { id: 'dust-panel' }, svg('rect', { x: 48, y: 34, width: 340, height: 89 })), pile, g);
  const top = (w: number, s: number) => kms.map((k) => [a.X(k), a.Y(thick(k, w, s))] as const);
  const paint = () => {
    const at100 = averageGrain(100, wind);
    const moved = wind !== 8 || supply !== 1;
    const base = kms.map((k) => [a.X(k), floor] as const);
    redraw(pile, bed(top(wind, supply), base, COL.dust, 5), ...(moved ? [a.curve(kms.map((k) => [k, thick(k, 8, 1)] as const), LOOK.color.soft, 1.4, '4 3')] : []));
    redraw(g,
      ...(moved ? [b.curve(kms.map((k) => [k, averageGrain(k, 8)] as const), LOOK.color.soft, 1.4, '4 3'), LOOK.soft(382, 50, 'dashed: 8 m/s, silt × 1', { anchor: 'end' })] : []),
      b.curve(kms.map((k) => [k, averageGrain(k, wind)] as const), LOOK.deep(COL.wind), 2.6),
      gust(120 + wind * 3, 64, 90, 30 + wind * 6, LOOK.deep(COL.wind), { wide: 3 + wind * 0.25 }), LOOK.ink(98, 50, `wind ${wind} m/s`, { color: LOOK.deep(COL.wind) }),
      b.dot(100, at100, LOOK.deep(COL.wind), 5), LOOK.ink(b.X(100) + 8, b.Y(at100) + (wind < 8 ? 17 : -9), `${Math.round(at100)} µm`, { color: LOOK.deep(COL.wind) }));
    const share = Math.round((deposit(100, wind).total * 100) / deposit(5, wind).total);
    f.readout.textContent = `At ${wind} m/s, the loess 100 km downwind averages ${Math.round(at100)} µm grains, and it is ${share}% as thick as it is 5 km out. ${supply !== 1 ? `${supply > 1 ? 'More silt thickens' : 'Less silt thins'} the loess everywhere but leaves the grain sizes as they were.` : 'A stronger wind carries coarser grains this far.'}`;
    if (at100 >= 25 && t.goal === 'far') t.done();
  };
  const ws = slider('Wind', 4, 20, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; paint(); }, 'wind');
  const ss = slider('Silt supply', 0.5, 2, 0.1, supply, (v) => `× ${v.toFixed(1)}`, (v) => { supply = v; paint(); }, 'dust');
  f.controls.append(ws.node, ss.node);
  paint();
  return f.node;
});

/** A Palouse road cut, top to bottom: what each band is and what it means. `time` is the climate it was laid down or formed in. */
export const ROADCUT = [
  { name: 'Today\'s soil', h: 24, color: COL.soil, note: 'dark topsoil under the wheat', time: 'warm' },
  { name: 'Mazama ash', h: 12, color: '#fbf6e6', note: 'Crater Lake erupted, 7,700 years ago', time: 'warm' },
  { name: 'Loess', h: 54, color: COL.dust, note: 'last glacial: flood silt blown in', time: 'cold' },
  { name: 'Buried soil', h: 28, color: '#a5764a', note: 'a warmer, wetter time: carbonate, roots', time: 'warm' },
  { name: 'Loess', h: 40, color: COL.dust, note: 'an earlier cold, dusty time', time: 'cold' },
  { name: 'Buried soil', h: 28, color: '#a5764a', note: 'another interglacial', time: 'warm' },
  { name: 'Older loess', h: 38, color: '#ab8d64', note: 'dozens more pairs, back 2 million years', time: '' },
  { name: 'Basalt', h: 30, color: COL.rock, note: 'Columbia River lava, 16 million years old', time: '' },
] as const;

export const roadCutFigure = (): { node: HTMLElement } => {
  const s = LOOK.still(W, 300);
  const [x, w] = [34, 96];
  let y = 26;
  const parts: SVGElement[] = [LOOK.soft(388, 16, 'read it from the bottom up', { anchor: 'end' })];
  const rng = makeRng(11);
  ROADCUT.forEach((b, i) => {
    parts.push(slab(x, y, w, b.h, b.color, i + 2));
    if (b.name === 'Buried soil') {
      // Old root channels, and the white carbonate nodules that mark a dry climate.
      for (let k = 0; k < 9; k++) {
        const rx = x + 6 + k * 10.4;
        parts.push(svg('path', { d: `M${rx},${y + 2}q${rng() * 4 - 2},${b.h * 0.3} ${rng() * 6 - 3},${b.h * (0.5 + rng() * 0.3)}`, stroke: '#5b3017', 'stroke-width': 1.3, fill: 'none', 'stroke-linecap': 'round' }), svg('circle', { cx: rx + 3 + rng() * 3, cy: y + b.h * (0.55 + rng() * 0.32), r: 1.6 + rng() * 1.2, fill: '#fffaf0' }));
      }
    }
    if (b.name === 'Basalt') for (let k = 1; k < 8; k++) parts.push(svg('path', { d: `M${x + k * 12},${y + 4}v${b.h - 4}`, stroke: '#6b6257', 'stroke-width': 1.2 }));
    if (b.time) parts.push(svg('rect', { x: 14, y: y + 1, width: 12, height: b.h - 2, fill: b.time === 'cold' ? COL.cold : COL.warm, 'fill-opacity': 0.8 }));
    const mid = y + b.h / 2;
    parts.push(...(i < 2 ? [LOOK.ink(142, mid + 4, b.name), LOOK.soft(232, mid + 4, i ? '7,700 years, Crater Lake' : 'dark, under the wheat')] : [LOOK.ink(142, mid - 2, b.name), LOOK.soft(142, mid + 13, b.note)]));
    y += b.h;
  });
  parts.push(svg('rect', { x: 14, y: 8, width: 10, height: 10, fill: COL.cold, 'fill-opacity': 0.8 }), LOOK.soft(28, 17, 'cold, dusty'), svg('rect', { x: 104, y: 8, width: 10, height: 10, fill: COL.warm, 'fill-opacity': 0.8 }), LOOK.soft(118, 17, 'warm'));
  s.svg.append(...parts);
  return { node: s.node };
};

export const FIGS = {
  'dust-fall': dustFallFigure,
  'road-cut': roadCutFigure,
};
