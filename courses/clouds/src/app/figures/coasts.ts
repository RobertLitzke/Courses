// Real coastlines for the course's small maps: Natural Earth's 1:110m land
// (public domain), simplified, on a plain grid of longitude and latitude.
// Give a crop and a box; longitudes may run past 180 so that the Pacific can
// sit in the middle.

import { svg } from 'didactics/dom';
import coasts from '../../data/coasts.json';
import type { Pt } from './look';

export interface MapBox {
  /** West and east edges, degrees east, the east one the larger (170 to 250 is across the Pacific). */
  lon: readonly [number, number];
  /** South and north edges. */
  lat: readonly [number, number];
  x: number; y: number; w: number; h: number;
}

let made = 0;

export function seaMap(o: MapBox, land: string, edge: string): { xy: (lon: number, lat: number) => Pt; land: SVGElement } {
  const xy = (lon: number, lat: number): Pt => [o.x + ((lon - o.lon[0]) / (o.lon[1] - o.lon[0])) * o.w, o.y + ((o.lat[1] - lat) / (o.lat[1] - o.lat[0])) * o.h];
  const id = `coast${++made}`;
  const d: string[] = [];
  for (const turn of [-360, 0, 360]) {
    for (const ring of coasts.rings) {
      const pts: Pt[] = [];
      for (let i = 0; i < ring.length; i += 2) pts.push(xy(ring[i] + turn, ring[i + 1]));
      if (pts.every(([x]) => x < o.x) || pts.every(([x]) => x > o.x + o.w)) continue;
      d.push(`M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`);
    }
  }
  return {
    xy,
    land: svg('g', {},
      svg('clipPath', { id }, svg('rect', { x: o.x, y: o.y, width: o.w, height: o.h })),
      svg('path', { d: d.join(''), fill: land, stroke: edge, 'stroke-width': 1, 'stroke-linejoin': 'round', 'clip-path': `url(#${id})` })),
  };
}
