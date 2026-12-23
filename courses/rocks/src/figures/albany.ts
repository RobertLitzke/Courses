// Branch N (Albany, Saratoga and nearby): stills.
//
// stromatoliteStill (301): stromatolites two ways. Left, in a cliff or a
// sawn slab: stacked domes of thin wavy layers, each layer a film of
// sediment trapped by a microbial mat. Right, from above where the ice
// planed the domes flat: rings like a cut cabbage, as at Lester Park.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { DUSK, cream, ink, mix, soft, still, tag } from './art';
import { pebble } from './textures';

const W = 400;

export function stromatoliteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 246);
  s.append(ink(12, 24, 'Stromatolites, side and top', { as: 'title' }), svg('clipPath', { id: 'st-a' }, svg('rect', { x: 12, y: 40, width: 196, height: 160, rx: 8 })), svg('clipPath', { id: 'st-b' }, svg('rect', { x: 220, y: 40, width: 168, height: 160, rx: 8 })));
  const a = svg('g', { 'clip-path': 'url(#st-a)' });
  const b = svg('g', { 'clip-path': 'url(#st-b)' });
  s.append(a, b);
  a.append(svg('rect', { x: 12, y: 40, width: 196, height: 160, fill: '#b9a889' }));
  const tones = ['#e8dabb', '#9d8765', '#cdb98f', '#7f6b4e', '#dccaa2'];
  // Side view: each dome a stack of caps, drawn from the top down so the lower ones tuck under.
  [[52, 78], [120, 74], [182, 66]].forEach(([cx, w], d) => {
    for (let k = 17; k >= 0; k--) {
      const y = 200 - k * 8.4 - d * 3;
      const hw = (w / 2) * (1 - k * 0.012);
      a.append(svg('path', { d: `M${cx - hw},${y + 14} C${cx - hw},${y - 14} ${cx + hw},${y - 14} ${cx + hw},${y + 14} L${cx + hw},210 L${cx - hw},210 Z`, fill: tones[(17 - k) % 5], stroke: '#5f4f38', 'stroke-width': 0.6 }));
    }
  });
  // Top view: planed domes, as rings.
  b.append(svg('rect', { x: 220, y: 40, width: 168, height: 160, fill: '#b9a889' }));
  [[262, 82, 38], [342, 84, 36], [300, 152, 35], [372, 160, 28], [232, 158, 24]].forEach(([cx, cy, r], d) => {
    for (let k = 0; k < 9; k++) b.append(svg('path', { d: `M${Array.from({ length: 30 }, (_, i) => { const t = (i / 30) * Math.PI * 2; const q = r * (1 - k * 0.11) * (1 + Math.sin(t * 5 + d) * 0.035 + Math.cos(t * 3 + d * 2) * 0.04); return `${(cx + Math.cos(t) * q).toFixed(1)},${(cy + Math.sin(t) * q * 0.94).toFixed(1)}`; }).join(' L')} Z`, fill: tones[k % 5], stroke: '#5f4f38', 'stroke-width': 0.6 }));
  });
  for (let i = 0; i < 4; i++) b.append(svg('path', { d: `M${216 + i * 48},44 l-20,160`, stroke: '#fff7e4', 'stroke-width': 1.2, opacity: 0.35 }));
  s.append(...tag(null, [110, 220], 'from the side', ['domes of thin layers, stacked'], { anchor: 'middle' }), ...tag(null, [304, 220], 'from above', ['planed by ice: cabbage heads'], { anchor: 'middle' }));
  return { node };
}

