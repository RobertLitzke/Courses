// Lesson 3, Ice-age winds: how far each size of dust travels before it
// settles, and the column of loess and buried soils a road cut shows.

import { svg } from 'didactics/dom';
import { line, note, polyline, redraw, small, still } from 'didactics/draw';
import { COL, figure, frame, slider, tint } from './kit';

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

export const dustFallFigure = figure(['far'], (_ctx, t) => {
  const f = frame(W, 240, 3);
  const g = svg('g');
  f.svg.append(g);
  let wind = 8;
  let supply = 1;
  const X = (km: number) => 50 + (km / 150) * 330;
  const ground = 110;
  const paint = () => {
    const xs = Array.from({ length: 31 }, (_, i) => i * 5);
    const ref = deposit(5, 8).total;
    const thick = (km: number) => (deposit(km, wind).total / ref) * supply * 60;
    const parts: SVGElement[] = [
      svg('rect', { x: 20, y: ground - 4, width: 28, height: 8, fill: COL.dust }),
      small(34, ground + 18, 'flood', { anchor: 'middle', soft: true }),
      small(34, ground + 28, 'silt', { anchor: 'middle', soft: true }),
      line(50, ground, 380, ground, COL.rock, 3),
      svg('polygon', { points: [...xs.map((k) => `${X(k)},${ground - Math.min(80, thick(k))}`), `${X(150)},${ground}`, `${X(0)},${ground}`].join(' '), fill: tint(COL.dust, 0.75), stroke: COL.dust }),
      note(215, 22, 'Loess thickness', { anchor: 'middle', bold: true }),
      small(380, 22, 'downwind (north-east) →', { anchor: 'end', fill: COL.wind }),
    ];
    // Median grain size along the way, on a strip below.
    const top = 150;
    parts.push(note(215, top - 8, 'Typical grain size in the loess', { anchor: 'middle', bold: true }));
    const Ys = (um: number) => top + 70 - ((um - 5) / 70) * 70;
    for (const um of [10, 30, 50, 70]) parts.push(line(50, Ys(um), 380, Ys(um), COL.grid, 1), small(46, Ys(um) + 3, `${um} µm`, { anchor: 'end', soft: true }));
    parts.push(polyline(xs.map((k) => [X(k), Ys(deposit(k, wind).median)]), COL.ink, 2));
    for (const km of [0, 50, 100, 150]) parts.push(small(X(km), top + 84, `${km} km`, { anchor: 'middle', soft: true }));
    redraw(g, ...parts);
    const at100 = deposit(100, wind).median;
    f.readout.textContent = `At ${wind} m/s, the loess 100 km downwind is mostly grains near ${at100} µm, and it is ${Math.round((thick(100) / thick(5)) * 100)}% as thick as near the source. ${supply > 1.2 ? 'More silt on the flood plain thickens the loess everywhere but leaves the grain sizes as they were.' : 'Grain size follows the wind and the distance; thickness follows the supply too.'}`;
    if (wind >= 14 && at100 >= 25 && t.goal === 'far') t.done();
  };
  const ws = slider('Wind', 4, 20, 1, wind, (v) => `${v} m/s`, (v) => { wind = v; paint(); }, 'wind');
  const ss = slider('Silt supply', 0.5, 2, 0.1, supply, (v) => `${v.toFixed(1)} × today's`, (v) => { supply = v; paint(); }, 'dust');
  f.controls.append(ws.node, ss.node);
  paint();
  return f.node;
});

/** A Palouse road cut, top to bottom: what each band is and what it means. */
export const ROADCUT = [
  { name: 'Today\'s soil', h: 14, color: COL.soil, note: 'dark topsoil under the wheat' },
  { name: 'Mazama ash', h: 4, color: COL.lime, note: 'Crater Lake erupted, 7,700 years ago' },
  { name: 'Loess', h: 46, color: COL.dust, note: 'last glacial: flood silt blown in' },
  { name: 'Buried soil', h: 12, color: '#c9a77e', note: 'a warmer, wetter time: carbonate, roots' },
  { name: 'Loess', h: 34, color: COL.dust, note: 'an earlier cold, dusty time' },
  { name: 'Buried soil', h: 12, color: '#c9a77e', note: 'another interglacial' },
  { name: 'Older loess', h: 30, color: COL.dust, note: 'dozens more pairs, back 2 million years' },
  { name: 'Basalt', h: 16, color: COL.rock, note: 'Columbia River lava, 16 million years old' },
] as const;

export const roadCutFigure = (): { node: HTMLElement } => {
  const s = still(W, 210);
  let y = 14;
  const parts: SVGElement[] = [];
  for (const b of ROADCUT) {
    parts.push(svg('rect', { x: 40, y, width: 90, height: b.h, fill: b.color, stroke: 'rgba(0,0,0,0.15)' }));
    if (b.name.includes('soil')) for (let x = 48; x < 130; x += 14) parts.push(line(x, y + 2, x + 3, y + b.h - 2, COL.soil, 0.8));
    parts.push(note(140, y + b.h / 2 + 3, b.name, { bold: true }), small(220, y + b.h / 2 + 3, b.note, { soft: true }));
    y += b.h + 2;
  }
  s.svg.append(...parts);
  return { node: s.node };
};

export const FIGS = {
  'dust-fall': dustFallFigure,
  'road-cut': roadCutFigure,
};
