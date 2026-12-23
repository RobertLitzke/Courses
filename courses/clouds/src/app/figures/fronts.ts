// The two fronts side by side, and the one that catches the other up. Both
// fronts: what the reader should work out is that one long ramp and one steep
// nose, drawn to the same scale, give a wide sheet of rain and a narrow line of
// towers. The occluded front: where the warm air goes when the gap closes.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { pathOf } from '../../../../../models/diagram-art/src/lines';
import { badge, coldWedge } from './front-art';
import { OCCLUDED, frontLine } from './front-marks';
import { COL, type FigureFactory } from './kit';
import { INK, LOOK, TONES, bands, blend, type Pt } from './look';
import { anvil, bend, earth, flow, gust, rainfall, tower } from './storm-art';

// Both slices: 1 km is 0.36 units across and 10 units up, so heights are stretched 28 times.
const [KM_X, KM_Y] = [0.36, 10];

export const twoFrontsDiagram: FigureFactory = () => {
  const [W, H] = [400, 366];
  const d = LOOK.still(W, H);
  const [G1, G2] = [142, 316];
  const [red, blue] = [LOOK.deep(COL.red), LOOK.deep(COL.blue)];

  // The warm front: 1 in 100, its ramp running off ahead of it, to the east.
  const nose = 30;
  const ramp = (x: number) => G1 - ((x - nose) / KM_X / 100) * KM_Y;
  const sheet = (km0: number, km1: number, deep0: number, deep1: number, fill: string) => {
    const pts: Pt[] = [];
    const [a, b] = [nose + km0 * KM_X, nose + km1 * KM_X];
    for (let x = a; x <= b; x += 4) pts.push([x, ramp(x) - 4]);
    pts.push([b, ramp(b) - 4]);
    for (let x = b; x >= a; x -= 4) pts.push([x, ramp(x) - 4 - (deep0 + ((deep1 - deep0) * (x - a)) / (b - a)) * (km0 === 0 ? Math.sqrt(Math.min(1, (x - a + 2) / 16)) : 1)]);
    return svg('path', { d: pathOf(pts, true), fill });
  };
  const thick = blend([0.6, 0, 0.4, 1], [[0, '#d9c6dc'], [0.4, '#a893c6'], [1, '#7d6aa6']]);
  const mid = blend([0.5, 0, 0.4, 1], [[0, TONES.lit], [0.6, '#cfc0de'], [1, '#b09cc9']]);
  const veil = blend([0.5, 0, 0.4, 1], [[0, '#ffffff'], [1, '#e2d8ea']]);
  const RAIN = 300 * KM_X;

  // The cold front: 1 in 40, its cold air behind it, to the west.
  const tip = 292;
  const back = tip - 240 * KM_X;
  const cold: Pt[] = [[tip, G2], [back, G2 - 6 * KM_Y], [0, G2 - 6 * KM_Y], [0, G2]];
  const top = G2 - 10.5 * KM_Y;

  d.svg.append(
    thick.node, mid.node, veil.node, bands(W, G1),
    LOOK.ink(12, 21, 'Warm front', { as: 'title', color: red }), LOOK.soft(104, 21, 'gentle ramp, 1 in 100'),
    ...coldWedge([[nose, G1], [W, ramp(W)], [W, G1]], G1),
    sheet(0, 300, 74, 62, thick.fill), sheet(300, 620, 40, 26, mid.fill), sheet(620, 960, 13, 9, veil.fill),
    rainfallUnder(nose + 4, nose + RAIN, ramp, G1),
    svg('path', { d: `M${nose},${G1}L${W},${ramp(W)}`, stroke: COL.red, 'stroke-width': 2.6 }),
    flow([[2, G1 - 14], [nose + 6, G1 - 14], [nose + 60, ramp(nose + 60) - 10], [nose + 118, ramp(nose + 118) - 10]], COL.parcel, 5.4),
    LOOK.ink(nose + 60, 74, 'nimbostratus', { anchor: 'middle' }),
    LOOK.ink(202, 58, 'altostratus', { anchor: 'middle' }), LOOK.ink(318, 34, 'cirrostratus', { anchor: 'middle' }),
    LOOK.ink(296, G1 - 11, 'cold air, giving way', { anchor: 'middle' }),
    earth(W, G1, G1 + 40),
    svg('path', { d: `M${nose},${G1 + 7}h${RAIN}`, stroke: '#9cc0f2', 'stroke-width': 5 }),
    LOOK.cream(nose, G1 + 27, 'steady rain, 300 km wide'), LOOK.pale(W - 12, G1 + 27, 'hours of light rain', { anchor: 'end' }),

    svg('g', { transform: `translate(0 ${G1 + 40})` }, bands(W, G2 - G1 - 40)),
    LOOK.ink(12, G1 + 61, 'Cold front', { as: 'title', color: blue }), LOOK.soft(98, G1 + 61, 'steep nose, about 1 in 40'),
    tower(tip - 14, G2 - 8, 58, 11, 0, 9), tower(tip + 3, G2 - 9, 92, 13, 5, 5),
    anvil(tip + 8, top, tip - 26, tip + 72, 8, 13),
    ...coldWedge(cold, G2),
    rainfall(tip - 14, tip + 6, G2 - 9, G2 - 1, { slant: -2, step: 4, opacity: 1 }),
    svg('path', { d: `M${tip},${G2}L${back},${G2 - 60}`, stroke: COL.blue, 'stroke-width': 2.6 }),
    flow([[W - 4, G2 - 12], [tip + 34, G2 - 12], [tip + 14, G2 - 22], [tip + 8, G2 - 62]], COL.parcel, 5.4),
    gust(110, G2 - 16, 196, G2 - 16, COL.blue, 6),
    LOOK.ink(12, G2 - 12, 'cold air pushing'),
    LOOK.ink(tip - 32, top + 26, 'cumulonimbus', { anchor: 'end' }), line(tip - 29, top + 22, tip - 8, top + 22, INK.ink, 1.2),
    LOOK.ink(W - 8, G2 - 24, 'warm air', { anchor: 'end', color: LOOK.deep(COL.parcel) }),
    earth(W, G2, H),
    svg('path', { d: `M${tip - 14},${G2 + 7}h${50 * KM_X}`, stroke: '#9cc0f2', 'stroke-width': 5 }),
    LOOK.cream(W - 12, G2 + 27, 'showers, 50 km wide: a short, hard squall', { anchor: 'end' }),
    svg('path', { d: `M12,${G2 + 37}v5h${200 * KM_X}v-5`, fill: 'none', stroke: INK.pale, 'stroke-width': 1.3 }),
    LOOK.pale(18 + 200 * KM_X, G2 + 43, '200 km, in both. Heights stretched 28 times.'),
  );
  return { node: d.node };
};