// springsStill (302): a section through Saratoga's springs. Layers dip under
// a cap of shale; a fault cuts them; salty, gas-charged water from deep to the
// south rises along the fault through the limestone and dolostone, gives off
// its carbon dioxide as the pressure falls near the surface, and builds a
// mound of tufa where it spills out.
export function springsStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 316);
  const [top, foot, fx] = [100, 304, 206];
  s.append(ink(12, 24, 'Why the springs fizz', { as: 'title' }), svg('clipPath', { id: 'sp' }, svg('rect', { x: 10, y: top, width: 380, height: foot - top, rx: 6 })));
  const g = svg('g', { 'clip-path': 'url(#sp)' });
  s.append(g);
  const bed = (x: number, y: number, h: number, fill: string) => {
    g.append(svg('rect', { x, y, width: x === 10 ? fx - 10 : 390 - fx, height: h + 1, fill }));
    for (let k = 1; k * 13 < h; k++) g.append(line(x, y + k * 13, x === 10 ? fx : 390, y + k * 13, mix(fill, '#2a2018', 0.22), 1));
  };
  bed(10, top, 48, '#5b6068'); bed(10, top + 48, 90, '#dccba3'); bed(10, top + 138, 70, '#a48f82');
  bed(fx, top, 24, '#b99f70'); bed(fx, top + 24, 60, '#5b6068'); bed(fx, top + 84, 90, '#dccba3'); bed(fx, top + 174, 34, '#a48f82');
  g.append(line(fx, top, fx, foot, COL.ink, 3));
  // The water, up the fault, its bubbles growing as the weight above it falls.
  const water = '#2f86ad';
  g.append(svg('path', { d: `M${fx + 7},${foot + 4} L${fx + 7},${top + 26} Q${fx + 8},${top + 4} ${fx + 26},${top - 4}`, fill: 'none', stroke: water, 'stroke-width': 11 }));
  for (let i = 0; i < 17; i++) { const y = top + 128 - i * 7.4; g.append(svg('circle', { cx: fx + 7 + Math.sin(i * 2.4) * 3, cy: y, r: 0.7 + (i / 16) * 2.7, fill: '#ffffff' })); }
  s.append(svg('path', { d: `M${fx + 2},${top + 1} Q${fx + 22},${top - 30} ${fx + 30},${top - 30} Q${fx + 40},${top - 30} ${fx + 62},${top + 1} Z`, fill: '#efd9a4', stroke: '#8a6f3c', 'stroke-width': 1.4 }), svg('path', { d: `M${fx + 13},${top - 14} q18,-8 38,0 M${fx + 8},${top - 6} q24,-8 48,0`, fill: 'none', stroke: '#c2a264', 'stroke-width': 1.6 }),
    svg('path', { d: `M${fx + 28},${top - 28} q-3,-22 4,-34 q8,12 3,34 Z`, fill: water, opacity: 0.85 }), ...[[24, -50], [40, -56], [33, -70], [43, -42]].map(([x, y]) => svg('circle', { cx: fx + x, cy: top + y, r: 3, fill: '#ffffff', stroke: water, 'stroke-width': 1.4 })));
  s.append(...tag([fx + 48, top - 12], [274, 62], 'tufa mound', ['calcite left behind', 'as the gas escapes']),
    ink(18, top + 21, 'shale', { color: '#ffffff' }), ink(18, top + 37, 'a cap water cannot pass', { as: 'note', color: '#e6e8ea' }),
    ...tag(null, [18, top + 72], 'limestone, dolostone', ['the water rises', 'through these']),
    ...tag([fx + 10, top + 96], [240, top + 106], 'bubbles form', ['as the pressure falls']),
    svg('rect', { x: 28, y: top + 149, width: 156, height: 36, rx: 5, fill: '#f8ecd0', opacity: 0.93 }), ...tag([fx - 1, top + 164], [178, top + 164], 'the fault', ['a path up from the deep'], { anchor: 'end' }),
    ink(238, foot - 12, 'salty water, full of gas', { color: '#ffffff' }));
  return { node };
}

