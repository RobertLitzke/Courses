// Branch P (the Pacific Northwest): stills.
//
// sourcesStill (201): where the stones on a Puget Sound beach come from,
// drawn as a schematic, not a map: five source areas round a beach, each
// with its typical rocks as coloured dots, and arrows labelled by the carrier
// (ice from the north, rivers from the mountains, bluffs eroding behind the
// beach).

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, still } from 'didactics/draw';
import { COL } from './kit';

const W = 400;

const arrow = (x1: number, y1: number, x2: number, y2: number, colour: string): SVGElement[] => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 7;
  const p = (da: number) => `${x2 - Math.cos(a + da) * h},${y2 - Math.sin(a + da) * h}`;
  return [line(x1, y1, x2, y2, colour, 2), svg('path', { d: `M${x2},${y2} L${p(0.45)} L${p(-0.45)} Z`, fill: colour })];
};

interface Source { x: number; y: number; w: number; name: string; rocks: [string, string][]; to: [number, number]; by: string; colour: string }

const SOURCES: Source[] = [
  { x: 112, y: 34, w: 176, name: 'Coast Mountains, British Columbia', rocks: [['granite', '#d9cfc2'], ['granodiorite', '#b9b2a8'], ['gneiss', '#8f8a84']], to: [200, 150], by: 'ice', colour: COL.ice },
  { x: 290, y: 84, w: 106, name: 'North Cascades', rocks: [['granodiorite', '#b9b2a8'], ['schist', '#6f7a6a'], ['gneiss', '#8f8a84']], to: [246, 160], by: 'ice, rivers', colour: COL.water },
  { x: 290, y: 168, w: 106, name: 'Cascade volcanoes', rocks: [['andesite', '#7d7a78'], ['dacite', '#b8b0a8']], to: [250, 186], by: 'rivers', colour: COL.water },
  { x: 4, y: 84, w: 106, name: 'San Juan Islands', rocks: [['greenstone', '#4e6a4a'], ['chert', '#8a4a3a']], to: [150, 160], by: 'ice', colour: COL.ice },
  { x: 4, y: 168, w: 106, name: 'Olympic Mountains', rocks: [['basalt', '#3e3c3a'], ['greywacke', '#6a6860']], to: [150, 186], by: 'rivers', colour: COL.water },
];

export function sourcesStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 250);
  s.append(label(16, 18, 'Where the stones on a Puget Sound beach come from', { bold: true }));
  // The beach, with an eroding bluff of glacial till behind it.
  s.append(svg('rect', { x: 150, y: 150, width: 100, height: 46, rx: 8, fill: '#d8c8a2', stroke: COL.ink }));
  for (let i = 0; i < 18; i++) s.append(svg('circle', { cx: 160 + (i % 6) * 16, cy: 162 + Math.floor(i / 6) * 12, r: 4, fill: ['#d9cfc2', '#3e3c3a', '#4e6a4a', '#8a4a3a', '#7d7a78', '#6f7a6a'][i % 6], stroke: COL.ink, 'stroke-width': 0.5 }));
  s.append(label(200, 214, 'a beach', { bold: true, size: 'small', anchor: 'middle' }));
  s.append(label(200, 228, 'fed by bluffs of glacial till', { size: 'small', soft: true, anchor: 'middle' }));
  for (const src of SOURCES) {
    s.append(svg('rect', { x: src.x, y: src.y, width: src.w, height: 52, rx: 6, fill: COL.paper, stroke: COL.soft }));
    s.append(label(src.x + 6, src.y + 14, src.name, { bold: true, size: 'small' }));
    src.rocks.forEach(([name, fill], i) => {
      const col = i > 1 ? 1 : 0;
      const row = i > 1 ? i - 2 : i;
      const xx = src.x + 10 + col * 80;
      s.append(svg('circle', { cx: xx, cy: src.y + 26 + row * 13, r: 4, fill, stroke: COL.ink, 'stroke-width': 0.5 }));
      s.append(label(xx + 8, src.y + 30 + row * 13, name, { size: 'small' }));
    });
    const fx = src.x + src.w / 2;
    const fy = src.y + 52;
    const fromX = src.x < 112 ? src.x + src.w : src.x > 200 ? src.x : fx;
    const fromY = src.x === 112 ? fy : src.y + 26;
    s.append(...arrow(fromX, fromY, src.to[0], src.to[1], src.colour));
  }
  s.append(label(214, 124, 'ice from', { size: 'small', soft: true }), label(214, 137, 'the north', { size: 'small', soft: true }));
  s.append(label(16, 240, 'Blue arrows: rivers. Pale blue: the ice sheet. A schematic, not a map.', { size: 'small', soft: true }));
  return { node };
}

