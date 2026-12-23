// Lesson 3, A marsh that sank: a drowned meadow's surface after an earthquake
// drops it, built back up by the mud each year's tides lay on it. The deeper it
// lies below the highest tides, the more mud it gets. A model.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, player, slider } from './kit';
import { LOOK, mudscape } from './look';

const W = 400;

/** Where the plants live, m below the level of the highest regular tides. */
export const LOW_MARSH = -0.7;
export const HIGH_MARSH = -0.3;
/** Where the meadow stood before the earthquake. */
export const BEFORE = -0.15;

/** The surface, m relative to the highest regular tides, `years` after a drop of `drop` m, with `mud` the share of its depth filled each year. */
export const surface = (drop: number, mud: number, years: number) => (BEFORE - drop) * Math.exp(-mud * years);

/** The year the surface first climbs above `level`, or Infinity. */
export const yearsTo = (level: number, drop: number, mud: number) => {
  const z0 = BEFORE - drop;
  if (z0 >= level) return 0;
  return Math.log(z0 / level) / mud;
};

export type Zone = 'tideflat' | 'low marsh' | 'high marsh';
export const zoneOf = (z: number): Zone => (z < LOW_MARSH ? 'tideflat' : z < HIGH_MARSH ? 'low marsh' : 'high marsh');

/** The mud slider's ends: a clear Washington bay, and a glacier-fed inlet like Turnagain Arm. */
export const CLEAR = 0.015;
export const GLACIAL = 0.12;

const mudWords = (k: number) => `${Math.round(k * 1000)} mm a year at 1 m deep`;

