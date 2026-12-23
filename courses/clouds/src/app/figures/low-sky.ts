// Stills for the low sky: stratus against stratocumulus, the lid that sinking
// air makes, a million droplets in a raindrop, and a thin cloud against a
// deep one. Each says in one look what the text beside it argues.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { smooth } from '../../../../../models/diagram-art/src/lines';
import { realClouds } from '../clouds/real';
import { GREY } from '../clouds/tones';
import { polyline } from './draw';
import { COL, type FigureFactory } from './kit';
import { along, eased, sheetCloud } from './layer-art';
import { INK, LOOK, bands, blend, heap, type Pt } from './look';
import { bend, earth, flow, gust, rainfall } from './storm-art';

const [orange, violet, blue] = [LOOK.deep(COL.parcel), LOOK.deep(COL.env), LOOK.deep(COL.blue)];
let made = 0;

// ---- Stratus and stratocumulus -------------------------------------------------------------
// The purpose: one gray layer is still and even, the other is stirred into
// cells, and the difference shows from below.

export const layerKindsDiagram: FigureFactory = () => {
  const [W, H, GROUND, TOP, BASE] = [400, 330, 158, 70, 108];
  const d = LOOK.still(W, H);
  const [pw, ph, py] = [180, 84, 192];
  const id = `below${++made}`;
  // From below, with the Sun high above the layer: an even gray, and lumps
  // dark where they are thickest and bright at their thin rims.
  const stratus = realClouds({ width: pw, height: ph, sun: [pw / 2, -100, 300], tones: GREY }, [{ kind: 'sheet', x0: -60, x1: pw + 60, top: -40, bottom: ph + 40, density: 3, detail: 12 }]);
  const lumps = realClouds({ width: pw, height: ph, sun: [pw / 2, ph / 2, 400], tones: GREY }, [{ kind: 'cells', x0: -20, x1: pw + 20, top: -16, bottom: ph + 16, size: 30, r: 16, flat: 0.68, density: 0.8, seed: 7 }]);
  const view = (x: number, sky: string, clouds: SVGElement) => svg('g', { transform: `translate(${x} ${py})` }, svg('g', { 'clip-path': `url(#${id})` }, svg('rect', { x: 0, y: 0, width: pw, height: ph, fill: sky }), clouds), svg('rect', { x: 0, y: 0, width: pw, height: ph, rx: 5, fill: 'none', stroke: INK.ink, 'stroke-width': 1.2 }));
  const cell = (cx: number) => sheetCloud([[cx - 21, 88], [cx - 18, TOP + 4], [cx - 8, TOP], [cx + 8, TOP], [cx + 18, TOP + 4], [cx + 21, 88]], [[cx - 21, 88], [cx - 13, BASE - 3], [cx, BASE], [cx + 13, BASE - 3], [cx + 21, 88]], 0.7);
  d.svg.append(
    svg('clipPath', { id }, svg('rect', { x: 0, y: 0, width: pw, height: ph, rx: 5 })),
    bands(W, GROUND), earth(W, GROUND, GROUND + 8), svg('rect', { x: 0, y: GROUND + 8, width: W, height: H, fill: '#efe3ea' }),
    LOOK.ink(12, 26, 'Stratus', { as: 'title' }), LOOK.ink(12, 44, 'one still, even layer'),
    LOOK.ink(208, 26, 'Stratocumulus', { as: 'title' }), LOOK.ink(208, 44, 'stirred into cells'),
    sheetCloud(along(12, 190, () => TOP + 2, 20), along(12, 190, () => BASE - 2, 20), 0.6),
    ...[36, 76, 116, 156].map((x) => gust(x, GROUND - 28, x, GROUND - 6, blue, 4)),
    LOOK.ink(100, GROUND - 34, 'chilled from below', { anchor: 'middle', color: blue }),
    line(208, TOP - 4, 392, TOP - 4, LOOK.deep(COL.warm), 1.8, { 'stroke-dasharray': '6 4' }), LOOK.ink(392, TOP - 10, 'lid', { anchor: 'end', color: LOOK.deep(COL.warm) }),
    ...[232, 278, 324, 370].map(cell),
    ...[232, 278, 324, 370].map((x) => gust(x, 122, x, 80, orange, 4.5)),
    ...[255, 301, 347].map((x) => gust(x, 80, x, 122, violet, 4.5)),
    LOOK.ink(300, GROUND - 19, 'up in the middle,', { anchor: 'middle', color: orange }), LOOK.ink(300, GROUND - 5, 'down at the edges', { anchor: 'middle', color: violet }),
    LOOK.soft(12, py - 7, 'from below'), LOOK.soft(208, py - 7, 'from below'),
    view(12, '#b3bccb', stratus.node), view(208, '#7fb3d5', lumps.node),
    LOOK.ink(12, py + ph + 19, 'an even gray, no pattern;'), LOOK.ink(12, py + ph + 35, 'drizzle at most'),
    LOOK.ink(208, py + ph + 19, 'dark centers, bright rims,'), LOOK.ink(208, py + ph + 35, 'and gaps of blue'),
  );
  return { node: d.node };
};

