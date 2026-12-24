// Maps for a week of winter rain on the Pacific Northwest: the jet stream and
// the Pacific High swinging north and south through the year, and Seattle's
// rain with them; a river of vapor reaching from the tropics to the coast; and
// the band of showers where the wind meets itself behind the Olympics. What
// happens on the mountains is in mountain-rain.ts.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { MONTHS, SEATTLE_MM, jetLatitude, pacificHigh, winterness } from '../../core/rivers';
import { smooth } from '../../../../../models/diagram-art/src/lines';
import { seaMap } from './coasts';
import { redraw } from './draw';
import { letter } from './front-art';
import { frontLine } from './front-marks';
import { SEA } from './hurricane-art';
import { COL, figure, slider, type FigureFactory } from './kit';
import { INK, LOOK, blend, type Pt } from './look';
import { rainDepth } from './range';
import { bend, flow } from './storm-art';
import { whirl } from './tornado';

const LAND = '#efe6d6';
const place = (p: Pt, name: string, o: { dx?: number; dy?: number; anchor?: 'start' | 'end' } = {}) => [
  svg('circle', { cx: p[0], cy: p[1], r: 4, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.3 }),
  LOOK.ink(p[0] + (o.dx ?? 8), p[1] + (o.dy ?? 4), name, { anchor: o.anchor }),
];

// ---- The storm track through the year ---------------------------------------
// What the reader should work out: the wet months are the ones when the jet
// stream points at Seattle, and the dry ones are when the High is in the way.

export const stormTrackFigure = figure(['seasons'], (ctx, t) => {
  const [W, H, MAPH, BASE] = [400, 330, 210, 310];
  const f = LOOK.frame(W, H, 4);
  const units = ctx.save.units;
  const map = seaMap({ lon: [158, 258], lat: [20, 70], x: 0, y: 0, w: W, h: MAPH }, LAND, '#ffffff');
  const seattle = map.xy(237.7, 47.6);
  const g = svg('g');
  const x = (i: number) => 12 + i * 31.6;
  const mmY = (mm: number) => mm * 0.42;
  f.svg.append(
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: SEA.lit }), map.land,
    ...[30, 40, 50, 60].flatMap((lat) => { const y = map.xy(160, lat)[1]; return [line(0, y, W, y, '#ffffff', 1, { opacity: 0.5 }), LOOK.soft(6, y - 4, `${lat}° N`, { color: INK.ink })]; }),
    g, line(8, BASE, W - 8, BASE, INK.ink, 1.3),
    ...MONTHS.map((m, i) => LOOK.soft(x(i) + 13, BASE + 15, m[0], { anchor: 'middle' })),
  );
  let month = 7;
  const seen = { dry: false, wet: false };
  const paint = () => {
    const hi = pacificHigh(month);
    const jet = jetLatitude(month);
    const w = winterness(month);
    const path = Array.from({ length: 49 }, (_, i): Pt => { const lon = 168 + i * 1.54; return map.xy(lon, jet + 3 * Math.sin((lon - 150) / 14)); });
    const h = map.xy(218, hi.lat);
    const mm = SEATTLE_MM[month - 1];
    const size = 0.42 + 0.58 * hi.size;
    redraw(g,
      ...[1, 0.74, 0.48].map((k) => svg('ellipse', { cx: h[0], cy: h[1], rx: 66 * size * k, ry: 37 * size * k, fill: COL.sun, opacity: 0.24 })),
      letter(h[0], h[1], 'H'),
      LOOK.ink(h[0], h[1] + 26, w < 0.3 ? 'in the way' : w > 0.7 ? 'small, far south' : '', { anchor: 'middle', color: LOOK.deep(COL.blue) }),
      flow(path, COL.env, 9 + w * 8),
      ...[11, 22, 33].flatMap((i) => { const [a, b] = [path[i][0], path[i][1] - 25]; return [whirl(a, b, 15, 13, -1, COL.red, 3, i), LOOK.ink(a, b + 5, 'L', { anchor: 'middle', color: LOOK.deep(COL.red) })]; }),
      LOOK.ink(52, path[4][1] + 24, 'the jet stream', { color: LOOK.deep(COL.env) }),
      ...place(seattle, 'Seattle', { dy: Math.abs(path[44][1] - seattle[1]) < 16 ? 26 : 4 }),
      LOOK.ink(12, 227, 'Seattle’s rain, month by month'),
      ...SEATTLE_MM.map((v, i) => svg('rect', { x: x(i), y: BASE - mmY(v), width: 26, height: mmY(v), fill: i === month - 1 ? COL.blue : '#a9bfe2' })),
      LOOK.ink(Math.min(380, Math.max(22, x(month - 1) + 13)), BASE - mmY(mm) - 5, rainDepth(mm, units), { anchor: month > 10 ? 'end' : month < 2 ? 'start' : 'middle', color: LOOK.deep(COL.blue), ...(mm > 140 ? { edge: '#f0e3e8' } : {}) }),
    );
    if (mm < 30) seen.dry = true;
    if (mm === Math.max(...SEATTLE_MM)) seen.wet = true;
    const why = w > 0.7
      ? 'The jet stream has swung south and runs straight at the coast, bringing a new low every day or two. The High has shrunk and slipped south, out of the way.'
      : w < 0.3
        ? 'The High is big and has moved north, and the jet stream and its lows pass far to the north, over Alaska. The coast is dry.'
        : month < 7
          ? 'The High is growing and moving north, nudging the jet stream and its lows away from the coast.'
          : 'The High is shrinking and the jet stream is sliding south again, and the lows with it.';
    f.readout.textContent = `${MONTHS[month - 1]}: about ${rainDepth(mm, units)} of rain in Seattle. ${why}`;
    if (t.goal === 'seasons' && seen.dry && seen.wet) t.done();
  };
  f.controls.append(slider('Month', 1, 12, 1, month, (v) => MONTHS[v - 1], (v) => { month = v; paint(); }, 'ink').node);
  paint();
  return f.node;
});

