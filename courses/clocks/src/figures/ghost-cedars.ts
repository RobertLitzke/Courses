// Lesson 2, The cedars that died in one winter: the outer rings of a cedar
// root under its bark, for a tree that stops growing on a date the reader
// sets, after a guess at the January case.

import { svg } from 'didactics/dom';
import { label, line, redraw, small } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, tint, wrapped } from './kit';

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
  const f = frame(W, 210, 3);
  const g = svg('g');
  f.svg.append(g);
  let at = 12; // January 1700
  let sawGrowing = false;
  let sawDormant = false;
  const RING = 70; // a full ring's width in drawing units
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
    const top = 30;
    const h = 96;
    for (const r of rings) {
      const ew = RING * 0.62 * r.early;
      const lw = RING * 0.38 * r.late;
      parts.push(svg('rect', { x, y: top, width: ew, height: h, fill: COL.early }));
      x += ew;
      if (lw > 0) parts.push(svg('rect', { x, y: top, width: lw, height: h, fill: COL.late }));
      x += lw;
      parts.push(small(x - (ew + lw) / 2, top + h + 16, String(r.year), { anchor: 'middle', soft: r.year < 1699, bold: r.year >= 1699 }));
    }
    if (!open()) {
      parts.push(svg('rect', { x, y: top, width: RING, height: h, fill: tint(COL.ink, 0.08) }), label(x + RING / 2, top + h / 2 + 6, '?', { anchor: 'middle', bold: true, soft: true }));
      x += RING;
    }
    parts.push(svg('rect', { x, y: top - 6, width: 18, height: h + 12, fill: COL.bark, rx: 3 }));
    parts.push(small(x + 9, top - 12, 'bark', { anchor: 'middle', fill: COL.bark }));
    const last = lastRing(at);
    const said: Record<RingState, string> = {
      none: '',
      early: `early wood only: the tree stopped growing in early summer ${last.year}.`,
      late: `early wood and part of the late wood: it stopped in late summer ${last.year}.`,
      complete: `complete, with its full band of late wood: it stopped while the cambium rested, between autumn ${last.year} and spring ${last.year + 1}.`,
    };
    redraw(g,
      svg('rect', { x: 12, y: top - 2, width: x - 10, height: h + 4, fill: 'none', stroke: tint(COL.ink, 0.3) }),
      ...parts,
      line(14, 168, 386, 168, tint(COL.ink, 0.2), 1),
      ...MONTHS.map((mo, i) => small(14 + i * 31 + 15, 184, mo, { anchor: 'middle', fill: i >= SEASON.start && i < SEASON.end ? (i < SEASON.lateFrom ? COL.wood : COL.late) : COL.soft, bold: i === at % 12 })),
      svg('rect', { x: 14 + SEASON.start * 31, y: 162, width: (SEASON.end - SEASON.start) * 31, height: 6, fill: tint(COL.cambium, 0.5) }),
      ...wrapped(14 + SEASON.start * 31, 158, 'cambium at work', 30, { fill: COL.cambium }),
      label(14, 204, open() ? `Growth stops: ${dateName(at)}` : 'Killed: 26 January 1700', { bold: true }),
    );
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
