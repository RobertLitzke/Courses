// Where seeding can help, by temperature and so by height. What the reader
// should work out: only clouds between about −5 and −25 °C have liquid water
// and too little ice, and how high that is depends on the season.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { COL, deg, height, type FigureFactory } from './kit';
import { along, sheetCloud } from './layer-art';
import { INK, LOOK, heap } from './look';
import { JUST_RIGHT, TOO_MUCH } from './seed-art';

export const seedWindowDiagram: FigureFactory = (ctx) => {
  const [W, H, BX] = [400, 358, 140];
  const metric = ctx.save.units === 'metric';
  const Y = (c: number) => 26 + ((c + 50) / 60) * 306;
  const d = LOOK.still(W, H);
  const band = (from: number, to: number, fill: string, says: string[], color: string) => {
    const mid = (Y(from) + Y(to)) / 2 - ((says.length - 1) * 15) / 2 + 4;
    return [
      svg('rect', { x: BX, y: Y(to), width: W - BX, height: Y(from) - Y(to) + 0.5, fill }),
      ...says.map((s, i) => LOOK.ink(BX + 8, mid + i * 15, s, { color: LOOK.deep(color), edge: fill })),
    ];
  };
  // How high each temperature is, in summer (warm ground) and in winter (0 °C at the ground).
  const heights = (x: number, groundC: number, season: string) => [
    LOOK.ink(x < 20 ? x : x + 5, 17, season),
    line(x + 4, Y(Math.min(10, groundC)), x + 4, Y(-50), INK.ink, 1.3),
    ...(metric ? [0, 2000, 4000, 6000, 8000, 10000] : [0, 3048, 6096, 9144]).flatMap((m) => {
      const c = groundC - 6.5 * (m / 1000);
      return c <= 10 && c >= -50 ? [line(x, Y(c), x + 8, Y(c), INK.ink, 1.3), LOOK.soft(x + 11, Y(c) + 4, m ? (metric ? `${m / 1000} km` : height(m, 'imperial').replace(',000 ft', 'k ft')) : 'ground')] : [];
    }),
  ];
  const name = (c: number, text: string) => LOOK.ink(W - 8, Y(c), text, { anchor: 'end' });
  const wisp = (x: number, y: number) => svg('path', { d: `M${x},${y}q14,-7 34,-6M${x + 6},${y + 6}q16,-8 40,-5M${x + 18},${y + 9}q12,-5 30,-3`, fill: 'none', stroke: '#8fa2cf', 'stroke-width': 2.4, 'stroke-linecap': 'round' });
  d.svg.append(
    ...band(10, 0, '#f8cdb8', ['above 0 °C:', 'nothing to freeze'], COL.parcel),
    ...band(0, -5, '#f6dfa6', ['0 to −5 °C: dry ice only'], '#8a5a00'),
    ...band(-5, -25, JUST_RIGHT, ['−5 to −25 °C:', 'the seeding window', 'supercooled water,', 'little ice of its own'], '#1f6b45'),
    ...band(-25, -38, TOO_MUCH, ['−25 to −38 °C: natural specks', 'take over, more so the colder'], COL.env),
    ...band(-38, -50, '#f3f6fd', ['below −38 °C:', 'all ice'], COL.ink),
    ...[10, 0, -10, -20, -30, -40, -50].map((c) => LOOK.soft(BX - 5, Y(c) + 4, deg(c).replace(' °C', ''), { anchor: 'end' })),
    ...heights(8, 20, 'summer'), ...heights(58, 0, 'winter'),
    LOOK.soft(8, 349, 'summer ground: 20 °C, below here'),
    LOOK.ink(BX, 17, 'the cloud’s temperature, °C'),
    heap(350, Y(5), 17, 22, 6), name(7.8, 'summer cumulus'),
    sheetCloud(along(312, 392, (x) => Y(-11) + Math.sin(x / 8) * 1.6), along(312, 392, (x) => Y(-8.6) + Math.sin(x / 6)), 0.4), name(-5.8, 'winter fog, stratus'),
    ...[318, 341, 364, 386].map((x, i) => heap(x, Y(-18), 13, 11, 3 + i)), name(-14.6, 'winter altocumulus'),
    wisp(334, Y(-46.6)), name(-40.4, 'cirrus'),
  );
  return { node: d.node };
};
