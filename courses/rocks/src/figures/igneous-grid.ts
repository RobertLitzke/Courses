// Lesson 13: the igneous grid, as a still. Columns by the share of dark
// minerals (pale, middle, dark), rows by crystal size (coarse, cooled deep;
// fine, cooled at the surface). Each cell is a small lens patch drawn with
// the same crystal tiling as the texture sorter, with its rock's name.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, still } from 'didactics/draw';
import { COL } from './kit';
import { cells, pickColour } from './textures';

const W = 400;
const H = 270;

const COLS: { head: string; sub: string; colours: string[]; weights: number[]; names: [string, string] }[] = [
  { head: 'pale', sub: 'dark under a fifth', colours: ['#c9cdd0', '#e3a58e', '#e6e2d6', '#2b2a28'], weights: [0.3, 0.32, 0.28, 0.1], names: ['granite', 'rhyolite'] },
  { head: 'middle', sub: 'salt and pepper', colours: ['#e6e2d6', '#d8d2c4', '#26342b', '#2b2a28'], weights: [0.38, 0.22, 0.25, 0.15], names: ['diorite', 'andesite'] },
  { head: 'dark', sub: 'dark half or more', colours: ['#9a968c', '#2f2b28', '#1e1d1b', '#617b3c'], weights: [0.35, 0.35, 0.22, 0.08], names: ['gabbro', 'basalt'] },
];

export function igneousGridStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const x0 = 100;
  const cw = 88;
  const ch = 84;
  const y0 = 58;
  const defs = svg('defs');
  s.append(defs);
  COLS.forEach((c, i) => {
    const x = x0 + i * (cw + 4);
    s.append(label(x + cw / 2, 34, c.head, { bold: true, size: 'small', anchor: 'middle' }), label(x + cw / 2, 48, c.sub, { size: 'small', soft: true, anchor: 'middle' }));
    [0, 1].forEach((row) => {
      const y = y0 + row * (ch + 24);
      const id = `ig-${i}-${row}`;
      const cp = svg('clipPath', { id });
      cp.append(svg('rect', { x, y, width: cw, height: ch, rx: 6 }));
      defs.append(cp);
      const g = svg('g', { 'clip-path': `url(#${id})` });
      const rng = makeRng(40 + i * 2 + row);
      const size = row === 0 ? 14 : 3;
      cells(g, rng, x, y, cw, ch, size, size, () => pickColour(rng, c.colours, c.weights));
      s.append(g, svg('rect', { x, y, width: cw, height: ch, rx: 6, fill: 'none', stroke: COL.ink }), label(x + cw / 2, y + ch + 15, c.names[row], { bold: true, size: 'small', anchor: 'middle' }));
    });
  });
  s.append(
    label(16, y0 + ch / 2, 'coarse', { bold: true, size: 'small' }), label(16, y0 + ch / 2 + 14, 'cooled deep', { size: 'small', soft: true }),
    label(16, y0 + ch + 24 + ch / 2, 'fine', { bold: true, size: 'small' }), label(16, y0 + ch + 24 + ch / 2 + 14, 'cooled at', { size: 'small', soft: true }), label(16, y0 + ch + 24 + ch / 2 + 28, 'the surface', { size: 'small', soft: true }),
    label(16, 18, 'The igneous rocks: crystal size against colour', { bold: true }),
  );
  return { node };
}
