// Branch P (the Pacific Northwest): stills.
//
// sourcesStill (201): where the stones on a Puget Sound beach come from,
// drawn as a schematic, not a map: five source areas round a beach, each
// with its typical rocks as pebbles in the colors they have on the beach, and
// arrows for the carrier (ice from the north, rivers from the mountains).

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { line } from 'didactics/draw';
import { DUSK, cream, ink, mix, soft, still, tag } from './art';
import { pebble } from './textures';

const W = 400;

const ROCK = {
  granite: '#e2b7a2', granodiorite: '#cfcac0', gneiss: '#8d8791', schist: '#8a9a82', andesite: '#6f7f8c',
  dacite: '#dccdb4', greenstone: '#4f7a4c', chert: '#a34d38', basalt: '#393a3e', greywacke: '#77705f',
} as const;
type Rock = keyof typeof ROCK;

/** A heavy arrow, its head at the second point. */
const carry = (x1: number, y1: number, x2: number, y2: number, fill: string, w: number): SVGElement => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  return svg('path', { d: `M0,${-w * 0.35} L${len - w * 1.3},${-w / 2} v${-w * 0.5} L${len},0 L${len - w * 1.3},${w} v${-w * 0.5} L0,${w * 0.35} Z`, transform: `translate(${x1} ${y1}) rotate(${(a * 180) / Math.PI})`, fill });
};

export function sourcesStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 332);
  const [ice, river] = ['#9cc4d6', '#2f7796'];
  const peaks = (x: number, y: number, n: number, fill: string, snow = true) => {
    for (let i = 0; i < n; i++) {
      const [px, h] = [x + i * 22, [24, 32, 27, 35][i % 4]];
      s.append(svg('path', { d: `M${px - 16},${y} L${px},${y - h} L${px + 16},${y} Z`, fill }), svg('path', { d: `M${px},${y - h} L${px + 16},${y} L${px + 2},${y} Z`, fill: '#2b2420', opacity: 0.18 }));
      if (snow) s.append(svg('path', { d: `M${px - 5},${y - h + 8} L${px},${y - h} L${px + 5},${y - h + 8} l-3,-1 l-2,3 l-2,-3 Z`, fill: '#ffffff' }));
    }
  };
  const list = (x: number, y: number, rocks: Rock[]) => rocks.forEach((r, i) => s.append(pebble(x + 6, y + i * 17 - 4, 6.5, 5, 0, ROCK[r]), soft(x + 18, y + i * 17, r)));
  s.append(ink(12, 24, 'Where a beach’s stones come from', { as: 'title' }));
  peaks(152, 72, 5, '#9aa3ab');
  s.append(ink(200, 88, 'Coast Mountains, British Columbia', { anchor: 'middle' }));
  (['granite', 'granodiorite', 'gneiss'] as Rock[]).forEach((r, i) => s.append(pebble([92, 164, 264][i], 101, 6.5, 5, 0, ROCK[r]), soft([104, 176, 276][i], 105, r)));
  peaks(30, 144, 2, '#8aa07d', false); s.append(ink(12, 160, 'San Juan Islands')); list(12, 178, ['greenstone', 'chert']);
  peaks(304, 144, 4, '#93a08f'); s.append(ink(276, 160, 'North Cascades')); list(276, 178, ['granodiorite', 'schist', 'gneiss']);
  peaks(30, 248, 3, '#7f9a8c'); s.append(ink(12, 264, 'Olympics')); list(12, 282, ['basalt', 'greywacke']);
  s.append(svg('path', { d: 'M296,248 L318,216 L326,216 L350,248 Z', fill: '#8d8791' }), svg('path', { d: 'M312,225 L318,216 L326,216 L333,226 l-5,-2 l-4,4 l-5,-5 Z', fill: '#ffffff' }), ink(276, 264, 'Cascade volcanoes')); list(276, 282, ['andesite', 'dacite']);
  // The beach, under its bluff of glacial till.
  s.append(svg('path', { d: 'M136,186 Q140,166 200,166 Q262,166 264,186 L268,226 Q200,250 132,226 Z', fill: '#a98f68' }), svg('path', { d: 'M130,204 Q200,192 270,204 L272,232 Q200,254 128,232 Z', fill: '#e4d3a8' }), svg('path', { d: 'M128,232 Q200,254 272,232 L270,246 Q200,266 130,246 Z', fill: '#7fb0c4' }));
  const rng = makeRng(201);
  const kinds = Object.values(ROCK);
  for (let i = 0; i < 24; i++) s.append(pebble(143 + (i % 8) * 16.5 + rng() * 5, 210 + Math.floor(i / 8) * 11 + rng() * 4 + Math.sin(((i % 8) / 7) * Math.PI) * 5, 6.5 + rng() * 1.6, 4.6 + rng(), rng() * 40 - 20, kinds[i % kinds.length]));
  s.append(ink(200, 184, 'bluff of glacial till', { as: 'note', anchor: 'middle', color: '#fff6e2' }), ink(200, 279, 'a Puget Sound beach', { anchor: 'middle' }));
  s.append(carry(200, 114, 200, 160, ice, 20), carry(108, 172, 140, 188, ice, 13), carry(274, 138, 250, 166, river, 10), carry(94, 262, 130, 240, river, 11), carry(296, 240, 270, 228, river, 9));
  s.append(carry(100, 322, 128, 322, ice, 11), soft(134, 326, 'the ice sheet'), carry(222, 322, 250, 322, river, 9), soft(256, 326, 'rivers'));
  return { node };
}

