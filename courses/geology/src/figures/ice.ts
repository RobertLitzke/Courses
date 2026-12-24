// Lesson 15, Boulders where they don't belong: the Rhône glacier on a long
// section from its source to the Jura, grown or shrunk to balance snowfall
// against melting; it leaves a moraine and its boulders at its farthest reach.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL, figure, slider } from './kit';
import { bed as wash, INK, LOOK } from './look';
import { arrow, FILL, said } from './pieces';

const W = 400;

/** The valley floor along the ice's path: [km from the source, metres above sea level]. */
const BED: P[] = [
  [0, 3300], [6, 2400], [14, 1750], [40, 680], [80, 500], [105, 470], [130, 372],
  [160, 430], [190, 440], [205, 432], [212, 640], [218, 950], [226, 1150], [240, 1000],
];
const PLACES: [number, string][] = [[8, 'Rhône glacier'], [40, 'Brig'], [105, 'Martigny'], [140, 'Lake Geneva'], [200, 'Neuchâtel'], [222, 'Jura']];
export const JURA_KM = 210;

export function bedAt(x: number): number {
  for (let i = 1; i < BED.length; i++) {
    if (x <= BED[i][0]) {
      const [x0, z0] = BED[i - 1];
      const [x1, z1] = BED[i];
      return z0 + ((x - x0) / (x1 - x0)) * (z1 - z0);
    }
  }
  return BED[BED.length - 1][1];
}

/** Ice thickness at x for a glacier `len` km long: a perfectly plastic ice sheet (Nye), thickest at the head. */
export const thickness = (x: number, len: number) => (x >= len ? 0 : Math.sqrt(22.7 * (len - x) * 1000) * 0.85);
/** Ice-covered width relative to the trunk valley: many tributaries high up, a spreading lobe on the plateau. */
const width = (x: number) => (x < 14 ? 8 : x < 130 ? 1.6 : 1.6 + (x - 130) * 0.045);

/** The equilibrium line: snow falls faster than it melts above it. Today about 2,950 m; 150 m lower for each °C cooler; lower with more snow. */
export const elaFor = (cooling: number, snow: number) => 2950 + 150 * cooling - 300 * Math.log2(snow);

/** Net mass balance of a glacier `len` km long, in units of ice per year (arbitrary scale). */
function balance(len: number, ela: number, snow: number): number {
  let net = 0;
  for (let x = 0; x < len; x += 0.5) {
    const s = bedAt(x) + thickness(x, len);
    const b = s > ela ? Math.min(0.008 * (s - ela) * snow, 2.5 * snow) : 0.006 * (s - ela);
    net += b * width(x) * 0.5;
  }
  return net;
}

/** The glacier's steady length, km: where the snow it gathers equals what melts. */
export function glacierLength(cooling: number, snow: number): number {
  const ela = elaFor(cooling, snow);
  let len = 0.5;
  for (; len < 224; len += 0.5) if (balance(len + 0.5, ela, snow) < 0) break;
  return len;
}

const ACROSS = LOOK.deep(COL.water);
let clips = 0;

