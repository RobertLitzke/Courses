// Lesson 7: silk routes over 3,800 years. A slider steps through five
// periods. Gold dots are places where silkworms (or wild silk moths) were
// being used by then, and they accumulate; brown lines are the main overland
// routes, blue lines the main sea routes, dashed where traffic was thin. The
// point is that the network was many routes, that sea routes grew in
// importance, and that sericulture left China long before 1300.
// Goal 'mongol': the reader reaches the last period.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, slider } from './kit';
import { linen, LOOK, strand } from './look';
import { place, route, worldMap, type LonLat, type PlaceOptions } from './world';

const W = 400;
const MAP = worldMap({ lon: [-9, 144], lat: [-5, 56] }, W, undefined, 36);
const H = MAP.top + MAP.h + 32;

const P = {
  changan: [108.9, 34.3], luoyang: [112.4, 34.6], dunhuang: [94.7, 40.1], kashgar: [76.0, 39.5], khotan: [79.9, 37.1],
  samarkand: [67.0, 39.6], merv: [61.8, 37.6], ctesiphon: [44.6, 33.1], baghdad: [44.4, 33.3], antioch: [36.2, 36.2],
  tyre: [35.2, 33.3], constantinople: [29.0, 41.0], rome: [12.5, 41.9], alexandria: [29.9, 31.2], berenike: [35.5, 23.9],
  muziris: [76.2, 10.2], barygaza: [73.0, 21.7], harappa: [72.9, 30.6], guangzhou: [113.3, 23.1], quanzhou: [118.6, 24.9],
  calicut: [75.8, 11.3], hormuz: [56.5, 27.1], silla: [129.2, 35.8], nara: [135.8, 34.7], henan: [113.3, 34.8],
  cordoba: [-4.8, 37.9], lucca: [10.5, 43.8], tabriz: [46.3, 38.1],
} satisfies Record<string, LonLat>;

// Waypoints that keep the sea routes at sea.
const RED_SEA: LonLat[] = [P.berenike, [38.5, 19], [43.4, 12.6], [52, 13]];
const TO_INDIA: LonLat[] = [...RED_SEA, [66, 12], P.muziris];
const INDIA_TO_CHINA: LonLat[] = [P.muziris, [77.5, 7], [82, 5.5], [95, 6], [100.5, 3.5], [104.5, 1.5], [108, 9], [112, 18], P.guangzhou];
const GULF: LonLat[] = [P.baghdad, [47.8, 30.2], [51, 27.5], P.hormuz, [59, 23], [66, 17], P.calicut];
const LAND_HAN: LonLat[] = [P.changan, [103.8, 36.1], P.dunhuang, [89, 40.5], P.kashgar, P.samarkand, P.merv, P.ctesiphon, P.antioch, P.tyre];
const LAND_WEST: LonLat[] = [P.merv, P.tabriz, [38, 40], P.constantinople];

interface Period {
  name: string;
  /** Places using silkworms or wild silk by now (they stay once added). */
  silk: (keyof typeof P)[];
  land: { pts: LonLat[]; thin?: boolean }[];
  sea: { pts: LonLat[]; thin?: boolean }[];
  towns: (keyof typeof P)[];
  say: string;
}

export const PERIODS: readonly Period[] = [
  {
    name: 'About 2500 BC',
    silk: ['henan', 'harappa'],
    land: [], sea: [], towns: [],
    say: 'Silk from the domestic silkworm is already being made in the Yellow River valley. Far to the west, people of the Indus cities are using silk from wild moths. No long-distance silk trade is known yet.',
  },
  {
    name: 'About 100 BC to AD 100',
    silk: ['changan'],
    land: [{ pts: LAND_HAN }, { pts: [P.alexandria, P.berenike], thin: true }],
    sea: [{ pts: TO_INDIA }, { pts: [[66, 12], P.barygaza] }],
    towns: ['changan', 'dunhuang', 'samarkand', 'merv', 'tyre', 'rome', 'alexandria', 'muziris'],
    say: 'Han China pushes its garrisons west to Dunhuang. Silk passes from hand to hand through Central Asia and Parthian Persia, and Roman ships sail from Egyptian Red Sea ports to India on the monsoon. Rome buys silk without knowing how it is made.',
  },
  {
    name: 'About AD 300 to 600',
    silk: ['silla', 'nara', 'khotan', 'constantinople'],
    land: [{ pts: LAND_HAN }, { pts: LAND_WEST }],
    sea: [{ pts: TO_INDIA }, { pts: INDIA_TO_CHINA, thin: true }],
    towns: ['changan', 'dunhuang', 'khotan', 'samarkand', 'merv', 'ctesiphon', 'constantinople', 'muziris', 'guangzhou'],
    say: 'Sogdian merchants from Samarkand run much of the overland trade. Silkworms are raised in Korea, Japan and the oasis kingdom of Khotan, and in about 552 eggs reach Constantinople. China no longer has the only silkworms.',
  },
  {
    name: 'About 750 to 1000',
    silk: ['merv', 'baghdad', 'cordoba'],
    land: [{ pts: LAND_HAN, thin: true }],
    sea: [{ pts: INDIA_TO_CHINA }, { pts: GULF }, { pts: TO_INDIA, thin: true }],
    towns: ['changan', 'guangzhou', 'calicut', 'baghdad', 'constantinople', 'cordoba', 'samarkand'],
    say: 'After the An Lushan rebellion of 755 the Tang state stops paying its western garrisons in silk, and overland traffic thins. Ships from the Persian Gulf sail to Guangzhou and back. Silk is woven from Persia to Spain.',
  },
  {
    name: 'About 1300',
    silk: ['lucca'],
    land: [{ pts: LAND_HAN }, { pts: LAND_WEST }],
    sea: [{ pts: [...INDIA_TO_CHINA.slice(0, -2), [116, 21], P.quanzhou] }, { pts: GULF }, { pts: TO_INDIA }],
    towns: ['luoyang', 'quanzhou', 'calicut', 'hormuz', 'tabriz', 'constantinople', 'lucca', 'samarkand'],
    say: 'Under Mongol rule one empire spans most of the land route, and Italian merchants travel it. Quanzhou is one of the largest ports in the world. Italian cities such as Lucca now weave silk themselves, much of it from raw silk brought from the east and from southern Italy.',
  },
];

