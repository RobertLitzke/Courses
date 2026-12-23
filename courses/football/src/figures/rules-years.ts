// Lesson 2, a still: the rules from the first college match to the modern
// framework, on a line drawn to true scale in time. Each rule hangs from its
// year, so the reader sees two changes in the first eleven years and the
// whole mass-play game taken apart in the six from 1906 to 1912. Color says
// what an entry is about: who has the ball, the mass plays, or the rules that
// broke them up.

import { svg } from 'didactics/dom';
import { PAPER, stillSheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';

const W = 400;
const H = 318;
const FROM = 1869;
const TO = 1912;
const [TOP, BOTTOM] = [50, 294];
const X = 26;
const ACTS = {
  ball: { color: COL.offense, name: 'who has the ball' },
  mass: { color: COL.bad, name: 'mass plays' },
  open: { color: COL.good, name: 'breaking them up' },
} as const;

const RULES: { at: number; act: keyof typeof ACTS; text: string[] }[] = [
  { at: 1869, act: 'ball', text: ['First college match, with a round ball'] },
  { at: 1880, act: 'ball', text: ['Scrimmage: one team keeps the ball'] },
  { at: 1882, act: 'ball', text: ['Downs: five yards in three tries'] },
  { at: 1892, act: 'mass', text: ['The flying wedge'] },
  { at: 1894, act: 'mass', text: ['Kickoff wedge banned; Penn’s guards back'] },
  { at: 1905, act: 'mass', text: ['18 or 19 deaths; White House meeting'] },
  { at: 1906, act: 'open', text: ['Ten yards in three downs, a neutral', 'zone, and the forward pass'] },
  { at: 1910, act: 'open', text: ['Seven on the line; no pushing'] },
  { at: 1912, act: 'open', text: ['Four downs, end zones, touchdown 6'] },
];

export function rulesYearsStill(): { node: HTMLElement } {
  const art = stillSheet(W, H, PAPER);
  const y = (year: number) => TOP + ((year - FROM) / (TO - FROM)) * (BOTTOM - TOP);
  let kx = 12;
  for (const a of Object.values(ACTS)) {
    art.svg.append(svg('circle', { cx: kx + 5, cy: 17, r: 5, fill: a.color }), words(kx + 15, 21, a.name, { edge: 'none', color: COL.ink }));
    kx += 30 + a.name.length * 7;
  }
  art.svg.append(svg('line', { x1: X, x2: X, y1: TOP, y2: BOTTOM, stroke: COL.ink, 'stroke-width': 2 }));
  for (let year = 1870; year <= 1910; year += 10) art.svg.append(svg('line', { x1: X - 5, x2: X, y1: y(year), y2: y(year), stroke: COL.ink, 'stroke-width': 1.4 }));
  // Rows are spread evenly from top to bottom; a line joins each to its true place in time.
  const lines = RULES.reduce((n, r) => n + r.text.length, 0);
  const gap = (BOTTOM - TOP + 8 - lines * 15) / (RULES.length - 1);
  let at = TOP - 2;
  for (const r of RULES) {
    const { color } = ACTS[r.act];
    const mid = at + (r.text.length * 15) / 2 - 3;
    art.svg.append(
      svg('path', { d: `M${X},${y(r.at).toFixed(1)} L${X + 32},${mid.toFixed(1)} h6`, fill: 'none', stroke: color, 'stroke-width': 1.8 }),
      svg('circle', { cx: X, cy: y(r.at), r: 4.2, fill: color, stroke: '#fbf1dc', 'stroke-width': 1.2 }),
      words(X + 44, mid + 5, String(r.at), { as: 'title', edge: 'none', color }),
      ...r.text.map((line, i) => words(X + 90, at + 10 + i * 15 - (r.text.length === 1 ? 0 : 0), line, { as: 'note', edge: 'none', color: COL.ink })),
    );
    at += r.text.length * 15 + gap;
  }
  return { node: art.node };
}
