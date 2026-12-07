// Lesson 3: the pH ladder. A horizontal pH axis from 1 to 13, foods marked
// above it at their usual pH (rough values; each food varies), and beneath
// it the colour red cabbage juice turns at each pH: red in strong acid,
// pink, purple near neutral, blue, then green and yellow in strong alkali.
// The cabbage colours are those of its anthocyanin pigments, approximate.
// A still: nothing here changes.

import { svg } from 'didactics/dom';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 520;
const H = 236;
const X0 = 30;
const X1 = 500;
const AXIS = 150;
const PH_MIN = 1;
const PH_MAX = 13;
const x = (ph: number) => X0 + ((ph - PH_MIN) / (PH_MAX - PH_MIN)) * (X1 - X0);

/** Foods at their usual pH, with the row (0 nearest the axis) that keeps labels apart. */
export const FOODS: { name: string; ph: number; row: number }[] = [
  { name: 'lemon juice', ph: 2.2, row: 0 },
  { name: 'vinegar', ph: 2.6, row: 2 },
  { name: 'tamarind', ph: 3.0, row: 1 },
  { name: 'apple', ph: 3.5, row: 3 },
  { name: 'tomato', ph: 4.3, row: 0 },
  { name: 'yogurt', ph: 4.5, row: 2 },
  { name: 'coffee', ph: 5.0, row: 1 },
  { name: 'milk', ph: 6.7, row: 0 },
  { name: 'pure water', ph: 7, row: 2 },
  { name: 'baking soda in water', ph: 8.3, row: 1 },
  { name: 'egg white', ph: 9, row: 3 },
];

/** Red cabbage juice's colour at each pH, as gradient stops. */
const CABBAGE: [number, string][] = [
  [1, '#c4163d'], [3, '#d0306a'], [5, '#a2428c'], [7, '#6a4aa0'], [8, '#3e5cb0'],
  [9.5, '#2f8a96'], [11, '#4a9e44'], [12.5, '#cfc232'], [13, '#d8c428'],
];

export function phLadderStill(): { node: HTMLElement } {
  const s = still(W, H);
  const stops = CABBAGE.map(([ph, c]) => svg('stop', { offset: `${((ph - PH_MIN) / (PH_MAX - PH_MIN)) * 100}%`, 'stop-color': c }));
  const parts: SVGElement[] = [
    svg('defs', {}, svg('linearGradient', { id: 'cabbage', x1: '0', x2: '1', y1: '0', y2: '0' }, ...stops)),
    label(X0, 18, 'More acid', { bold: true, fill: COL.sour }),
    label(X1, 18, 'More alkaline', { bold: true, anchor: 'end', fill: COL.bitter }),
    line(X0, AXIS, X1, AXIS, COL.ink, 1.5),
  ];
  for (let ph = PH_MIN; ph <= PH_MAX; ph++) {
    parts.push(line(x(ph), AXIS - 3, x(ph), AXIS + 3, COL.ink, 1), label(x(ph), AXIS + 15, String(ph), { size: 'small', anchor: 'middle', soft: true }));
  }
  for (const f of FOODS) {
    const y = AXIS - 16 - f.row * 26;
    parts.push(
      line(x(f.ph), AXIS - 4, x(f.ph), y + 4, COL.soft, 1),
      svg('circle', { cx: x(f.ph), cy: AXIS, r: 3.5, fill: COL.ink }),
      label(x(f.ph), y, f.name, { size: 'small', anchor: f.ph > 8 ? 'end' : 'middle', halo: COL.paper }),
    );
  }
  parts.push(
    label(X0, AXIS + 38, 'Red cabbage juice turns', { size: 'small', soft: true }),
    svg('rect', { x: X0, y: AXIS + 46, width: X1 - X0, height: 26, rx: 4, fill: 'url(#cabbage)' }),
    label(x(7), AXIS + 64, 'neutral', { size: 'small', anchor: 'middle', fill: '#ffffff' }),
  );
  s.svg.append(...parts);
  return { node: s.node };
}
