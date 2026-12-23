// Shared pieces for the maps of the North Pacific that other figures draw on:
// the ground colors, an arrowhead, and a plain west coast. The figures for why
// wind blows round a storm are in wind-map.ts and wind-turn.ts.

import { svg } from 'didactics/dom';
import { points, type P } from './draw';

/** The land on a weather map. */
export const MAP = '#eef0e6';
export const SEA = '#dbe9f2';

/** An arrowhead at the end of a path, pointing along its last step. */
export function head(path: P[], color: string, size = 7): SVGElement {
  const [x1, y1] = path[path.length - 1];
  const [x0, y0] = path[Math.max(0, path.length - 4)];
  const a = Math.atan2(y1 - y0, x1 - x0);
  const pt = (da: number, r: number): P => [x1 - Math.cos(a + da) * r, y1 - Math.sin(a + da) * r];
  return svg('polygon', { points: points([[x1, y1], pt(0.45, size), pt(-0.45, size)]), fill: color });
}

/** The North Pacific, schematically: x from 150° E to 110° W, y from 20° N to 65° N. */
export const pacificX = (lonW: number) => 400 - ((lonW - 110) / 100) * 400;
export const pacificY = (lat: number, top = 20, h = 200) => top + ((65 - lat) / 45) * h;

/** North America's west coast, schematically, from 22° N to 62° N (longitude °W by latitude). */
export const WEST_COAST: [number, number][] = [
  [110, 22], [112, 24], [114, 28], [116, 31], [117.5, 33], [120.5, 34.5], [122.5, 37.5], [124, 40.5], [124.2, 43], [124, 46], [124.7, 48.4], [128, 51], [131, 54], [135, 57], [140, 59.8], [146, 61], [152, 60], [158, 57], [166, 54],
];
/** North America, east of the coast; Asia and the Aleutians are left out, and the map runs off its west side. */
export function westCoast(top = 20, h = 200): SVGElement {
  const pts = WEST_COAST.map(([lon, lat]): P => [pacificX(lon), pacificY(lat, top, h)]);
  return svg('polygon', { points: points([...pts, [pts[pts.length - 1][0], top], [400, top], [400, top + h]]), fill: MAP, stroke: '#b9b28a', 'stroke-width': 1.2 });
}
