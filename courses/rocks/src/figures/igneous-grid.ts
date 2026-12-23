// Lesson 13: the igneous grid, as a still. Columns by the share of dark
// minerals (pale, middle, dark), rows by crystal size (coarse, cooled deep;
// fine, cooled at the surface). Each cell is a small lens patch drawn with
// the same crystal tiling as the texture sorter, with its rock's name.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { ink, soft, still } from './art';
import { cells, pickColour } from './textures';

const W = 400;
const H = 300;

const COLS: { head: string; sub: string; colours: string[]; weights: number[]; names: [string, string] }[] = [
  { head: 'pale', sub: 'under ⅕ dark', colours: ['#c9cdd0', '#e3a58e', '#e6e2d6', '#2b2a28'], weights: [0.3, 0.32, 0.28, 0.1], names: ['granite', 'rhyolite'] },
  { head: 'middle', sub: 'salt and pepper', colours: ['#e6e2d6', '#d8d2c4', '#26342b', '#2b2a28'], weights: [0.38, 0.22, 0.25, 0.15], names: ['diorite', 'andesite'] },
  { head: 'dark', sub: 'half or more dark', colours: ['#9a968c', '#2f2b28', '#1e1d1b', '#617b3c'], weights: [0.35, 0.35, 0.22, 0.08], names: ['gabbro', 'basalt'] },
];

export function igneousGridStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const x0 = 92;
  const cw = 96;
  const ch = 88;
  const y0 = 70;
  const defs = svg('defs');
  s.append(defs);
  COLS.forEach((c, i) => {
    const x = x0 + i * (cw + 4);
    s.append(ink(x + cw / 2, 47, c.head, { anchor: 'middle' }), soft(x + cw / 2, 62, c.sub, { anchor: 'middle' }));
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
      s.append(g, svg('rect', { x, y, width: cw, height: ch, rx: 6, fill: 'none', stroke: COL.ink, 'stroke-width': 1.4 }), ink(x + cw / 2, y + ch + 17, c.names[row], { as: 'title', anchor: 'middle' }));
    });
  });
  const mid = (row: number) => y0 + row * (ch + 24) + ch / 2;
  s.append(
    ink(12, 24, 'The igneous rocks', { as: 'title' }),
    ink(12, mid(0) - 8, 'coarse'), soft(12, mid(0) + 8, 'cooled'), soft(12, mid(0) + 22, 'slowly, deep'),
    ink(12, mid(1) - 8, 'fine'), soft(12, mid(1) + 8, 'cooled fast,'), soft(12, mid(1) + 22, 'at the top'),
  );
  return { node };
}