// What it is for: working out that a glacier grows until the melt below the
// snowline balances the snow above it. So the ice is drawn in two shades that
// meet at the line, one that gains and one that loses.
export const glacierFigure = figure(['jura'], (_ctx, t) => {
  const H = 250;
  const f = LOOK.frame(W, H, 4);
  f.svg.setAttribute('aria-label', 'A long section of the Rhône valley from the Alps on the left to the Jura on the right. The glacier runs down from its source; a dashed line across it marks the height above which snow gathers and below which ice melts. A ridge of rock with a boulder marks the farthest it has reached.');
  const id = `gl${++clips}`;
  const [high, low] = [svg('rect', { width: W, height: 0 }), svg('rect', { width: W, height: H })];
  const g = svg('g');
  f.svg.append(svg('defs', {}, svg('clipPath', { id: `${id}a` }, high), svg('clipPath', { id: `${id}b` }, low)), g);
  let cooling = 0;
  let snow = 1;
  let farthest = 0;
  const X = (km: number) => 4 + (km / 240) * 392;
  const Z = (m: number) => 206 - (m / 5500) * 170;
  const RED = LOOK.deep(COL.heat);
  const paint = () => {
    const len = glacierLength(cooling, snow);
    farthest = Math.max(farthest, len);
    const ela = elaFor(cooling, snow);
    const zl = Z(ela);
    high.setAttribute('height', zl.toFixed(1));
    low.setAttribute('y', zl.toFixed(1));
    const ground: P[] = [];
    const ice: P[] = [];
    for (let x = -2; x <= 242; x += 1) ground.push([X(x), Z(bedAt(Math.max(0, Math.min(240, x))))]);
    for (let x = 0; x <= len; x += 1) ice.push([X(x), Z(bedAt(x) + thickness(x, len))]);
    ice.push([X(len), Z(bedAt(len))]);
    const shape = said([...ice, ...ground.filter(([x]) => x >= X(0) && x <= X(len)).reverse()]);
    // Where the ice stands above the line, and where below, as far as arrows need to know.
    const top = (km: number) => Z(bedAt(km) + thickness(km, len));
    const above = Array.from({ length: 24 }, (_, k) => 4 + k * 10).filter((km) => km < len - 3 && top(km) < zl - 3);
    const below = Array.from({ length: 24 }, (_, k) => 4 + k * 10).filter((km) => km < len - 3 && top(km) > zl + 3);
    const every = <T,>(list: T[], n: number) => list.filter((_, i) => i % Math.max(1, Math.ceil(list.length / n)) === 0);
    const parts: SVGElement[] = [
      svg('polygon', { points: shape, fill: blend(COL.water, '#e3f0f7', 0.45), 'clip-path': `url(#${id}a)` }),
      svg('polygon', { points: shape, fill: FILL.ice, 'clip-path': `url(#${id}b)` }),
      svg('polyline', { points: said(ice), fill: 'none', stroke: FILL.iceEdge, 'stroke-width': 1.8 }),
      wash(ground, [[X(-2), H], [X(242), H]], '#ab9880', 4),
      svg('polyline', { points: said(ground), fill: 'none', stroke: INK, 'stroke-width': 1.4 }),
      ...(len > 140 ? [] : [svg('rect', { x: X(130), y: Z(372) - 1, width: X(150) - X(130), height: 4, fill: COL.water })]),
      line(0, zl, W, zl, '#fffaf0', 3.4), line(0, zl, W, zl, RED, 1.8, { 'stroke-dasharray': '6 4' }),
      LOOK.ink(W - 10, zl - 7, `snowline ${Math.round(ela).toLocaleString('en-US')} m`, { anchor: 'end', color: RED, edge: LOOK.paper[0] }),
      ...every(above, 4).map((km) => arrow(X(km), top(km) - 19, X(km), top(km) - 3, ACROSS, 2.4)),
      ...every(below, 6).map((km) => arrow(X(km), top(km) + 13, X(km), top(km) - 3, RED, 2.4)),
    ];
    // The moraine at the farthest the ice has reached, with a boulder from the Alps on it.
    const mx = X(farthest);
    const mz = Z(bedAt(farthest));
    parts.push(
      svg('path', { d: `M${mx - 11},${mz + 1} Q${mx},${mz - 13} ${mx + 11},${mz + 1} Z`, fill: '#6b5a49', stroke: '#fffaf0', 'stroke-width': 0.8 }),
      svg('polygon', { points: `${mx - 5},${mz - 6} ${mx - 3},${mz - 15} ${mx + 4},${mz - 14} ${mx + 7},${mz - 6}`, fill: '#efe9dd', stroke: INK, 'stroke-width': 1.2 }),
    );
    // Names on one line under the section, each with a tick to its place, so none sits on a slope.
    for (const [km, name] of PLACES) {
      const x = X(km);
      const y = km === 105 || km === 200 ? 245 : 229;
      parts.push(line(x, Z(bedAt(km)) + 2, x, y - 12, INK, 0.8, { opacity: 0.6 }), LOOK.ink(km < 10 ? 6 : km === 222 ? 390 : x, y, km < 10 ? 'source' : name, { anchor: km < 10 ? 'start' : km === 222 ? 'end' : 'middle' }));
    }
    parts.push(LOOK.ink(12, 22, `${Math.round(len)} km long`, { as: 'title' }),
      arrow(166, 10, 166, 24, ACROSS, 2.4), LOOK.soft(175, 22, 'snow gathers', { color: ACROSS }), arrow(276, 24, 276, 10, RED, 2.4), LOOK.soft(285, 22, 'ice melts', { color: RED }));
    redraw(g, ...parts);
    const at = PLACES.filter(([km]) => km <= len + 3).pop()?.[1] ?? 'its source';
    f.readout.textContent = `The glacier is ${Math.round(len)} km long, reaching about as far as ${at === 'Rhône glacier' ? 'it does today' : at === 'Jura' ? 'the Jura' : at}. Above the snowline more snow falls each year than melts; below it, the ice melts faster than snow falls. It grows until the two balance.${farthest >= JURA_KM ? ' Its moraine and boulders now sit on the Jura, 200 km from its source.' : ''}`;
    if (len >= JURA_KM && t.goal === 'jura') t.done();
  };
  const cs = slider('Climate', -10, 3, 0.1, 0, (v) => (v === 0 ? 'today' : `${Math.abs(v).toFixed(1)} °C ${v < 0 ? 'colder' : 'warmer'}`), (v) => { cooling = v; paint(); }, 'water');
  const ss = slider('Snowfall', 0.5, 1.5, 0.05, 1, (v) => `${Math.round(v * 100)}% of today’s`, (v) => { snow = v; paint(); }, 'old');
  f.controls.append(cs.node, ss.node);
  paint();
  return f.node;
});
