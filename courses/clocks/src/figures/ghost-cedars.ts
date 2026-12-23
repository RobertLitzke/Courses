// Lesson 2, The cedars that died in one winter: the outer rings of a cedar
// root under its bark, for a tree that stops growing on a date the reader
// sets, after a guess at the January case.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, slider } from './kit';
import { INK, inked, LOOK } from './look';

const W = 400;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The cambium's year: early wood from April to June, late wood from July to September (months from 0). */
export const SEASON = { start: 3, lateFrom: 6, end: 9 } as const;

/** Months from January 1699 to a date (0 = January 1699, 12 = January 1700). */
export const FIRST_YEAR = 1699;

export type RingState = 'none' | 'early' | 'late' | 'complete';

/** How far a year's ring had got when growth stopped at month `m` of that year (a month counts as worked once it is over). */
export function ringAt(m: number): { state: RingState; early: number; late: number } {
  const worked = Math.max(0, Math.min(SEASON.end, m) - SEASON.start);
  const earlyMonths = SEASON.lateFrom - SEASON.start;
  const early = Math.min(worked, earlyMonths) / earlyMonths;
  const late = Math.max(0, worked - earlyMonths) / (SEASON.end - SEASON.lateFrom);
  const state: RingState = worked === 0 ? 'none' : late === 0 ? 'early' : late < 1 ? 'late' : 'complete';
  return { state, early, late };
}

/** The last ring under the bark for a tree that stops growing at month `t` (months from January 1699): its year, and how complete it is. */
export function lastRing(t: number): { year: number; state: RingState } {
  const year = FIRST_YEAR + Math.floor(t / 12);
  const r = ringAt(t % 12);
  return r.state === 'none' ? { year: year - 1, state: 'complete' } : { year, state: r.state };
}

const dateName = (t: number) => `${MONTHS[t % 12]} ${FIRST_YEAR + Math.floor(t / 12)}`;