// volcanoStill (202): a Cascade volcano and what it leaves, left to right:
// pale pumice and ash downwind, the cone of andesite flows and ash layers
// with a dacite dome at the summit, a valley floored with tuff from a hot
// flow, and far downstream a lahar deposit of mixed volcanic boulders in mud.
export function volcanoStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 250);
  s.append(label(16, 18, 'What a Cascade volcano leaves behind', { bold: true }));
  const ground = 196;
  s.append(svg('rect', { x: 0, y: ground, width: W, height: 54, fill: '#b9a98a', opacity: 0.45 }));
  // The cone: alternating lava flows and ash layers.
  const cone = (k: number) => `M${110 + k * 10},${ground} L200,${70 + k * 18} L${290 - k * 10},${ground} Z`;
  ['#7d7a78', '#a69c90', '#6f6c6a', '#a69c90', '#7d7a78'].forEach((fill, k) => s.append(svg('path', { d: cone(k), fill, stroke: COL.ink, 'stroke-width': 0.6 })));
  // Dacite dome at the summit.
  s.append(svg('path', { d: 'M182,76 Q200,46 218,76 Z', fill: '#c4b8aa', stroke: COL.ink, 'stroke-width': 0.8 }));
  // Ash plume drifting east (right), and pumice falling from it.
  s.append(svg('path', { d: 'M200,52 Q240,24 310,32 Q360,38 396,34 L396,56 Q340,58 300,52 Q250,48 206,60 Z', fill: '#b8b0a8', opacity: 0.55 }));
  for (let i = 0; i < 30; i++) s.append(svg('circle', { cx: 306 + (i % 10) * 9, cy: 96 + Math.floor(i / 10) * 26 + (i % 3) * 7, r: 1.3, fill: '#9a9086' }));
  // Tuff on the valley floor to the right; a lahar deposit far down the valley to the left.
  s.append(svg('rect', { x: 290, y: ground, width: 110, height: 12, fill: '#d8cdbd', stroke: COL.ink, 'stroke-width': 0.5 }));
  s.append(svg('rect', { x: 0, y: ground, width: 104, height: 20, fill: '#8a7a64', stroke: COL.ink, 'stroke-width': 0.5 }));
  for (let i = 0; i < 14; i++) s.append(svg('circle', { cx: 7 + i * 7, cy: ground + 6 + (i % 3) * 5, r: 1.6 + (i % 4), fill: ['#6f6c6a', '#a69c90', '#4a4743'][i % 3], stroke: COL.ink, 'stroke-width': 0.4 }));
  const tag = (x: number, y: number, a: string, b: string, anchor: 'start' | 'middle' | 'end' = 'start') => s.append(
    label(x, y, a, { bold: true, size: 'small', anchor }), label(x, y + 13, b, { size: 'small', soft: true, anchor }));
  tag(170, 50, 'dacite dome', 'sticky lava that piles up', 'end');
  s.append(line(172, 56, 186, 68, COL.soft, 1));
  tag(118, 120, 'andesite flows', 'between layers of ash', 'end');
  s.append(line(120, 124, 156, 136, COL.soft, 1));
  tag(396, 74, 'pumice and ash', 'carried downwind', 'end');
  tag(396, 226, 'tuff', 'ash that settled and set hard', 'end');
  tag(6, 232, 'lahar deposit', 'volcanic boulders in mud, far down the valley');
  return { node };
}

