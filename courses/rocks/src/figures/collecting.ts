// Figures for branch H (collecting).
//
// labelStill (701): a numbered stone beside its label card, with the fields
// a useful label holds, and the matching line in a catalog.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { ink, soft, still } from './art';
import { makeRng } from 'didactics/rng';

const W = 400;

export function labelStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 280);
  const rng = makeRng(37);
  s.append(ink(12, 24, 'A stone, its number and its label', { as: 'title' }));
  // The stone: an irregular gray pebble with feldspar specks and a white dab.
  const shape = 'M16 126 C22 90 72 74 106 90 C140 104 148 150 128 176 C108 204 48 206 26 184 C8 168 10 146 16 126 Z';
  s.append(svg('ellipse', { cx: 82, cy: 204, rx: 58, ry: 7, fill: '#3a2a1c', opacity: 0.25 }), svg('path', { d: shape, fill: '#5d5f66' }), svg('path', { d: shape, transform: 'translate(4 2) scale(0.95 0.94)', fill: '#7f828a' }), svg('path', { d: 'M30 124 Q48 98 88 98', fill: 'none', stroke: '#ffffff', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.2 }));
  for (let i = 0; i < 34; i++) { const [a, r] = [rng() * Math.PI * 2, Math.sqrt(rng())]; const [x, y] = [78 + Math.cos(a) * r * 52, 142 + Math.sin(a) * r * 42]; s.append(svg('rect', { x, y, width: 5, height: 3, fill: '#efe9dc', transform: `rotate(${rng() * 180} ${x} ${y})` })); }
  s.append(svg('ellipse', { cx: 80, cy: 146, rx: 21, ry: 15, fill: '#ffffff' }), ink(80, 152, '37', { as: 'title', anchor: 'middle' }), soft(80, 226, 'a dab of white paint,', { anchor: 'middle' }), soft(80, 241, 'numbered in ink', { anchor: 'middle' }));
  // The label card, one ruled line to a fact.
  const x0 = 160;
  s.append(svg('rect', { x: x0 + 3, y: 44, width: 228, height: 200, rx: 4, fill: '#3a2a1c', opacity: 0.22 }), svg('rect', { x: x0, y: 40, width: 228, height: 200, rx: 4, fill: '#fffdf6' }), line(x0 + 54, 40, x0 + 54, 240, '#d9796b', 1.4));
  const rows: [string, string[]][] = [
    ['No.', ['37']], ['Name', ['andesite or dacite']], ['Looks', ['gray, fine, white specks']], ['Where', ['creek bar, west bank,', '200 m below the road bridge']],
    ['When', ['14 June 2026']], ['Tests', ['scratches glass; no fizz;', 'gray-white streak']], ['Sure?', ['fairly; a lab could tell']],
  ];
  let y = 58;
  rows.forEach(([k, lines], i) => {
    s.append(ink(x0 + 8, y, k), ...lines.map((t, n) => ink(x0 + 61, y + n * 15, t, { as: 'note' })));
    y += (lines.length - 1) * 15 + 7;
    if (i < rows.length - 1) s.append(line(x0 + 2, y, x0 + 226, y, '#a9c3d6', 1));
    y += 16;
  });
  s.append(soft(W / 2, 270, 'The same entry goes in the catalog under 37.', { anchor: 'middle' }));
  return { node };
}
