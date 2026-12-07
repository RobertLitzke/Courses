// Figures for branch H (collecting).
//
// labelStill (701): a numbered stone beside its label card, with the fields
// a useful label holds, and the matching line in a catalogue.

import { svg } from 'didactics/dom';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;

export function labelStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 252);
  s.append(label(16, 18, 'A stone, its number and its label', { bold: true }));
  // The stone: an irregular grey pebble with feldspar specks and a white dab.
  s.append(svg('path', { d: 'M34 110 C40 78 92 66 122 80 C150 92 156 130 140 152 C122 176 66 178 44 160 C28 146 30 126 34 110 Z', fill: '#7d7a74', stroke: COL.ink, 'stroke-width': 1 }));
  for (const [x, y] of [[60, 100], [88, 92], [112, 118], [74, 140], [126, 138], [98, 158], [52, 130], [108, 100]]) {
    s.append(svg('rect', { x, y, width: 4, height: 2.5, fill: COL.plagioclase, transform: `rotate(${(x * 7) % 60} ${x} ${y})` }));
  }
  s.append(svg('ellipse', { cx: 96, cy: 128, rx: 14, ry: 9, fill: '#fbfbf8', stroke: COL.soft, 'stroke-width': 0.6 }));
  s.append(label(96, 132, '37', { size: 'small', bold: true, anchor: 'middle' }));
  s.append(label(92, 196, 'a dab of white paint,', { size: 'small', soft: true, anchor: 'middle' }));
  s.append(label(92, 209, 'numbered in ink', { size: 'small', soft: true, anchor: 'middle' }));
  s.append(line(96, 138, 92, 184, COL.soft, 0.8));
  // The label card.
  const x0 = 172;
  s.append(svg('rect', { x: x0, y: 34, width: 214, height: 166, rx: 3, fill: '#fffdf7', stroke: COL.ink, 'stroke-width': 1 }));
  const rows: [string, string][] = [
    ['No.', '37'],
    ['Name', 'andesite or dacite'],
    ['Looks', 'grey, fine-grained, white specks'],
    ['Where', 'creek bar, west bank,'],
    ['', '200 m below the road bridge'],
    ['When', '14 June 2026'],
    ['Tests', 'scratches glass; no fizz;'],
    ['', 'grey-white streak'],
    ['Sure?', 'fairly; a lab could tell'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 54 + i * 17;
    if (k) s.append(label(x0 + 10, y, k, { size: 'small', bold: true }));
    s.append(label(x0 + 56, y, v, { size: 'small' }));
    if (i < rows.length - 1 && rows[i + 1][0]) s.append(line(x0 + 8, y + 6, x0 + 206, y + 6, COL.grid, 0.6));
  });
  s.append(label(16, 228, 'The same entry goes in the catalogue under 37,', { size: 'small', soft: true }));
  s.append(label(16, 242, 'and anything learned later is added there.', { size: 'small', soft: true }));
  return { node };
}