/** Steady rain under a ramp, from the ramp to the ground. */
function rainfallUnder(x0: number, x1: number, ramp: (x: number) => number, ground: number): SVGElement {
  const g = svg('g', { opacity: 0.75 });
  for (let x = x0 + 4, i = 0; x < x1; x += 7, i++) {
    const y = ramp(x);
    if (ground - y > 4) g.append(line(x, y, x - 3, ground - 1, COL.blue, 1.4, { 'stroke-dasharray': '7 5', 'stroke-dashoffset': (i * 5) % 12, 'stroke-linecap': 'round' }));
  }
  return g;
}

export const occlusionDiagram: FigureFactory = () => {
  const [W, H, MAPH, FLOOR] = [400, 268, 146, 226];
  const d = LOOK.still(W, H);
  const ROW = 116; // where the slice below is cut
  const deep = LOOK.deep(COL.parcel);
  const stage = (i: number, says: readonly string[]) => {
    const [x0, w] = [6 + i * 131, 126];
    const at = (x: number, y: number): Pt => [x0 + x, y];
    const L = at(30, 58);
    const open = [1, 0.42, 0][i];
    const warmEnd = at(64 + 44 * (0.45 + 0.55 * open), 140);
    const coldEnd = at(22 + 40 * (1 - open), 142);
    const join: Pt = [L[0] + 8, L[1] + 6];
    const warm = i < 2 ? bend(join, at(88, 58), warmEnd, 30) : bend(at(66, 90), at(80, 104), at(98, 141), 20);
    const cold = i < 2 ? bend(join, at(34 + 14 * (1 - open), 104), coldEnd, 30) : bend(at(66, 90), at(62, 116), at(48, 142), 20);
    // Where the slice crosses each front.
    const cut = (pts: readonly Pt[]) => pts.reduce((a, b) => (Math.abs(b[1] - ROW) < Math.abs(a[1] - ROW) ? b : a))[0];
    const [cx, wx] = [cut(cold), cut(warm)];
    const id = `occ${i}`;
    // The slice: cold behind, warm between, cold ahead; at the end the warm air is off the ground.
    const lift = i === 2 ? 26 : 0;
    const mid = x0 + 66;
    const [c0, c1] = i < 2 ? [cx, wx] : [mid, mid];
    const right = x0 + w;
    return svg('g', {},
      svg('clipPath', { id }, svg('rect', { x: x0, y: 32, width: w, height: FLOOR - 32 })),
      svg('g', { 'clip-path': `url(#${id})` },
        svg('rect', { x: x0, y: 32, width: w, height: MAPH - 32, fill: '#cddcf0' }),
        svg('path', { d: pathOf([...warm, ...[...cold].reverse()], true), fill: '#f7cdb4' }),
        ...(i === 2 ? [frontLine(bend(join, at(58, 58), at(66, 90), 20), 'occluded', -1, { gap: 15, size: 5.4 })] : []),
        frontLine(warm, 'warm', -1, { gap: 20, size: 5.6 }), frontLine(cold, 'cold', -1, { gap: 20, size: 5.6 }),
        line(x0, ROW, right, ROW, INK.ink, 1.2, { 'stroke-dasharray': '4 4', opacity: i === 2 ? 0 : 0.75 }),
        ...(i === 2 ? [line(x0, 78, right, 78, INK.ink, 1.2, { 'stroke-dasharray': '4 4', opacity: 0.75 })] : []),
        LOOK.ink(L[0] - 4, L[1] + 5, 'L', { as: 'title', anchor: 'middle', color: LOOK.deep(COL.red) }),
        svg('rect', { x: x0, y: MAPH + 6, width: w, height: FLOOR - MAPH - 6, fill: '#f9d9c6' }),
        svg('path', { d: `M${x0},${MAPH + 12}C${x0 + 20},${MAPH + 16} ${c0 - 12},${FLOOR - 24 - lift} ${c0},${FLOOR - lift}V${FLOOR}H${x0}Z`, fill: '#8fb0da' }),
        svg('path', { d: `M${right},${FLOOR - 34 - (i === 2 ? 16 : 0)}L${c1},${FLOOR - lift}V${FLOOR}H${right}Z`, fill: '#a9c5e6' }),
        ...(i === 2 ? [line(mid, FLOOR - lift, mid, FLOOR, OCCLUDED, 2.6), gust(mid + 4, FLOOR - 34, mid + 4, MAPH + 12, COL.parcel, 5.4)] : [line(c0, FLOOR - 1, c0, FLOOR - 6, COL.blue, 2), gust(c0 - 38, FLOOR - 9, c0 - 6, FLOOR - 9, COL.blue, 5)])),
      svg('rect', { x: x0, y: FLOOR, width: w, height: 6, fill: COL.ground }),
      badge(x0 + 12, 44, `${i + 1}`),
      ...says.map((s, k) => LOOK.ink(x0 + w / 2, FLOOR + 21 + k * 14, s, { anchor: 'middle', ...(k ? { as: 'note' as const } : {}) })));
  };
  d.svg.append(
    bands(W, H, ['#ffffff'], 0.25),
    LOOK.ink(12, 21, 'The cold front catches up'),
    LOOK.soft(388, 21, 'maps, then slices along the dashes', { anchor: 'end' }),
    stage(0, ['a young storm', 'a wide warm sector']), stage(1, ['the gap narrows', 'cold air is faster']), stage(2, ['occluded front', 'warm air lifted']),
    LOOK.ink(72 + 6, FLOOR - 40, 'warm', { anchor: 'middle', color: deep }),
  );
  return { node: d.node };
};