// karstStill (303): limestone country in section, as on the Helderberg
// plateau. Rain soaked with carbon dioxide from the soil sinks through cracks,
// widens them, and opens sinkholes; a stream disappears underground and runs
// through a cave, and comes out as a spring or waterfall at the cliff face,
// where the shale below stops it going deeper.
export function karstStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 290);
  const [top, base] = [92, 224];
  const water = '#2f86ad';
  s.append(ink(12, 24, 'How water hollows a limestone plateau', { as: 'title' }));
  for (let i = 0; i < 15; i++) s.append(svg('path', { d: `M${18 + i * 19},${38 + (i % 3) * 8} l-4,13`, stroke: water, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.75 }));
  // The plateau, bed on bed, ending in a cliff.
  s.append(svg('path', { d: `M10,${top} L296,${top} L300,${top + 42} L294,${top + 46} L302,${top + 88} L296,${top + 92} L300,${base} L10,${base} Z`, fill: '#e0cfa7', stroke: '#6b5836', 'stroke-width': 1.2 }));
  for (let k = 1; k < 6; k++) { s.append(line(10, top + k * 22, 297, top + k * 22, '#b59d6d', 1.4)); for (let j = 0; j < 8; j++) s.append(line(26 + j * 36 + (k % 2) * 17, top + k * 22, 26 + j * 36 + (k % 2) * 17, top + k * 22 + 22, '#c9b27f', 1.2)); }
  s.append(svg('path', { d: `M10,${top} H64 M116,${top} H296`, stroke: '#7c9a55', 'stroke-width': 6 }));
  s.append(svg('rect', { x: 10, y: base, width: 380, height: 54, fill: '#5b6068' }), line(10, base + 18, 390, base + 18, '#474b52', 1.4), line(10, base + 36, 390, base + 36, '#474b52', 1.4));
  // A sinkhole, and the crack under it, widened by the water.
  s.append(svg('path', { d: `M60,${top - 4} Q84,${top + 4} 87,${top + 30} L88,${top + 64} L92,${top + 64} L93,${top + 30} Q96,${top + 4} 120,${top - 4} Z`, fill: '#fbeccb' }), svg('path', { d: `M62,${top - 2} Q84,${top + 4} 87,${top + 30} L88,${top + 64} M118,${top - 2} Q96,${top + 4} 93,${top + 30} L92,${top + 64}`, fill: 'none', stroke: '#6b5836', 'stroke-width': 1.8 }));
  // The stream, over the grass, down its crack and along the cave.
  const cave = `M186,${top + 26} C196,${top + 80} 230,${top + 96} 262,${top + 104} L302,${top + 110}`;
  // The sinkhole's crack turns along a gap between beds and drains into the cave.
  const drain = `M90,${top + 62} Q91,${top + 67} 98,${top + 67} L204,${top + 70}`;
  s.append(svg('path', { d: drain, fill: 'none', stroke: '#6b5836', 'stroke-width': 8 }), svg('path', { d: cave, fill: 'none', stroke: '#6b5836', 'stroke-width': 29 }), svg('path', { d: drain, fill: 'none', stroke: '#3d342c', 'stroke-width': 5.4 }), svg('path', { d: drain, fill: 'none', stroke: water, 'stroke-width': 2.4 }), svg('path', { d: cave, fill: 'none', stroke: '#3d342c', 'stroke-width': 26 }), svg('path', { d: `M132,${top - 3} H180 Q186,${top} 185,${top + 26} C194,${top + 88} 230,${top + 104} 262,${top + 112} L300,${top + 117} Q312,${top + 118} 313,${base}`, fill: 'none', stroke: water, 'stroke-width': 7, 'stroke-linecap': 'round' }), svg('path', { d: `M311,${base} Q350,${base - 6} 390,${base}`, fill: 'none', stroke: water, 'stroke-width': 7 }));
  for (const [x, y] of [[222, 74], [238, 82], [256, 87], [274, 90]]) s.append(svg('path', { d: `M${x - 3},${top + y - 1} L${x},${top + y + 10} L${x + 3},${top + y} Z`, fill: '#e9d9b0' }));
  const plate = (x: number, y: number, w: number, h: number) => svg('rect', { x, y, width: w, height: h, rx: 5, fill: '#f8ecd0', opacity: 0.93 });
  s.append(plate(16, top + 91, 142, 34), ...tag([90, top + 44], [22, top + 105], 'sinkhole', ['where a crack widened']), plate(200, top + 11, 92, 34), ...tag([184, top + 4], [206, top + 25], 'a stream', ['disappears']),
    ...tag(null, [312, 124], 'cave', ['hollowed by', 'acid water']), svg('path', { d: `M309,121 L262,${top + 96}`, stroke: COL.ink, 'stroke-width': 1.3 }), svg('circle', { cx: 262, cy: top + 96, r: 2.8, fill: '#fbf3e2' }), ...tag(null, [318, 184], 'spring', ['falling from', 'the cliff']), ink(18, base + 32, 'shale: the water can go no deeper', { color: '#ffffff' }));
  return { node };
}

