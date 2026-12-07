// Lesson 6: a wet granite through a 10x hand lens, as a still. Drawn, not a
// photograph: grey glassy quartz with curved fracture and no straight edges,
// pink potassium feldspar in blocks with one face catching the light, white
// plagioclase with its fine parallel stripes (repeated twinning), black
// biotite in stacked flakes, and a flake of silvery muscovite. Labels name
// each with the clue that gives it away.

import { svg } from 'didactics/dom';
import { label, line, still } from 'didactics/draw';
import { COL, tint } from './kit';

const W = 400;
const H = 250;

export function lensGraniteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  const cx = 130;
  const cy = 125;
  const R = 110;
  const clip = svg('clipPath', { id: 'lens-granite' }, svg('circle', { cx, cy, r: R }));
  const inner: SVGElement[] = [
    svg('rect', { x: cx - R, y: cy - R, width: 2 * R, height: 2 * R, fill: '#b8b4ae' }),
    // Pink potassium feldspar: blocky, one cleavage face flashing.
    svg('polygon', { points: '30,60 110,40 140,95 70,130 25,110', fill: COL.feldspar, stroke: '#a8705c', 'stroke-width': 1 }),
    svg('polygon', { points: '60,70 105,58 120,88 80,100', fill: tint('#fff3e6', 0.8) }),
    // White plagioclase with parallel stripes.
    svg('polygon', { points: '150,30 230,45 225,120 150,110', fill: COL.plagioclase, stroke: '#a09a8a', 'stroke-width': 1 }),
    ...Array.from({ length: 9 }, (_, i) => line(152 + i * 8, 34 + i * 1.5, 150 + i * 8, 110, '#b9b3a3', 1)),
    // Grey glassy quartz filling the gaps, with curved fracture lines.
    svg('path', { d: 'M70,130 L140,95 L150,110 L180,150 L120,190 L60,170 Z', fill: '#9fa4a8', stroke: '#6f757a', 'stroke-width': 1 }),
    svg('path', { d: 'M95,150 q15,-12 30,0 M100,160 q12,-8 22,0', fill: 'none', stroke: '#d8dcdf', 'stroke-width': 1.2 }),
    svg('path', { d: 'M180,150 L225,120 L240,170 L200,205 Z', fill: '#9aa0a4', stroke: '#6f757a', 'stroke-width': 1 }),
    // Black biotite: stacked flakes.
    svg('polygon', { points: '185,160 215,150 222,175 192,185', fill: '#1f1b18' }),
    line(188, 166, 218, 156, '#4a4440', 1), line(190, 172, 220, 162, '#4a4440', 1), line(191, 178, 221, 168, '#4a4440', 1),
    svg('polygon', { points: '40,140 62,135 66,150 44,156', fill: '#1f1b18' }),
    // Silvery muscovite.
    svg('polygon', { points: '125,200 150,192 156,210 130,218', fill: '#d9d6c8', stroke: '#8f8a7a', 'stroke-width': 0.8 }),
  ];
  const g = svg('g', { 'clip-path': 'url(#lens-granite)' }, ...inner);
  s.append(svg('defs', {}, clip), g, svg('circle', { cx, cy, r: R, fill: 'none', stroke: COL.ink, 'stroke-width': 3 }));
  const tag = (x1: number, y1: number, y2: number, name: string, clue: string) => {
    s.append(line(x1, y1, 262, y2 - 4, COL.soft, 1), label(266, y2, name, { bold: true, size: 'small' }), label(266, y2 + 13, clue, { size: 'small', soft: true }));
  };
  tag(95, 70, 30, 'potassium feldspar', 'pink blocks; faces flash');
  tag(200, 70, 72, 'plagioclase', 'white; fine parallel stripes');
  tag(115, 160, 114, 'quartz', 'grey, glassy; curved breaks');
  tag(210, 168, 156, 'biotite', 'black flakes that peel');
  tag(145, 208, 198, 'muscovite', 'silvery flakes');
  s.append(label(cx, 246, 'wet granite, 10x', { size: 'small', anchor: 'middle', soft: true }));
  return { node };
}
