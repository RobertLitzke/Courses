// Lesson 3, A marsh that sank: a drowned meadow's surface after an earthquake
// drops it, built back up by the mud each year's tides lay on it. The deeper it
// lies below the highest tides, the more mud it gets. A model.
//
// What it is for: feeling that the mud fills the deep part fast and then slows
// by itself, because each year fewer and shallower tides cover the surface.
// Steps under the surface mark the mud of each ten years, tall at first and
// then thin, in a silty inlet and in a clear bay.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, pills, player, slider } from './kit';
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

/** The two waters the reader can flood the meadow with. */
const WATERS = [{ name: 'Gray glacial inlet', mud: GLACIAL }, { name: 'Clear bay', mud: CLEAR }] as const;

export const marshFigure = figure(['compare'], (ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const drop = 2;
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
  /** The mud of each ten years so far, as a stair under the surface. */
  const stairs = (to: number) => {
    let d = `M${a.X(0)},${a.Y(surface(drop, mud, 0))}`;
    for (let y = 10; y <= to; y += 10) d += `H${a.X(y).toFixed(1)}V${a.Y(surface(drop, mud, y)).toFixed(1)}`;
    return d;
  };
  const cm = (v: number) => (v >= 1 ? `${v.toFixed(1)} m` : `${Math.max(1, Math.round(v * 100))} cm`);
  const paint = () => {
    const z = surface(drop, mud, years);
    const low = yearsTo(LOW_MARSH, drop, mud);
    const high = yearsTo(HIGH_MARSH, drop, mud);
    const flag = (year: number, level: number, text: string, dy: number) => (open() && years >= year && year > 0 ? [svg('path', { d: `M${a.X(year)},${a.Y(level)}V${a.Y(level) + dy - 12}`, stroke: LOOK.color.ink, 'stroke-width': 1.3 }), a.dot(year, level, green, 4), LOOK.ink(Math.min(a.X(year) + (dy > 60 ? 5 : 0), 300), a.Y(level) + dy, text, { edge: '#dccfb4' })] : []);
    redraw(g,
      ...mudscape(a, line(drop, mud, years), -2.8, LOW_MARSH, HIGH_MARSH),
      ...(past ? [a.curve(line(past.drop, past.mud, past.years), LOOK.color.soft, 1.5, '3 4'), LOOK.soft(a.X(YEARS) - 4, a.Y(-2.55), `dotted: the ${past.mud === CLEAR ? 'clear bay' : 'glacial inlet'}`, { anchor: 'end', edge: '#e2dcc4' })] : []),
      ...(open() && years >= 5 ? [svg('path', { d: stairs(years), fill: 'none', stroke: '#fff3d6', 'stroke-width': 1.8 }), ...(years >= 30 && !past ? [LOOK.ink(a.X(0) + 8, a.Y(-2.62), 'steps: the mud of each ten years', { edge: '#cfc0a2' })] : [])] : []),
      ...flag(low, LOW_MARSH, `plants, year ${Math.round(low)}`, 52), ...flag(high, HIGH_MARSH, `high marsh, year ${Math.round(high)}`, 104),
      svg('path', { d: `M${a.X(0)},${a.Y(BEFORE)}V${a.Y(BEFORE - drop) - 7}m-5,-3l5,9l5,-9`, stroke: LOOK.deep(COL.sank), 'stroke-width': 2.4, fill: 'none' }),
      ...(years < 6 ? [LOOK.ink(a.X(0) + 10, a.Y(BEFORE - drop) + 4, `dropped ${drop.toFixed(1)} m`, { color: LOOK.deep(COL.sank) })] : []),
      a.dot(years, z, '#5f4a2e', 5));
    if (!open()) return;
    const below = Math.abs(z) < 0.005 ? 'level with the highest tides' : `${Math.abs(z).toFixed(2)} m below the highest tides`;
    const gain = (from: number) => surface(drop, mud, from + 10) - surface(drop, mud, from);
    f.readout.textContent = years < 10
      ? `Year ${years.toFixed(0)}: the surface lies ${below}. ${years === 0 ? 'Press play and watch the mud pile up.' : 'Every high tide still covers it deeply and leaves its silt.'}`
      : `Year ${years.toFixed(0)}: ${zoneOf(z)}, ${below}. The first ten years laid down ${cm(gain(0))} of mud, the last ten ${cm(gain(years - 10))}. ${years >= high ? `High marsh returned in year ${Math.round(high)}.` : years >= low ? `Plants took hold in year ${Math.round(low)}.` : 'Still too low for plants.'}`;
    if (years >= 40) {
      if (mud >= 0.08) seen.glacial = true;
      if (mud <= 0.03) seen.clear = true;
      if (seen.glacial && seen.clear && t.goal === 'compare') t.done();
    }
  };
  const restart = () => { if (years >= 15) past = { drop, mud, years }; years = 0; time.input.value = '0'; time.input.dispatchEvent(new Event('input')); };
  const mudS = pills('The water', { options: WATERS.map((w) => w.name), value: 0, color: COL.mud, onInput: (i) => { restart(); mud = WATERS[i].mud; paint(); } });
  const time = slider('Years', 0, YEARS, 1, 0, (v) => `${v.toFixed(0)}`, (v) => { years = v; paint(); }, 'sea');
  const play = player(time, ctx, { seconds: 10 });
  f.controls.append(mudS.node, time.node, play.node);
  const open = guessFirst(t, f, {
    ask: 'The meadow has dropped 2 m, and the tides that now cover it are gray with silt. Each one leaves a little behind. When will the mud pile up fastest?',
    options: ['At first, while it lies deep', 'About halfway up', 'Near the top, as plants return'],
    answer: 0,
    why: [
      'Every tide covers low ground, with deep water that takes hours to drain, so the most silt settles while the surface lies deepest.',
      'Halfway up, the highest tides still cover it but the lower ones no longer do, and the water over it is shallower.',
      'Plants do trap some silt, but by then only a few tides a month reach the surface, and little arrives to be trapped.',
    ],
    sliders: [mudS, time],
    version: 2,
    buttons: [play.node as HTMLButtonElement],
    after: () => paint(),
  });
  paint();
  return f.node;
});