// ---- An atmospheric river ---------------------------------------------------
// What the reader should work out: the vapor comes a long way in a narrow
// band, drawn up just ahead of a low's cold front and aimed at one coast.

export const atmosphericRiverDiagram: FigureFactory = () => {
  const [W, H, MAPH] = [400, 296, 250];
  const d = LOOK.still(W, H);
  const map = seaMap({ lon: [182, 250], lat: [14, 58], x: 0, y: 0, w: W, h: MAPH }, LAND, '#ffffff');
  const at = (lonW: number, lat: number) => map.xy(360 - lonW, lat);
  const mid = bend(at(160, 20), at(139, 28), at(124.6, 45.5), 30);
  // Wider out at sea, narrowing as it reaches the coast: about 400 km across.
  const side = (s: number) => mid.map(([x, y], i): Pt => {
    const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const half = 12.5 - 2.5 * (i / 30);
    return [x - (s * (b[1] - a[1]) * half) / len, y + (s * (b[0] - a[0]) * half) / len];
  });
  const band = blend([0, 1, 1, 0], [[0, '#38a7b3', 0.35], [0.3, '#1f93a5', 0.9], [1, COL.dew, 1]]);
  const front = bend(at(141, 50), at(139, 39), at(159, 27), 24);
  const low = at(143, 51);
  const hawaii = at(156.5, 20.3);
  const teal = LOOK.deep(COL.dew);
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: SEA.lit }), map.land, band.node,
    ...[20, 30, 40, 50].flatMap((lat) => { const y = at(170, lat)[1]; return [line(0, y, W, y, '#ffffff', 1, { opacity: 0.5 }), LOOK.soft(6, y - 4, `${lat}° N`, { color: INK.ink })]; }),
    svg('path', { d: `${smooth(side(1))}L${smooth([...side(-1)].reverse()).slice(1)}Z`, fill: band.fill }),
    flow(mid.slice(3, 17), '#ffffff', 4.6, COL.dew), flow(mid.slice(18), '#ffffff', 4.6, COL.dew),
    frontLine(front, 'cold', -1),
    whirl(low[0], low[1], 24, 20, -1, COL.red, 4.4, 1), LOOK.ink(low[0], low[1] + 6, 'L', { as: 'title', anchor: 'middle', color: LOOK.deep(COL.red) }),
    LOOK.ink(low[0] - 32, low[1] + 2, 'a deep low', { anchor: 'end', color: LOOK.deep(COL.red) }),
    LOOK.ink(front[13][0] - 14, front[13][1] - 8, 'its cold front', { anchor: 'end', color: LOOK.deep(COL.blue) }),
    ...[svg('circle', { cx: hawaii[0], cy: hawaii[1], r: 0 })], LOOK.ink(hawaii[0] + 6, hawaii[1] + 22, 'Hawaii', { anchor: 'middle' }),
    LOOK.ink(394, 178, 'a river of vapor', { as: 'title', anchor: 'end', color: teal }), LOOK.ink(394, 195, '2,000 km long or more,', { anchor: 'end', color: teal }), LOOK.ink(394, 210, '300 to 500 km wide', { anchor: 'end', color: teal }),
    ...place(at(122.3, 47.6), 'Seattle'),
    svg('rect', { x: 0, y: MAPH, width: W, height: H - MAPH, fill: COL.ground }),
    LOOK.cream(12, MAPH + 20, 'Warm, damp air drawn up from the tropics,'), LOOK.pale(12, MAPH + 37, 'in the strong wind just ahead of the cold front.'),
  );
  return { node: d.node };
};