// ---- Sinking air makes the lid --------------------------------------------------------------
// The purpose: air sinking under a high warms and comes to rest on the air
// stirred from the ground, and the temperature line shows the join.

export const subsidenceDiagram: FigureFactory = () => {
  const [W, H, GROUND, LID, SPLIT] = [400, 292, 250, 140, 264];
  const d = LOOK.still(W, H);
  const X = (c: number) => 286 + (c - 6) * 4;
  const Y = (km: number) => GROUND - km * 58;
  const lid = LOOK.deep(COL.warm);
  const warm = blend([0, 0, 0, 1], [[0, COL.warm, 0], [1, COL.warm, 0.5]]);
  const roll = (cx: number, cy: number, r: number) => flow(Array.from({ length: 22 }, (_, i): Pt => { const a = 2.6 + (i / 21) * 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.74]; }), orange, 4.5);
  d.svg.append(
    warm.node, bands(SPLIT, GROUND), svg('rect', { x: 0, y: LID, width: SPLIT, height: GROUND - LID, fill: '#b9cdea', opacity: 0.6 }),
    svg('rect', { x: 0, y: LID - 34, width: SPLIT, height: 34, fill: warm.fill }), earth(W, GROUND, H),
    LOOK.ink(12, 26, 'Under a high, air sinks', { as: 'title' }),
    ...[24, 180, 224].map((x) => gust(x, 40, x, LID - 28, violet, 6)),
    LOOK.ink(44, 62, 'squeezed as', { color: violet }), LOOK.ink(44, 78, 'it sinks, so', { color: violet }), LOOK.ink(44, 94, 'it warms', { color: violet }),
    line(0, LID, SPLIT, LID, lid, 1.8, { 'stroke-dasharray': '6 4' }), LOOK.ink(12, LID - 7, 'the lid: warm air on cool air', { color: lid, edge: '#ffffff' }),
    roll(52, 188, 26), roll(134, 194, 32), roll(214, 184, 24),
    LOOK.ink(132, GROUND - 8, 'stirred by wind and warm ground', { anchor: 'middle', color: orange, edge: '#ffffff' }),
    // How the temperature goes with height, at the same scale as the scene.
    svg('rect', { x: SPLIT, y: 0, width: W - SPLIT, height: GROUND, fill: '#ffffff', opacity: 0.45 }), line(SPLIT, LID, W, LID, lid, 1.2, { 'stroke-dasharray': '6 4', opacity: 0.7 }),
    LOOK.ink(272, 26, 'height'), line(X(4), 34, X(4), GROUND, INK.ink, 1.4), line(X(4), GROUND, 394, GROUND, INK.ink, 1.4),
    LOOK.cream(392, GROUND + 24, 'temperature →', { anchor: 'end' }),
    polyline([[X(24), Y(0)], [X(13), Y(1.9)], [X(19), Y(2.2)], [X(9), Y(3.6)]], COL.env, 2.6),
    LOOK.ink(X(19) + 7, Y(2.2) - 4, 'warmer', { color: lid }), LOOK.ink(X(19) + 7, Y(2.2) + 11, 'on top', { color: lid }),
    LOOK.ink(284, 206, 'cooler', { color: violet }), LOOK.ink(284, 221, 'going up', { color: violet }),
  );
  return { node: d.node };
};

// ---- A million droplets in one raindrop -------------------------------------------------------
// The purpose: a hundred times as wide is a million times as much water,
// because width counts three times over.

