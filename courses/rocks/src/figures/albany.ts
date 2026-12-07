// Branch N (Albany, Saratoga and nearby): stills.
//
// stromatoliteStill (301): stromatolites two ways. Left, in a cliff or a
// sawn slab: stacked domes of thin wavy layers, each layer a film of
// sediment trapped by a microbial mat. Right, from above where the ice
// planed the domes flat: rings like a cut cabbage, as at Lester Park.

import { svg } from 'didactics/dom';
import { label, line, still } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';

const W = 400;

export function stromatoliteStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 220);
  s.append(label(16, 18, 'Stromatolites, side and top', { bold: true }));
  // Side view: three domes, each a stack of arcs.
  s.append(svg('rect', { x: 16, y: 40, width: 190, height: 140, fill: '#cfc4ae', stroke: COL.ink, 'stroke-width': 0.6 }));
  [[60, 64], [128, 70], [182, 52]].forEach(([cx, w]) => {
    for (let k = 0; k < 14; k++) {
      const y = 176 - k * 9;
      const hw = w / 2 * (1 - k * 0.045);
      s.append(svg('path', { d: `M${cx - hw},${y + 6} Q${cx},${y - 12} ${cx + hw},${y + 6}`, fill: 'none', stroke: k % 2 ? '#8a7a60' : '#a6957a', 'stroke-width': 2.2 }));
    }
  });
  s.append(line(16, 40, 206, 40, '#9a9080', 3));
  // Top view: planed domes as concentric rings.
  s.append(svg('rect', { x: 226, y: 40, width: 158, height: 140, fill: '#cfc4ae', stroke: COL.ink, 'stroke-width': 0.6 }));
  [[268, 80, 34], [340, 92, 30], [290, 148, 26], [356, 156, 20]].forEach(([cx, cy, r]) => {
    for (let k = 0; k < 7; k++) s.append(svg('ellipse', { cx, cy, rx: r * (1 - k * 0.13), ry: r * 0.85 * (1 - k * 0.13), fill: 'none', stroke: k % 2 ? '#8a7a60' : '#a6957a', 'stroke-width': 2 }));
  });
  const cap = (x: number, a: string, b: string) => s.append(
    label(x, 198, a, { bold: true, size: 'small', anchor: 'middle' }),
    label(x, 211, b, { size: 'small', soft: true, anchor: 'middle' }));
  cap(111, 'From the side', 'domes of thin layers, one on another');
  cap(305, 'From above', 'planed by the ice: cabbage heads');
  return { node };
}

// springsStill (302): a section through Saratoga's springs. Layers dip under
// a cap of shale; a fault cuts them; salty, gas-charged water from deep to the
// south rises along the fault through the limestone and dolostone, gives off
// its carbon dioxide as the pressure falls near the surface, and builds a
// mound of tufa where it spills out.
export function springsStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 240);
  s.append(label(16, 18, 'Why the springs fizz', { bold: true }));
  const top = 60;
  // Ground layers: shale cap, carbonate aquifer, older rock; offset across the fault at x=200.
  const band = (x0: number, x1: number, y: number, h: number, fill: string) => s.append(svg('rect', { x: x0, y, width: x1 - x0, height: h, fill, stroke: COL.ink, 'stroke-width': 0.5 }));
  band(10, 200, top, 40, '#5a5a5e'); band(10, 200, top + 40, 70, '#c9c0aa'); band(10, 200, top + 110, 60, '#9a8f84');
  band(200, 390, top, 20, '#b9ab8c'); band(200, 390, top + 20, 50, '#5a5a5e'); band(200, 390, top + 70, 70, '#c9c0aa'); band(200, 390, top + 140, 30, '#9a8f84');
  s.append(line(200, top, 200, top + 170, COL.ink, 2.4));
  // Rising water along the fault.
  s.append(svg('path', { d: `M206,${top + 168} L206,${top + 30} Q210,${top + 8} 236,${top + 4}`, fill: 'none', stroke: COL.water, 'stroke-width': 4 }));
  for (let i = 0; i < 9; i++) s.append(svg('circle', { cx: 210 + (i % 3) * 4, cy: top + 50 - i * 5, r: 1.6 + i * 0.25, fill: 'none', stroke: COL.gas, 'stroke-width': 1.2 }));
  // Tufa mound and a spout.
  s.append(svg('path', { d: `M222,${top} Q240,${top - 22} 258,${top} Z`, fill: '#d9c9a0', stroke: COL.ink, 'stroke-width': 0.8 }));
  s.append(svg('path', { d: `M240,${top - 16} q-4,-14 0,-26 q4,12 0,26`, fill: COL.water, opacity: 0.6 }));
  const tag = (x: number, y: number, a: string, b: string, anchor?: 'end') => s.append(
    label(x, y, a, { bold: true, size: 'small', anchor }), label(x, y + 12, b, { size: 'small', soft: true, anchor }));
  tag(262, top - 26, 'tufa mound', 'calcite left as the gas escapes');
  s.append(label(16, top + 18, 'shale', { bold: true, size: 'small', fill: '#f4f1ea' }), label(16, top + 30, 'a cap the water cannot pass', { size: 'small', fill: '#e0dcd2' }));
  tag(16, top + 74, 'limestone and dolostone', 'the water rises through these');
  tag(194, top + 136, 'the fault', 'a path up from the deep', 'end');
  tag(220, top + 104, 'bubbles form', 'as the pressure falls');
  s.append(line(218, top + 100, 212, top + 50, COL.soft, 1));
  return { node };
}