// ---- The convergence zone ---------------------------------------------------
// What the reader should work out: the wind splits round the Olympics and the
// two halves run into each other over the Sound, so the air there can only rise.

type Lon = readonly [lonW: number, lat: number];
// Washington's coast, simplified by hand from the real outline.
const MAINLAND: readonly Lon[] = [
  [121, 46.6], [124.02, 46.6], [124.06, 46.72], [123.9, 46.72], [124.1, 46.87], [123.86, 46.95], [124.17, 47], [124.3, 47.3], [124.42, 47.72], [124.64, 47.91], [124.73, 48.16], [124.72, 48.38], [124.6, 48.36], [124.26, 48.25], [123.9, 48.16], [123.43, 48.13], [123.11, 48.17], [122.92, 48.08], [122.76, 48.14],
  [122.7, 47.94], [122.55, 47.92], [122.5, 47.77], [122.54, 47.62], [122.53, 47.42], [122.58, 47.28], [122.72, 47.14], [122.9, 47.06], [122.62, 47.18], [122.44, 47.28], [122.33, 47.38], [122.4, 47.57], [122.35, 47.61], [122.42, 47.67], [122.38, 47.82], [122.3, 47.95], [122.22, 48.02], [122.38, 48.2], [122.5, 48.4], [122.6, 48.5], [122.5, 48.75], [121, 48.8],
];
const ISLANDS: readonly (readonly Lon[])[] = [
  [[122.76, 48.23], [122.66, 48.41], [122.56, 48.28], [122.38, 47.93], [122.44, 47.92], [122.6, 48.08]],
  [[125.3, 48.95], [124.98, 48.68], [124.4, 48.54], [123.98, 48.42], [123.6, 48.31], [123.33, 48.42], [123.42, 48.75], [123.6, 48.95]],
  [[123.17, 48.6], [123.04, 48.45], [122.96, 48.5], [123.06, 48.62]], [[122.96, 48.64], [122.78, 48.58], [122.82, 48.7]], [[122.9, 48.53], [122.82, 48.42], [122.79, 48.52]],
];

