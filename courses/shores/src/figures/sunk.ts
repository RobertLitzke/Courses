// Lesson 3, A marsh that sank: a drowned meadow's surface after an earthquake
// drops it, built back up by the mud each year's tides lay on it. The deeper it
// lies below the highest tides, the more mud it gets. A model.

import { svg } from 'didactics/dom';
import { line, redraw, small } from 'didactics/draw';
import { axes, COL, figure, frame, guessFirst, player, slider } from './kit';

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
  const f = frame(W, 240, 3);
  const g = svg('g');
  f.svg.append(g);
  let drop = 2;
  let mud = GLACIAL;
  let years = 0;
  const seen = { glacial: false, clear: false };
  const YEARS = 120;
  const a = axes({ x: 46, y: 14, w: 334, h: 186, xmin: 0, xmax: YEARS, ymin: -2.8, ymax: 0.2, xticks: [0, 20, 40, 60, 80, 100, 120], yticks: [-2.5, -2, -1.5, -1, -0.5, 0], yfmt: (v) => `${v}`, xlabel: 'years after the earthquake', ylabel: 'm below the highest tides' });
  const paint = () => {
    const pts: [number, number][] = [];
    for (let y = 0; y <= years + 1e-9; y += 0.5) pts.push([y, surface(drop, mud, y)]);
    const z = surface(drop, mud, years);
    const band = (lo: number, hi: number, fill: string, op: number) => svg('rect', { x: a.X(0), y: a.Y(hi), width: a.X(YEARS) - a.X(0), height: a.Y(lo) - a.Y(hi), fill, opacity: op });
    redraw(g,
      band(-2.8, LOW_MARSH, COL.mud, 0.18),
      band(LOW_MARSH, HIGH_MARSH, COL.marsh, 0.18),
      band(HIGH_MARSH, 0, COL.marsh, 0.36),
      ...a.parts,
      line(a.X(0), a.Y(0), a.X(YEARS), a.Y(0), COL.sea, 1.2, { 'stroke-dasharray': '5 3' }),
      small(a.X(YEARS) - 2, a.Y(0) - 4, 'highest regular tides', { anchor: 'end', soft: true }),
      small(a.X(YEARS) - 2, a.Y(-0.5) + 4, 'marsh', { anchor: 'end', soft: true }),
      small(a.X(YEARS) - 2, a.Y(-2.4), 'bare tideflat', { anchor: 'end', soft: true }),
      a.path(pts, COL.mud, 2.4),
      svg('circle', { cx: a.X(years), cy: a.Y(z), r: 4.5, fill: COL.mud, stroke: '#fff', 'stroke-width': 1.2 }),
      small(a.X(0) + 4, a.Y(BEFORE - drop) + 14, `dropped ${drop.toFixed(1)} m`, { soft: true }),
    );
    if (!open()) return;
    const low = yearsTo(LOW_MARSH, drop, mud);
    const high = yearsTo(HIGH_MARSH, drop, mud);
    const thisYear = Math.abs(mud * z);
    f.readout.textContent = `Year ${years.toFixed(0)}: the surface lies ${Math.abs(z).toFixed(2)} m below the highest tides, ${zoneOf(z)}; this year's mud adds ${(thisYear * 100).toFixed(1)} cm. ` +
      `Marsh plants take hold in year ${Math.round(low)}, and high marsh returns in year ${Math.round(high)}.`;
    if (years >= 40) {
      if (mud >= 0.08) seen.glacial = true;
      if (mud <= 0.03) seen.clear = true;
      if (seen.glacial && seen.clear && t.goal === 'compare') t.done();
    }
  };
  const restart = () => { years = 0; time.input.value = '0'; time.input.dispatchEvent(new Event('input')); };
  const dropS = slider('Drop', 0.5, 2.5, 0.1, drop, (v) => `${v.toFixed(1)} m`, (v) => { drop = v; restart(); paint(); }, 'sank');
  const mudS = slider('Mud', CLEAR, GLACIAL, 0.005, mud, mudWords, (v) => { mud = v; restart(); paint(); }, 'mud');
  const time = slider('Years', 0, YEARS, 1, 0, (v) => `${v.toFixed(0)}`, (v) => { years = v; paint(); }, 'sea');
  const play = player(time, ctx, { seconds: 10 });
  f.controls.append(dropS.node, mudS.node, time.node, play.node);
  const open = guessFirst(t, f, {
    ask: 'This meadow has dropped 2 m, and the tide that now floods it is grey with glacial silt. When will marsh plants grow on it again?',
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
