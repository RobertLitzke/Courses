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
import { COL } from './kit';
import { DUSK, cream, ink, mix, pale, soft, still } from './art';

const W = 400;
const H = 262;

export function geodeStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H, DUSK);
  const rng = makeRng(31);
  const [cx, cy] = [128, 144];
  // The lava it formed in, with smaller gas holes.
  s.append(cream(12, 24, 'A geode cut in half', { as: 'title' }), svg('path', { d: 'M18,64 Q70,36 140,42 Q214,40 240,76 Q252,150 236,218 Q170,254 96,248 Q28,246 14,196 Q4,120 18,64 Z', fill: '#3d3a40' }), svg('path', { d: 'M18,64 Q70,36 140,42 Q214,40 240,76 Q190,56 130,58 Q60,58 18,64 Z', fill: '#5a565c' }));
  for (let i = 0; i < 70; i++) s.append(svg('ellipse', { cx: 26 + rng() * 206, cy: 62 + rng() * 176, rx: 0.9 + rng() * 2.4, ry: 0.8 + rng() * 1.4, fill: rng() < 0.6 ? '#2a272d' : '#6a666c' }));
  const R = (a: number, r: number, j = 1) => { const q = r * (1 + Math.sin(a * 3 + j) * 0.05); return [cx + Math.cos(a) * q * 1.2, cy + Math.sin(a) * q]; };
  const ring = (r: number) => Array.from({ length: 60 }, (_, i) => R((i / 60) * Math.PI * 2, r).map((v) => v.toFixed(1)).join(',')).join(' ');
  s.append(svg('polygon', { points: ring(84), fill: '#8f98a4' }), svg('polygon', { points: ring(81), fill: '#dfe5ea' }), svg('polygon', { points: ring(77), fill: '#a9b3c0' }), svg('polygon', { points: ring(74), fill: '#54306f' }), svg('polygon', { points: ring(50), fill: '#1c1326' }));
  // Amethyst points from the rind inward, each with a lit side and a dark one; the short ones first, behind.
  for (const [n, long, base] of [[34, 22, '#6b3f8e'], [23, 35, '#8a58b4']] as const) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.12;
    const len = long * (0.75 + rng() * 0.5);
    const [x0, y0] = R(a, 75);
    const [x1, y1] = R(a, 75 - len);
    const [xs, ys] = R(a, 75 - len * 0.62);
    const w = 0.13 * long + 4;
    const [px, py] = [-Math.sin(a) * w, Math.cos(a) * w];
    const lit = Math.sin(a) > 0 ? 1 : 0.55;
    s.append(
      svg('polygon', { points: `${x0 + px},${y0 + py} ${xs + px},${ys + py} ${x1},${y1} ${x0},${y0}`, fill: mix(base, '#e9d4ff', 0.42 * lit) }),
      svg('polygon', { points: `${x0 - px},${y0 - py} ${xs - px},${ys - py} ${x1},${y1} ${x0},${y0}`, fill: mix(base, '#1c0f2a', 0.28) }));
  }
  const tag = (x: number, y: number, ty: number, name: string, subs: string[]) => s.append(
    svg('path', { d: `M${x},${y} L262,${ty - 4}`, stroke: '#241a2c', 'stroke-width': 3, opacity: 0.6 }), svg('path', { d: `M${x},${y} L262,${ty - 4}`, stroke: '#fbeedb', 'stroke-width': 1.2 }), svg('circle', { cx: x, cy: y, r: 3, fill: '#fbeedb' }),
    cream(266, ty, name), ...subs.map((t, i) => pale(266, ty + 16 + i * 15, t)));
  tag(224, 82, 66, '1 lava', ['with an old gas hole']);
  tag(cx + 94, cy + 8, 128, '2 chalcedony rind', ['the first layer on the', 'wall of the hole']);
  tag(cx + 50, cy + 42, 204, '3 amethyst points', ['grew inward, into', 'the open space']);
  return { node };
}

const SIDES: [string, number[]][] = [
  ['regular', [1, 1, 1, 1, 1, 1]],
  ['stretched', [2, 0.7, 0.7, 2, 0.7, 0.7]],
  ['lopsided', [2, 0.35, 1.65, 0.6, 1.75, 0.25]],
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
  const { node, svg: s } = still(W, 214);
  s.append(ink(12, 24, 'Different sides, the same corners', { as: 'title' }));
  SIDES.forEach(([name, sides], k) => {
    const pts = hexagon(sides);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const sc = 40;
    const mx = [62, 194, 332][k];
    const my = 112;
    const P = pts.map(([x, y]) => [mx + (x - (Math.min(...xs) + Math.max(...xs)) / 2) * sc, my + (y - (Math.min(...ys) + Math.max(...ys)) / 2) * sc]);
    const join = (q: number[][]) => q.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
    s.append(svg('polygon', { points: join(P.map(([x, y]) => [x + 2, y + 5])), fill: COL.ink, opacity: 0.2 }), svg('polygon', { points: join(P), fill: '#c3d0d8' }), svg('polygon', { points: join(P.map(([x, y]) => [mx + (x - mx) * 0.6, my + (y - my) * 0.6])), fill: '#dfe8ec' }), svg('polygon', { points: join(P), fill: 'none', stroke: '#51636e', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    // Every corner carries the same arc.
    P.forEach(([x, y], i) => {
      const near = [P[(i + 5) % 6], P[(i + 1) % 6]].map((q) => Math.hypot(q[0] - x, q[1] - y));
      const r = Math.min(11, Math.min(...near) * 0.62);
      const to = (q: number[]) => { const l = Math.hypot(q[0] - x, q[1] - y); return [x + ((q[0] - x) / l) * r, y + ((q[1] - y) / l) * r]; };
      const [a, b] = [to(P[(i + 5) % 6]), to(P[(i + 1) % 6])];
      s.append(svg('path', { d: `M${a.join(',')} A${r},${r} 0 0 0 ${b.join(',')}`, fill: 'none', stroke: COL.you, 'stroke-width': 3 }));
    });
    s.append(ink(mx, my + 5, '120°', { as: 'title', anchor: 'middle', color: '#a85f17' }), ink(mx, 186, name, { anchor: 'middle' }), soft(mx, 202, ['six equal sides', 'two long sides', 'six unlike sides'][k], { anchor: 'middle' }));
  });
  return { node };
}