// karstStill (303): limestone country in section, as on the Helderberg
// plateau. Rain soaked with carbon dioxide from the soil sinks through cracks,
// widens them, and opens sinkholes; a stream disappears underground and runs
// through a cave, and comes out as a spring or waterfall at the cliff face,
// where the shale below stops it going deeper.
export function karstStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 230);
  s.append(label(16, 18, 'How water hollows a limestone plateau', { bold: true }));
  const top = 66;
  // Plateau of limestone over shale, ending in a cliff at x=300.
  s.append(svg('path', { d: `M10,${top} L300,${top} L300,${top + 110} L10,${top + 110} Z`, fill: '#c9c0aa', stroke: COL.ink, 'stroke-width': 0.6 }));
  for (let k = 1; k < 5; k++) s.append(line(10, top + k * 22, 300, top + k * 22, '#a89f8a', 0.8));
  s.append(svg('path', { d: `M10,${top + 110} L390,${top + 110} L390,${top + 150} L10,${top + 150} Z`, fill: '#5a5a5e', stroke: COL.ink, 'stroke-width': 0.6 }));
  s.append(svg('path', { d: `M300,${top + 110} L390,${top + 110}`, stroke: COL.ink }));
  // Sinkhole.
  s.append(svg('path', { d: `M70,${top} Q90,${top + 26} 110,${top}`, fill: '#f4f1ea', stroke: COL.ink, 'stroke-width': 0.8 }));
  // Disappearing stream: flows across the surface then into a crack.
  s.append(svg('path', { d: `M130,${top - 2} L176,${top - 2} L182,${top + 30}`, fill: 'none', stroke: COL.water, 'stroke-width': 3 }));
  // Cave passage.
  s.append(svg('path', { d: `M182,${top + 30} Q220,${top + 60} 260,${top + 74} L300,${top + 82}`, fill: 'none', stroke: '#3a3532', 'stroke-width': 12, 'stroke-linecap': 'round' }));
  s.append(svg('path', { d: `M182,${top + 30} Q220,${top + 60} 260,${top + 74} L300,${top + 82}`, fill: 'none', stroke: COL.water, 'stroke-width': 3 }));
  // Spring and falls at the cliff.
  s.append(svg('path', { d: `M300,${top + 82} q10,0 12,10 l0,18`, fill: 'none', stroke: COL.water, 'stroke-width': 3 }));
  // Rain.
  for (const x of [24, 48, 72, 96, 216, 240, 264, 288]) s.append(line(x, 36, x - 4, 46, COL.water, 1.2));
  const tag = (x: number, y: number, a: string, b: string, anchor?: 'end') => s.append(
    label(x, y, a, { bold: true, size: 'small', anchor }), label(x, y + 12, b, { size: 'small', soft: true, anchor }));
  tag(60, top + 44, 'sinkhole', 'where a crack widened');
  tag(190, top + 14, 'a stream', 'that disappears');
  tag(176, top + 76, 'cave', 'dissolved by acid water', 'end');
  tag(318, top + 72, 'spring and falls', 'at the cliff face');
  s.append(label(16, top + 134, 'shale: water stops here', { size: 'small', fill: '#f4f1ea' }));
  return { node };
}

