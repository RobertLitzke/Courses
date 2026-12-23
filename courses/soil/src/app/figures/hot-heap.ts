// Lesson 5, advanced composting: the core temperature of a heap over twelve
// weeks as its size, moisture and turning change, and the time each way of
// composting takes.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../../models/diagram-art/src/lines';
import { AIR_C, heapRun, heapSummary, type HeapCare, type Moisture } from '../../core/compost';
import { choices, COL, figure, slider } from './kit';
import { LOOK } from './look';
import { f1, layer } from './pieces';

// ---- A hot heap ---------------------------------------------------------------

const MOISTURES: { id: Moisture; name: string }[] = [
  { id: 'dry', name: 'Dry and dusty' },
  { id: 'damp', name: 'Damp as a wrung sponge' },
  { id: 'soggy', name: 'Soggy' },
];
const TURNS: { every: number; name: string }[] = [
  { every: 0, name: 'Never' },
  { every: 14, name: 'Every 2 weeks' },
  { every: 7, name: 'Every week' },
];

/** Above this, weed seeds and most plant diseases die. */
const HOT_C = 55;

/**
 * For: working out what a heap needs to stay hot, which is size, damp and air
 * together. The core temperature of a balanced heap over twelve weeks, the
 * days above 55 degrees C filled in, and a fork's mark at each turning.
 */