const NAMES: Partial<Record<keyof typeof P, string>> = {
  changan: "Chang'an", luoyang: 'Luoyang', dunhuang: 'Dunhuang', kashgar: 'Kashgar', khotan: 'Khotan', samarkand: 'Samarkand',
  merv: 'Merv', ctesiphon: 'Ctesiphon', baghdad: 'Baghdad', tyre: 'Tyre', constantinople: 'Constantinople', rome: 'Rome',
  alexandria: 'Alexandria', muziris: 'Muziris', guangzhou: 'Guangzhou', quanzhou: 'Quanzhou', calicut: 'Calicut',
  hormuz: 'Hormuz', cordoba: 'Córdoba', lucca: 'Lucca', tabriz: 'Tabriz',
};
/** Where each name goes from its dot; to the right if not here. */
const SET: Partial<Record<keyof typeof P, PlaceOptions>> = {
  changan: { dx: 2, dy: 16, anchor: 'middle' }, luoyang: { dx: 2, dy: -8, anchor: 'middle' }, dunhuang: { dx: 0, dy: -8, anchor: 'middle' }, khotan: { dx: 2, dy: 16, anchor: 'middle' },
  samarkand: { dx: 2, dy: -8, anchor: 'middle' }, merv: { dx: -4, dy: 17, anchor: 'middle' }, ctesiphon: { dx: -4, dy: 16, anchor: 'end' }, baghdad: { dx: -5, dy: 15, anchor: 'end' },
  tyre: { dx: -7, dy: -1, anchor: 'end' }, constantinople: { dx: 6, dy: -8, anchor: 'middle' }, rome: { dx: -6, dy: 0, anchor: 'end' }, alexandria: { dx: -7, dy: 8, anchor: 'end' },
  muziris: { dx: 8, dy: 3 }, calicut: { dx: 8, dy: 3 }, guangzhou: { dx: 7, dy: 10 }, quanzhou: { dx: 2, dy: 17, anchor: 'middle' }, hormuz: { dx: 6, dy: 15 }, lucca: { dx: -6, dy: -10, anchor: 'end' }, tabriz: { dx: 6, dy: 13 }, cordoba: { dx: 5, dy: 13 },
};

export const silkRoutesFigure = figure(['mongol'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 6);
  const layer = svg('g');
  f.svg.append(linen(W, H), MAP.base, layer);
  let at = 0;
  const gold = (x: number, y: number, r: number) => [svg('circle', { cx: x, cy: y, r, fill: COL.silk, opacity: 0.6 }), svg('circle', { cx: x, cy: y, r, fill: 'none', stroke: LOOK.deep(COL.silk), 'stroke-width': 1 })];

  const paint = () => {
    const p = PERIODS[at];
    const silk = [...new Set(PERIODS.slice(0, at + 1).flatMap((q) => q.silk))];
    const parts: SVGElement[] = [LOOK.ink(16, 25, p.name, { as: 'title' }), LOOK.soft(384, 25, `silk made in ${silk.length} places shown`, { anchor: 'end' })];
    for (const k of silk) parts.push(...gold(...MAP.xy(P[k]), 8.5));
    for (const [way, color] of [[p.land, COL.overland], [p.sea, COL.bysea]] as const) for (const r of way) parts.push(route(MAP, r.pts, color, r.thin ? 2 : 4.4, { thin: r.thin }));
    for (const k of p.towns) parts.push(place(MAP, P[k], NAMES[k] ?? k, SET[k]));
    // The key, under the map.
    const y = H - 12;
    parts.push(...gold(23, y - 4, 7), LOOK.soft(36, y, 'silk made'), strand(`M118,${y - 4} h18`, 4.4, COL.overland), LOOK.soft(144, y, 'by land'), strand(`M204,${y - 4} h18`, 4.4, COL.bysea), LOOK.soft(230, y, 'by sea'),
      svg('path', { d: `M284,${y - 4} h22`, stroke: LOOK.deep(COL.soft), 'stroke-width': 2, 'stroke-dasharray': '6 5', 'stroke-linecap': 'round' }), LOOK.soft(314, y, 'thin traffic'));
    redraw(layer, ...parts);
    f.readout.textContent = p.say;
    if (at === PERIODS.length - 1) t.done();
  };

  const s = slider('Period', { min: 0, max: PERIODS.length - 1, step: 1, value: 0, show: (v) => PERIODS[v].name, onInput: (v) => { at = v; paint(); }, color: 'silk' });
  f.controls.append(s.node);
  paint();
  return f.node;
});