// flowStill (203): a road-cut through one Columbia River basalt flow over
// lake beds with buried logs. From the bottom: lake sediment and ash with a
// petrified log; pillows and glassy rubble where the lava met water; the
// colonnade of thick regular columns; the entablature of thin, wavy columns;
// a bubbly, reddened flow top. Proportions are typical, not of one flow.
export function flowStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 260);
  s.append(label(16, 18, 'A road cut through one basalt flow', { bold: true }));
  const x0 = 24;
  const w = 200;
  const bands: [number, number, string][] = [[34, 22, '#6e4a3a'], [56, 70, '#3a3836'], [126, 56, '#4a4845'], [182, 22, '#3f3d3a'], [204, 34, '#c9b48e']];
  // top, height, fill: flow top, entablature, colonnade, pillows, lake beds
  bands.forEach(([y, h, fill]) => s.append(svg('rect', { x: x0, y, width: w, height: h, fill, stroke: COL.ink, 'stroke-width': 0.6 })));
  // Flow top: bubbles.
  for (let i = 0; i < 40; i++) s.append(svg('circle', { cx: x0 + 4 + (i * 37) % (w - 8), cy: 38 + (i * 7) % 16, r: 1.4, fill: '#2a1e18' }));
  // Entablature: thin wavy columns.
  for (let k = 0; k < 28; k++) {
    const x = x0 + 4 + k * 7;
    s.append(svg('path', { d: `M${x},56 q${k % 2 ? 4 : -4},18 0,35 t0,35`, fill: 'none', stroke: '#22201e', 'stroke-width': 0.9 }));
  }
  // Colonnade: thick regular columns.
  for (let k = 0; k <= 8; k++) s.append(line(x0 + k * 25, 126, x0 + k * 25, 182, '#22201e', 1.4));
  s.append(line(x0, 150, x0 + w, 152, '#22201e', 0.6));
  // Pillows.
  for (let k = 0; k < 9; k++) s.append(svg('ellipse', { cx: x0 + 12 + k * 22, cy: 193, rx: 10, ry: 7, fill: '#55524e', stroke: '#22201e', 'stroke-width': 0.8 }));
  // Lake beds with a log.
  for (let k = 0; k < 3; k++) s.append(line(x0, 214 + k * 9, x0 + w, 214 + k * 9, '#a8936e', 0.8));
  s.append(svg('rect', { x: x0 + 60, y: 220, width: 90, height: 12, rx: 6, fill: '#8a6a4a', stroke: COL.ink, 'stroke-width': 0.8 }));
  for (let k = 0; k < 3; k++) s.append(svg('ellipse', { cx: x0 + 140, cy: 226, rx: 2 + k * 2, ry: 1.5 + k * 1.5, fill: 'none', stroke: '#5a4030', 'stroke-width': 0.6 }));
  const tag = (y: number, a: string, b: string) => s.append(
    line(x0 + w + 4, y, x0 + w + 16, y, COL.soft, 1),
    label(x0 + w + 20, y - 2, a, { bold: true, size: 'small' }), label(x0 + w + 20, y + 11, b, { size: 'small', soft: true }));
  tag(45, 'flow top', 'bubbly, often red');
  tag(91, 'entablature', 'thin, wavy columns');
  tag(150, 'colonnade', 'thick, regular columns');
  tag(193, 'pillows', 'lava that met water');
  tag(224, 'lake beds and ash', 'with a buried log');
  return { node };
}