export const convergenceZoneDiagram: FigureFactory = () => {
  const [W, H, MAPH] = [400, 336, 296];
  const d = LOOK.still(W, H);
  const at = ([lon, lat]: Lon): Pt => [((125.15 - lon) / 4) * W, ((48.66 - lat) / 2) * MAPH];
  const shape = (pts: readonly Lon[]) => svg('path', { d: `M${pts.map((p) => at(p).map((v) => v.toFixed(1)).join(',')).join('L')}Z`, fill: LAND, stroke: '#ffffff', 'stroke-width': 1.2, 'stroke-linejoin': 'round' });
  const high = (c: Lon, rx: number, ry: number, turn = 0) => [1, 0.72, 0.42].map((k, i) => svg('ellipse', { cx: at(c)[0], cy: at(c)[1], rx: rx * k, ry: ry * k, transform: `rotate(${turn} ${at(c).join(' ')})`, fill: ['#cbb9d6', '#a893c6', '#8672ad'][i], opacity: 0.85 }));
  const north = smoothRun([[124.9, 48.5], [124.2, 48.36], [123.4, 48.27], [122.95, 48.24], [122.62, 48.17], [122.42, 48.02]].map((p) => at(p as unknown as Lon)));
  const south = smoothRun([[124.95, 48.1], [124.7, 47.6], [124.45, 47.15], [124, 46.97], [123.3, 46.95], [122.75, 47.08], [122.48, 47.4], [122.42, 47.68]].map((p) => at(p as unknown as Lon)));
  const zone = blend([0, 0, 1, 0], [[0, '#5f7fc4', 0.2], [0.25, '#4a68b4', 0.85], [0.8, '#4a68b4', 0.85], [1, '#5f7fc4', 0.2]]);
  const [zx, zy] = at([122.1, 47.86]);
  d.svg.append(
    svg('rect', { x: 0, y: 0, width: W, height: MAPH, fill: SEA.lit }),
    svg('clipPath', { id: 'pscz' }, svg('rect', { x: 0, y: 0, width: W, height: MAPH })),
    svg('g', { 'clip-path': 'url(#pscz)' }, shape(MAINLAND), ...ISLANDS.map(shape), ...high([123.5, 47.76], 62, 47), ...high([121.15, 47.7], 34, 210)),
    zone.node, svg('path', { d: `M${zx - 62},${zy - 8}Q${zx},${zy - 20} ${zx + 88},${zy - 6}Q${zx + 98},${zy + 8} ${zx + 84},${zy + 14}Q${zx},${zy + 22} ${zx - 58},${zy + 12}Q${zx - 72},${zy + 2} ${zx - 62},${zy - 8}Z`, fill: zone.fill }),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => line(zx - 40 + i * 14, zy - 7 + (i % 2) * 5, zx - 45 + i * 14, zy + 5 + (i % 2) * 5, '#dce8fb', 1.8, { 'stroke-linecap': 'round' })),
    flow(north, INK.ink, 8), flow(south, INK.ink, 8),
    LOOK.cream(at([123.5, 47.8])[0], at([123.5, 47.8])[1], 'Olympic', { anchor: 'middle', edge: '#6a5796' }), LOOK.cream(at([123.5, 47.8])[0], at([123.5, 47.8])[1] + 15, 'Mountains', { anchor: 'middle', edge: '#6a5796' }),
    LOOK.ink(394, 24, 'Cascades', { anchor: 'end' }),
    LOOK.ink(46, 66, 'wind from'), LOOK.ink(46, 81, 'northwest'),
    LOOK.soft(152, 19, 'Strait of Juan de Fuca', { anchor: 'middle', color: INK.ink }),
    ...place(at([122.2, 47.98]), 'Everett', { dy: -2 }), ...place(at([122.33, 47.6]), 'Seattle', { dy: 8 }), LOOK.soft(at([122.46, 47.25])[0] + 12, at([122.4, 47.25])[1] + 14, 'Puget Sound', { color: INK.ink }),
    svg('rect', { x: 0, y: MAPH, width: W, height: H - MAPH, fill: COL.ground }),
    svg('rect', { x: 12, y: MAPH + 14, width: 26, height: 12, rx: 5, fill: '#7f9de0' }),
    LOOK.cream(46, MAPH + 17, 'Where the two winds meet, the air can only rise:'), LOOK.pale(46, MAPH + 33, 'a band of heavy showers 15 to 30 km wide.'),
  );
  return { node: d.node };
};

/** A path through a few points, filled in and rounded. */
function smoothRun(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < 8; k++) {
      const u = k / 8;
      const f = (p: number, q: number, r: number, s: number) => 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3);
      out.push([f(a[0], b[0], c[0], e[0]), f(a[1], b[1], c[1], e[1])]);
    }
  }
  return [...out, pts[pts.length - 1]];
}