// volcanoStill (202): a Cascade volcano and what it leaves, left to right:
// pale pumice and ash downwind, the cone of andesite flows and ash layers
// with a dacite dome at the summit, a valley floored with tuff from a hot
// flow, and far downstream a lahar deposit of mixed volcanic boulders in mud.
export function volcanoStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 288);
  const rng = makeRng(202);
  const ground = 214;
  s.append(ink(12, 24, 'What a Cascade volcano leaves', { as: 'title' }));
  // Ash drifting downwind, and pumice falling from it, coarse near the vent and fine farther off.
  s.append(svg('path', { d: 'M196,74 Q206,40 262,42 Q330,30 400,40 L400,84 Q330,76 276,78 Q232,76 208,84 Z', fill: '#c3b5a4', opacity: 0.8 }), svg('path', { d: 'M206,66 Q240,48 300,54 Q350,48 400,54 L400,66 Q330,60 280,68 Q236,66 210,76 Z', fill: '#a69584', opacity: 0.6 }));
  for (let i = 0; i < 95; i++) { const x = 262 + rng() * 138; s.append(svg('circle', { cx: x, cy: 126 + rng() * 82, r: 0.8 + rng() * 2.6 * (1 - (x - 262) / 170), fill: rng() < 0.5 ? '#a08d79' : '#c9b9a5' })); }
  s.append(svg('rect', { x: 0, y: ground, width: W, height: 74, fill: '#cdb68b' }));
  // The cone, layer on layer.
  const layers = ['#6d7a86', '#cdbba3', '#5f6b76', '#c2ae95', '#6d7a86', '#cdbba3', '#55606a'];
  layers.forEach((fill, k) => s.append(svg('path', { d: `M${86 + k * 13},${ground} Q${168 + k * 3},${168 + k * 5} ${188 + k},${82 + k * 17} L${212 - k},${82 + k * 17} Q${232 - k * 3},${168 + k * 5} ${314 - k * 13},${ground} Z`, fill, stroke: '#3a332c', 'stroke-width': 0.8 })));
  s.append(svg('path', { d: `M197,${ground} L198,82 L202,82 L203,${ground} Z`, fill: '#d98a4e' }), svg('path', { d: 'M180,87 Q180,64 200,63 Q220,64 220,87 Q200,93 180,87 Z', fill: '#e3d2ba', stroke: '#3a332c' }), svg('path', { d: 'M187,82 q3,-11 12,-13 M202,85 q2,-9 9,-12', fill: 'none', stroke: '#a68f74', 'stroke-width': 1.4 }));
  // Tuff on the valley floor to the right; a lahar's mixed boulders in mud far down the valley to the left.
  s.append(svg('path', { d: `M298,${ground - 6} L400,${ground - 8} L400,${ground + 12} L288,${ground + 12} Z`, fill: '#f0e4cc', stroke: '#3a332c', 'stroke-width': 0.8 }), svg('path', { d: `M0,${ground - 6} L86,${ground - 2} L98,${ground + 24} L0,${ground + 24} Z`, fill: '#8a7357', stroke: '#3a332c', 'stroke-width': 0.8 }));
  for (let i = 0; i < 21; i++) s.append(pebble(6 + (i % 7) * 12.5 + rng() * 5, ground + 2 + Math.floor(i / 7) * 8, 2 + rng() * 4.6, 2 + rng() * 3, rng() * 90, ['#6d7a86', '#cdbba3', '#4a4743'][i % 3]));
  s.append(...tag([184, 74], [150, 58], 'dacite dome', ['sticky lava, piled up'], { anchor: 'end' }), ...tag([155, 161], [116, 120], 'andesite flows', ['ash in between'], { anchor: 'end' }), ...tag(null, [394, 104], 'pumice and ash', ['carried downwind'], { anchor: 'end' }),
    ...tag(null, [8, 256], 'lahar deposit', ['volcanic boulders in mud,']), soft(8, 285, 'far down the valley'), ...tag(null, [392, 246], 'tuff', ['hot ash that settled', 'and set hard'], { anchor: 'end' }));
  return { node };
}

