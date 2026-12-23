// The mouth of the Columbia from above (a still). What it is for: see how the
// jetties squeeze the river into one channel, and where the bar lies across
// it, in the way of the swell.

import { svg } from 'didactics/dom';
import { arrow } from 'didactics/draw';
import { COL } from './kit';
import { INK, LOOK } from './look';
import { box, rule } from './pieces';

const W = 400;

export const mouthStill = () => {
  const s = LOOK.still(W, 326);
  const { ink, soft, deep } = LOOK;
  const [sea, sand, works, wind, orange] = [COL.salt, COL.sediment, COL.works, COL.wind, COL.flow].map(deep);
  const over = { edge: '#d3e1e3' };
  const land = { fill: '#cfd8c6', stroke: INK.ink, 'stroke-width': 1.3, 'stroke-linejoin': 'round' };
  const spit = { fill: '#ecdcb8', stroke: sand, 'stroke-width': 1.3, 'stroke-linejoin': 'round' };
  const bar = (k: number) => svg('path', { d: `M${92 - 6 * k},${60 + 10 * k}C${52 + 9 * k},${92 + 4 * k} ${52 + 9 * k},${160 - 4 * k} ${94 - 6 * k},${196 - 10 * k}C${112 - 7 * k},${160 - 4 * k} ${112 - 7 * k},${96 + 4 * k} ${92 - 6 * k},${60 + 10 * k}Z`, fill: '#ecdcb8', stroke: sand, 'stroke-width': 1, 'stroke-dasharray': '4 3', opacity: k ? 0.95 : 0.6 });
  const jetty = (x1: number, y1: number, x2: number, y2: number) => [rule(x1, y1, x2, y2, '#ffffff', 8, { 'stroke-linecap': 'round' }), rule(x1, y1, x2, y2, COL.works, 5, { 'stroke-linecap': 'round' })];
  s.svg.append(
    // The sea in depth tints, shoaler toward the coast; the river in fresh blue.
    box(0, 0, W, 326, COL.salt, { opacity: 0.32 }), svg('path', { d: 'M46,0C24,90 24,200 60,326H400V0Z', fill: '#ffffff', opacity: 0.3 }), svg('path', { d: 'M132,0C112,60 116,240 100,326H400V0Z', fill: '#ffffff', opacity: 0.32 }),
    svg('path', { d: 'M192,86C250,92 320,80 400,88V224C320,220 260,230 192,212Z', fill: '#a5cbe0' }), svg('path', { d: 'M400,130C330,128 250,128 192,126V168C250,170 330,172 400,170Z', fill: '#7fb4d6', opacity: 0.7 }),
    bar(0), bar(1),
    // Washington to the north and Oregon to the south, their beaches in sand.
    svg('path', { d: 'M400,-4H172C166,24 160,44 174,62C182,72 192,74 202,84C252,90 322,78 400,86Z', ...land }), svg('path', { d: 'M172,-4C152,24 146,50 164,70L175,62C160,44 166,24 172,-4Z', ...spit }),
    svg('path', { d: 'M400,226C330,220 260,232 202,216C188,212 178,216 170,230C162,250 158,290 152,330H400Z', ...land }), svg('path', { d: 'M202,216C188,212 178,216 170,230C162,250 158,290 152,330H136C142,290 150,238 168,220C180,210 192,210 202,216Z', ...spit }),
    // The ship channel, dredged out between the jetties and across the bar.
    svg('path', { d: 'M400,150C330,148 240,146 172,143C142,141 122,133 104,128L6,121', fill: 'none', stroke: INK.ink, 'stroke-width': 1.5, 'stroke-dasharray': '7 5' }),
    ...jetty(176, 68, 124, 102), ...jetty(200, 83, 191, 102), ...jetty(178, 220, 94, 154),
    ink(300, 34, 'Washington', { as: 'title', anchor: 'middle' }), ink(300, 276, 'Oregon', { as: 'title', anchor: 'middle' }),
    ink(312, 116, 'Columbia River', { anchor: 'middle', color: deep(COL.water) }),
    ink(184, 56, 'Cape Disappointment'), ink(150, 46, 'Peacock Spit', { anchor: 'end', color: sand, ...over }),
    ink(126, 85, 'North Jetty', { anchor: 'end', color: works, ...over }), ink(200, 114, 'Jetty A', { color: works, edge: '#a5cbe0' }), ink(142, 205, 'South Jetty', { anchor: 'end', color: works, ...over }),
    ink(141, 262, 'Clatsop Spit', { anchor: 'end', color: sand, ...over }), ink(80, 224, 'the bar', { as: 'title', anchor: 'middle', color: sand, ...over }),
    ink(6, 142, 'ship'), ink(6, 157, 'channel'), ink(8, 316, 'Pacific Ocean', { as: 'title', color: sea }),
    ink(8, 22, 'swell', { color: wind }), arrow(10, 40, 48, 48, wind, 3), arrow(8, 248, 46, 238, wind, 3), arrow(8, 78, 46, 84, wind, 3),
    arrow(276, 188, 214, 186, orange, 3.4), ink(284, 192, 'ebb', { color: orange }),
    rule(384, 64, 384, 40, INK.ink, 1.4), svg('path', { d: 'M379,44l5,-9l5,9z', fill: INK.ink }), ink(384, 30, 'N', { anchor: 'middle' }),
    soft(392, 316, 'a sketch, not a chart', { anchor: 'end' }),
  );
  return { node: s.node };
};
