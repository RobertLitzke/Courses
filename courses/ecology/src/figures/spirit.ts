// Branch M3, Spirit Lake: a lake loaded with dead wood and soil in May 1980,
// its oxygen used up by bacteria feeding on it, and its slow return.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { chart, deep, key } from './chart';
import { COL, figure, guessFirst, player, slider } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;
export const MONTHS = 120;
/** Oxygen below which trout can't live, mg per liter. */
export const FISH = 4;

/**
 * Month by month from May 1980: oxygen in the water (mg/L) and dissolved
 * dead matter (100 = what the blast left with a normal `load` of 1). Bacteria
 * feed on the dead matter and use oxygen as they do; air puts oxygen back in
 * at the surface; logs keep leaching more for a few years. A model.
 */
export function lake(load: number): { oxygen: number[]; matter: number[] } {
  let matter = 100 * load;
  let oxygen = 0.5;
  const out = { oxygen: [oxygen], matter: [matter] };
  for (let m = 1; m <= MONTHS; m++) {
    // Four steps a month keep the oxygen from overshooting.
    for (let k = 0; k < 4; k++) {
      const leach = 1.5 * load * Math.exp(-m / 24);
      const aerobic = oxygen / (oxygen + 1);
      const used = 0.05 * matter * aerobic;
      matter = Math.max(0, matter + (leach - 0.03 * matter - 0.02 * matter * aerobic) / 4);
      oxygen = Math.max(0, Math.min(10, oxygen + (0.15 * (10 - oxygen) - used) / 4));
    }
    out.oxygen.push(oxygen);
    out.matter.push(matter);
  }
  return out;
}

/**
 * What the reader should be able to work out: air feeds oxygen into the lake
 * all along, and the bacteria take it for as long as there is dead matter left
 * to eat, so it is the dead matter that has to run out. The guess asks which
 * thing must go first; the dead matter joins the chart once it is in. Then the
 * years play, one curve falling as the other climbs, and the fish come back
 * when the oxygen passes what trout need.
 */
export const spiritFigure = figure(['clear'], (ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let load = 1;
  let month = 0;
  const paint = () => {
    const { ink, soft } = LOOK;
    const run = lake(load);
    const m = Math.round(month);
    const yr = (i: number) => 1980 + (i + 4) / 12;
    const EARTH = deep(COL.soil);
    const a = chart({ x: 32, y: 50, w: 324, h: 146, across: { from: 1980, to: 1990.34, marks: [1980, 1982, 1984, 1986, 1988, 1990].map((y): [number, string] => [y, String(y)]) }, up: { from: 0, to: 10, marks: [0, 5, 10] } });
    const matter = run.matter.slice(0, m + 1).map((v, i) => [yr(i), v / 20] as const);
    const enough = run.oxygen[m] >= FISH && m > 6;
    redraw(g,
      ink(8, 20, 'Oxygen', { color: deep(COL.water) }),
      soft(8, 35, 'mg per liter'),
      ...(open() ? [ink(392, 20, 'Dead matter', { anchor: 'end', color: EARTH }), soft(392, 35, '% of what the blast left', { anchor: 'end' })] : []),
      ...a.ground,
      ...(open() ? [[0, '0'], [5, '100'], [10, '200']] : []).map(([v, w]) => soft(361, a.Y(v as number) + 4, w as string, { color: EARTH })),
      ...a.ridge(run.oxygen.slice(0, m + 1).map((v, i) => [yr(i), v] as const), COL.water),
      a.level(FISH, deep(COL.sea)),
      soft(a.X(1990.3) - 3, a.Y(FISH) + 16, 'enough for trout', { anchor: 'end', color: deep(COL.sea) }),
      ...(open() ? [a.curve(matter, EARTH, 2, '6 3')] : []),
      a.dot(yr(m), run.oxygen[m], COL.water),
      ...(enough ? [shape('fish', a.X(yr(m)) - 24, a.Y(run.oxygen[m] / 2) - 4, 30, deep(COL.sea))] : []),
      ...key(32, 245, [{ text: 'oxygen', color: COL.water }, ...(open() ? [{ text: 'dead matter, food for bacteria', color: EARTH, as: 'dash' as const }] : [])]),
    );
    if (!open()) return;
    const o = run.oxygen[m];
    const when = run.oxygen.findIndex((v, i) => i > 6 && v >= FISH);
    f.readout.textContent = m < 2
      ? 'May 1980: the lake is full of shattered trees, soil and ash, and bacteria are multiplying on it. Press Play.'
      : `${Math.floor(yr(m))}: ${o.toFixed(1)} mg of oxygen per liter. ${o < 1 ? 'Almost none: only bacteria that need no oxygen can live.' : o < FISH ? 'Rising, as the dead matter is used up.' : 'Enough for fish again.'}${when > 0 ? ` Trout could live here from about ${Math.round(yr(when))}.` : ''}`;
    if (m >= 72 && o >= FISH) t.done();
  };
  const ms = slider('Months after the blast', 0, MONTHS, 1, 0, (v) => String(v), (v) => { month = v; paint(); }, 'model');
  const play = player(ms, ctx, { seconds: 10 });
  const ls = slider('Dead matter dumped in the lake', 0.5, 2, 0.1, load, (v) => `${v.toFixed(1)}×`, (v) => { load = v; paint(); }, 'soil');
  f.controls.append(play.node, ms.node, ls.node);
  const open = guessFirst(t, f, {
    ask: 'Oxygen from the air goes into the lake every day and is gone at once. What has to go away before it can build up again?',
    options: ['The raft of logs lying on the water', 'The drowned soil, bark and needles in the water', 'The rotten-egg gas'],
    answer: 1,
    version: 2,
    why: [
      'The logs still float there today, and the oxygen came back all the same.',
      'The bacteria use the oxygen to eat the dead matter. Once that runs low, so does their appetite for oxygen.',
      'The gas is made where the oxygen is already gone. It is a sign of the trouble, not the cause.',
    ],
    sliders: [ms, ls],
    buttons: [play.node],
    after: () => paint(),
  });
  paint();
  return f.node;
});