// flowStill (203): a road-cut through one Columbia River basalt flow over
// lake beds with buried logs. From the bottom: lake sediment and ash with a
// petrified log; pillows and glassy rubble where the lava met water; the
// colonnade of thick regular columns; the entablature of thin, wavy columns;
// a bubbly, reddened flow top. Proportions are typical, not of one flow.
export function flowStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 336, DUSK);
  const rng = makeRng(203);
  const [x0, w] = [12, 208];
  s.append(cream(12, 24, 'A road cut through one basalt flow', { as: 'title' }), svg('clipPath', { id: 'cut-face' }, svg('rect', { x: x0, y: 38, width: w, height: 286, rx: 6 })));
  const g = svg('g', { 'clip-path': 'url(#cut-face)' });
  s.append(g);
  g.append(svg('rect', { x: x0, y: 38, width: w, height: 30, fill: '#9b5138' }));
  for (let i = 0; i < 80; i++) { const y = 41 + rng() * 25; g.append(svg('ellipse', { cx: x0 + rng() * w, cy: y, rx: 1.4 + rng() * 2.6, ry: 1 + rng() * 1.8, fill: '#4d2217' })); }
  // Entablature: thin wavy columns, each a lit side and a dark one.
  for (let k = -1; k < 30; k++) {
    const x = x0 + k * 7.3;
    const b = Math.sin(k * 0.55) * 8;
    g.append(svg('path', { d: `M${x},68 q${b},42 ${b * 0.4},86 h7.3 q${b * 0.6},-44 ${-b * 0.4},-86 Z`, fill: ['#515a66', '#444c57', '#5d6773'][(k + 3) % 3] }), svg('path', { d: `M${x},68 q${b},42 ${b * 0.4},86`, fill: 'none', stroke: '#1f242c', 'stroke-width': 1.3 }));
  }
  // Colonnade: thick regular columns, cracked across as they cooled.
  g.append(svg('rect', { x: x0, y: 154, width: w, height: 76, fill: '#1d2129' }));
  for (let k = 0; k < 8; k++) {
    const x = x0 + k * 26 + 1;
    g.append(svg('path', { d: `M${x},155 h24 v75 h-24 Z`, fill: '#5a636e' }), svg('path', { d: `M${x},155 h8 v75 h-8 Z`, fill: '#77828d' }), svg('path', { d: `M${x + 17},155 h7 v75 h-7 Z`, fill: '#3f4751' }));
    for (const c of [176, 201]) g.append(line(x, c + (k % 3) * 5, x + 24, c + 2 + (k % 3) * 5, '#262c35', 1.5));
  }
  // Pillows in glassy rubble.
  g.append(svg('rect', { x: x0, y: 230, width: w, height: 32, fill: '#8a7134' }));
  for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) g.append(svg('ellipse', { cx: x0 + 6 + k * 25 + r * 12, cy: 239 + r * 14, rx: 12.5, ry: 8, fill: '#1d2129' }), svg('ellipse', { cx: x0 + 6 + k * 25 + r * 12, cy: 238 + r * 14, rx: 10.5, ry: 6, fill: '#56606b' }));
  // Lake beds with a log turned to stone.
  g.append(svg('rect', { x: x0, y: 262, width: w, height: 62, fill: '#d6bd8b' }));
  for (let k = 0; k < 6; k++) g.append(svg('path', { d: `M${x0},${270 + k * 10} q52,${k % 2 ? 3 : -3} 104,0 t104,0`, fill: 'none', stroke: k % 2 ? '#b39561' : '#efdfb8', 'stroke-width': 2 }));
  g.append(svg('path', { d: 'M54,284 L158,280 Q168,292 158,304 L54,302 Q46,293 54,284 Z', fill: '#9a5b33' }), svg('path', { d: 'M56,289 L156,286 M54,296 L156,295', stroke: '#6b3a1e', 'stroke-width': 1.6 }), svg('ellipse', { cx: 158, cy: 292, rx: 8, ry: 12, fill: '#e2b079' }), svg('ellipse', { cx: 158, cy: 292, rx: 5, ry: 8, fill: 'none', stroke: '#9a5b33', 'stroke-width': 1.4 }), svg('ellipse', { cx: 158, cy: 292, rx: 2, ry: 3.4, fill: '#9a5b33' }));
  const t = (y: number, at: [number, number], a: string, b: string) => s.append(...tag(at, [240, y], a, [b], { dusk: true }));
  t(54, [212, 52], 'flow top', 'bubbly, often red');
  t(108, [212, 110], 'entablature', 'thin, wavy columns');
  t(188, [212, 190], 'colonnade', 'thick, regular columns');
  t(244, [212, 246], 'pillows', 'lava that met water');
  t(294, [168, 292], 'lake beds and ash', 'with a buried log');
  return { node };
}

