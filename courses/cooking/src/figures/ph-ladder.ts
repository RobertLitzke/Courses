// Lesson 3: the pH ladder. An upright pH scale from 1 to 13, acid at the
// bottom so that a step down the page is a step down in pH, with foods beside
// it at their usual pH (rough values; each food varies). The scale itself is a
// tall glass of red cabbage juice in the color it turns at each pH: red in
// strong acid, pink, purple near neutral, blue, then green and yellow in
// strong alkali. The cabbage colors are those of its anthocyanin pigments,
// approximate. A still: nothing here changes.
//
// What it is for: working out how far apart two foods are in acidity, given
// that every step is ten times (the left edge counts it against pure water),
// and that most food sits between 4 and 7 with hardly any above.

import { svg } from 'didactics/dom';
import { fade } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import { INK, LOOK } from './look';
import { foodIcon, type FoodName } from './ph-foods';

const W = 400;
const H = 416;
const PH_MIN = 1;
const PH_MAX = 13;
const STEP = 27;
/** The glass of juice, and where pH 1 stands in it. */
const GLASS = { x: 176, w: 44, top: 38, bottom: 396 };
const Y1 = 382;
const y = (ph: number) => Y1 - (ph - PH_MIN) * STEP;

/** Foods at their usual pH, and the side of the scale that keeps their names apart. */
export const FOODS: { name: FoodName; ph: number; side: 'left' | 'right' }[] = [
  { name: 'lemon juice', ph: 2.2, side: 'right' },
  { name: 'vinegar', ph: 2.6, side: 'left' },
  { name: 'tamarind', ph: 3.0, side: 'right' },
  { name: 'apple', ph: 3.5, side: 'left' },
  { name: 'tomato', ph: 4.3, side: 'right' },
  { name: 'yogurt', ph: 4.5, side: 'left' },
  { name: 'coffee', ph: 5.0, side: 'right' },
  { name: 'milk', ph: 6.7, side: 'left' },
  { name: 'pure water', ph: 7, side: 'right' },
  { name: 'baking soda in water', ph: 8.3, side: 'right' },
  { name: 'egg white', ph: 9, side: 'left' },
];

/** Red cabbage juice's color at each pH, as gradient stops. */
const CABBAGE: [number, string][] = [
  [1, '#c4163d'], [3, '#d0306a'], [5, '#a2428c'], [7, '#6a4aa0'], [8, '#3e5cb0'],
  [9.5, '#2f8a96'], [11, '#4a9e44'], [12.5, '#cfc232'], [13, '#d8c428'],
];

/** Hydrogen ions as a share of those in pure water, at a whole pH: ten times for each step below 7. */
export const ionsAgainstWater = (ph: number): string => (ph === 7 ? '1' : ph < 7 ? (10 ** (7 - ph)).toLocaleString('en-US') : `1/${(10 ** (ph - 7)).toLocaleString('en-US')}`);

let count = 0;

export function phLadderStill(): { node: HTMLElement } {
  const s = LOOK.still(W, H);
  const id = `cabbage-${++count}`;
  const { ink, soft } = LOOK;
  const { x: gx, w: gw, top, bottom } = GLASS;
  const glass = `M${gx},${top} V${bottom - 12} Q${gx},${bottom} ${gx + 12},${bottom} H${gx + gw - 12} Q${gx + gw},${bottom} ${gx + gw},${bottom - 12} V${top}`;
  const stops = CABBAGE.map(([ph, c]) => svg('stop', { offset: (ph - PH_MIN) / (PH_MAX - PH_MIN), 'stop-color': c }));
  const sour = LOOK.deep(COL.sour);
  const bitter = LOOK.deep(COL.bitter);
  s.svg.append(
    svg('defs', {}, svg('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: Y1, x2: 0, y2: y(PH_MAX) }, ...stops)),
    // The juice, its shadow side and its highlight, in a glass cut open.
    svg('path', { d: `${glass} Z`, fill: fade('#26301a', 0.18), transform: 'translate(4 5)' }),
    svg('path', { d: `M${gx},${y(PH_MAX) - 9} V${bottom - 12} Q${gx},${bottom} ${gx + 12},${bottom} H${gx + gw - 12} Q${gx + gw},${bottom} ${gx + gw},${bottom - 12} V${y(PH_MAX) - 9} Z`, fill: `url(#${id})` }),
    svg('path', { d: `M${gx + gw - 7},${y(PH_MAX) - 9} V${bottom - 5} Q${gx + gw},${bottom - 4} ${gx + gw},${bottom - 12} V${y(PH_MAX) - 9} Z`, fill: '#2a2412', opacity: 0.2 }),
    svg('path', { d: glass, fill: 'none', stroke: '#46502b', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    svg('path', { d: `M${gx + 6},${y(PH_MAX)} V${bottom - 18}`, stroke: '#fffdf2', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.5 }),
    ink(gx + gw / 2, 22, 'Red cabbage juice', { anchor: 'middle' }),
  );
  for (let ph = PH_MIN; ph <= PH_MAX; ph++) {
    s.svg.append(ink(gx + gw / 2 + 1, y(ph) + 4.5, String(ph), { anchor: 'middle', color: '#fffdf2', edge: fade('#1d1a26', 0.55) }));
  }
  // Every step is ten times.
  s.svg.append(
    ink(14, 58, 'Hydrogen ions'),
    soft(14, 74, 'against pure water,'),
    soft(14, 89, 'ten times a step'),
    ...[13, 11, 9, 7, 5, 3, 1].map((ph) => soft(14, y(ph) + (ph === 13 ? 40 : 4), ph === 13 ? '' : `${ionsAgainstWater(ph)}${ph <= 7 ? '×' : ''}`, ph === 7 ? { color: LOOK.color.ink } : {})),
  );
  for (const f of FOODS) {
    const right = f.side === 'right';
    const edge = right ? gx + gw + 2 : gx - 2;
    const way = right ? 1 : -1;
    const iy = y(f.ph);
    s.svg.append(
      svg('path', { d: `M${edge},${iy} H${edge + way * 14}`, stroke: INK.soft, 'stroke-width': 1.3 }),
      svg('circle', { cx: edge, cy: iy, r: 3, fill: COL.ink }),
      svg('g', { transform: `translate(${edge + way * 27} ${iy}) scale(0.88)` }, foodIcon(f.name)),
      ink(edge + way * 42, iy + 4.5, f.name, { anchor: right ? 'start' : 'end' }),
    );
  }
  s.svg.append(
    ink(W - 14, y(12) + 4, 'More alkaline', { as: 'title', anchor: 'end', color: bitter }),
    ink(W - 14, y(1) + 4, 'More acid', { as: 'title', anchor: 'end', color: sour }),
    soft(W - 14, y(7) + 4.5, 'neutral', { anchor: 'end' }),
  );
  return { node: s.node };
}