// slateColourStill (305): where a slate's color comes from. Left, three
// patches of sea floor: where the water over the mud held oxygen, its iron
// rusted to hematite (red and purple slates); where rotting matter used the
// oxygen up, the iron stayed reduced and went into chlorite (green); where
// much carbon was buried, the mud stayed gray to black. Right, a green
// reduction spot: a ball of reduced mud in red mud, flattened into an ellipse
// by the squeeze that made the slate.
const SLATE = { red: '#9c4236', purple: '#6f4d68', green: '#7a9871', black: '#3b3b41' };
export function slateColourStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 392);
  s.append(ink(12, 24, 'Where the color of a slate comes from', { as: 'title' }));
  const cols: [number, string, string, string, number, string][] = [
    [12, SLATE.red, 'red or purple', 'hematite: rusted iron', 9, 'plenty of oxygen'], [141, SLATE.green, 'green', 'chlorite: iron, no rust', 3, 'little oxygen'], [270, SLATE.black, 'gray or black', 'buried carbon', 0, 'no oxygen'],
  ];
  cols.forEach(([x, fill, a, b, o2, why], i) => {
    s.append(svg('rect', { x, y: 58, width: 118, height: 74, fill: ['#b7dbe8', '#a3c3cb', '#8ba3aa'][i] }), svg('rect', { x, y: 132, width: 118, height: 44, fill }), svg('path', { d: `M${x},146 h118 M${x},161 h118`, stroke: '#1f1a18', 'stroke-width': 1, opacity: 0.3 }), svg('rect', { x, y: 58, width: 118, height: 118, fill: 'none', stroke: COL.ink, 'stroke-width': 1.4 }));
    for (let k = 0; k < o2; k++) s.append(svg('circle', { cx: x + 18 + (k % 5) * 20 + (k > 4 ? 10 : 0), cy: 76 + Math.floor(k / 5) * 24, r: 5, fill: '#ffffff', stroke: '#2f86ad', 'stroke-width': 1.8 }));
    for (let k = 0; k < [0, 5, 13][i]; k++) s.append(svg('path', { d: `M${x + 7 + ((k * 23) % 100)},${130 - (k % 3) * 5} q5,-7 12,0 q-6,4 -12,0 Z`, fill: '#5d4325' }));
    s.append(ink(x + 59, 50, why, { as: 'note', anchor: 'middle' }), ink(x + 59, 194, a, { anchor: 'middle' }), soft(x + 59, 209, b.split(': ')[0], { anchor: 'middle' }), soft(x + 59, 223, b.split(': ')[1] ?? '', { anchor: 'middle' }));
  });
  s.append(svg('circle', { cx: 20, cy: 240, r: 5, fill: '#ffffff', stroke: '#2f86ad', 'stroke-width': 1.8 }), soft(31, 244, 'oxygen in the water'), svg('path', { d: 'M196,241 q5,-7 12,0 q-6,4 -12,0 Z', fill: '#5d4325' }), soft(214, 244, 'rotting plants, using it up'));
  // A reduction spot before and after the squeeze, its area the same.
  s.append(svg('line', { x1: 12, x2: 388, y1: 260, y2: 260, stroke: COL.ink, opacity: 0.25 }), ink(12, 282, 'A green spot shows the squeeze', { as: 'title' }));
  s.append(svg('rect', { x: 30, y: 296, width: 76, height: 72, fill: SLATE.purple, stroke: COL.ink, 'stroke-width': 1.4 }), svg('circle', { cx: 68, cy: 332, r: 19, fill: SLATE.green }), svg('rect', { x: 214, y: 312, width: 114, height: 40, fill: SLATE.purple, stroke: COL.ink, 'stroke-width': 1.4 }), svg('ellipse', { cx: 271, cy: 332, rx: 33, ry: 11, fill: SLATE.green }));
  for (let k = 0; k < 4; k++) s.append(line(214, 320 + k * 8, 328, 320 + k * 8, '#2b1b28', 0.8));
  for (const d of [-1, 1]) s.append(svg('path', { d: `M271,${332 + d * 22} l7,${d * 9} h-4 v${d * 8} h-6 v${-d * 8} h-4 Z`, fill: COL.you }));
  s.append(ink(114, 330, 'in the mud:'), soft(114, 345, 'a ball'), ink(337, 330, 'in slate:'), soft(337, 345, 'flat'));
  return { node };
}

