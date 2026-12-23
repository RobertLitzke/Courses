// Lesson 6: a wet granite through a 10x hand lens, as a still. Drawn, not a
// photograph: grey glassy quartz with curved fracture and no straight edges,
// pink potassium feldspar in blocks with one face catching the light, white
// plagioclase with its fine parallel stripes (repeated twinning), black
// biotite in stacked flakes, and a flake of silvery muscovite. Labels name
// each with the clue that gives it away.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { PAPER, ink, mix, soft, still } from './art';

const W = 400;
const H = 270;

type Pt = [number, number];
const poly = (pts: Pt[], fill: string, extra: Record<string, string | number> = {}) => svg('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill, ...extra });

export function lensGraniteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H, PAPER);
  const [cx, cy, R] = [128, 128, 114];
  const rng = makeRng(61);
  const inner: SVGElement[] = [svg('rect', { x: cx - R, y: cy - R, width: 2 * R, height: 2 * R, fill: '#8d9399' })];
  // Grey glassy quartz fills every gap: soft shades and curved breaks, no edges of its own.
  for (let i = 0; i < 34; i++) {
    const [x, y, r] = [cx - R + rng() * 2 * R, cy - R + rng() * 2 * R, 9 + rng() * 15];
    inner.push(svg('path', { d: `M${x - r},${y} Q${x - r * 0.3},${y - r} ${x + r},${y - r * 0.2} Q${x + r * 0.3},${y + r * 0.8} ${x - r},${y} Z`, fill: rng() > 0.5 ? '#a9b0b6' : '#7b8289', opacity: 0.55 }));
    if (i % 3 === 0) inner.push(svg('path', { d: `M${x - 8},${y} q8,-8 17,-2 M${x - 5},${y + 6} q7,-6 13,-1`, fill: 'none', stroke: '#e2e8ec', 'stroke-width': 1.1, opacity: 0.8 }));
  }
  // Pink potassium feldspar: big blocks, a cleavage face on one catching the light.
  const pink = (pts: Pt[], flash?: Pt[]) => {
    inner.push(poly(pts.map(([x, y]) => [x + 2, y + 3]), '#4a3a34', { opacity: 0.45 }), poly(pts, COL.feldspar), poly([pts[0], pts[1], pts[2]], mix(COL.feldspar, '#ffffff', 0.22)));
    if (flash) inner.push(poly(flash, '#fff4e8', { opacity: 0.88 }));
  };
  pink([[24, 62], [92, 30], [126, 86], [66, 122], [18, 104]], [[52, 66], [88, 48], [106, 82], [70, 100]]);
  pink([[60, 182], [112, 164], [134, 204], [98, 238], [62, 226]]);
  pink([[196, 176], [246, 158], [244, 210], [206, 214]]);
  // White plagioclase with its ruler-straight stripes.
  const plag = (pts: Pt[], id: string, turn: number) => {
    const [mx, my] = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
    inner.push(poly(pts.map(([x, y]) => [x + 2, y + 3]), '#4a4038', { opacity: 0.45 }), poly(pts, '#f2eee2'), svg('clipPath', { id }, poly(pts, '#000')),
      svg('g', { 'clip-path': `url(#${id})`, stroke: '#b3aa94', 'stroke-width': 1.5 }, ...Array.from({ length: 19 }, (_, i) => svg('line', { x1: mx - 72 + i * 8, x2: mx - 72 + i * 8, y1: my - 70, y2: my + 70, transform: `rotate(${turn} ${mx} ${my})` }))));
  };
  plag([[146, 28], [222, 44], [214, 112], [150, 104]], 'lens-plag-a', 7);
  plag([[14, 128], [54, 134], [50, 178], [20, 172]], 'lens-plag-b', 62);
  // Black biotite: stacks of thin flakes, seen from the side.
  const mica = (x: number, y: number, w: number, n: number, turn: number, dark: string, light: string) => inner.push(svg('g', { transform: `rotate(${turn} ${x} ${y})` },
    svg('rect', { x: x - w / 2 + 2, y: y - n * 2.4 + 3, width: w, height: n * 4.8, fill: '#201812', opacity: 0.4 }),
    ...Array.from({ length: n }, (_, i) => svg('rect', { x: x - w / 2 + (i % 2) * 2.5, y: y - n * 2.4 + i * 4.8, width: w - (i % 3) * 2, height: 4.2, fill: i % 2 ? dark : light }))));
  mica(196, 146, 40, 6, -18, '#17120f', '#39302a');
  mica(118, 40, 22, 4, 30, '#17120f', '#39302a');
  mica(40, 200, 26, 4, 14, '#17120f', '#39302a');
  mica(158, 214, 32, 5, -12, '#b9b4a2', '#efece0');
  s.append(
    svg('clipPath', { id: 'lens-granite' }, svg('circle', { cx, cy, r: R })),
    svg('circle', { cx: cx + 2, cy: cy + 5, r: R + 5, fill: COL.ink, opacity: 0.22 }),
    svg('g', { 'clip-path': 'url(#lens-granite)' }, ...inner),
    svg('path', { d: `M${cx - 88},${cy - 44} A98,98 0 0 1 ${cx - 30},${cy - 94}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.4 }),
    svg('circle', { cx, cy, r: R + 2, fill: 'none', stroke: '#2e2925', 'stroke-width': 7 }), svg('circle', { cx, cy, r: R + 4, fill: 'none', stroke: '#8c8378', 'stroke-width': 1.4 }));
  const tag = (x: number, y: number, ty: number, name: string, clue: string) => s.append(
    svg('path', { d: `M${x},${y} L252,${ty - 4}`, stroke: '#fff8ea', 'stroke-width': 3.4, opacity: 0.75 }), svg('path', { d: `M${x},${y} L252,${ty - 4}`, stroke: COL.ink, 'stroke-width': 1.2 }), svg('circle', { cx: x, cy: y, r: 3, fill: COL.ink, stroke: '#fff8ea' }),
    ink(256, ty, name), soft(256, ty + 15, clue));
  tag(96, 70, 28, 'potassium feldspar', 'pink; a face flashes');
  tag(196, 76, 78, 'plagioclase', 'white; fine stripes');
  tag(150, 134, 128, 'quartz', 'glassy; curved breaks');
  tag(200, 148, 178, 'biotite', 'black flakes that peel');
  tag(162, 214, 228, 'muscovite', 'silvery flakes');
  s.append(soft(cx, 264, 'wet granite, 10x', { anchor: 'middle' }));
  return { node };
}
