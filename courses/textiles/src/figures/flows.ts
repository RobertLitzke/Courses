// Lesson 13: cloth in the 18th-century Atlantic and Indian Ocean trades, as
// a still. The reader should be able to follow one bale of Indian cloth to
// London and on to West Africa, and see what was carried on each other side.
// Indian cloth went to London and on to West Africa, with Manchester
// imitations beside it; captives were carried from West Africa to the
// Americas; sugar and, later, raw cotton went to Britain. Gujarati cloth also
// went directly to East Africa. Each flow is a yarn with a number, and the
// numbers are read off below the map.

import { svg } from 'didactics/dom';
import { COL } from './kit';
import { LOOK, linen, strand } from './look';
import { LAND, place, route, worldMap, type LonLat } from './world';

const W = 400;
const MAP = worldMap({ lon: [-98, 88], lat: [-41, 60] }, W);
const ROW = 18;

/** `at` is where its number sits on the way. */
interface Flow { path: LonLat[]; color: string; text: string; at: LonLat; width: number }

export const FLOWS: readonly Flow[] = [
  { path: [[72.8, 19], [62, 8], [54, -8], [44, -30], [20, -39], [2, -30], [-13, -12], [-27, 8], [-27, 32], [-14, 46], [-3, 50.5]], color: COL.yarn, text: 'Indian cloth, shipped to London', at: [22, -36], width: 5 },
  { path: [[-3, 50], [-11, 40], [-19, 24], [-15, 8], [-3, 5]], color: COL.yarn, text: 'the same cloth, sent on to West Africa', at: [-17.6, 26], width: 5 },
  { path: [[0, 51], [-6, 40], [-13, 24], [-8, 9], [2, 6]], color: COL.overland, text: 'Manchester imitations of it', at: [-8, 38], width: 4 },
  { path: [[0, 3], [-30, 2], [-58, 13], [-72, 19]], color: COL.enslaved, text: 'captives, taken to the Americas', at: [-42, 5.5], width: 5 },
  { path: [[-70, 24], [-52, 36], [-26, 48], [-6, 52]], color: COL.gold, text: 'sugar, and later raw cotton, to Britain', at: [-48, 38.5], width: 5 },
  { path: [[69, 22], [58, 10], [42, -3]], color: COL.yarn, text: 'Gujarati cloth to East Africa', at: [57, 9.6], width: 4 },
];

export function flowsStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, MAP.h + FLOWS.length * ROW + 14);
  s.append(linen(W, MAP.h + FLOWS.length * ROW + 14), MAP.base);
  for (const f of FLOWS) s.append(route(MAP, f.path, f.color, f.width, { arrow: true, plain: f.color === COL.enslaved }));
  const badge = (x: number, y: number, n: number, color: string) => [svg('circle', { cx: x, cy: y, r: 8.4, fill: '#ffffff', stroke: LOOK.deep(color), 'stroke-width': 1.8 }), LOOK.ink(x, y + 4.4, String(n), { anchor: 'middle', color: LOOK.deep(color) })];
  s.append(place(MAP, [-0.1, 51.5], 'London', { dx: 7, dy: -3 }), place(MAP, [72.8, 19], 'India', { dx: -2, dy: -12, anchor: 'middle' }));
  for (const [p, text] of [[[15, 15], 'West Africa'], [[-73, 40.5], 'Americas'], [[21, -9], 'East Africa']] as const) {
    const [x, y] = MAP.xy(p);
    s.append(LOOK.ink(x, y, text, { anchor: 'middle', edge: LAND }));
  }
  FLOWS.forEach((f, i) => {
    const y = MAP.h + 18 + i * ROW;
    s.append(...badge(...MAP.xy(f.at), i + 1, f.color), LOOK.ink(24, y, String(i + 1), { anchor: 'end', color: LOOK.deep(f.color) }), f.color === COL.enslaved ? svg('path', { d: `M36,${y - 4} h26`, stroke: f.color, 'stroke-width': f.width, 'stroke-linecap': 'round' }) : strand(`M36,${y - 4} h26`, f.width, f.color), LOOK.ink(74, y, f.text));
  });
  return { node };
}
