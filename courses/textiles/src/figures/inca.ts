// Lesson 11: the Inca road and storehouse map, as a still. The reader should
// be able to see that the big stores stood along the roads that moved cloth
// and armies. It shows the two trunk roads of the Qhapaq Ñan, Cusco, and the
// big storehouse sites, sized by how many qullqa they had.

import { svg } from 'didactics/dom';
import { COL } from './kit';
import { LOOK, strand } from './look';
import { LAND, place, route, SEA, worldMap, type LonLat, type PlaceOptions } from './world';

const W = 400;
const MAP = worldMap({ lon: [-84, -60], lat: [-23, 1] }, W);

const AT = {
  quito: [-78.5, -0.2], tumbes: [-80.45, -3.57], caxas: [-79.6, -5.1], cajamarca: [-78.5, -7.16], huanuco: [-76.6, -9.87],
  xauxa: [-75.5, -11.8], cusco: [-71.97, -13.53], titicaca: [-69.4, -15.8], cotapachi: [-66.2, -17.4], santiago: [-70.65, -33.45],
  paracas: [-76.25, -13.8], wari: [-74.2, -13.06], chincha: [-76.13, -13.4], arequipa: [-71.5, -16.4], atacama: [-68.2, -22.9],
  pachacamac: [-76.9, -12.25], trujillo: [-79.03, -8.1], maule: [-72.3, -35.3],
} satisfies Record<string, LonLat>;

/** Storehouse counts at a few excavated sites (rounded). */
export const STOREHOUSES: readonly { at: keyof typeof AT; name: string; n: number }[] = [
  { at: 'cotapachi', name: 'Cotapachi', n: 2400 },
  { at: 'xauxa', name: 'Hatun Xauxa', n: 2000 },
  { at: 'huanuco', name: 'Huánuco Pampa', n: 500 },
];

export function incaMapStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, MAP.h);
  s.append(MAP.base);
  for (const st of STOREHOUSES) {
    const [x, y] = MAP.xy(AT[st.at]);
    s.append(svg('circle', { cx: x, cy: y, r: Math.sqrt(st.n) / 2.4, fill: COL.gold, opacity: 0.5 }), svg('circle', { cx: x, cy: y, r: Math.sqrt(st.n) / 2.4, fill: 'none', stroke: LOOK.deep(COL.gold), 'stroke-width': 1 }));
  }
  s.append(
    route(MAP, [AT.pachacamac, AT.xauxa], COL.overland, 1.8, { thin: true }),
    route(MAP, [AT.chincha, AT.cusco], COL.overland, 1.8, { thin: true }),
    route(MAP, [AT.titicaca, AT.cotapachi], COL.overland, 3.4),
    route(MAP, [AT.tumbes, AT.trujillo, AT.pachacamac, AT.chincha, [-74, -15.8], [-71.5, -17.6], [-70.3, -20], [-70.2, -23.6]], COL.overland, 4),
    route(MAP, [AT.quito, AT.caxas, AT.cajamarca, AT.huanuco, AT.xauxa, AT.cusco, AT.titicaca, [-67.5, -19], AT.atacama, [-67.6, -23.6]], COL.overland, 5.5),
  );
  const names: [keyof typeof AT, string, PlaceOptions][] = [
    ['quito', 'Quito', { dx: 9 }], ['caxas', 'Caxas', { dx: 9, dy: 2 }], ['cajamarca', 'Cajamarca', { dx: 9, dy: 2 }], ['huanuco', 'Huánuco Pampa', { dx: 15, dy: -2, sub: 'about 500 storehouses' }],
    ['xauxa', 'Hatun Xauxa', { dx: 24, dy: -4, sub: 'about 2,000' }], ['cusco', 'Cusco', { dx: 9, dy: 0 }], ['titicaca', 'Lake Titicaca', { dx: 9, dy: -5 }],
    ['cotapachi', 'Cotapachi', { dx: 25, dy: -2, sub: 'about 2,400' }],
    ['paracas', 'Paracas', { dx: -10, dy: 6, anchor: 'end' }], ['wari', 'Wari', { dx: 1, dy: 18, anchor: 'middle' }],
  ];
  for (const [k, name, o] of names) s.append(place(MAP, AT[k], name, k === 'paracas' || k === 'wari' ? { ...o, color: '#ffffff' } : o));
  // The older places are open rings, not Inca sites.
  for (const k of ['paracas', 'wari'] as const) { const [x, y] = MAP.xy(AT[k]); s.append(svg('circle', { cx: x, cy: y, r: 3.6, fill: '#ffffff', stroke: LOOK.color.ink, 'stroke-width': 1.6 })); }
  const [, sy] = MAP.xy([0, -22.6]);
  s.append(LOOK.soft(W - 10, sy, 'on to central Chile', { anchor: 'end', edge: LAND }));
  const ky = MAP.h - 92;
  s.append(
    strand(`M16,${ky} h24`, 5.5, COL.overland), LOOK.soft(50, ky + 4, 'the two trunk roads', { edge: SEA }),
    svg('path', { d: `M16,${ky + 20} h26`, stroke: LOOK.deep(COL.overland), 'stroke-width': 1.8, 'stroke-dasharray': '6 5', 'stroke-linecap': 'round' }), LOOK.soft(50, ky + 24, 'a link between them', { edge: SEA }),
    svg('circle', { cx: 28, cy: ky + 40, r: 9, fill: COL.gold, opacity: 0.5 }), svg('circle', { cx: 28, cy: ky + 40, r: 9, fill: 'none', stroke: LOOK.deep(COL.gold) }), LOOK.soft(50, ky + 44, 'storehouses, by count', { edge: SEA }),
    svg('circle', { cx: 28, cy: ky + 60, r: 3.6, fill: '#ffffff', stroke: LOOK.color.ink, 'stroke-width': 1.6 }), LOOK.soft(50, ky + 64, 'an older culture', { edge: SEA }),
  );
  return { node };
}