export const heatFigure = figure(['hot'], (_ctx, t) => {
  const f = LOOK.frame(400, 252, 4);
  const chart = svg('g');
  const a = axes(LOOK, { x: 42, y: 32, w: 344, h: 168,
    across: { from: 0, to: 84, marks: [0, 2, 4, 6, 8, 10, 12].map((w) => [w * 7, String(w)] as const), name: 'weeks after building the heap' },
    up: { from: 10, to: 80, marks: [20, 40, 60, 80], name: 'heat of the core, °C' } });
  const hot = LOOK.deep(COL.clay);
  f.svg.append(
    ...a.ground,
    svg('rect', { x: a.X(0), y: f1(a.Y(80)), width: 344, height: f1(a.Y(HOT_C) - a.Y(80)), fill: COL.clay, opacity: 0.1 }),
    svg('line', { x1: a.X(0), y1: f1(a.Y(HOT_C)), x2: a.X(84), y2: f1(a.Y(HOT_C)), stroke: hot, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }),
    svg('line', { x1: a.X(0), y1: f1(a.Y(AIR_C)), x2: a.X(84), y2: f1(a.Y(AIR_C)), stroke: LOOK.color.soft, 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
    LOOK.soft(a.X(31.5), a.Y(AIR_C) - 3, 'air', { anchor: 'middle' }),
    chart,
    LOOK.ink(a.X(84) - 4, a.Y(80) + 16, 'above 55 °C, weed seeds and', { anchor: 'end', color: hot, as: 'note' }),
    LOOK.ink(a.X(84) - 4, a.Y(80) + 30, 'most plant diseases die', { anchor: 'end', color: hot, as: 'note' }),
  );
  const care: HeapCare = { side: 0.75, moisture: 'dry', turnEvery: 0 };

  const paint = () => {
    const run = heapRun(care);
    const sum = heapSummary(run);
    const pts = run.map((d): Pt => [d.day, Math.min(80, d.core)]);
    // The part of the curve above 55, day by day.
    const over = pts.map(([d, v]): Pt => [d, Math.max(HOT_C, v)]);
    redraw(chart,
      a.between(over, over.map(([d]): Pt => [d, HOT_C]), COL.clay, 0.5),
      ...run.filter((d) => d.turned).map((d) => svg('path', { d: `M${f1(a.X(d.day))},${f1(a.Y(10))}v-9m-3,0h6m-6,0v-5m3,5v-5m3,5v-5`, stroke: COL.ink, 'stroke-width': 1.2, fill: 'none' })),
      a.curve(pts, hot),
      ...(sum.hotDays ? [LOOK.ink(a.X(84) - 4, a.Y(HOT_C) + 18, `${sum.hotDays} day${sum.hotDays === 1 ? '' : 's'} above 55 °C`, { as: 'title', anchor: 'end', color: hot })] : []),
      ...(care.turnEvery ? [LOOK.ink(a.X(0), a.Y(10) + 34, 'a fork: turned', { as: 'note' })] : []),
    );
    const size = `A heap ${care.side} m across`;
    const peak = `peaks at ${Math.round(sum.peak)} °C`;
    if (sum.peak < 45) f.readout.textContent = `${size} ${peak}. ${care.moisture === 'dry' ? 'Without water films to live in, the microbes work too slowly to heat it' : 'It loses heat through its sides almost as fast as the microbes make it'}, so it will rot slowly for a year or more and leave weed seeds alive.`;
    else if (sum.hotDays === 0) f.readout.textContent = `${size} ${peak} and never reaches 55. ${care.moisture === 'soggy' ? 'Water fills its pores, so once the first oxygen is used up the core goes airless, cools and starts to smell sour.' : 'It is close: a bigger heap or more frequent turning would push it over.'}`;
    else f.readout.textContent = `${size} ${peak} and spends ${sum.hotDays} day${sum.hotDays === 1 ? '' : 's'} above 55. ${sum.doneDay ? `Most of the quick food is gone by week ${Math.ceil(sum.doneDay / 7)}, then it cures for a month or two.` : 'It is still working at twelve weeks.'}${care.turnEvery === 0 ? ' Its cool outside never passes through the core.' : ''}`;
    if (t.goal === 'hot' && sum.hotDays >= 10) t.done();
  };

  const moist = choices(MOISTURES.map((m) => m.name), (i) => { care.moisture = MOISTURES[i].id; paint(); });
  const turn = choices(TURNS.map((m) => m.name), (i) => { care.turnEvery = TURNS[i].every; paint(); });
  moist.node.prepend(el('span.chip-label', {}, 'Moisture:'));
  turn.node.prepend(el('span.chip-label', {}, 'Turning:'));
  f.controls.append(
    slider('Heap size', 0.5, 1.5, 0.25, care.side, (v) => `${v} m across`, (v) => { care.side = v; paint(); }, 'soil').node,
    moist.node,
    turn.node,
  );
  moist.pick(0);
  turn.pick(0);
  return f.node;
});

// ---- Ways to compost ------------------------------------------------------------

/** Each way of composting: the months it takes to give usable compost, and what sets it apart. */
const METHODS: { name: string; months: [number, number]; note: string; hot?: true }[] = [
  { name: 'Hot heap', months: [2, 4], note: 'kills most weed seeds; needs a full bin at once', hot: true },
  { name: 'Cool heap', months: [9, 18], note: 'takes garden waste as it comes; seeds survive' },
  { name: 'Leaf mould', months: [12, 24], note: 'leaves only; low in nutrients, great for structure' },
  { name: 'Worm bin', months: [3, 6], note: 'kitchen scraps, a little at a time' },
  { name: 'Bokashi', months: [1, 2], note: 'ferments any food scraps, then goes in the soil' },
];

/** For: picking a way to compost by how long it takes and what it asks for. The months each takes, as a bar from soonest to latest on a shared scale. */
export function methodsDiagram(): { node: HTMLElement } {
  const s = LOOK.still(400, 292);
  const [x0, x1, y0, step] = [100, 386, 14, 47];
  const X = (m: number) => x0 + ((x1 - x0) * m) / 24;
  const floor = y0 + METHODS.length * step + 4;
  for (const m of [0, 6, 12, 18, 24]) s.svg.append(svg('line', { x1: X(m), y1: y0, x2: X(m), y2: floor, stroke: COL.ink, 'stroke-width': 0.8, opacity: 0.18 }), LOOK.soft(X(m), floor + 15, String(m), { anchor: 'middle' }));
  s.svg.append(svg('line', { x1: x0, y1: floor, x2: x1, y2: floor, stroke: COL.ink, 'stroke-width': 1.3 }), LOOK.soft(x1, floor + 32, 'months until the compost is ready', { anchor: 'end' }));
  METHODS.forEach((m, i) => {
    const y = y0 + 2 + i * step;
    const [a, b] = m.months;
    const after = X(b) < 330;
    s.svg.append(
      LOOK.ink(12, y + 14, m.name, { as: 'title' }),
      svg('path', { d: layer(X(a), y + 1, X(b) - X(a), 16, 30 + i * 3, 1.1), fill: m.hot ? COL.clay : '#6b4c31' }),
      LOOK.ink(after ? X(b) + 6 : X(a) - 6, y + 14, `${a} to ${b}`, { as: 'note', anchor: after ? 'start' : 'end' }),
      svg('rect', { x: 10, y: y + 21, width: 380, height: 17, fill: '#e9edd0', opacity: 0.75 }),
      LOOK.soft(12, y + 34, m.note),
    );
  });
  return { node: s.node };
}
