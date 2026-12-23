// Weighing the air. The barometer: what the reader should work out is that
// the mercury and the air above the dish weigh the same, so when the air
// overhead weighs less the mercury drops. The barograph: how a sealed capsule
// turns that weight into a line on paper, so that a fall shows as a fall.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, type FigureFactory } from './kit';
import { INK, LOOK, TONES, bands, blend, type Pt } from './look';
import { pathOf } from '../../../../../models/diagram-art/src/lines';
import { earth, gust } from './storm-art';

export const barometerDiagram: FigureFactory = () => {
  const [W, H, GROUND] = [400, 316, 282];
  const d = LOOK.still(W, H);
  const violet = LOOK.deep(COL.env);
  // The tube, and the mercury's two surfaces: 760 mm between them.
  const [tx, top, hg, dish] = [212, 62, 124, 244];
  const col = { x: 22, w: 74, y: 52 };
  const rng = makeRng(3);
  const air = blend([0, 0, 0, 1], [[0, COL.env, 0.04], [0.5, COL.env, 0.2], [1, COL.env, 0.5]]);
  const metal = blend([0, 0, 1, 0], [[0, '#7d83a3'], [0.4, '#d9dcea'], [1, '#747aa0']]);
  const sheet = blend([0, 0, 0, 1], [[0, '#b7bcd3'], [1, '#747aa0']]);
  // Molecules crowd toward the ground.
  const dots = Array.from({ length: 150 }, () => svg('circle', { cx: (col.x + 4 + rng() * (col.w - 8)).toFixed(1), cy: (GROUND - 4 - (GROUND - col.y - 6) * rng() ** 2.1).toFixed(1), r: 1.5, fill: violet, opacity: 0.6 }));
  // The scale beside the mercury's top. In the tube 1 hPa is 0.75 mm, 0.118 units; here it is 1.5 units.
  const [sx, at] = [268, (p: number) => hg - (p - 1013) * 1.5];
  const mark = (p: number, says: string, strong = false) => [line(sx, at(p), sx + 9, at(p), INK.ink, strong ? 2 : 1.3), LOOK.ink(sx + 13, at(p) + 4.4, `${p}`), LOOK.soft(sx + 45, at(p) + 4.4, says)];
  d.svg.append(
    bands(W, GROUND), air.node, metal.node, sheet.node,
    svg('rect', { x: col.x, y: col.y, width: col.w, height: GROUND - col.y, fill: air.fill }), ...dots,
    svg('path', { d: `M${col.x},${GROUND}V${col.y}M${col.x + col.w},${GROUND}V${col.y}`, stroke: violet, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }),
    gust(col.x + col.w / 2, 148, col.x + col.w / 2, GROUND - 6, COL.env, 9),
    LOOK.ink(12, 22, 'all the air above, up to the top', { color: violet }),
    LOOK.soft(col.x + col.w + 7, 74, 'thin'), LOOK.soft(col.x + col.w + 7, 89, 'up high'),
    LOOK.soft(col.x + col.w + 7, 262, 'squeezed'), LOOK.soft(col.x + col.w + 7, 276, 'dense'),
    LOOK.ink(132, 186, '=', { as: 'figure', anchor: 'middle', color: violet }),
    LOOK.ink(132, 204, 'weigh', { anchor: 'middle', color: violet }), LOOK.ink(132, 219, 'the same', { anchor: 'middle', color: violet }),
    // The dish, the tube standing in it, and the mercury in both.
    svg('path', { d: `M${tx - 40},${dish}H${tx + 40}V${dish + 22}Q${tx + 40},${dish + 28} ${tx + 34},${dish + 28}H${tx - 34}Q${tx - 40},${dish + 28} ${tx - 40},${dish + 22}Z`, fill: sheet.fill }),
    svg('path', { d: `M${tx - 41},${dish - 12}V${dish + 22}Q${tx - 41},${dish + 29} ${tx - 34},${dish + 29}H${tx + 34}Q${tx + 41},${dish + 29} ${tx + 41},${dish + 22}V${dish - 12}`, fill: 'none', stroke: INK.soft, 'stroke-width': 2.2 }),
    svg('path', { d: `M${tx - 8},${dish + 15}V${top + 8}A8,8 0 0 1 ${tx + 8},${top + 8}V${dish + 15}Z`, fill: '#ffffff', stroke: INK.soft, 'stroke-width': 1.6 }),
    svg('rect', { x: tx - 6.4, y: hg, width: 12.8, height: dish + 14.5 - hg, fill: metal.fill }),
    LOOK.soft(tx - 14, 76, 'empty', { anchor: 'end' }),
    LOOK.ink(tx - 14, hg + 5, 'mercury', { anchor: 'end' }),
    // How tall it stands, from the dish to the top.
    svg('path', { d: `M${tx + 15},${hg}h8M${tx + 15},${dish}h8M${tx + 19},${hg}V${dish}`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.3 }),
    LOOK.ink(tx - 14, hg + 20, '760 mm', { anchor: 'end' }), LOOK.soft(tx - 14, hg + 35, '29.92 in', { anchor: 'end' }),
    gust(tx - 27, dish - 36, tx - 27, dish - 1, COL.env, 7), gust(tx + 31, dish - 36, tx + 31, dish - 1, COL.env, 7),
    // The magnified scale.
    svg('rect', { x: sx - 8, y: 44, width: W - sx, height: 148, rx: 6, fill: '#ffffff', opacity: 0.62 }),
    line(sx, 76, sx, 184, INK.ink, 1.3),
    LOOK.soft(sx, 62, 'hPa, 13 times larger'),
    line(tx + 7, hg, sx, at(1013), INK.ink, 1.2, { 'stroke-dasharray': '3 3' }),
    ...mark(1035, 'fair: a high'), ...mark(1013, 'average', true), ...mark(995, 'rain'), ...mark(980, 'deep storm'),
    LOOK.ink(tx + 50, 254, 'the air presses on the', { color: violet }), LOOK.ink(tx + 50, 269, 'dish and holds it up', { color: violet }),
    earth(W, GROUND, H),
    LOOK.cream(12, GROUND + 21, 'About 10 tonnes of air stands on every square meter.'),
  );
  return { node: d.node };
};