// slateColourStill (305): where a slate's colour comes from. Left, three
// patches of sea floor: where the water over the mud held oxygen, its iron
// rusted to hematite (red and purple slates); where rotting matter used the
// oxygen up, the iron stayed reduced and went into chlorite (green); where
// much carbon was buried, the mud stayed grey to black. Right, a green
// reduction spot: a ball of reduced mud in red mud, flattened into an ellipse
// by the squeeze that made the slate.
const SLATE = { red: '#8c3b32', purple: '#6b4a60', green: '#6f8a68', black: '#3d3c40' };
export function slateColourStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 250);
  s.append(label(16, 18, 'Where the colour of a slate comes from', { bold: true }));
  const cols: [number, string, string, string, number][] = [
    [16, SLATE.red, 'red, purple', 'hematite', 6],
    [88, SLATE.green, 'green', 'chlorite', 2],
    [160, SLATE.black, 'grey, black', 'carbon', 0],
  ];
  s.append(label(124, 40, 'On the sea floor', { bold: true, size: 'small', anchor: 'middle' }));
  cols.forEach(([x, fill, a, b, o2], i) => {
    s.append(svg('rect', { x, y: 50, width: 64, height: 70, fill: '#d6e6ef', stroke: COL.ink, 'stroke-width': 0.5 }));
    for (let k = 0; k < o2; k++) s.append(svg('circle', { cx: x + 10 + (k % 3) * 20, cy: 66 + Math.floor(k / 3) * 22, r: 3, fill: 'none', stroke: COL.water, 'stroke-width': 1.2 }));
    if (i > 0) for (let k = 0; k < (i === 2 ? 6 : 3); k++) s.append(svg('path', { d: `M${x + 8 + k * 9},${116 - (k % 2) * 3} q3,-4 6,0`, fill: 'none', stroke: '#5d4a32', 'stroke-width': 1.6 }));
    s.append(svg('rect', { x, y: 120, width: 64, height: 40, fill, stroke: COL.ink, 'stroke-width': 0.5 }));
    s.append(label(x + 32, 178, a, { bold: true, size: 'small', anchor: 'middle' }), label(x + 32, 191, b, { size: 'small', soft: true, anchor: 'middle' }));
  });
  s.append(label(16, 214, 'circles: oxygen in the water', { size: 'small', soft: true }));
  s.append(label(16, 228, 'brown marks: rotting plant matter', { size: 'small', soft: true }));
  // Reduction spot before and after the squeeze.
  s.append(label(316, 40, 'A green spot, squeezed', { bold: true, size: 'small', anchor: 'middle' }));
  s.append(svg('rect', { x: 246, y: 50, width: 60, height: 70, fill: SLATE.purple, stroke: COL.ink, 'stroke-width': 0.5 }));
  s.append(svg('circle', { cx: 276, cy: 85, r: 16, fill: SLATE.green }));
  s.append(svg('rect', { x: 326, y: 66, width: 60, height: 38, fill: SLATE.purple, stroke: COL.ink, 'stroke-width': 0.5 }));
  s.append(svg('ellipse', { cx: 356, cy: 85, rx: 24, ry: 8, fill: SLATE.green }));
  for (const y of [56, 114]) {
    const d = y < 85 ? 1 : -1;
    s.append(line(356, y - d * 10, 356, y, COL.ink, 1.6), svg('path', { d: `M352,${y - d * 4} L356,${y} L360,${y - d * 4}`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.6 }));
  }
  s.append(label(276, 138, 'in the mud', { bold: true, size: 'small', anchor: 'middle' }), label(276, 151, 'a ball', { size: 'small', soft: true, anchor: 'middle' }));
  s.append(label(356, 138, 'in the slate', { bold: true, size: 'small', anchor: 'middle' }), label(356, 151, 'flattened', { size: 'small', soft: true, anchor: 'middle' }));
  return { node };
}

