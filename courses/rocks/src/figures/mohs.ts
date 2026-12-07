// Lesson 2: Mohs's order against absolute hardness, as a still. Mohs's ten
// minerals in his order, each with a bar for its absolute hardness measured
// with a sclerometer (a diamond point drawn across under load), scaled so
// quartz is 100 (the values in common reference tables: talc 1, gypsum 2,
// calcite 14, fluorite 21, apatite 48, orthoclase 72, quartz 100, topaz 200,
// corundum 400, diamond 1500). The steps of the scale are not equal: the last
// one, corundum to diamond, is bigger than all the others together.

import { label, line, still } from 'didactics/draw';
import { svg } from 'didactics/dom';
import { COL, tint } from './kit';

export const ABSOLUTE: readonly [string, number, number][] = [
  ['talc', 1, 1], ['gypsum', 2, 2], ['calcite', 3, 14], ['fluorite', 4, 21], ['apatite', 5, 48],
  ['orthoclase', 6, 72], ['quartz', 7, 100], ['topaz', 8, 200], ['corundum', 9, 400], ['diamond', 10, 1500],
];

const W = 400;
const H = 250;
const X0 = 104;
const X1 = 384;

export function mohsStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const x = (v: number) => X0 + (v / 1500) * (X1 - X0);
  s.append(label(16, 18, 'Mohs number and mineral', { bold: true }), label(X1, 18, 'absolute hardness (quartz = 100)', { anchor: 'end', size: 'small', soft: true }));
  ABSOLUTE.forEach(([name, n, abs], i) => {
    const y = 34 + i * 20;
    s.append(
      label(16, y + 11, `${n}`, { bold: true }),
      label(32, y + 11, name),
      svg('rect', { x: X0, y: y + 2, width: Math.max(1.5, x(abs) - X0), height: 12, fill: tint(COL.you, name === 'diamond' ? 0.9 : 0.6) }),
      label(Math.min(x(abs) + 4, X1 - 30), y + 12, `${abs}`, { size: 'small', soft: true }),
    );
  });
  // The pocket bands.
  const yb = 34 + 10 * 20 + 8;
  s.append(
    line(16, yb, X1, yb, COL.grid, 1),
    label(16, yb + 16, 'fingernail about 2.5 · steel and glass about 5.5', { size: 'small', soft: true }),
  );
  return { node };
}