export const barographDiagram: FigureFactory = () => {
  const [W, H, BASE] = [400, 252, 200];
  const d = LOOK.still(W, H);
  const violet = LOOK.deep(COL.env);
  const drum = { x: 234, y: 56, w: 154, h: 126 };
  // A week of pressure: steady, a storm's slow fall, then a sharp rise. Drawn up to now.
  const p = (k: number) => (k < 0.3 ? 1018 : 1018 - ((k - 0.3) / 0.35) * 14);
  const X = (k: number) => drum.x + 10 + k * (drum.w - 20);
  const Y = (hpa: number) => drum.y + drum.h / 2 - (hpa - 1010) * 3.4;
  const now = 0.6;
  const trace = Array.from({ length: 61 }, (_, i): Pt => [X((i / 60) * now), Y(p((i / 60) * now))]);
  const pen: Pt = trace[60];
  // The lever turns on its pivot, so the capsules' end goes up when the pen goes down.
  const pivot: Pt = [104, 122];
  const slope = (pen[1] - pivot[1]) / (pen[0] - pivot[0]);
  const left: Pt = [54, pivot[1] + (54 - pivot[0]) * slope];
  const paper = blend([0, 0, 1, 0], [[0, '#d8cbe2'], [0.2, '#fffaf2'], [0.8, '#fffaf2'], [1, '#cdbddb']]);
  const brass = blend([0, 0, 1, 0], [[0, '#b98a4a'], [0.4, '#f6dfa8'], [1, '#a8763c']]);
  const [cells, gap] = [5, (BASE - 8 - left[1] - 10) / 5];
  d.svg.append(
    bands(W, BASE), paper.node, brass.node,
    svg('rect', { x: 14, y: BASE, width: 380, height: 12, rx: 3, fill: '#7a5674' }),
    // The drum on its spindle.
    svg('rect', { x: drum.x + drum.w / 2 - 8, y: drum.y - 8, width: 16, height: BASE - drum.y + 8, fill: brass.fill }),
    svg('rect', { x: drum.x, y: drum.y, width: drum.w, height: drum.h, fill: paper.fill, stroke: INK.soft, 'stroke-width': 1.3 }),
    ...[1004, 1010, 1016].map((v) => line(drum.x, Y(v), drum.x + drum.w, Y(v), INK.soft, 0.8, { opacity: 0.35 })),
    ...[1, 2, 3, 4, 5, 6].map((k) => line(X(k / 7), drum.y, X(k / 7), drum.y + drum.h, INK.soft, 0.8, { opacity: 0.25 })),
    svg('path', { d: pathOf(trace), fill: 'none', stroke: COL.env, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
    LOOK.soft(drum.x + 8, drum.y + 16, 'high'), LOOK.soft(drum.x + 8, drum.y + drum.h - 24, 'low'),
    LOOK.soft(drum.x + 8, drum.y + drum.h - 7, 'Mon'), LOOK.soft(drum.x + drum.w - 8, drum.y + drum.h - 7, 'Sun', { anchor: 'end' }),
    // The capsules, the post, the lever on its pivot, and the pen.
    svg('path', { d: `M${pivot[0] - 8},${BASE}L${pivot[0]},${pivot[1]}L${pivot[0] + 8},${BASE}Z`, fill: '#a18cb8' }),
    ...Array.from({ length: cells }, (_, i) => svg('ellipse', { cx: 54, cy: BASE - 1 - gap * (i + 0.5), rx: 30, ry: gap * 0.52, fill: brass.fill, stroke: '#7a4b2a', 'stroke-width': 1 })),
    line(54, left[1], 54, BASE - gap * cells, INK.ink, 3),
    svg('path', { d: pathOf([left, pen]), stroke: INK.ink, 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
    svg('circle', { cx: pivot[0], cy: pivot[1], r: 4.5, fill: TONES.lit, stroke: INK.ink, 'stroke-width': 1.8 }),
    svg('path', { d: `M${pen[0] - 3},${pen[1] - 6}L${pen[0] + 6},${pen[1]}L${pen[0] - 3},${pen[1] + 6}Z`, fill: COL.env, stroke: '#ffffff', 'stroke-width': 1 }),
    LOOK.ink(12, 22, 'a long lever magnifies'), LOOK.ink(12, 37, 'the movement'),
    line(120, 42, 150, pivot[1] + (150 - pivot[0]) * slope - 4, INK.ink, 1.2),
    LOOK.ink(388, 22, 'a clockwork drum of paper', { anchor: 'end' }), LOOK.soft(388, 37, 'turns once a week', { anchor: 'end' }),
    LOOK.ink(118, 158, 'sealed capsules,'), LOOK.soft(118, 173, 'pumped nearly'), LOOK.soft(118, 188, 'empty of air'),
    LOOK.ink(12, 230, 'Pressure falls:', { color: violet }), LOOK.ink(108, 230, 'the capsules swell and the pen sinks.'),
    LOOK.ink(12, 245, 'It rises:', { color: violet }), LOOK.ink(108, 245, 'they are squeezed thin and the pen climbs.'),
  );
  return { node: d.node };
};
