// Lesson 15, The trunk with no tree: Prototaxites to scale beside a person and
// the land plants of its day (a still). The board of clues is a clue-board
// block in the lesson's JSON (didactics/live-charts).
//
// For: judge how strange an 8 m trunk was in a world whose tallest plants
// stood a few tens of centimeters. Everything is to one scale.

import { svg } from 'didactics/dom';
import { INK, LOOK, stipple } from './look';
import { floor } from './pieces';

export const scaleStill = () => {
  const s = LOOK.still(400, 274);
  const ground = 238;
  const m = 25; // drawing units to a meter
  const Y = (meters: number) => ground - meters * m;
  // Early land plants: bare stems that fork, 10 to 40 cm tall.
  const plant = (x: number, h: number, k: number) => svg('path', { d: `M${x},${ground} V${Y(h * 0.55)} L${x - 2.4},${Y(h)} M${x},${Y(h * 0.55)} L${x + 2.6},${Y(h * 0.94)}${k % 2 ? ` M${x + 1.3},${Y(h * 0.75)} l3,-2` : ''}`, stroke: '#4f8a3c', 'stroke-width': 1.5, fill: 'none', 'stroke-linecap': 'round' });
  const xs = [58, 66, 73, 84, 92, 101, 110, 121, 130, 139, 148, 222, 230, 240, 249, 330, 339, 347, 356, 366, 375, 384];
  const px = 286;
  const [head, hip] = [Y(1.7), Y(0.85)];
  s.svg.append(
    ...floor(ground, 14),
    // The scale, in meters.
    ...[0, 2, 4, 6, 8].flatMap((v) => [svg('path', { d: `M36,${Y(v)}H392`, stroke: INK.ink, 'stroke-width': 0.8, opacity: v ? 0.16 : 0 }), LOOK.soft(30, Y(v) + 4, v === 8 ? '8 m' : `${v}`, { anchor: 'end' })]),
    // The trunk: smooth, with no branch or root, a meter wide and hardly tapering.
    svg('path', { d: `M172,${ground + 2} C175,${Y(3)} 175,${Y(6)} 176,${Y(7.7)} Q187,${Y(8.3)} 198,${Y(7.7)} C199,${Y(6)} 199,${Y(3)} 202,${ground + 2} Z`, fill: '#b19a7c' }),
    stipple([172, Y(7.8), 30, 7.8 * m], (x, y) => (Math.abs(x - 187) < 11 + (y - 40) / 90 ? 0.08 + 0.75 * Math.max(0, (x - 184) / 15) : 0), '#4a3524', { size: 1.2, gap: 2, opacity: 0.6 }),
    ...[0.9, 1.7, 2.6, 3.7, 4.5, 5.6, 6.5, 7.2].map((v, i) => svg('path', { d: `M${177 + (i % 3)},${Y(v)} q8,3 ${13 + (i % 2) * 4},1`, stroke: '#7d6448', 'stroke-width': 1, fill: 'none', opacity: 0.7 })),
    ...xs.map((x, i) => plant(x, 0.14 + 0.26 * Math.abs(Math.sin(i * 2.3)), i)),
    // A person, 1.7 m tall.
    svg('circle', { cx: px, cy: head + 3.6, r: 3.8, fill: INK.ink }),
    svg('path', { d: `M${px},${head + 9} V${hip} M${px},${hip} L${px - 4.5},${ground} M${px},${hip} L${px + 4.5},${ground} M${px},${head + 12} L${px - 7},${hip + 2} M${px},${head + 12} L${px + 7},${hip + 2}`, stroke: INK.ink, 'stroke-width': 3.4, 'stroke-linecap': 'round', fill: 'none' }),
    ...LOOK.tag([197, Y(6.7)], [222, Y(7) + 4], 'Prototaxites', ['up to 8 m tall', 'and a meter wide']),
    LOOK.ink(px + 14, Y(1.5), 'a person,'), LOOK.soft(px + 14, Y(1.5) + 15, 'for scale'),
    LOOK.ink(48, Y(1.75), 'the land plants:'), LOOK.soft(48, Y(1.75) + 15, 'a few tens of cm'),
    LOOK.soft(200, 268, 'early Devonian, about 400 million years ago', { anchor: 'middle' }),
  );
  return { node: s.node };
};