// vugStill (306): a cavity in dolostone with quartz crystals. One that grew
// on the wall has a point only at its free end; one that grew loose in the
// cavity, held in soft clay or resting on a few contacts, has points at both
// ends. A black speck of hydrocarbon sits inside one crystal.
export function vugStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 290, DUSK);
  const rng = makeRng(306);
  s.append(cream(12, 24, 'A cavity in the dolostone', { as: 'title' }), svg('rect', { x: 12, y: 82, width: 376, height: 158, rx: 8, fill: '#b3aa9a' }));
  for (let i = 0; i < 260; i++) s.append(svg('circle', { cx: 16 + rng() * 368, cy: 86 + rng() * 150, r: 0.6 + rng() * 1.5, fill: rng() < 0.5 ? '#8f8676' : '#cfc7b7' }));
  const hole = 'M50,164 Q56,98 150,96 Q270,86 336,122 Q372,164 322,206 Q212,240 104,222 Q44,206 50,164 Z';
  s.append(svg('path', { d: hole, fill: '#e2dccf', stroke: '#6b6254', 'stroke-width': 1.5 }), svg('path', { d: 'M60,164 Q66,106 152,105 Q268,96 328,128 Q358,164 314,199 Q212,230 108,214 Q54,200 60,164 Z', fill: '#2a1f31' }));
  // The clay on the floor, that a loose crystal grows in.
  s.append(svg('path', { d: 'M120,215 Q160,190 214,192 Q276,190 304,204 Q212,232 120,215 Z', fill: '#a67c4a' }));
  // A quartz crystal side on: three faces of its prism, and a point at one end or both.
  const crystal = (cx: number, cy: number, len: number, wid: number, rot: number, both: boolean) => {
    const [h, w, p] = [len / 2, wid / 2, wid * 0.75];
    const g = svg('g', { transform: `translate(${cx},${cy}) rotate(${rot})` });
    const f = (d: string, fill: string) => g.append(svg('path', { d, fill, stroke: '#6e8296', 'stroke-width': 0.8, 'stroke-linejoin': 'round' }));
    f(`M${-h},${-w} H${h} V${-w * 0.35} H${-h} Z`, '#f8fcff'); f(`M${-h},${-w * 0.35} H${h} V${w * 0.45} H${-h} Z`, '#d3e0ea'); f(`M${-h},${w * 0.45} H${h} V${w} H${-h} Z`, '#9fb4c6');
    for (const e of both ? [1, -1] : [1]) { f(`M${e * h},${-w} L${e * (h + p)},0 L${e * h},${-w * 0.35} Z`, '#ffffff'); f(`M${e * h},${-w * 0.35} L${e * (h + p)},0 L${e * h},${w * 0.45} Z`, '#e3ecf3'); f(`M${e * h},${w * 0.45} L${e * (h + p)},0 L${e * h},${w} Z`, '#aabdcd'); }
    s.append(g);
  };
  crystal(84, 146, 34, 18, 22, false); crystal(118, 118, 24, 14, 62, false); crystal(312, 144, 32, 17, 160, false); crystal(276, 112, 22, 13, 110, false); crystal(80, 188, 26, 15, -24, false);
  crystal(210, 172, 66, 36, -10, true);
  s.append(svg('circle', { cx: 222, cy: 168, r: 4.4, fill: '#0d0a10' }));
  s.append(...tag([96, 142], [16, 50], 'grew from the wall', ['one point, at its free end'], { dusk: true }).slice(3), svg('path', { d: 'M56,70 L90,146', stroke: '#fbeedb', 'stroke-width': 1.4 }), ...tag(null, [386, 50], 'a black speck', ['of hydrocarbon, caught inside'], { dusk: true, anchor: 'end' }), svg('path', { d: 'M318,70 L225,165', stroke: '#fbeedb', 'stroke-width': 1.4 }), ...tag(null, [200, 262], 'grew loose, in soft clay', ['a point at both ends'], { dusk: true, anchor: 'middle' }), svg('path', { d: 'M200,250 L206,190', stroke: '#fbeedb', 'stroke-width': 1.4 }));
  return { node };
}

