// Lesson 4, When a living clock is wrong: one moraine of known date, dated
// from its oldest tree with each correction switched on or off and a wait
// before seedlings the reader sets, and from its largest lichen with a growth
// curve from this valley or from a lowland town. A guess first on which way
// a correction moves the date.

import { svg } from 'didactics/dom';
import { label, line, redraw, small } from 'didactics/draw';
import { COL, figure, frame, guessFirst, pick, slider, tint, toggles, wrapped } from './kit';

const W = 400;

/** The year a survey shows the ice left the moraine. */
export const TRUE_YEAR = 1840;
/** The year the moraine is sampled. */
export const SAMPLED = 1958;
/** The innermost ring counted in the core, before any correction. */
export const COUNTED = 1870;
export const CORRECTIONS = [
  { name: 'Cross-date the core', years: 2, why: 'finds 2 missing rings' },
  { name: 'Allow for the missed pith', years: 6, why: 'about 6 rings inside the core' },
  { name: 'Allow for growing to coring height', years: 8, why: 'about 8 years to reach 50 cm' },
] as const;

/** The tree's date for the moraine: the counted first ring, moved earlier by each correction applied and by the wait before seedlings. */
export const treeDate = (on: readonly boolean[], wait: number) =>
  COUNTED - CORRECTIONS.reduce((s, c, i) => s + (on[i] ? c.years : 0), 0) - wait;

/** Lichen growth curves: a delay before the first lichen settles, then a steady growth rate (mm a year). */
export const CURVES = [
  { name: 'Curve from this valley', delay: 15, rate: 0.4 },
  { name: 'Curve from town gravestones', delay: 10, rate: 0.65 },
] as const;
/** The largest map lichen on the moraine, mm across, in SAMPLED. */
export const LICHEN = 41;

/** The lichen's date for the moraine, and its rough uncertainty (a sixth of the age). */
export function lichenDate(curve: number): { year: number; plus: number } {
  const c = CURVES[curve];
  const age = c.delay + LICHEN / c.rate;
  return { year: Math.round(SAMPLED - age), plus: Math.round(age / 6) };
}

export const fourClocksFigure = figure(['close'], (_ctx, t) => {
  const f = frame(W, 236, 3);
  const g = svg('g');
  f.svg.append(g);
  let on = [false, false, false];
  let wait = 0;
  let curve = 1;
  const X = (y: number) => 30 + ((y - 1790) / 100) * 350;
  const paint = () => {
    const tree = treeDate(on, wait);
    const lich = lichenDate(curve);
    const ticks = [1800, 1820, 1840, 1860, 1880].map((y) => small(X(y), 206, String(y), { anchor: 'middle', soft: true }));
    redraw(g,
      line(X(1790), 194, X(1890), 194, tint(COL.ink, 0.35), 1),
      ...ticks,
      line(X(TRUE_YEAR), 24, X(TRUE_YEAR), 196, COL.truth, 2, { 'stroke-dasharray': '4 3' }),
      small(X(TRUE_YEAR) + 4, 22, `Survey: the ice left in ${TRUE_YEAR}`, { fill: COL.truth, bold: true }),
      small(14, 54, 'Oldest tree', { bold: true }),
      small(14, 68, `core at 50 cm, sampled ${SAMPLED}`, { soft: true }),
      svg('circle', { cx: X(COUNTED), cy: 84, r: 4, fill: 'none', stroke: COL.soft, 'stroke-width': 1.5 }),
      small(X(COUNTED) + 8, 70, `first ring in the core: ${COUNTED}`, { anchor: 'end', soft: true }),
      line(X(COUNTED), 84, X(Math.max(1792, tree)), 84, COL.wood, 1.5),
      svg('circle', { cx: X(Math.max(1792, tree)), cy: 84, r: 6, fill: COL.wood }),
      label(X(Math.max(1792, tree)), 106, String(tree), { anchor: 'middle', bold: true, fill: COL.wood }),
      small(14, 136, 'Largest lichen', { bold: true }),
      small(14, 150, `${LICHEN} mm across`, { soft: true }),
      line(X(lich.year - lich.plus), 160, X(lich.year + lich.plus), 160, COL.lichen, 4),
      svg('circle', { cx: X(lich.year), cy: 160, r: 6, fill: COL.lichen, stroke: COL.ink, 'stroke-width': 0.8 }),
      label(X(lich.year), 182, `${lich.year} ± ${lich.plus}`, { anchor: 'middle', bold: true, fill: '#6f7520' }),
      ...wrapped(14, 222, 'Seedlings on ground the ice left in 1910 took root 12 to 16 years later.', 70, { soft: true }),
    );
    if (!open()) return;
    const off = tree - TRUE_YEAR;
    const missing = CORRECTIONS.filter((_, i) => !on[i]).map((c) => c.why);
    f.readout.textContent = Math.abs(off) <= 5
      ? `The tree gives ${tree}, within ${Math.abs(off)} years of the survey: every correction made and a wait measured on this ground. The lichen gives ${lich.year}${curve === 0 ? ', close, with an uncertainty of decades' : ', far too young: town lichens grow faster than lichens on a cold moraine'}.`
      : `The tree gives ${tree}, ${Math.abs(off)} years ${off > 0 ? 'too late' : 'too early'}. ${off > 0 && missing.length ? `Still uncorrected: ${missing.join('; ')}.` : off > 0 ? 'The wait before seedlings is too short for this ground.' : 'The wait before seedlings is too long for this ground.'}`;
    if (Math.abs(off) <= 5) t.done();
  };
  const sw = toggles(CORRECTIONS.map((c) => c.name), on, (s) => { on = s; paint(); });
  const ws = slider('Wait before seedlings', 0, 40, 1, wait, (v) => `${v} years`, (v) => { wait = v; paint(); }, 'leaf');
  const lc = pick(CURVES.map((c) => c.name), curve, (i) => { curve = i; paint(); });
  f.controls.append(sw.node, ws.node, lc.node);
  const open = guessFirst(t, f, {
    ask: 'The core was taken 50 cm up the trunk. Allowing for the years the tree took to grow that tall moves the moraine’s date which way?',
    options: ['Earlier', 'Later', 'No change'],
    answer: 0,
    why: [
      'The tree is older than its core shows, so it took root earlier, and the ice left earlier still.',
      'Adding years to a tree’s age can only push the year it took root further back.',
      'Those years are part of the tree’s life even though the core misses them.',
    ],
    sliders: [ws],
    buttons: [...sw.buttons, ...lc.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});
