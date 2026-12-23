// A storm seen from above, as a weather map shows it. What the reader should
// work out: a town keeps still while the whole storm drifts east over it, so
// it meets the storm's parts from east to west: ahead, warm sector, behind.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { smooth } from '../../../../../models/diagram-art/src/lines';
import { contour } from './contour';
import { frontLine } from './front-marks';
import { COL, type FigureFactory } from './kit';
import { INK, LOOK, NIGHT, TONES, blend, type Pt } from './look';
import { bend, flow, gust, house } from './storm-art';

export const lowMapDiagram: FigureFactory = () => {
  const [W, MAPH, H] = [400, 292, 368];
  const d = LOOK.still(W, H);
  const L: Pt = [152, 92];
  const warm = bend([L[0] + 3, L[1] + 2], [262, 92], [354, 274], 24);
  const cold = bend([L[0] - 1, L[1] + 5], [160, 192], [58, 284], 24);
  const near = (pts: readonly Pt[], x: number, y: number) => Math.min(...pts.map(([a, b]) => Math.hypot(a - x, b - y)));
  // Pressure: a bowl round the low with a valley along each front, so the lines kink there.
  const p = (x: number, y: number) => 992 + 0.21 * Math.hypot((x - L[0]) / 1.25, y - L[1]) - 2.4 * Math.exp(-((near(warm, x, y) / 20) ** 2)) - 3 * Math.exp(-((near(cold, x, y) / 17) ** 2));
  const box = { x: 0, y: 0, w: W, h: MAPH };
  const shield = blend([0.9, 0, 0.2, 1], [[0, TONES.lit, 0.96], [0.6, '#f1dfe6', 0.92], [1, '#cdbddc', 0.9]]);
  const trail = blend([1, 0, 0, 1], [[0, TONES.lit, 0.95], [1, '#cdbddc', 0.9]]);
  const area = (pts: readonly Pt[], fill: string, opacity = 1) => svg('path', { d: `M${pts.map((q) => q.join(',')).join('L')}Z`, fill, opacity });
  const track = 168;
  const stop = (x: number, n: string, name: string) => [
    svg('circle', { cx: x, cy: track, r: 9, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.4 }),
    LOOK.cream(x, track + 4.5, n, { anchor: 'middle' }), LOOK.ink(x, track + 24, name, { anchor: 'middle', edge: '#f6e8e6' }),
  ];
  const [red, blue] = [LOOK.deep(COL.red), LOOK.deep(COL.blue)];
  d.svg.append(
    shield.node, trail.node,
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: '#b9d2ee', opacity: 0.55 }),
    area([...warm, [362, MAPH], [52, MAPH], ...[...cold].reverse()], '#fbd3bd'),
    // The cloud: wide ahead of the warm front, a narrow band along the cold one.
    svg('path', { d: `${smooth([[148, 88], [168, 62], [236, 48], [326, 78], [386, 146], [396, 220], [364, 268], ...[...warm].reverse().filter((_, i) => i % 6 === 0).slice(1)], true)}`, fill: shield.fill }),
    svg('path', { d: smooth([...cold.filter((_, i) => i % 6 === 0), [38, 276], [100, 214], [128, 152], [136, 104]], true), fill: trail.fill }),
    ...[996, 1000, 1004, 1008, 1012].map((v, i) => svg('path', { d: contour(p, v + 2 + i * 1.6, box, 4), fill: 'none', stroke: LOOK.deep(COL.env), 'stroke-width': 1.1, opacity: 0.5 })),
    // Winds: anticlockwise round the low and a little in toward it.
    flow(bend([60, 24], [34, 62], [40, 104]), COL.blue, 5), flow(bend([22, 128], [40, 178], [74, 200]), COL.blue, 5),
    flow(bend([350, 60], [306, 26], [252, 26]), COL.blue, 5), flow(bend([388, 252], [394, 230], [384, 204]), COL.blue, 5),
    flow(bend([104, 278], [156, 262], [182, 222]), COL.parcel, 5.4), flow(bend([284, 284], [308, 262], [304, 226]), COL.parcel, 5.4),
    frontLine(cold, 'cold', -1, { size: 7 }), frontLine(warm, 'warm', -1, { size: 7 }),
    line(376, track, 60, track, INK.ink, 1.4, { 'stroke-dasharray': '5 4' }),
    ...stop(330, '1', 'ahead'), ...stop(222, '2', 'warm sector'), ...stop(98, '3', 'behind'),
    house(380, track + 7, 17), LOOK.ink(392, track + 23, 'town', { anchor: 'end', edge: '#cfdcee' }),
    LOOK.ink(L[0] - 14, L[1] + 5, 'L', { as: 'title', anchor: 'middle', color: red }), LOOK.ink(L[0] - 22, L[1] - 14, 'low pressure', { anchor: 'middle', color: red }),
    LOOK.ink(276, 74, 'cloud shield', { anchor: 'middle' }),
    LOOK.ink(12, 236, 'cold air', { color: blue }), LOOK.ink(390, 270, 'cold', { anchor: 'end', color: blue }), LOOK.ink(390, 284, 'air', { anchor: 'end', color: blue }),
    LOOK.ink(232, 256, 'warm, moist air', { anchor: 'middle', color: LOOK.deep(COL.parcel) }),
    LOOK.soft(388, 22, 'north is up', { anchor: 'end' }),
    // The key.
    svg('rect', { x: 0, y: MAPH, width: W, height: H - MAPH, fill: COL.ground }),
    frontLine([[12, MAPH + 21], [68, MAPH + 21]], 'warm', -1, { color: '#ff8f78', gap: 20 }), LOOK.cream(76, MAPH + 25, 'warm front'),
    frontLine([[12, MAPH + 42], [68, MAPH + 42]], 'cold', -1, { color: NIGHT.rain, gap: 20 }), LOOK.cream(76, MAPH + 46, 'cold front'),
    gust(178, MAPH + 20, 222, MAPH + 20, INK.cream, 5, COL.ground), LOOK.cream(230, MAPH + 25, 'the whole storm drifts'), LOOK.pale(230, MAPH + 42, 'east at about 30 km/h'),
    svg('path', { d: `M12,${MAPH + 64} q28,-10 56,0`, fill: 'none', stroke: NIGHT.env, 'stroke-width': 1.6 }), LOOK.cream(76, MAPH + 67, 'line of equal pressure (isobar)'),
  );
  return { node: d.node };
};