// goreStill (307): Gore Mountain garnet. Left, a garnet crystal the size of a
// hand or larger, dark red, ringed by a black rim of hornblende, in pale
// rock. Right, crushed garnet: it breaks along partings into flat plates
// with sharp edges, the shape that makes it cut; a beach sand grain is
// rounded for comparison.
export function goreStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 264);
  const rnd = makeRng(7);
  s.append(ink(12, 24, 'Gore Mountain garnet', { as: 'title' }), svg('clipPath', { id: 'gore' }, svg('rect', { x: 12, y: 40, width: 206, height: 180, rx: 8 })));
  const g = svg('g', { 'clip-path': 'url(#gore)' }, svg('rect', { x: 12, y: 40, width: 206, height: 180, fill: '#d8d0bd' }));
  s.append(g);
  for (let k = 0; k < 190; k++) { const [x, y] = [12 + rnd() * 206, 40 + rnd() * 180]; g.append(svg('rect', { x, y, width: 5 + rnd() * 6, height: 3, fill: k % 3 ? '#4a4b45' : '#f3ecdc', opacity: 0.8, transform: `rotate(${rnd() * 180},${x},${y})` })); }
  const gem = (r: number) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.2; const q = r * (1 + Math.sin(i * 2.3) * 0.05); return [115 + q * 1.06 * Math.cos(a), 122 + q * Math.sin(a)]; });
  const pts = (p: number[][]) => p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ');
  g.append(svg('polygon', { points: pts(gem(72)), fill: '#1d231f' }), svg('polygon', { points: pts(gem(57)), fill: '#7d1826' }));
  gem(57).forEach((p, i, all) => { const q = all[(i + 1) % 9]; g.append(svg('polygon', { points: `${pts([p, q])} ${112 + ((i * 7) % 11)},${116 + ((i * 5) % 9)}`, fill: ['#a3263a', '#8a1c2d', '#6b1220', '#c23a4d'][i % 4] })); });
  for (const y of [98, 118, 140]) g.append(svg('path', { d: `M72,${y} l84,${-8}`, stroke: '#4d0b16', 'stroke-width': 1.4 }));
  s.append(svg('rect', { x: 70, y: 197, width: 90, height: 19, rx: 4, fill: '#fbf3e2', opacity: 0.94 }), line(57, 194, 173, 194, COL.ink, 2.4), ink(115, 211, 'about 10 cm', { anchor: 'middle' }), ...tag(null, [115, 240], 'a garnet crystal', ['in a black rim of hornblende'], { anchor: 'middle' }));
  // Crushed grains: flat plates, a lit face and a thin edge.
  [[250, 66, 18], [300, 58, -12], [354, 72, 30], [256, 108, -24], [308, 100, 8], [360, 116, -34]].forEach(([x, y, r]) => s.append(svg('g', { transform: `translate(${x},${y}) rotate(${r})` }, svg('polygon', { points: '-22,3 -13,10 14,9 24,1 24,5 14,14 -13,15 -22,8', fill: '#5a0f1b' }), svg('polygon', { points: '-20,-7 17,-10 24,1 14,9 -13,10 -22,3', fill: '#b23246' }), svg('polygon', { points: '-20,-7 17,-10 4,-2 -22,3', fill: '#d96473' }))));
  s.append(...tag(null, [306, 154], 'crushed garnet', ['flat plates, sharp edges'], { anchor: 'middle' }), pebble(306, 200, 17, 13, -8, '#dcd8cc'), ...tag(null, [306, 234], 'a beach sand grain', ['rounded: it cannot cut'], { anchor: 'middle' }));
  return { node };
}