export const lastRingFigure = figure(['seasons'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  let at = 12; // January 1700
  let sawGrowing = false;
  let sawDormant = false;
  const RING = 66; // a full ring's width in drawing units
  const [top, h] = [40, 104];
  const [early, late] = ['#ead9ac', '#8d5f35'];
  const green = LOOK.deep(COL.cambium);
  const month = (i: number) => 14 + i * 31;
  // The year of the cambium, under the wood: what it is making, month by month.
  f.svg.append(
    svg('rect', { x: month(0), y: 206, width: 372, height: 13, fill: '#ffffff', opacity: 0.5 }),
    svg('rect', { x: month(SEASON.start), y: 206, width: 31 * (SEASON.lateFrom - SEASON.start), height: 13, fill: early }), svg('rect', { x: month(SEASON.lateFrom), y: 206, width: 31 * (SEASON.end - SEASON.lateFrom), height: 13, fill: late }),
    svg('rect', { x: month(0), y: 206, width: 372, height: 13, fill: 'none', stroke: INK, 'stroke-width': 1 }),
    LOOK.soft(month(0), 199, 'cambium rests'), LOOK.ink(month(3), 199, 'early wood', { color: green }), LOOK.ink(month(6), 199, 'late wood', { color: green }), LOOK.soft(386, 199, 'rests', { anchor: 'end' }), g);
  /** A run of wood `w` wide: rows of cells, wide and thin-walled early, small and thick late. */
  const wood = (x: number, w: number, kind: 'early' | 'late') => {
    const [step, wall, color] = kind === 'early' ? [6.8, 0.9, '#b89454'] : [2.9, 1.5, '#5c3817'];
    let d = '';
    for (let k = step; k < w - 0.2; k += step) d += `M${(x + k).toFixed(1)},${top}v${h}`;
    return [svg('rect', { x, y: top, width: w, height: h, fill: kind === 'early' ? early : late }), svg('path', { d: d || 'M0,0', stroke: color, 'stroke-width': wall, opacity: 0.75 })];
  };
  const paint = () => {
    // Older rings, complete; then 1699 and 1700 as far as they got.
    const rings: { year: number; early: number; late: number }[] = [1696, 1697, 1698].map((year) => ({ year, early: 1, late: 1 }));
    for (const year of open() ? [1699, 1700] : []) {
      const m = at - (year - FIRST_YEAR) * 12;
      if (m < 0) break;
      const r = ringAt(Math.min(11, m));
      if (r.early === 0) break;
      rings.push({ year, ...r });
    }
    const parts: SVGElement[] = [];
    let x = 14;
    for (const r of rings) {
      const [ew, lw] = [RING * 0.62 * r.early, RING * 0.38 * r.late];
      parts.push(...wood(x, ew, 'early'), ...(lw > 0 ? wood(x + ew, lw, 'late') : []));
      const mid = x + (ew + lw) / 2;
      x += ew + lw;
      parts.push(LOOK.soft(Math.max(mid, 14), top + h + 17, String(r.year), { anchor: 'middle', ...(r.year >= 1699 ? { as: 'name', color: INK } : {}) }));
    }
    if (!open()) {
      parts.push(svg('rect', { x, y: top, width: RING, height: h, fill: '#ffffff', opacity: 0.5 }), LOOK.ink(x + RING / 2, top + h / 2 + 10, '?', { anchor: 'middle', as: 'figure', color: green }));
      x += RING;
    }
    const last = lastRing(at);
    const said: Record<RingState, string> = {
      none: '',
      early: `early wood only. The tree stopped growing in early summer ${last.year}.`,
      late: `early wood and part of the late wood. It stopped in late summer ${last.year}.`,
      complete: `complete, with its full band of late wood. It stopped while the cambium rested, between autumn ${last.year} and spring ${last.year + 1}.`,
    };
    parts.push(
      inked([[14, top], [80, top + 0.6], [x, top]], INK, 1.4), inked([[14, top + h], [80, top + h - 0.6], [x, top + h]], INK, 1.4),
      svg('rect', { x, y: top - 3, width: 4, height: h + 6, fill: COL.cambium }),
      svg('path', { d: `M${x + 4},${top - 5}h15q5,14 0,26t0,26t0,26t0,${h - 68}h-15Z`, fill: COL.bark }), LOOK.ink(x + 26, top + 14, 'bark'),
      LOOK.ink(14, 24, open() ? `Growth stops: ${dateName(at)}` : 'Killed: 26 January 1700', { as: 'title' }),
      ...MONTHS.map((mo, i) => LOOK.soft(month(i) + 15.5, 235, mo, { anchor: 'middle', ...(i === at % 12 ? { as: 'name', color: LOOK.deep(COL.quake) } : {}) })),
      svg('path', { d: `M${month(at % 12) + 15.5},203v19`, stroke: LOOK.deep(COL.quake), 'stroke-width': 3 }));
    if (!open()) parts.push(LOOK.soft(14, 254, 'The strip shows what the cambium makes, month by month.'));
    else parts.push(LOOK.soft(14, 254, `The red mark is where the year ${FIRST_YEAR + Math.floor(at / 12)} stopped for this tree.`));
    redraw(g, ...parts);
    if (!open()) return;
    f.readout.textContent = `Last ring under the bark: ${last.year}, ${said[last.state]}`;
    if (last.state === 'early' || last.state === 'late') sawGrowing = true;
    if (last.state === 'complete') sawDormant = true;
    if (sawGrowing && sawDormant) t.done();
  };
  const ms = slider('Growth stops', 0, 23, 1, at, dateName, (v) => { at = v; paint(); }, 'dead');
  f.controls.append(ms.node);
  const open = guessFirst(t, f, {
    ask: 'A cedar is killed on 26 January 1700. What is the last ring under its bark?',
    options: ['A complete 1699 ring', 'Early wood of a 1700 ring', 'A complete 1700 ring'],
    answer: 0,
    why: [
      'In January the cambium is resting, and the 1699 ring was finished the autumn before. Nothing of 1700 has grown.',
      'Early wood of 1700 would mean the tree lived into the spring of 1700, when the cambium woke.',
      'A complete 1700 ring needs the whole growing season of 1700, April to September.',
    ],
    sliders: [ms],
    after: () => paint(),
  });
  paint();
  return f.node;
});