// duniteStill (204): a dunite cobble from the Nooksack River, broken open:
// a thick rusty-orange weathering rind round fresh, glassy green olivine
// with scattered black grains of chromite. Beside it, the same rock turned
// to serpentinite: dark green, waxy, with slick surfaces.
export function duniteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 246);
  const rng = makeRng(204);
  s.append(ink(12, 24, 'Olivine rock, outside and in', { as: 'title' }));
  const blob = (cx: number, cy: number, rx: number, ry: number, j: number) => Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const r = 1 + Math.sin(a * 3 + j) * 0.05 + Math.cos(a * 5 + j) * 0.025;
    return `${(cx + Math.cos(a) * rx * r).toFixed(1)},${(cy + Math.sin(a) * ry * r).toFixed(1)}`;
  }).join(' ');
  for (const [x, r] of [[104, 84], [304, 72]]) s.append(svg('ellipse', { cx: x, cy: 172, rx: r, ry: 8, fill: '#3a2a1c', opacity: 0.25 }));
  s.append(svg('polygon', { points: blob(104, 108, 90, 66, 1), fill: '#8f431b' }), svg('polygon', { points: blob(103, 105, 88, 63, 1), fill: '#c9702f' }), svg('polygon', { points: blob(104, 106, 72, 50, 1.2), fill: '#e09a4c' }), svg('polygon', { points: blob(104, 106, 68, 47, 1.2), fill: '#7d9a34' }));
  for (let i = 0; i < 230; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    const [x, y, q] = [104 + Math.cos(a) * r * 62, 106 + Math.sin(a) * r * 41, 2 + rng() * 3.4];
    s.append(svg('path', { d: `M${x - q},${y} l${q * 0.8},${-q} l${q * 1.2},${q * 0.6} l${-q * 0.4},${q} Z`, fill: ['#a9c64f', '#6d8a28', '#c5db76', '#8dab3d'][i % 4] }));
  }
  for (let i = 0; i < 15; i++) { const [a, r] = [rng() * Math.PI * 2, Math.sqrt(rng())]; s.append(svg('rect', { x: 104 + Math.cos(a) * r * 58, y: 106 + Math.sin(a) * r * 38, width: 3.4, height: 3.4, fill: '#15140f' })); }
  s.append(svg('polygon', { points: blob(304, 110, 76, 58, 4), fill: '#1c3323' }), svg('polygon', { points: blob(303, 107, 74, 55, 4), fill: '#315a3e' }), svg('clipPath', { id: 'serp' }, svg('polygon', { points: blob(303, 107, 74, 55, 4) })));
  const g = svg('g', { 'clip-path': 'url(#serp)' });
  for (let i = 0; i < 9; i++) g.append(svg('path', { d: `M${222 + i * 20},52 q${24 - i},40 ${-6 + i * 2},64 t10,60`, fill: 'none', stroke: ['#4d8060', '#8dbb93', '#24452f'][i % 3], 'stroke-width': [7, 2, 5][i % 3], opacity: 0.8 }));
  g.append(svg('path', { d: 'M248,84 Q286,58 336,66', fill: 'none', stroke: '#e3f5e2', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.5 }), svg('path', { d: 'M262,96 Q286,82 312,82', fill: 'none', stroke: '#e3f5e2', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.4 }));
  s.append(g, svg('path', { d: 'M202,106 h15 m-6,-5 l7,5 l-7,5', fill: 'none', stroke: '#2f7796', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), ink(208, 60, 'hot water', { anchor: 'middle', color: '#2f7796' }));
  s.append(...tag(null, [104, 200], 'dunite, broken open', ['rusty rind, green olivine,', 'black specks of chromite'], { anchor: 'middle' }), ...tag(null, [304, 200], 'serpentinite', ['the same rock after water:', 'dark green, waxy, slick'], { anchor: 'middle' }));
  return { node };
}

