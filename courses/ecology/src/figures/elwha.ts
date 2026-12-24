// Branch W2, After the dams came down: the Elwha River's long profile from
// the sea to the mountains, 2010 to 2020, as its two dams were taken out,
// the trapped sediment washed down and salmon moved back upstream.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { chart, rule } from './chart';
import { bed, H, km2x, paintRiver, W } from './elwha-art';
import { COL, figure, frame, player, slider } from './kit';
import { LIT, LOOK } from './look';

export const KM = 65;

export interface Dam { name: string; km: number; height: number; start: number; gone: number; sediment: number }

/** The two dams: river km from the mouth, height (m), when removal began and ended (decimal years), sediment behind them (million m³, roughly). */
export const DAMS: readonly Dam[] = [
  { name: 'Elwha Dam', km: 7.9, height: 33, start: 2011.7, gone: 2012.2, sediment: 3 },
  { name: 'Glines Canyon Dam', km: 21.6, height: 64, start: 2011.7, gone: 2014.6, sediment: 17 },
];

/** Height left of a dam in `year`, m. */
export const damLeft = (d: Dam, year: number) => (year <= d.start ? d.height : year >= d.gone ? 0 : d.height * (1 - (year - d.start) / (d.gone - d.start)));

/** Sediment still behind a dam in `year`, million m³: it washes out as the dam comes down, fastest at first. */
export function sedimentLeft(d: Dam, year: number): number {
  if (year <= d.start) return d.sediment;
  const left = d.sediment * Math.exp(-(year - d.start) / 4.5);
  return Math.max(left, d.sediment / 3);
}

/** How far upstream salmon reach in `year`, river km. */
export function reach(year: number): number {
  const [low, high] = DAMS;
  if (year < low.gone) return low.km;
  if (year < high.gone) return high.km;
  return Math.min(60, high.km + (year - high.gone) * 12);
}

/** New beach and delta at the river mouth, hectares, roughly. */
export const delta = (year: number) => {
  const out = DAMS.reduce((s, d) => s + d.sediment - sedimentLeft(d, year), 0);
  return out * 4.5;
};

const SILT = '#d9b98a';
const SALMON = '#f0a090';

/**
 * A marquee and a playground. What the reader should be able to work out: the
 * dams held back two things, fish below and sediment above, and each barrier
 * that goes lets the salmon jump upstream while the sediment comes down to
 * build the beach. The river is drawn from the sea to the mountains, and the
 * chart keeps both runs beside the years the dams stood.
 */
export const elwhaFigure = figure(['reach'], (ctx, t) => {
  let year = 2010;
  const scene = () => ({
    dams: DAMS.map((d) => ({ km: d.km, height: d.height, left: damLeft(d, year), silt: sedimentLeft(d, year) / d.sediment })),
    reach: reach(year), beach: delta(year), muddy: Math.max(0, Math.min(1, (year - 2011.6) * 3, (2016.6 - year) / 2.4)),
  });
  const art = stage(W, H, (c) => paintRiver(c, art, scene()), 0.45);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const a = chart({ x: 40, y: 262, w: 300, h: 60, dusk: true, across: { from: 2010, to: 2020, marks: [2010, 2012, 2014, 2016, 2018, 2020].map((y) => [y, String(y)] as const) }, up: { from: 0, to: 20, marks: [0, 20] } });
  const paint = () => {
    art.paint();
    const r = reach(year);
    const dark = { edge: 'none', color: COL.ink };
    const steps = Math.max(1, Math.round((year - 2010) * 10));
    const past = Array.from({ length: steps + 1 }, (_, i) => 2010 + ((year - 2010) * i) / steps);
    const [rx, ry] = [km2x(r), bed(r)];
    redraw(g,
      words(12, 32, String(Math.floor(year + 0.001)), { as: 'figure', ...dark }),
      words(12, 50, `salmon to km ${Math.round(r)}`, dark),
      words(392, 20, 'Olympic Mountains', { anchor: 'end', ...dark }),
      words(6, 190, 'Strait', dark),
      ...DAMS.map((d, i) => words(km2x(d.km) + (i ? -6 : 0), bed(d.km) - d.height * 0.46 - (i ? 8 : 12), damLeft(d, year) > 0 ? d.name : `${d.name.replace(' Dam', '')}, gone`, { anchor: i ? 'end' : 'middle', edge: 'rgba(20,32,28,.75)' })),
      rule(rx, ry - 19, rx, ry - 3, SALMON, 2), svg('path', { d: `M${rx},${ry - 20} l10,4 l-10,4z`, fill: SALMON }),
      cream(40, 252, 'Sediment behind the dams, million m³', { color: SILT }),
      pale(346, a.Y(20) + 4, 'km 65', { color: SALMON }), pale(346, a.Y(0) + 4, 'the sea', { color: SALMON }),
      cream(346, 252, 'Salmon', { color: SALMON }),
      ...a.ground,
      ...DAMS.map((d) => a.moment(d.gone, LIT.pale)),
      ...a.ridge(past.map((y) => [y, DAMS.reduce((s, d) => s + sedimentLeft(d, y), 0)] as const), SILT, { fill: 0.45 }),
      a.curve(past.map((y) => [y, (reach(y) / KM) * 20] as const), SALMON, 2, '6 3'),
      a.dot(year, (r / KM) * 20, SALMON),
      ...DAMS.filter((d) => year >= d.gone).map((d) => pale(a.X(d.gone) + 5, 274, d.name.split(' ')[0] + ' gone', { edge: LOOK.dusk[1] })),
    );
    const trapped = DAMS.reduce((s, d) => s + sedimentLeft(d, year), 0);
    const y = Math.floor(year + 0.001);
    f.readout.textContent = `${y}: ${DAMS.filter((d) => damLeft(d, year) > 0).map((d) => d.name).join(' and ') || 'No dams'}${DAMS.some((d) => damLeft(d, year) > 0) ? ' standing' : ' left'}. About ${Math.round(trapped)} million m³ of sediment still ${DAMS.some((d) => damLeft(d, year) > 0) ? 'behind the dams' : 'in the old lake beds'}${delta(year) < 1 ? '' : `; about ${Math.round(delta(year))} hectares of new beach and delta at the mouth`}. Salmon reach ${Math.round(r)} km up the river.`;
    if (year >= 2016) t.done();
  };
  const ys = slider('Year', 2010, 2020, 0.1, 2010, (v) => String(Math.floor(v + 0.001)), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 9 });
  f.controls.append(play.node, ys.node);
  paint();
  return f.node;
});
