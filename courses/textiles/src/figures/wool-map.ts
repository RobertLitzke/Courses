// Lesson 10: where England's wool went in the 14th century. The reader should
// be able to see how close the best wool was to the cloth towns, and how far
// the finest went on. A still map: the wool regions, the export ports, the
// Calais staple, the Flemish cloth towns, and the routes to Florence overland
// through France and by sea in Italian galleys. The thickness of a yarn shows
// roughly how much went each way.

import { svg } from 'didactics/dom';
import { COL } from './kit';
import { LOOK, strand } from './look';
import { LAND, place, route, worldMap, type LonLat, type PlaceOptions } from './world';

const W = 400;
const MAP = worldMap({ lon: [-8, 15], lat: [42.6, 54.4] }, W);
const H = MAP.h + 50;

const AT = {
  cotswolds: [-1.9, 51.8], lincs: [-0.4, 53.2], marches: [-2.9, 52.3], london: [-0.1, 51.5], boston: [0.0, 53.0],
  southampton: [-1.4, 50.9], calais: [1.86, 50.95], bruges: [3.22, 51.21], ghent: [3.72, 51.05], ypres: [2.88, 50.85],
  dordrecht: [4.67, 51.81], troyes: [4.07, 48.3], florence: [11.25, 43.77], genoa: [8.93, 44.4],
} satisfies Record<string, LonLat>;

const NAMES: [keyof typeof AT, string, PlaceOptions][] = [
  ['london', 'London', { dx: -7, dy: 1, anchor: 'end' }], ['boston', 'Boston', { dx: 6, dy: -7 }], ['southampton', 'Southampton', { dx: -7, dy: 9, anchor: 'end' }],
  ['calais', 'Calais', { dx: -16, dy: 25, anchor: 'end', lead: true, sub: 'the staple' }],
  ['dordrecht', 'Dordrecht', { dx: 7, dy: -3 }], ['bruges', 'Bruges', { dx: 48, dy: 3, lead: true }], ['ghent', 'Ghent', { dx: 50, dy: 16, lead: true }], ['ypres', 'Ypres', { dx: 40, dy: 29, lead: true }],
  ['troyes', 'Troyes', { dx: 9 }], ['florence', 'Florence', { dx: -4, dy: 18, anchor: 'middle' }], ['genoa', 'Genoa', { dx: -8, dy: 10, anchor: 'end' }],
];

export function woolMapStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H);
  s.append(MAP.base);
  const country = (x: number, y: number, rx: number, ry: number) => svg('ellipse', { cx: x, cy: y, rx, ry, fill: COL.fibre, opacity: 0.42 });
  for (const k of ['cotswolds', 'lincs', 'marches'] as const) s.append(country(...MAP.xy(AT[k]), 19, 13));
  s.append(
    route(MAP, [AT.london, [2.2, 52.1], AT.dordrecht], COL.fibre, 2.6, { thin: true }),
    route(MAP, [AT.calais, [2.6, 51.0], AT.bruges], COL.fibre, 4.5),
    route(MAP, [AT.boston, [1.6, 52.7], [2.8, 51.9], AT.bruges], COL.fibre, 7),
    route(MAP, [AT.london, [1.0, 51.5], AT.calais], COL.fibre, 8),
    route(MAP, [AT.bruges, [4.2, 49.8], AT.troyes, [6.5, 46.5], [9.2, 45.5], AT.genoa, AT.florence], COL.overland, 4),
    route(MAP, [AT.southampton, [-3, 50.2], [-5.6, 49.4], [-6.6, 47.8], [-7, 45.6]], COL.bysea, 3, { thin: true, arrow: true }),
  );
  for (const [k, name, o] of NAMES) s.append(place(MAP, AT[k], name, o));
  const [, gy] = MAP.xy([-7, 45.2]);
  s.append(LOOK.ink(12, gy + 14, 'Italian galleys', { edge: LAND }), LOOK.soft(12, gy + 28, 'round Spain to Italy', { edge: LAND }));
  // The key, under the map.
  const [y, y2] = [MAP.h + 19, MAP.h + 38];
  s.append(country(26, y - 4, 11, 7), LOOK.soft(46, y, 'best wool country'), strand(`M196,${y - 4} h24`, 7, COL.fibre), LOOK.soft(230, y, 'raw wool shipped'),
    strand(`M16,${y2 - 4} h22`, 4, COL.overland), LOOK.soft(46, y2, 'overland to Italy'), LOOK.soft(196, y2, 'thicker yarn: more wool'));
  return { node };
}
