// Why steady rain needs new air all the time: how little water a cloud holds
// against what a storm drops, and the storm as a conveyor.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { COL, type FigureFactory } from './kit';
import { along, sheetCloud } from './layer-art';
import { INK, LOOK, bands, blend, type Pt } from './look';
import { bend, earth, flow, rainfall } from './storm-art';

const [orange, blue] = [LOOK.deep(COL.parcel), LOOK.deep(COL.blue)];

export const cloudWaterDiagram: FigureFactory = () => {
  const [W, H, FLOOR, PER] = [400, 292, 216, 10];
  const d = LOOK.still(W, H);
  const water = blend([0, 0, 0, 1], [[0, '#5b8fdc'], [1, '#2f5fb4']]);
  const bar = (x: number, tall: number) => svg('rect', { x: x - 27, y: FLOOR - tall, width: 54, height: tall, fill: water.fill });
  const say = (x: number, value: string, y: number, ...rows: string[]) => [LOOK.ink(x, y, value, { as: 'figure', anchor: 'middle', color: blue }), ...rows.map((r, i) => LOOK.ink(x, FLOOR + 20 + i * 16, r, { anchor: 'middle' }))];
  const gap = (dy: number): Pt[] => [[298, FLOOR - 92 + dy], [312, FLOOR - 98 + dy], [334, FLOOR - 91 + dy], [364, FLOOR - 97 + dy]];
  d.svg.append(
    water.node, line(12, FLOOR, 388, FLOOR, INK.ink, 1.6),
    // Ten units of bar to a millimeter of water.
    svg('rect', { x: 39, y: FLOOR - 0.2 * PER, width: 54, height: 0.2 * PER, fill: blue }), bar(198, 12.5 * PER), bar(331, 168),
    svg('path', { d: `M${[...gap(0), ...gap(9).reverse()].map((p) => p.join(',')).join('L')}Z`, fill: '#ede2e6' }),
    ...say(66, '0.2 mm', FLOOR - 40, 'all the water in a', 'cloud layer', '1 km deep'),
    LOOK.soft(66, FLOOR - 22, 'this thin line', { anchor: 'middle' }), line(66, FLOOR - 17, 66, FLOOR - 5, INK.soft, 1.2),
    ...say(198, '10 to 15 mm', FLOOR - 125 - 28, 'a day of steady', 'rain from a', 'passing storm'), LOOK.soft(198, FLOOR - 133, 'about 60 clouds’ worth', { anchor: 'middle' }),
    ...say(331, '250 mm', FLOOR - 168 - 10, 'a whole year', 'in the dry', 'Columbia Basin'),
    LOOK.cream(331, FLOOR - 128, 'cut', { anchor: 'middle' }), LOOK.cream(331, FLOOR - 113, 'short', { anchor: 'middle' }), ...['20', 'storm', 'days'].map((r, i) => LOOK.cream(331, FLOOR - 48 + i * 16, r, { anchor: 'middle' })),
  );
  return { node: d.node };
};

export const conveyorDiagram: FigureFactory = () => {
  const [W, H, GROUND] = [400, 300, 250];
  const d = LOOK.still(W, H);
  const top = along(96, 294, (x) => 112 - 48 * Math.max(0, Math.sin(((x - 96) / 198) * Math.PI)) ** 0.4 - 5 * Math.abs(Math.sin(x / 15)), 5);
  const base = along(96, 294, (x) => 146 - 34 * Math.max(0, 1 - (x - 96) / 24) ** 2 - 34 * Math.max(0, 1 - (294 - x) / 24) ** 2, 6);
  const gauge = (x: number, mm: number, when: string) => [
    svg('rect', { x: x - 11, y: GROUND - 72, width: 22, height: 72, fill: '#ffffff', 'fill-opacity': 0.75 }), svg('rect', { x: x - 11, y: GROUND - mm * 5, width: 22, height: mm * 5, fill: COL.rain }),
    svg('path', { d: `M${x - 11},${GROUND - 74}V${GROUND}H${x + 11}V${GROUND - 74}`, fill: 'none', stroke: INK.ink, 'stroke-width': 1.5 }),
    LOOK.ink(x, GROUND - 80, `${mm}`, { anchor: 'middle', color: blue }), LOOK.cream(x, GROUND + 19, when, { anchor: 'middle' }),
  ];
  d.svg.append(
    bands(W, GROUND), earth(W, GROUND, H),
    LOOK.ink(12, 28, 'A conveyor, not a bucket', { as: 'title' }),
    rainfall(124, 262, 146, GROUND - 2, { slant: -6, step: 8, color: blue, opacity: 0.65 }),
    sheetCloud(top, base, 0.85),
    flow([...along(-6, 60, (x) => 224 - x * 0.05, 8), ...bend([68, 220], [112, 214], [138, 128])], orange, 8),
    flow([...along(-6, 40, (x) => 192 - x * 0.05, 8), ...bend([46, 189], [88, 184], [116, 122])], orange, 8),
    flow(bend([274, 92], [320, 62], [388, 62]), INK.soft, 7),
    LOOK.ink(10, 126, 'new moist air'), LOOK.ink(10, 142, 'keeps coming'),
    LOOK.ink(388, 48, 'dried air leaves', { anchor: 'end' }),
    LOOK.cream(196, 108, 'holds only 0.2 mm', { anchor: 'middle', edge: '#4d3f78' }), LOOK.cream(196, 124, 'at any moment', { anchor: 'middle', edge: '#4d3f78' }),
    ...gauge(302, 1, '1 h'), ...gauge(338, 6, '6 h'), ...gauge(374, 12, '12 h'),
    LOOK.ink(390, 140, 'rain so far, mm', { anchor: 'end', color: blue }),
    LOOK.cream(12, GROUND + 19, 'the Pacific is upwind'), LOOK.pale(12, GROUND + 36, 'in 12 hours the cloud’s water is replaced 60 times'),
  );
  return { node: d.node };
};
