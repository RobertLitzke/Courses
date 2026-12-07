// Lesson 10's two stills.
//
// geodeStill: a geode cut in half, inside its host lava. A rough rind of
// chalcedony lines the old gas hole, and from it amethyst points grow inward,
// largest where they had the most room, leaving an open centre. Fixed seed.
//
// stenoStill: Steno's observation drawn as three quartz crystals cut across
// the prism: one regular, one stretched, one lopsided. The sides differ in
// length but every corner is 120°. (A hexagon with all angles 120° needs
// a − d = e − b = c − f for its sides in order; the three below satisfy it.)

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;
const H = 230;

export function geodeStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const rng = makeRng(31);
  const cx = 150;
  const cy = 124;
  // Host lava around it.
  s.append(svg('rect', { x: 20, y: 30, width: 260, height: 190, rx: 18, fill: '#55504b', stroke: COL.ink }));
  for (let i = 0; i < 60; i++) s.append(svg('circle', { cx: 30 + rng() * 240, cy: 40 + rng() * 170, r: 0.8 + rng() * 1.4, fill: '#6c665f' }));
  const n = 40;
  const ring = (r: number, j: number) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + (Math.sin(a * 3 + j) * 0.04));
    return `${(cx + Math.cos(a) * rr * 1.3).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');
  s.append(svg('polygon', { points: ring(80, 1), fill: '#cfd3d8', stroke: COL.ink, 'stroke-width': 1.2 }));
  s.append(svg('polygon', { points: ring(72, 1), fill: '#9a86b0' }));
  s.append(svg('polygon', { points: ring(38, 2), fill: '#2a2530' }));
  // Amethyst points, from the rind inward.
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + rng() * 0.08;
    const len = 26 + rng() * 14;
    const x0 = cx + Math.cos(a) * 72 * 1.3;
    const y0 = cy + Math.sin(a) * 72;
    const x1 = cx + Math.cos(a) * (72 - len) * 1.3;
    const y1 = cy + Math.sin(a) * (72 - len);
    const px = -Math.sin(a) * 7;
    const py = Math.cos(a) * 7;
    const shade = ['#7a4e9e', '#8f62b2', '#6a3f8c', '#a07ac0'][i % 4];
    s.append(svg('polygon', { points: `${x0 + px},${y0 + py} ${x0 - px},${y0 - py} ${x1},${y1}`, fill: shade, stroke: '#4a2c64', 'stroke-width': 0.6 }));
  }
  const tag = (x: number, y: number, tx: number, ty: number, text: string, sub: string) =>
    s.append(line(x, y, tx - 4, ty - 4, COL.soft, 1), label(tx, ty, text, { bold: true, size: 'small' }), label(tx, ty + 13, sub, { size: 'small', soft: true }));
  tag(250, 60, 296, 46, 'lava', 'with the old gas hole');
  tag(cx + 100, cy + 22, 296, 112, 'chalcedony rind', 'the first layer');
  tag(cx + 40, cy + 40, 296, 176, 'amethyst points', 'growing inward');
  s.append(label(16, 18, 'A geode cut in half', { bold: true }));
  return { node };
}

const SIDES: [string, number[]][] = [
  ['regular', [1, 1, 1, 1, 1, 1]],
  ['stretched', [2, 0.7, 0.7, 2, 0.7, 0.7]],
  ['lopsided', [1.6, 0.6, 1.2, 0.8, 1.4, 0.4]],
];

/** The corners of a hexagon with all angles 120° and these sides, from the origin. */
export function hexagon(sides: number[]): [number, number][] {
  const pts: [number, number][] = [[0, 0]];
  sides.forEach((len, i) => {
    const a = (i * Math.PI) / 3;
    const [x, y] = pts[pts.length - 1];
    pts.push([x + Math.cos(a) * len, y + Math.sin(a) * len]);
  });
  return pts.slice(0, 6);
}

export function stenoStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 190);
  SIDES.forEach(([name, sides], k) => {
    const pts = hexagon(sides);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const sc = 34;
    const ox = 70 + k * 130 - ((Math.min(...xs) + Math.max(...xs)) / 2) * sc;
    const oy = 100 - ((Math.min(...ys) + Math.max(...ys)) / 2) * sc;
    const P = pts.map(([x, y]) => [ox + x * sc, oy + y * sc]);
    s.append(svg('polygon', { points: P.map((p) => p.join(',')).join(' '), fill: COL.quartz, stroke: COL.ink, 'stroke-width': 1.5 }));
    // Mark two corners with their angle.
    for (const i of [0, 3]) {
      const [x, y] = P[i];
      s.append(label(x + (i === 0 ? -2 : 2), y + (i === 0 ? -6 : 16), '120°', { size: 'small', fill: COL.you, anchor: 'middle' }));
    }
    s.append(label(70 + k * 130, 176, name, { size: 'small', soft: true, anchor: 'middle' }));
  });
  s.append(label(16, 18, 'Three quartz crystals, cut across', { bold: true }));
  return { node };
}
