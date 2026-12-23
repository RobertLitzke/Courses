// Lesson 6, Sacs and clubs: the four ways fungi make their spores (a still).
// The sorting of six fungi by spore-maker is a `groups` live chart, set up in
// the lesson's JSON (didactics/live-charts).
//
// For: tell the four groups apart by the cell that makes the spores, and how
// many it makes.

import { svg } from 'didactics/dom';
import { COL } from './kit';
import { INK, LOOK, stipple } from './look';
import { notes, spore } from './pieces';

const CELL = '#fdf4e2';
const skin = { fill: CELL, stroke: COL.hypha, 'stroke-width': 2, 'stroke-linejoin': 'round' } as const;

/** The four spore-makers, drawn about 90 tall round x, their feet at `y`. */
const ascus = (x: number, y: number) => [
  svg('path', { d: `M${x - 15},${y} V${y - 78} Q${x},${y - 98} ${x + 15},${y - 78} V${y} Z`, ...skin }),
  svg('path', { d: `M${x - 9},${y - 87} H${x + 9}`, stroke: COL.hypha, 'stroke-width': 2 }),
  ...Array.from({ length: 8 }, (_, i) => spore(x, y - 9 - i * 9.4, 8.6, 4, -14)),
];
const basidium = (x: number, y: number) => [
  svg('path', { d: `M${x - 11},${y} V${y - 26} Q${x - 18},${y - 52} ${x},${y - 55} Q${x + 18},${y - 52} ${x + 11},${y - 26} V${y} Z`, ...skin }),
  stipple([x - 14, y - 50, 28, 48], (px) => 0.35 * Math.max(0, (px - x) / 14), COL.cap, { size: 1, gap: 2.6 }),
  ...[-12, -4, 4, 12].flatMap((dx) => [svg('path', { d: `M${x + dx * 0.8},${y - 54} L${x + dx * 1.5},${y - 68}`, stroke: COL.hypha, 'stroke-width': 2 }), spore(x + dx * 1.95, y - 79, 5.6, 8.6, dx)]),
];
const sporangium = (x: number, y: number) => [
  svg('path', { d: `M${x},${y} V${y - 44}`, stroke: COL.hypha, 'stroke-width': 4, 'stroke-linecap': 'round' }),
  svg('circle', { cx: x, cy: y - 66, r: 25, fill: '#4b3048' }),
  stipple([x - 23, y - 89, 46, 46], (px, py) => ((px - x) ** 2 + (py - y + 66) ** 2 < 500 ? 0.75 : 0), '#d9b9dc', { size: 2.6, gap: 4.6, opacity: 0.95 }),
];
const zoospore = (x: number, y: number) => [
  spore(x, y - 66, 13, 15, 0),
  svg('path', { d: `M${x},${y - 51} q11,11 0,22 q-11,10 0,24`, stroke: COL.spore, 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }),
  svg('path', { d: `M${x - 26},${y - 82} q5,-5 10,0 M${x + 17},${y - 40} q5,-5 10,0 M${x - 28},${y - 34} q5,-5 10,0`, stroke: COL.water, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }),
];

export const makersStill = () => {
  const s = LOOK.still(400, 330);
  const cards = [
    { x: 8, y: 8, draw: ascus, name: 'Sac fungi', count: 'usually 8', how: ['in a sac, shot out', 'of its tip'], who: ['cup fungi, morels,', 'yeasts and', 'most moulds'] },
    { x: 204, y: 8, draw: basidium, name: 'Club fungi', count: 'usually 4', how: ['on prongs on a', 'club-shaped cell'], who: ['mushrooms,', 'brackets,', 'puffballs, rusts'] },
    { x: 8, y: 170, draw: sporangium, name: 'Pin moulds', count: 'hundreds', how: ['in a ball on', 'a stalk'], who: ['black bread mould,', 'dung fungi'] },
    { x: 204, y: 170, draw: zoospore, name: 'Chytrids', count: 'one tail each', how: ['spores that swim'], who: ['in water, wet soil', 'and pollen'] },
  ];
  for (const { x, y, draw, name, count, how, who } of cards) {
    s.svg.append(
      svg('rect', { x, y, width: 188, height: 152, rx: 7, fill: '#ffffff', opacity: 0.36 }),
      LOOK.ink(x + 10, y + 21, name, { as: 'title' }),
      ...draw(x + 35, y + 142),
      LOOK.ink(x + 72, y + 50, count, { color: LOOK.deep(COL.spore) }),
      ...notes(x + 72, y + 66, how),
      ...notes(x + 72, y + 70 + how.length * 15 + 8, who, { color: INK.ink }),
    );
  }
  return { node: s.node };
};
