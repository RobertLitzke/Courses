// A plain world map for the trade figures: Natural Earth's 1:110m land
// outlines (public domain) in an equirectangular projection, cropped to the
// region a figure needs. No relief and no borders: the map is a backdrop for
// routes and places, so it stays quiet. Horizontal distances are stretched by
// cos(mid-latitude) so shapes look right in the middle of the crop. Land is a
// pale cloth laid on a cooler one, and a route is a yarn.

import { svg } from 'didactics/dom';
import land from '../data/land110.json';
import { linen, LOOK, strand } from './look';

export type LonLat = readonly [number, number];

export interface Crop {
  /** West and east edges, in degrees of longitude. */
  lon: readonly [number, number];
  /** South and north edges, in degrees of latitude. */
  lat: readonly [number, number];
}

export interface WorldMap {
  w: number;
  h: number;
  /** Where the map starts, down the drawing. */
  top: number;
  /** A longitude and latitude to drawing units. */
  xy: (p: LonLat) => [number, number];
  /** Sea and land, ready to append first. Built afresh for each drawing. */
  readonly base: SVGElement;
}

export const SEA = '#cddbe3';
export const LAND = '#f6f4ec';

/** The height a crop needs at width `w` so its shapes are not squashed. */
export function cropHeight(c: Crop, w: number): number {
  const mid = ((c.lat[0] + c.lat[1]) / 2) * (Math.PI / 180);
  return Math.round((w * (c.lat[1] - c.lat[0])) / ((c.lon[1] - c.lon[0]) * Math.cos(mid)));
}

let clips = 0;
export function worldMap(c: Crop, w: number, h = cropHeight(c, w), top = 0): WorldMap {
  const xy = ([lon, lat]: LonLat): [number, number] => [
    ((lon - c.lon[0]) / (c.lon[1] - c.lon[0])) * w,
    top + ((c.lat[1] - lat) / (c.lat[1] - c.lat[0])) * h,
  ];
  const near = (r: number[][]) => r.some(([lon, lat]) => lon >= c.lon[0] - 30 && lon <= c.lon[1] + 30 && lat >= c.lat[0] - 30 && lat <= c.lat[1] + 30);
  const rings = (land.rings as number[][][]).filter(near);
  const d = rings.map((r) => `M${r.map((p) => xy(p as unknown as LonLat).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`).join('');
  return {
    w, h, top, xy,
    get base() {
      const id = `world-${++clips}`;
      return svg('g', { class: 'world' },
        svg('clipPath', { id }, svg('rect', { x: 0, y: top, width: w, height: h })),
        svg('g', { 'clip-path': `url(#${id})` },
          svg('rect', { x: 0, y: top, width: w, height: h, fill: SEA }),
          svg('path', { d, fill: '#8fa5b3', opacity: 0.55, transform: 'translate(1 1.8)' }),
          svg('path', { d, fill: LAND, stroke: '#8798a5', 'stroke-width': 0.8, 'stroke-linejoin': 'round' }),
          linen(w, top + h)));
    },
  };
}

/** The path of a route along a list of places, its corners rounded. */
export function routePath(m: WorldMap, pts: readonly LonLat[]): string {
  const xy = pts.map(m.xy);
  let d = `M${xy[0][0].toFixed(1)} ${xy[0][1].toFixed(1)}`;
  for (let i = 1; i < xy.length; i++) {
    // Through the midpoints, so corners at each place are rounded.
    const [x0, y0] = xy[i - 1];
    const [x1, y1] = xy[i];
    d += i === xy.length - 1 ? ` Q${x0.toFixed(1)} ${y0.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}` : ` Q${x0.toFixed(1)} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`;
  }
  return d;
}

/** A route as a yarn `width` across, or as a running stitch where the traffic was thin. `arrow` puts a head at its end; `plain` is for people, who are never drawn as goods or yarn. */
export function route(m: WorldMap, pts: readonly LonLat[], color: string, width = 4.5, o: { thin?: boolean; arrow?: boolean; plain?: boolean } = {}): SVGElement {
  const d = routePath(m, pts);
  const [ax, ay] = m.xy(pts.at(-2)!);
  const [bx, by] = m.xy(pts.at(-1)!);
  const turn = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const r = 5 + width;
  return svg('g', {},
    o.thin
      ? svg('g', { fill: 'none', 'stroke-linecap': 'round' }, svg('path', { d, stroke: '#ffffff', 'stroke-width': width + 1.8, opacity: 0.55 }), svg('path', { d, stroke: LOOK.deep(color), 'stroke-width': width, 'stroke-dasharray': '6 5' }))
      : o.plain ? svg('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }) : strand(d, width, color),
    ...(o.arrow ? [svg('path', { d: `M${r},0 L${-r * 0.7},${-r * 0.75} L${-r * 0.3},0 L${-r * 0.7},${r * 0.75} Z`, transform: `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${turn.toFixed(1)})`, fill: LOOK.deep(color), stroke: LAND, 'stroke-width': 1.2, 'stroke-linejoin': 'round' })] : []));
}

export interface PlaceOptions {
  /** Where the name goes from the dot. */
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
  /** A line from the dot to a name set well away from it. */
  lead?: boolean;
  /** A quieter line under the name. */
  sub?: string;
  color?: string;
  r?: number;
}
/** A place: a dot and its name, to the right unless told otherwise. */
export function place(m: WorldMap, p: LonLat, name: string, o: PlaceOptions = {}): SVGElement {
  const [x, y] = m.xy(p);
  const [dx, dy] = [o.dx ?? 7, o.dy ?? 4];
  return svg('g', {},
    ...(o.lead ? [svg('path', { d: `M${x},${y} L${x + dx + (o.anchor === 'end' ? 3 : o.anchor === 'middle' ? 0 : -3)},${y + dy + (o.anchor === 'middle' ? (dy < 0 ? (o.sub ? 17 : 4) : -11) : -4)}`, stroke: LOOK.color.ink, 'stroke-width': 1.3 })] : []),
    svg('circle', { cx: x, cy: y, r: o.r ?? 3.4, fill: o.color ?? LOOK.color.ink, stroke: LAND, 'stroke-width': 1.2 }),
    LOOK.ink(x + dx, y + dy, name, { anchor: o.anchor, edge: LAND }),
    ...(o.sub ? [LOOK.soft(x + dx, y + dy + 14, o.sub, { anchor: o.anchor, edge: LAND })] : []));
}

/** A sewn-in label: a white plate with a stitched edge. */
export const plate = (x: number, y: number, w: number, h: number): SVGElement => svg('g', {},
  svg('rect', { x: x + 1, y: y + 1.6, width: w, height: h, rx: 3, fill: '#5b6a78', opacity: 0.35 }),
  svg('rect', { x, y, width: w, height: h, rx: 3, fill: '#fdfdfa' }),
  svg('rect', { x: x + 3, y: y + 3, width: w - 6, height: h - 6, rx: 1.5, fill: 'none', stroke: '#8798a5', 'stroke-width': 1, 'stroke-dasharray': '4 3' }));