// furnaceStill (207): a copper smelting furnace in section. Ore concentrate
// and silica sand go in at the top; the melt separates by density into heavy
// copper-iron sulfide (matte) below and lighter iron-silicate slag above.
// The slag is tapped off and poured away; the matte goes on to make copper.
export function furnaceStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 300, DUSK);
  const [x0, w] = [128, 144];
  s.append(cream(12, 24, 'Inside a copper smelter', { as: 'title' }));
  // Brick walls, and the melt inside in its two layers.
  s.append(svg('path', { d: `M${x0 - 16},74 L${x0 - 16},244 Q${x0 + w / 2},276 ${x0 + w + 16},244 L${x0 + w + 16},74 Z`, fill: '#8a4b38' }));
  for (let r = 0; r < 9; r++) for (const side of [0, 1]) s.append(line(side ? x0 + w : x0 - 16, 88 + r * 18, side ? x0 + w + 16 : x0, 88 + r * 18, '#5f3024', 1.6));
  s.append(svg('path', { d: `M${x0},74 L${x0},238 Q${x0 + w / 2},262 ${x0 + w},238 L${x0 + w},74 Z`, fill: '#2a1820' }), svg('path', { d: `M${x0},186 L${x0},238 Q${x0 + w / 2},262 ${x0 + w},238 L${x0 + w},186 Z`, fill: '#ffc45e' }), svg('path', { d: `M${x0},212 L${x0},238 Q${x0 + w / 2},262 ${x0 + w},238 L${x0 + w},212 Q${x0 + w / 2},224 ${x0},212 Z`, fill: '#ffc45e' }), svg('rect', { x: x0, y: 130, width: w, height: 57, fill: '#8d3b2a' }), svg('path', { d: `M${x0},130 q36,-5 72,0 t72,0 v7 q-36,-5 -72,0 t-72,0 Z`, fill: '#d2683d' }));
  // Droplets of matte sinking through the slag.
  for (let i = 0; i < 17; i++) { const [x, y] = [x0 + 10 + ((i * 41) % 126), 144 + ((i * 19) % 36)]; s.append(svg('path', { d: `M${x},${y - 5} q4,6 0,8 q-4,-2 0,-8 Z`, fill: '#ffc45e' })); }
  // The charge falling in.
  for (let i = 0; i < 30; i++) s.append(svg('circle', { cx: x0 + 52 + ((i * 17) % 40), cy: 62 + ((i * 23) % 62), r: 1.6 + (i % 3) * 0.7, fill: i % 2 ? '#d8b04a' : '#f0e2c4' }));
  s.append(cream(200, 50, 'ore concentrate and silica sand', { anchor: 'middle' }), svg('path', { d: `M${x0 + w - 2},152 h42 q14,0 16,18 l3,64`, fill: 'none', stroke: '#b5502f', 'stroke-width': 9, 'stroke-linecap': 'round' }), svg('path', { d: `M${x0 + 2},228 h-36 q-10,0 -12,12 l-2,12`, fill: 'none', stroke: '#ffb14e', 'stroke-width': 9, 'stroke-linecap': 'round' }));
  s.append(...tag(null, [394, 112], 'slag', ['iron silicate:', 'lighter, floats'], { dusk: true, anchor: 'end' }), ...tag(null, [394, 262], 'poured away,', ['into the Sound'], { dusk: true, anchor: 'end' }),
    ...tag(null, [8, 168], 'matte', ['copper-iron', 'sulfide: heavy,', 'sinks'], { dusk: true, color: '#ffc45e' }), ...tag(null, [8, 274], 'on to the copper refinery', [], { dusk: true }));
  s.append(svg('path', { d: `M96,172 L${x0 + 8},206`, stroke: '#ffc45e', 'stroke-width': 1.4 }), svg('path', { d: `M356,108 H304 L${x0 + w - 12},142`, fill: 'none', stroke: mix('#fbeedb', '#b5502f', 0.2), 'stroke-width': 1.4 }));
  return { node };
}