export const millionDiagram: FigureFactory = () => {
  const [W, H, CX, CY, R] = [400, 250, 106, 122, 74];
  const d = LOOK.still(W, H);
  const water = blend([0.7, 0.1, 0.3, 0.95], [[0, '#f2f8ff'], [0.45, '#bcd6f6'], [1, '#6f9fdf']]);
  const [S, OX, OY, K] = [88, 246, 86, 0.42];
  const face = (pts: Pt[], fill: string) => svg('path', { d: `M${pts.map((p) => p.join(',')).join('L')}Z`, fill, stroke: INK.ink, 'stroke-width': 1.3, 'stroke-linejoin': 'round' });
  const grid: SVGElement[] = [];
  for (let i = 1; i < 10; i++) {
    const t = (i / 10) * S;
    for (const p of [[OX + t, OY, OX + t, OY + S], [OX, OY + t, OX + S, OY + t], [OX + t, OY, OX + t + S * K, OY - S * K], [OX + t * K, OY - t * K, OX + S + t * K, OY - t * K], [OX + S + t * K, OY - t * K, OX + S + t * K, OY + S - t * K], [OX + S, OY + t, OX + S + S * K, OY + t - S * K]] as const) grid.push(line(...p, INK.ink, 0.5, { opacity: 0.45 }));
  }
  d.svg.append(
    water.node,
    LOOK.ink(CX, 28, 'One raindrop, 1 mm', { as: 'title', anchor: 'middle' }),
    svg('circle', { cx: CX, cy: CY, r: R, fill: water.fill, stroke: blue, 'stroke-width': 2 }),
    // A hundred across, at one scale: each is a hundredth of the raindrop's width.
    ...Array.from({ length: 100 }, (_, i) => svg('circle', { cx: (CX - R + ((i + 0.5) * R * 2) / 100).toFixed(2), cy: CY, r: 0.7, fill: INK.ink })),
    LOOK.ink(CX, CY - 12, '100 cloud droplets', { anchor: 'middle' }), LOOK.ink(CX, CY + 22, 'fit side by side', { anchor: 'middle' }),
    svg('circle', { cx: 26, cy: 226, r: 0.75, fill: INK.ink }), svg('circle', { cx: 26, cy: 226, r: 7, fill: 'none', stroke: INK.soft, 'stroke-width': 1 }),
    LOOK.ink(40, 223, 'one cloud droplet, 0.01 mm,'), LOOK.soft(40, 239, 'at the same scale'),
    LOOK.ink(314, 28, 'Wide, tall and deep', { as: 'title', anchor: 'middle' }),
    face([[OX, OY], [OX + S, OY], [OX + S, OY + S], [OX, OY + S]], '#cfe0f7'),
    face([[OX, OY], [OX + S * K, OY - S * K], [OX + S + S * K, OY - S * K], [OX + S, OY]], '#f4f9ff'),
    face([[OX + S, OY], [OX + S + S * K, OY - S * K], [OX + S + S * K, OY + S - S * K], [OX + S, OY + S]], '#8fb4e6'),
    ...grid,
    LOOK.ink(306, OY + S + 24, '100 × 100 × 100', { anchor: 'middle' }), LOOK.ink(306, OY + S + 48, '1,000,000 droplets', { as: 'title', anchor: 'middle', color: blue }),
  );
  return { node: d.node };
};

// ---- Shallow and deep clouds ------------------------------------------------------------------
// The purpose: a drop needs time inside cloud to grow. A thin cloud lets it go
// small, and it dries out; a deep one with an updraft keeps it until it is rain.

export const depthDiagram: FigureFactory = () => {
  const [W, H, GROUND, BASE] = [400, 320, 288, 196];
  const d = LOOK.still(W, H);
  const drop = (x: number, y: number, r: number, k = 1) => svg('circle', { cx: x, cy: y, r, fill: COL.rain, stroke: '#ffffff', 'stroke-width': 1.2, opacity: k });
  const path = eased([...bend([276, 180], [262, 120], [282, 80]), ...bend([282, 80], [300, 48], [314, 88]), ...bend([314, 88], [324, 130], [304, 176]), [302, 200], [302, 240], [302, 272]], 3);
  d.svg.append(
    bands(W, GROUND), earth(W, GROUND, H), line(200, 14, 200, GROUND - 8, INK.soft, 1.2, { 'stroke-dasharray': '3 5' }),
    LOOK.ink(12, 26, 'Shallow', { as: 'title' }), LOOK.ink(12, 44, 'no time to grow'),
    LOOK.ink(212, 26, 'Deep', { as: 'title' }), LOOK.ink(212, 44, 'time to'), LOOK.ink(212, 59, 'grow'),
    sheetCloud(along(10, 188, (x) => 158 + Math.sin(x / 11) * 2, 7), along(10, 188, () => BASE, 20), 0.6),
    ...([[166, 2], [180, 2.6], [193, 3.2], [212, 2.9, 0.9], [230, 2.3, 0.75], [246, 1.6, 0.55], [258, 1, 0.4]] as const).map(([y, r, k]) => drop(66, y, r, k)),
    LOOK.ink(80, 222, 'falls out small', { color: blue }), LOOK.ink(80, 238, 'and evaporates', { color: blue }),
    LOOK.cream(100, GROUND + 20, 'gray, maybe drizzle', { anchor: 'middle' }),
    ...Array.from({ length: 2 }, (_, i) => rainfall(238 + i * 90, 276 + i * 90, BASE + 2, GROUND - 2, { slant: -3, step: 9, color: blue, opacity: 0.5 })),
    heap(306, BASE, 170, 82, 4),
    gust(246, 188, 246, 104, orange, 6), gust(362, 188, 362, 104, orange, 6), LOOK.ink(334, 189, 'updraft', { anchor: 'middle', color: orange, edge: '#ffffff' }),
    svg('path', { d: smooth(path), fill: 'none', stroke: '#ffffff', 'stroke-width': 3.6, opacity: 0.8 }), svg('path', { d: smooth(path), fill: 'none', stroke: blue, 'stroke-width': 1.6, 'stroke-dasharray': '4 4' }),
    drop(276, 160, 2.2), drop(272, 110, 3), drop(297, 66, 4), drop(319, 112, 5.4), drop(309, 160, 6.6), drop(302, 262, 7.6),
    LOOK.ink(314, 236, 'falls out big', { color: blue, edge: '#ffffff' }),
    LOOK.cream(300, GROUND + 20, 'rain', { anchor: 'middle' }),
  );
  return { node: d.node };
};