// duniteStill (204): a dunite cobble from the Nooksack River, broken open:
// a thick rusty-orange weathering rind round fresh, glassy green olivine
// with scattered black grains of chromite. Beside it, the same rock turned
// to serpentinite: dark green, waxy, with slick surfaces.
export function duniteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 216);
  const rng = makeRng(204);
  s.append(label(16, 18, 'Olivine rock, outside and in', { bold: true }));
  const blob = (cx: number, cy: number, rx: number, ry: number, j: number) => Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r = 1 + Math.sin(a * 3 + j) * 0.05 + Math.cos(a * 5 + j) * 0.03;
    return `${(cx + Math.cos(a) * rx * r).toFixed(1)},${(cy + Math.sin(a) * ry * r).toFixed(1)}`;
  }).join(' ');
  // Dunite: rind and fresh interior.
  s.append(svg('polygon', { points: blob(110, 104, 82, 62, 1), fill: '#c0642e', stroke: COL.ink }));
  s.append(svg('polygon', { points: blob(110, 104, 66, 48, 2), fill: '#7e9a3c' }));
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    s.append(svg('circle', { cx: 110 + Math.cos(a) * r * 60, cy: 104 + Math.sin(a) * r * 42, r: 1.6 + rng() * 2.2, fill: ['#8faa48', '#6f8a30', '#a4b858'][i % 3], opacity: 0.9 }));
  }
  for (let i = 0; i < 12; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    s.append(svg('circle', { cx: 110 + Math.cos(a) * r * 58, cy: 104 + Math.sin(a) * r * 40, r: 1.3, fill: '#151515' }));
  }
  // Serpentinite: dark green with pale slick streaks.
  s.append(svg('polygon', { points: blob(300, 104, 70, 52, 4), fill: '#2f4a32', stroke: COL.ink }));
  for (let i = 0; i < 6; i++) s.append(svg('path', { d: `M${246 + i * 16},${78 + (i % 2) * 6} q14,22 4,48`, fill: 'none', stroke: '#8fb08a', 'stroke-width': 1.4, opacity: 0.8 }));
  const cap = (x: number, a: string, b: string, c: string) => s.append(
    label(x, 184, a, { bold: true, size: 'small', anchor: 'middle' }),
    label(x, 197, b, { size: 'small', soft: true, anchor: 'middle' }),
    label(x, 209, c, { size: 'small', soft: true, anchor: 'middle' }));
  cap(110, 'Dunite, broken open', 'rusty rind, green olivine,', 'black specks of chromite');
  cap(300, 'Serpentinite', 'the same rock after water:', 'dark green, waxy, slick');
  return { node };
}

// furnaceStill (207): a copper smelting furnace in section. Ore concentrate
// and silica sand go in at the top; the melt separates by density into heavy
// copper-iron sulphide (matte) below and lighter iron-silicate slag above.
// The slag is tapped off and poured away; the matte goes on to make copper.
export function furnaceStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 230);
  s.append(label(16, 18, 'Inside a copper smelter', { bold: true }));
  const x0 = 130;
  const w = 150;
  s.append(svg('path', { d: `M${x0},50 L${x0},190 Q${x0 + w / 2},214 ${x0 + w},190 L${x0 + w},50`, fill: '#3a2e28', stroke: COL.ink, 'stroke-width': 3 }));
  s.append(svg('path', { d: `M${x0 + 4},150 L${x0 + 4},188 Q${x0 + w / 2},208 ${x0 + w - 4},188 L${x0 + w - 4},150 Z`, fill: '#e0782a' }));
  s.append(svg('rect', { x: x0 + 4, y: 104, width: w - 8, height: 46, fill: '#3e5560' }));
  for (let i = 0; i < 14; i++) s.append(svg('circle', { cx: x0 + 14 + i * 11, cy: 116 + (i % 3) * 10, r: 2, fill: '#6a8a96' }));
  // Charge going in.
  s.append(svg('path', { d: `M${x0 + 65},44 l10,14 l10,-14`, fill: 'none', stroke: COL.soft, 'stroke-width': 2 }));
  s.append(label(x0 + 75, 38, 'ore concentrate and silica sand', { size: 'small', anchor: 'middle', soft: true }));
  // Taps.
  s.append(svg('path', { d: `M${x0 + w},120 l40,0 q14,0 18,26 l4,30`, fill: 'none', stroke: '#3e5560', 'stroke-width': 6, 'stroke-linecap': 'round' }));
  s.append(svg('path', { d: `M${x0},176 l-40,0`, fill: 'none', stroke: '#e0782a', 'stroke-width': 6, 'stroke-linecap': 'round' }));
  const tag = (x: number, y: number, a: string, b: string, anchor: 'start' | 'end' = 'start') => s.append(
    label(x, y, a, { bold: true, size: 'small', anchor }), label(x, y + 13, b, { size: 'small', soft: true, anchor }));
  tag(x0 + w + 8, 100, 'slag', 'lighter, floats');
  tag(x0 + w + 8, 200, 'poured away,', 'into the Sound');
  tag(x0 - 6, 150, 'matte', 'heavy copper-iron sulphide', 'end');
  tag(x0 - 46, 192, 'on to the', 'copper refinery', 'end');
  return { node };
}