// vugStill (306): a cavity in dolostone with quartz crystals. One that grew
// on the wall has a point only at its free end; one that grew loose in the
// cavity, held in soft clay or resting on a few contacts, has points at both
// ends. A black speck of hydrocarbon sits inside one crystal.
export function vugStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 250);
  s.append(label(16, 18, 'A cavity in the dolostone', { bold: true }));
  const g = svg('g', { transform: 'translate(0,34)' });
  s.append(g);
  g.append(svg('rect', { x: 16, y: 34, width: 368, height: 150, fill: '#a9a59c', stroke: COL.ink, 'stroke-width': 0.6 }));
  g.append(svg('path', { d: 'M70,110 Q80,54 170,52 Q270,46 316,86 Q340,140 280,160 Q190,176 110,164 Q60,150 70,110 Z', fill: '#4a4540', stroke: COL.ink, 'stroke-width': 0.8 }));
  // A crystal shape: a hexagonal prism seen side on, with one or two points.
  const crystal = (cx: number, cy: number, len: number, wid: number, rot: number, both: boolean) => {
    const h = len / 2, w = wid / 2, p = wid * 0.7;
    const d = both
      ? `M${-h - p},0 L${-h},${-w} L${h},${-w} L${h + p},0 L${h},${w} L${-h},${w} Z M${-h},${-w} L${-h},${w} M${h},${-w} L${h},${w}`
      : `M${-h},${-w} L${h},${-w} L${h + p},0 L${h},${w} L${-h},${w} M${h},${-w} L${h},${w}`;
    g.append(svg('path', { d, transform: `translate(${cx},${cy}) rotate(${rot})`, fill: 'rgba(235,240,244,0.85)', stroke: '#8fa3b3', 'stroke-width': 1.2 }));
  };
  crystal(110, 132, 30, 14, -40, false);
  crystal(150, 72, 26, 12, 70, false);
  crystal(292, 128, 28, 13, 200, false);
  crystal(214, 118, 52, 24, -12, true);
  g.append(svg('circle', { cx: 222, cy: 116, r: 2.6, fill: '#111' }));
  g.append(svg('path', { d: 'M150,160 Q214,146 270,158', fill: 'none', stroke: '#8c7a5a', 'stroke-width': 5, opacity: 0.8 }));
  const tag = (x: number, y: number, a: string, b: string, anchor?: 'middle' | 'end') => s.append(
    label(x, y, a, { bold: true, size: 'small', anchor }), label(x, y + 12, b, { size: 'small', soft: true, anchor }));
  tag(200, 232, 'grew loose in the cavity', 'a point at both ends', 'middle');
  s.append(line(208, 220, 212, 168, COL.soft, 1));
  tag(24, 40, 'grew from the wall', 'a point at the free end only');
  s.append(line(60, 56, 104, 156, COL.soft, 1));
  tag(376, 40, 'a black speck', 'of hydrocarbon, caught inside', 'end');
  s.append(line(330, 56, 224, 148, COL.soft, 1));
  return { node };
}

// goreStill (307): Gore Mountain garnet. Left, a garnet crystal the size of a
// hand or larger, dark red, ringed by a black rim of hornblende, in pale
// rock. Right, crushed garnet: it breaks along partings into flat plates
// with sharp edges, the shape that makes it cut; a beach sand grain is
// rounded for comparison.
export function goreStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 230);
  s.append(label(16, 18, 'Gore Mountain garnet', { bold: true }));
  s.append(svg('rect', { x: 16, y: 34, width: 200, height: 150, fill: '#cfcabb', stroke: COL.ink, 'stroke-width': 0.6 }));
  const rnd = makeRng(7);
  for (let k = 0; k < 70; k++) {
    const x = 22 + rnd() * 188, y = 40 + rnd() * 138;
    s.append(svg('rect', { x, y, width: 6, height: 3, fill: COL.hornblende, opacity: 0.6, transform: `rotate(${rnd() * 180},${x},${y})` }));
  }
  const gem = (cx: number, cy: number, r: number, fill: string) => {
    const pts = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.2; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(' ');
    s.append(svg('polygon', { points: pts, fill, stroke: COL.ink, 'stroke-width': 0.6 }));
  };
  gem(116, 108, 58, COL.hornblende);
  gem(116, 108, 46, COL.garnet);
  s.append(line(36, 172, 116, 172, COL.ink, 2), label(76, 166, 'about 10 cm', { size: 'small', anchor: 'middle' }));
  s.append(label(116, 200, 'a garnet in its black rim', { bold: true, size: 'small', anchor: 'middle' }), label(116, 213, 'of hornblende', { size: 'small', soft: true, anchor: 'middle' }));
  // Crushed grains.
  const plates = [[252, 70, 18], [292, 60, -10], [334, 76, 30], [262, 112, -24], [306, 104, 8], [350, 118, -36]];
  plates.forEach(([x, y, r]) => s.append(svg('polygon', { points: '-16,-5 14,-7 18,-1 13,6 -12,7 -19,1', transform: `translate(${x},${y}) rotate(${r})`, fill: COL.garnet, stroke: COL.ink, 'stroke-width': 0.6 })));
  s.append(label(300, 150, 'crushed garnet', { bold: true, size: 'small', anchor: 'middle' }), label(300, 163, 'flat plates, sharp edges', { size: 'small', soft: true, anchor: 'middle' }));
  s.append(svg('ellipse', { cx: 250, cy: 190, rx: 12, ry: 9, fill: COL.quartz, stroke: COL.ink, 'stroke-width': 0.6 }));
  s.append(label(268, 194, 'a sand grain: rounded', { size: 'small', soft: true }));
  return { node };
}
