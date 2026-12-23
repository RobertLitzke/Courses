// Lesson 2: Mohs's order against absolute hardness, as a still. Mohs's ten
// minerals in his order, each with a bar for its absolute hardness measured
// with a sclerometer (a diamond point drawn across under load), scaled so
// quartz is 100 (the values in common reference tables: talc 1, gypsum 2,
// calcite 14, fluorite 21, apatite 48, orthoclase 72, quartz 100, topaz 200,
// corundum 400, diamond 1500). The steps of the scale are not equal: the last
// one, corundum to diamond, is bigger than all the others together. Three
// tinted bands show what the pocket tools can scratch.

import { svg } from 'didactics/dom';
import { PAPER, stillSheet } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';
import { MOHS } from './scratch';

export const ABSOLUTE: readonly [string, number, number][] = [
  ['talc', 1, 1], ['gypsum', 2, 2], ['calcite', 3, 14], ['fluorite', 4, 21], ['apatite', 5, 48],
  ['orthoclase', 6, 72], ['quartz', 7, 100], ['topaz', 8, 200], ['corundum', 9, 400], ['diamond', 10, 1500],
];

const W = 400;
const H = 268;
const X0 = 112;
const X1 = 344;
const TOP = 26;
const ROW = 23.5;

/** The pocket bands: the rows each covers, and what they mean outdoors. */
const BANDS = [
  { from: 0, to: 2, color: '#e5b08c', text: ['a fingernail (2.5)', 'scratches these'] },
  { from: 2, to: 5, color: '#a9b7c6', text: ['steel (5.5) scratches these,', 'a fingernail does not', '(apatite only just)'] },
  { from: 5, to: 10, color: '#d8b9c6', text: ['these scratch glass (5.5)', '(orthoclase only just)'] },
];

export function mohsStill(): { node: HTMLElement } {
  const art = stillSheet(W, H, PAPER);
  const plain = { as: 'note', edge: 'none', color: COL.ink } as const;
  const x = (v: number) => X0 + (v / 1500) * (X1 - X0);
  const y = (row: number) => TOP + row * ROW;
  art.svg.append(words(12, 18, 'Mohs number', { ...plain, as: 'name' }), words(W - 10, 18, 'measured hardness, quartz = 100', { ...plain, anchor: 'end' }));
  for (const b of BANDS) {
    art.svg.append(svg('rect', { x: 0, y: y(b.from), width: W, height: (b.to - b.from) * ROW, fill: b.color, opacity: 0.34 }));
    b.text.forEach((line, i) => art.svg.append(words(W - 10, y(b.from) + 16 + i * (b.text.length === 3 ? 21 : 17), line, { ...plain, anchor: 'end' })));
  }
  ABSOLUTE.forEach(([name, n, abs], i) => {
    const base = y(i) + 16;
    const fill = MOHS[i]?.color ?? '#bfe0ea';
    art.svg.append(
      words(22, base, `${n}`, { anchor: 'middle', edge: 'none', color: COL.ink }),
      words(36, base, name, plain),
      svg('rect', { x: X0, y: y(i) + 5, width: Math.max(0.6, x(abs) - X0), height: ROW - 10, rx: abs > 30 ? 1.5 : 0, ...(abs > 30 ? { fill, stroke: COL.ink, 'stroke-width': 0.9 } : { fill: COL.ink }) }),
      words(Math.max(X0 + 2, x(abs)) + 6, base, abs.toLocaleString('en-US'), { edge: 'none', color: COL.ink }),
    );
  });
  return { node: art.node };
}