export const marshFigure = figure(['compare'], (ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  let drop = 2;
  let mud = GLACIAL;
  let years = 0;
  /** The run before this one, kept to compare with. */
  let past: { drop: number; mud: number; years: number } | null = null;
  const seen = { glacial: false, clear: false };
  const YEARS = 120;
  const a = axes(LOOK, { x: 44, y: 38, w: 342, h: 208, across: { from: 0, to: YEARS, marks: [0, 20, 40, 60, 80, 100, 120], name: 'years after the earthquake' }, up: { from: -2.8, to: 0.2, marks: [0, -0.5, -1, -1.5, -2, -2.5], name: 'Meters below the highest tides' } });
  const blue = LOOK.deep(COL.sea);
  const green = LOOK.deep(COL.marsh);
  const band = (lo: number, hi: number, fill: string, op: number) => svg('rect', { x: a.X(0), y: a.Y(hi), width: a.X(YEARS) - a.X(0), height: a.Y(lo) - a.Y(hi), fill, 'fill-opacity': op });
  const g = svg('g');
  f.svg.append(...a.ground, band(LOW_MARSH, HIGH_MARSH, COL.marsh, 0.22), band(HIGH_MARSH, 0, COL.marsh, 0.42), svg('path', { d: `M${a.X(0)},${a.Y(0)}H${a.X(YEARS)}`, stroke: blue, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }), LOOK.soft(386, 30, 'dashed: highest tides', { anchor: 'end', color: blue }), g,
    LOOK.soft(382, a.Y(-0.15) + 4, 'high marsh', { anchor: 'end', color: green, edge: '#c9dbae' }), LOOK.soft(382, a.Y(-0.5) + 5, 'low marsh', { anchor: 'end', color: green, edge: '#dbe6c5' }), LOOK.soft(382, a.Y(-1) + 4, 'too low for plants', { anchor: 'end', edge: '#e9eedb' }));
  const line = (d: number, k: number, to: number) => Array.from({ length: Math.round(to * 2) + 1 }, (_, i) => [i / 2, surface(d, k, i / 2)] as const);
  const paint = () => {
    const z = surface(drop, mud, years);
    const low = yearsTo(LOW_MARSH, drop, mud);
    const high = yearsTo(HIGH_MARSH, drop, mud);
    const flag = (year: number, level: number, text: string, dy: number) => (open() && years >= year && year > 0 ? [svg('path', { d: `M${a.X(year)},${a.Y(level)}V${a.Y(level) + dy - 12}`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }), a.dot(year, level, green, 4), LOOK.ink(Math.min(a.X(year) + (dy > 60 ? 5 : 0), 300), a.Y(level) + dy, text, { edge: '#dccfb4' })] : []);
    redraw(g,
      ...mudscape(a, line(drop, mud, years), -2.8, LOW_MARSH, HIGH_MARSH),
      ...(past ? [a.curve(line(past.drop, past.mud, past.years), LOOK.color.soft, 1.5, '3 4'), LOOK.soft(a.X(YEARS) - 4, a.Y(-2.55), `dotted: the run before, ${Math.round(past.mud * 1000)} mm`, { anchor: 'end', edge: '#e2dcc4' })] : []),
      ...flag(low, LOW_MARSH, `plants, year ${Math.round(low)}`, 52), ...flag(high, HIGH_MARSH, `high marsh, year ${Math.round(high)}`, 104),
      svg('path', { d: `M${a.X(0)},${a.Y(BEFORE)}V${a.Y(BEFORE - drop) - 7}m-5,-3l5,9l5,-9`, stroke: LOOK.deep(COL.sank), 'stroke-width': 2.4, fill: 'none' }),
      ...(years < 6 ? [LOOK.ink(a.X(0) + 10, a.Y(BEFORE - drop) + 4, `dropped ${drop.toFixed(1)} m`, { color: LOOK.deep(COL.sank) })] : []),
      a.dot(years, z, '#5f4a2e', 5));
    if (!open()) return;
    const below = Math.abs(z) < 0.005 ? 'level with the highest tides' : `${Math.abs(z).toFixed(2)} m below the highest tides`;
    f.readout.textContent = `Year ${years.toFixed(0)}: the surface lies ${below}, ${zoneOf(z)}, and gains ${(Math.abs(mud * z) * 100).toFixed(1)} cm of mud this year. Marsh plants take hold in year ${Math.round(low)}, and high marsh returns in year ${Math.round(high)}.`;
    if (years >= 40) {
      if (mud >= 0.08) seen.glacial = true;
      if (mud <= 0.03) seen.clear = true;
      if (seen.glacial && seen.clear && t.goal === 'compare') t.done();
    }
  };
  const restart = () => { if (years >= 15) past = { drop, mud, years }; years = 0; time.input.value = '0'; time.input.dispatchEvent(new Event('input')); };
  const dropS = slider('Drop', 0.5, 2.5, 0.1, drop, (v) => `${v.toFixed(1)} m`, (v) => { restart(); drop = v; paint(); }, 'sank');
  const mudS = slider('Mud', CLEAR, GLACIAL, 0.005, mud, mudWords, (v) => { restart(); mud = v; paint(); }, 'mud');
  const time = slider('Years', 0, YEARS, 1, 0, (v) => `${v.toFixed(0)}`, (v) => { years = v; paint(); }, 'sea');
  const play = player(time, ctx, { seconds: 10 });
  f.controls.append(dropS.node, mudS.node, time.node, play.node);
  const open = guessFirst(t, f, {
    ask: 'This meadow has dropped 2 m, and the tide that now floods it is gray with glacial silt. When will marsh plants grow on it again?',
    options: ['Within about 20 years', 'After about 60 years', 'After more than a century'],
    answer: 0,
    why: [
      'Right: with so much silt the deep flat fills fast, and plants take hold in about ten years, as they did at Portage.',
      'Sixty years is about right for a bay with little silt, not for a glacial inlet.',
      'A century or more fits a clear bay with small tides; glacial silt rebuilds much faster.',
    ],
    sliders: [dropS, mudS, time],
    buttons: [play.node as HTMLButtonElement],
    after: () => paint(),
  });
  paint();
  return f.node;
});
