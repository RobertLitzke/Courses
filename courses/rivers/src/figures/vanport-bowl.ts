// Vanport in its bowl (a still). What it is for: see that the town lay below
// the river in flood with only embankments between, one of them never built to
// hold back water. The plan names the banks; the section shows the heights.

import { svg } from 'didactics/dom';
import { arrow } from 'didactics/draw';
import { COL } from './kit';
import { hachures, INK, LOOK } from './look';
import { box, DASH, patch, rule, run } from './pieces';

const W = 400;

export const bowlStill = () => {
  const s = LOOK.still(W, 372);
  const { ink, soft, deep } = LOOK;
  const [works, red, blue, orange] = [COL.works, COL.bad, COL.water, COL.flow].map(deep);
  const over = { edge: '#e2e9dc' };
  s.svg.append(
    // Plan, north up: the Columbia along the top, the Slough along the bottom.
    box(0, 0, W, 204, '#d8e0d0', { opacity: 0.75 }),
    svg('path', { d: 'M0,0H400V46C260,54 120,42 0,50Z', fill: COL.water, opacity: 0.4 }), svg('path', { d: 'M0,0H400V30C260,38 120,26 0,34Z', fill: COL.water, opacity: 0.2 }),
    svg('path', { d: 'M0,50C120,42 260,54 400,46', fill: 'none', stroke: blue, 'stroke-width': 1.6 }),
    svg('path', { d: 'M0,182C100,174 200,190 400,178V188C200,200 100,184 0,192Z', fill: COL.water, opacity: 0.55 }),
    ink(200, 24, 'Columbia River', { as: 'title', anchor: 'middle', color: deep(COL.salt) }), arrow(346, 20, 300, 21, orange, 2.4),
    // The flooded lowland west of the town, already water by late May.
    svg('path', { d: 'M0,66L96,64L90,164L0,168Z', fill: COL.water, opacity: 0.42 }), ink(8, 82, 'flooded'), ink(8, 97, 'lowland'),
    ...Array.from({ length: 40 }, (_, i) => box(146 + (i % 8) * 21.5, 85 + Math.floor(i / 8) * 12, 15, 7, '#ffffff', { stroke: INK.ink, 'stroke-width': 0.8 })),
    ink(222, 162, 'Vanport', { as: 'title', anchor: 'middle' }),
    // The embankments, hachured down their outer sides.
    rule(94, 60, 334, 60, COL.works, 6), rule(334, 57, 334, 168, COL.works, 6), rule(101, 60, 95, 168, COL.works, 6), rule(94, 168, 337, 168, COL.works, 4),
    ink(328, 77, 'river dike', { anchor: 'end', color: works, ...over }), ink(344, 116, 'road fill', { color: works }),
    ink(8, 144, 'railway', { color: works, ...over }), ink(8, 159, 'embankment', { color: works, ...over }),
    // The break.
    svg('path', { d: 'M91,107l14,12M105,107l-14,12', stroke: '#ffffff', 'stroke-width': 6 }), svg('path', { d: 'M91,107l14,12M105,107l-14,12', stroke: red, 'stroke-width': 3 }),
    ink(88, 114, 'broke at', { anchor: 'end', color: red, edge: '#bcd4e0' }), ink(88, 129, '4:17 pm', { anchor: 'end', color: red, edge: '#bcd4e0' }), arrow(108, 113, 141, 113, orange, 3.4),
    rule(382, 98, 382, 74, INK.ink, 1.4), svg('path', { d: 'M377,78l5,-9l5,9z', fill: INK.ink }), ink(382, 64, 'N', { anchor: 'middle' }),
    rule(0, 204, W, 204, INK.ink, 1.2),
    ink(392, 200, 'Columbia Slough', { anchor: 'end', color: deep(COL.salt) }), soft(8, 200, 'plan, not to scale'),
  );
  // Section through the town on 30 May 1948 before the break, north to the right.
  const [gy, high] = [326, 272];
  s.svg.append(
    ink(12, 226, 'Cut south to north, before the break', { as: 'title' }),
    patch([[282, high], [W, high], [W, gy + 20], [310, gy + 20], [304, gy]], COL.water, 0.4), patch([[296, high + 24], [W, high + 24], [W, gy + 20], [310, gy + 20], [304, gy]], COL.water, 0.2),
    patch([[0, gy], [310, gy], [314, gy + 20], [W, gy + 20], [W, 372], [0, 372]], '#cfd8c6'), hachures((x) => (x < 310 ? gy : gy + 20), 4, 396, { every: 7 }), run([[0, gy], [310, gy], [314, gy + 20], [W, gy + 20]], INK.ink, 1.3),
    patch([[248, gy], [268, 258], [284, 258], [306, gy]], COL.works, 1, { stroke: '#ffffff', 'stroke-width': 1 }),
    ink(276, 250, 'dike', { anchor: 'middle', color: works }),
    rule(284, high, W, high, blue, 2.4), rule(20, high, 262, high, blue, 1.4, DASH),
    ink(20, high - 7, "the river's level in flood", { color: blue }), ink(394, high + 18, 'river in flood', { anchor: 'end', color: deep(COL.salt) }),
    ...[0, 1, 2, 3].flatMap((c) => { const x = 26 + c * 33; return [box(x, gy - 19, 24, 19, '#ffffff', { stroke: INK.ink, 'stroke-width': 1.1 }), patch([[x - 3, gy - 19], [x + 12, gy - 29], [x + 27, gy - 19]], INK.soft), rule(x + 3, gy - 10, x + 21, gy - 10, INK.ink, 0.8)]; }),
    run([[234, high], [242, high], [238, high], [238, gy], [234, gy], [242, gy]], orange, 1.8),
    ink(230, 296, 'river above', { anchor: 'end', color: orange }), ink(230, 311, 'the streets', { anchor: 'end', color: orange }),
    soft(26, 350, 'two-story apartment blocks'),
  );
  return { node: s.node };
};
