// Lesson C3, Wheat on the Palouse: wheat every year against wheat after a
// year of bare fallow, across the rainfall of eastern Washington.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { wheat } from './crops';
import { COL, figure, guessFirst, slider } from './kit';
import { INK, LOOK } from './look';
import { plot, soil } from './plate';

const W = 400;

/** Share of a year's rain still in the soil for a crop sown that autumn. */
const KEEP = 0.6;
/** Share of a fallow year's rain carried over to the next year's crop. */
const CARRY = 0.3;
/** Water (cm) a crop uses before it makes any grain, and grain (t/ha) per cm after that. */
const START = 10;
const PER_CM = 0.2;

/** Grain (tonnes per hectare) from one crop that has `water` cm to use. */
export const grain = (water: number) => Math.max(0, PER_CM * (water - START));

/** Grain over two years from `rain` cm a year: wheat both years, or a bare fallow year then wheat. */
export function twoYears(rain: number): { annual: number; fallow: number } {
  return { annual: 2 * grain(KEEP * rain), fallow: grain((KEEP + CARRY) * rain) };
}

/** The rainfall (cm a year) where the two ways give the same grain. */
export const crossover = START / (2 * KEEP - (KEEP + CARRY));

export const PLACES = [
  { name: 'Ritzville', rain: 29 },
  { name: 'Pullman', rain: 53 },
];

/** What the reader should work out: a crop needs some water before it makes any grain, so where rain is scarce one crop on two years' water beats two crops on one year's each. */
export const fallowFigure = figure(['both'], (_ctx, t) => {
  const f = LOOK.frame(W, 342, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let rain = 40;
  let sawDry = false;
  let sawWet = false;
  const a = axes(LOOK, { x: 40, y: 38, w: 346, h: 138, across: { from: 15, to: 65, marks: [20, 30, 40, 50, 60], name: 'rain, cm a year' }, up: { from: 0, to: 12, marks: [0, 4, 8, 12] } });
  const paint = () => {
    const shown = open();
    const xs = Array.from({ length: 51 }, (_, i) => 15 + i);
    const now = twoYears(rain);
    // A year's field: how tall the wheat is follows the grain it makes.
    const plot2 = (x: number, year: string, t2: number | null) => [
      ...soil(x, 296, 84, 10),
      ...(t2 === null ? Array.from({ length: 7 }, (_, i) => svg('path', { d: `M${x + 6 + i * 12},301 q3,-5 6,0`, stroke: INK, 'stroke-width': 1, fill: 'none' })) : shown ? wheat(Array.from({ length: 6 }, (_, i) => ({ x: x + 8 + i * 13, y: 296, h: 12 + Math.min(6, t2) * 4.4, head: 0.45 + Math.min(6, t2) * 0.09, lean: 2 })), false) : []),
      soft(x + 42, 320, year, { anchor: 'middle' }), ...(shown ? [ink(x + 42, 335, t2 === null ? 'bare' : `${t2.toFixed(1)} t/ha`, { anchor: 'middle' })] : []),
    ];
    redraw(g,
      ink(12, 22, 'Grain over two years, t/ha'),
      ...a.ground,
      ...PLACES.flatMap((p) => [svg('path', { d: `M${a.X(p.rain)},38 V176`, stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '2 3', opacity: 0.55 })]),
      ...(shown ? [
        ...plot(a, xs.map((r) => [r, twoYears(r).annual] as const), COL.leaf), ...plot(a, xs.map((r) => [r, twoYears(r).fallow] as const), COL.autumn),
        svg('path', { d: `M${a.X(rain)},38 V176`, stroke: deep(COL.water), 'stroke-width': 2 }),
        a.dot(rain, now.annual, COL.leaf, 5), a.dot(rain, now.fallow, COL.autumn, 5),
      ] : [soft(213, 112, 'guess first', { anchor: 'middle' })]),
      ...PLACES.map((p) => soft(a.X(p.rain) - 5, 52, p.name, { anchor: 'end', edge: '#f1f4e6' })),
      ink(12, 236, 'Wheat every year', { color: deep(COL.leaf) }), ink(208, 236, 'Fallow, then wheat', { color: deep(COL.autumn) }),
      ...plot2(8, 'year 1', now.annual / 2), ...plot2(100, 'year 2', now.annual / 2), ...plot2(208, 'year 1', null), ...plot2(300, 'year 2', now.fallow),
    );
    if (!shown) return;
    if (rain < crossover - 2) sawDry = true;
    if (rain > crossover + 5) sawWet = true;
    f.readout.textContent = rain < crossover
      ? `With ${rain} cm of rain, one crop on two years' water (${now.fallow.toFixed(1)} t/ha) beats two crops that each barely clear the water they need before making grain (${now.annual.toFixed(1)} t/ha).`
      : `With ${rain} cm of rain, each year's crop has water to spare, so wheat every year (${now.annual.toFixed(1)} t/ha) beats a fallow year that loses most of a year's rain to evaporation (${now.fallow.toFixed(1)} t/ha).`;
    if (sawDry && sawWet) t.done();
  };
  const rs = slider('Rain', 15, 65, 1, rain, (v) => `${v} cm a year`, (v) => { rain = v; paint(); }, 'water');
  f.controls.append(rs.node);
  const open = guessFirst(t, f, {
    ask: 'In the driest wheat country, a farmer leaves a field bare every other year. Over two years, does that field grow more or less wheat than one cropped every year?',
    options: ['Less: it grows only one crop', 'More', 'Exactly the same'],
    answer: 1,
    reveal: 'done',
    sliders: [rs],
    after: () => paint(),
  });
  paint();
  return f.node;
});
