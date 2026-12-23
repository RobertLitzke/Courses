// Lesson 4, When a living clock is wrong: one moraine of known date, dated
// from its oldest tree with each correction switched on or off and a wait
// before seedlings the reader sets, and from its largest lichen with a growth
// curve from this valley or from a lowland town. A guess first on which way
// a correction moves the date.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, pick, slider, toggles } from './kit';
import { INK, LOOK } from './look';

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

/** What each correction is called on the drawing, and its color. */
const STEPS = ['missing rings', 'missed pith', 'to coring height'] as const;

export const fourClocksFigure = figure(['close'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  let on = [false, false, false];
  let wait = 0;
  let curve = 1;
  const X = (y: number) => 14 + ((y - 1790) / 110) * 372;
  const [blue, brown, olive] = [LOOK.deep(COL.truth), LOOK.deep(COL.wood), LOOK.deep(COL.lichen)];
  const [treeY, lichenY, axisY] = [102, 214, 252];
  f.svg.append(
    svg('rect', { x: X(TRUE_YEAR - 5), y: 26, width: X(TRUE_YEAR + 5) - X(TRUE_YEAR - 5), height: axisY - 26, fill: COL.truth, opacity: 0.16 }), svg('path', { d: `M${X(TRUE_YEAR)},26V${axisY}`, stroke: blue, 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }),
    LOOK.ink(X(TRUE_YEAR), 18, `Survey: the ice left in ${TRUE_YEAR}`, { anchor: 'middle', color: blue }),
    svg('path', { d: `M14,${axisY}H386`, stroke: INK, 'stroke-width': 1.2 }), ...[1800, 1820, 1840, 1860, 1880].flatMap((y) => [svg('path', { d: `M${X(y)},${axisY}v5`, stroke: INK, 'stroke-width': 1.2 }), LOOK.soft(X(y), axisY + 18, String(y), { anchor: 'middle' })]),
    // The two clocks: a core of the oldest tree, and the largest lichen on its stone.
    LOOK.ink(14, 46, 'Oldest tree', { as: 'title' }), LOOK.soft(14, 62, 'cored 50 cm up, in 1958'),
    LOOK.ink(14, 168, 'Largest lichen', { as: 'title' }), LOOK.soft(14, 184, `${LICHEN} mm across, in 1958`),
    svg('path', { d: 'M10,238q-2,-28 22,-32q30,-3 34,14q2,16 -4,19Z', fill: '#a49a8a' }), ...[[34, 222, 11], [52, 230, 5], [26, 232, 4]].flatMap(([x, y, r]) => [svg('circle', { cx: x, cy: y, r, fill: COL.lichen, stroke: '#2c2f10', 'stroke-width': 1.4, 'stroke-dasharray': '2 1.4' })]),
    LOOK.soft(14, 286, 'Seedlings on ground bared in 1910 took root 12 to 16 years on.'), g);
  const paint = () => {
    const tree = treeDate(on, wait);
    const lich = lichenDate(curve);
    const parts: SVGElement[] = [];
    // The tree's date is walked back from the first ring counted, a step for each correction.
    let from = COUNTED;
    const steps = [...CORRECTIONS.map((c, i) => ({ years: on[i] ? c.years : 0, name: STEPS[i] as string, color: COL.wood as string })), { years: wait, name: 'wait for seedlings', color: COL.leaf as string }];
    steps.forEach((s, i) => {
      if (!s.years) return;
      const [a, b] = [X(from - s.years), X(from)];
      const y = treeY + i * 13 - 18;
      parts.push(svg('rect', { x: a, y, width: b - a, height: 10, fill: s.color, opacity: 0.85 }), svg('path', { d: `M${a},${y}v23`, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 2', opacity: 0.7 }), LOOK.soft(b + 6, y + 10, `−${s.years} ${s.name}`));
      from -= s.years;
    });
    const tx = X(Math.max(1792, tree));
    parts.push(
      svg('circle', { cx: X(COUNTED), cy: treeY - 28, r: 4.5, fill: '#fff', stroke: brown, 'stroke-width': 2 }), LOOK.soft(386, treeY - 36, `first ring counted: ${COUNTED}`, { anchor: 'end' }),
      svg('circle', { cx: tx, cy: treeY + 38, r: 6, fill: brown, stroke: '#fff', 'stroke-width': 1.4 }), LOOK.ink(tx + (tree > 1845 || tx < 130 ? 10 : -10), treeY + 43, `tree: ${tree}`, { as: 'title', anchor: tree > 1845 || tx < 130 ? 'start' : 'end', color: brown }),
      svg('rect', { x: X(lich.year - lich.plus), y: lichenY - 5, width: Math.min(386, X(lich.year + lich.plus)) - X(lich.year - lich.plus), height: 10, fill: COL.lichen, opacity: 0.75 }),
      svg('circle', { cx: X(lich.year), cy: lichenY, r: 6, fill: olive, stroke: '#fff', 'stroke-width': 1.4 }), LOOK.ink(X(lich.year), lichenY + 24, `lichen: ${lich.year} ± ${lich.plus}`, { as: 'title', anchor: lich.year > 1870 ? 'end' : 'middle', color: olive, edge: '#e6eed7' }));
    redraw(g, ...parts);
    if (!open()) return;
    const off = tree - TRUE_YEAR;
    const missing = CORRECTIONS.filter((_, i) => !on[i]).map((c) => c.why);
    f.readout.textContent = Math.abs(off) <= 5
      ? `The tree gives ${tree}, ${off ? `within ${Math.abs(off)} year${Math.abs(off) > 1 ? 's' : ''} of the survey` : 'the survey’s own year'}. The lichen gives ${lich.year}${curve === 0 ? ', close, with an uncertainty of decades' : ', far too young: town lichens grow faster than lichens on a cold moraine'}.`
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
