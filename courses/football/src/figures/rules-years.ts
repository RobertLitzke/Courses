// Lesson 2, a still: the rules from the first college match to the modern
// framework, on a line drawn to true scale in time. Each entry
// stands level with its year, so the gaps are the true gaps and the reader sees two changes in the first eleven years and the
// whole mass-play game taken apart in the six from 1906 to 1912. Color says
// what an entry is about: who has the ball, the mass plays, or the rules that
// broke them up.

import { svg } from 'didactics/dom';
import { PAPER, stillSheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';

const W = 400;
const H = 446;
const FROM = 1869;
const TOP = 52;
/** Units to a year: enough that most entries stand level with their own mark. */
const YEAR = 8.5;
const X = 62;
const y = (year: number) => TOP + (year - FROM) * YEAR;
const ACTS = {
  ball: { color: COL.offense, name: 'who has the ball', from: 1869, to: 1882 },
  mass: { color: COL.bad, name: 'mass plays', from: 1892, to: 1906 },
  open: { color: COL.good, name: 'breaking them up', from: 1906, to: 1912 },
} as const;

/** Each entry's lines, and how far its first line's baseline is from its mark. A crowded neighbor is what moves a line, and never by more than a year or two. */
export const RULES: { at: number; act: keyof typeof ACTS; text: string[]; dy: number }[] = [
  { at: 1869, act: 'ball', text: ['Rutgers and Princeton play the first', 'college match, with a round ball'], dy: 5 },
  { at: 1880, act: 'ball', text: ['Scrimmage: one team keeps the ball', 'and snaps it'], dy: -11 },
  { at: 1882, act: 'ball', text: ['Downs: five yards in three tries'], dy: 5 },
  { at: 1892, act: 'mass', text: ['The flying wedge, Harvard against Yale'], dy: 4 },
  { at: 1894, act: 'mass', text: ['Kickoffs with a running start banned;', 'Penn’s guards back'], dy: 6 },
  { at: 1905, act: 'mass', text: ['18 or 19 deaths; White House meeting;', 'the future NCAA is founded'], dy: -17 },
  { at: 1906, act: 'open', text: ['Ten yards in three downs, neutral zone,', 'six on the line, the forward pass'], dy: 6 },
  { at: 1910, act: 'open', text: ['Seven on the line; no pushing the runner'], dy: 4 },
  { at: 1912, act: 'open', text: ['Four downs, a 100-yard field, end zones,', 'touchdown worth six'], dy: 5 },
];

export function rulesYearsStill(): { node: HTMLElement } {
  const art = stillSheet(W, H, PAPER);
  const add = (...e: SVGElement[]) => art.svg.append(...e);
  let kx = 12;
  for (const a of Object.values(ACTS)) {
    add(svg('circle', { cx: kx + 5, cy: 17, r: 5, fill: a.color }), words(kx + 15, 21, a.name, { edge: 'none', color: COL.ink }));
    kx += 30 + a.name.length * 7;
  }
  // The line, with a mark every ten years, and each stretch in its own color.
  add(svg('line', { x1: X, x2: X, y1: y(1869), y2: y(1912), stroke: COL.soft, 'stroke-width': 2 }));
  for (let year = 1870; year <= 1910; year += 10) add(svg('line', { x1: X - 9, x2: X, y1: y(year), y2: y(year), stroke: COL.soft, 'stroke-width': 1.4 }), words(X - 13, y(year) + 4.5, String(year), { as: 'note', anchor: 'end', edge: 'none', color: COL.soft }));
  for (const a of Object.values(ACTS)) add(svg('line', { x1: X, x2: X, y1: y(a.from), y2: y(a.to), stroke: a.color, 'stroke-width': 7, opacity: 0.45 }));
  for (const r of RULES) {
    const { color } = ACTS[r.act];
    // The year stands beside whichever of its lines is nearest the mark.
    const row = r.dy < 0 ? r.text.length - 1 : 0;
    const base = y(r.at) + r.dy + row * 15;
    add(
      svg('line', { x1: X, x2: X + 17, y1: y(r.at), y2: base - 4.5, stroke: color, 'stroke-width': 1.8 }),
      svg('circle', { cx: X, cy: y(r.at), r: 4.6, fill: color, stroke: '#fbf1dc', 'stroke-width': 1.2 }),
      words(X + 21, base, String(r.at), { as: 'title', edge: 'none', color }),
      ...r.text.map((line, i) => words(X + 62, y(r.at) + r.dy + i * 15, line, { as: 'note', edge: 'none', color: COL.ink })),
    );
  }
  add(words(X + 62, y(1899) + 5, 'mass plays from the line of scrimmage', { as: 'note', edge: 'none', color: COL.bad }));
  return { node: art.node };
}
