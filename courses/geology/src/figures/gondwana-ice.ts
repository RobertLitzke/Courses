// Lesson 9, Continents that fit: the ice of Gondwana. Scratches left by ice 300
// million years ago, on the globe the reader turns back until they make sense.
//
// What it is for: working out that directions which make no sense today point
// out from one center once the continents are back together.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, player, slider } from './kit';
import { INK, LOOK } from './look';
import { arrow } from './pieces';
import { PALEOMAP_CREDIT, drawn, globeView, km, lonLat, onPlateModel, rotate, rotationAt, xyz as xyzP, type V3 as V3P } from './paleomap';

const W = 400;
const H = 300;

/** Places with 300-million-year-old glacial beds on scratched bedrock: present longitude, latitude, and PALEOMAP plate. */
export const ICE_SITES: { name: string; lon: number; lat: number; p: number }[] = [
  { name: 'South Africa', lon: 30.5, lat: -29.5, p: 701 },
  { name: 'Namibia', lon: 14, lat: -19, p: 701 },
  { name: 'Brazil', lon: -50, lat: -25, p: 201 },
  { name: 'India', lon: 85.2, lat: 21, p: 501 },
  { name: 'Western Australia', lon: 115.5, lat: -29, p: 801 },
  { name: 'Victoria', lon: 144.4, lat: -37.7, p: 801 },
  { name: 'Antarctica', lon: -60, lat: -84, p: 802 },
];
/** When the ice spread, million years ago. */
export const ICE_AGE = 300;

type Quat = [number, number, number, number];
const conj = ([w, x, y, z]: Quat): Quat => [w, -x, -y, -z];
const unit = (v: number[]): V3P => {
  const n = Math.hypot(...v) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
};
/** Along the great circle from a to b, fraction k. */
function slerp(a: V3P, b: V3P, k: number): V3P {
  const d = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (d < 1e-9) return a;
  const s0 = Math.sin((1 - k) * d) / Math.sin(d);
  const s1 = Math.sin(k * d) / Math.sin(d);
  return unit([0, 1, 2].map((i) => a[i] * s0 + b[i] * s1));
}

/**
 * Each site's scratches, as present-day points on its plate: the line back up
 * the ice flow (toward the ice centre of 300 million years ago) and the arrow
 * of flow, outward. Simplified: the directions are drawn radiating from one
 * centre, as the measured scratches roughly do. Worked out from the plate
 * model the first time it is asked for (the model is fetched, paleomap.ts).
 */
type IceSite = (typeof ICE_SITES)[number] & { up: V3P[]; ahead: V3P; site: V3P };
let ICE_: IceSite[] | undefined;
const ice = (): IceSite[] => (ICE_ ??= (() => {
  const then = ICE_SITES.map((s) => rotate(rotationAt(s.p, ICE_AGE), xyzP(s.lon, s.lat)));
  const hub = unit([0, 1, 2].map((i) => then.reduce((sum, v) => sum + v[i], 0)));
  return ICE_SITES.map((s, i) => {
    const back = conj(rotationAt(s.p, ICE_AGE));
    const up: V3P[] = [];
    for (let k = 0; k <= 1.0001; k += 0.05) up.push(rotate(back, slerp(then[i], hub, k)));
    // The arrow: 8 degrees onward, away from the hub.
    const d = Math.acos(Math.max(-1, Math.min(1, then[i][0] * hub[0] + then[i][1] * hub[1] + then[i][2] * hub[2])));
    const ahead = rotate(back, slerp(hub, then[i], (d + (8 * Math.PI) / 180) / d));
    return { ...s, up, ahead, site: xyzP(s.lon, s.lat) };
  });
})());

/** How far apart the ends of the lines drawn back up the ice flow lie, `ma` million years ago: mean km from their middle. */
export function iceSpread(ma: number): number {
  const ends = ice().map((s) => rotate(rotationAt(s.p, ma), s.up[s.up.length - 1]));
  const mid = unit([0, 1, 2].map((i) => ends.reduce((sum, v) => sum + v[i], 0)));
  return ends.reduce((sum, v) => sum + km(v, mid), 0) / ends.length;
}

const BLUE = LOOK.deep(COL.water);
const LAND = '#ecdcb8';

export const gondwanaIceFigure = figure(['hub'], (ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  return onPlateModel(t, f, () => {
    const g = svg('g');
    f.svg.append(g);
    let ma = 0;
    const paint = () => {
      const now = ice().map((s) => ({ ...s, q: rotationAt(s.p, ma) }));
      const centre = unit([0, 1, 2].map((i) => now.reduce((sum, s) => sum + rotate(s.q, s.site)[i], 0)));
      const view = globeView(W / 2, H / 2 + 6, 140, centre);
      const parts: SVGElement[] = [svg('circle', { cx: W / 2, cy: H / 2 + 6, r: 140, fill: '#dbe7ea' })];
      for (let lat = -75; lat <= 75; lat += 15) {
        const ps: [number, number, boolean][] = [];
        for (let lon = -180; lon <= 180; lon += 3) ps.push(view.at(xyzP(lon, lat)));
        let d = '';
        ps.forEach(([x, y, front], i) => { if (front) d += `${i && ps[i - 1][2] ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; });
        parts.push(svg('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 0.8 }));
      }
      const land = drawn(view.rings, ma);
      parts.push(
        svg('path', { d: land.shelf, fill: '#ece4d2' }),
        svg('path', { d: land.land, fill: '#d3bb8d', stroke: INK, 'stroke-width': 0.5, 'stroke-opacity': 0.5 }),
      );
      const seen = now.map((s) => {
        const up = s.up.map((v) => view.at(rotate(s.q, v)));
        return { ...s, up, to: view.at(rotate(s.q, s.ahead)) };
      }).filter((s) => s.up[0][2]);
      for (const s of seen) {
        let d = '';
        s.up.forEach(([x, y, front], i) => { if (front) d += `${i && s.up[i - 1][2] ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; });
        parts.push(svg('path', { d, fill: 'none', stroke: '#fffaf0', 'stroke-width': 3.4 }), svg('path', { d, fill: 'none', stroke: BLUE, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }));
      }
      for (const s of seen) {
        const [[x0, y0], [x1, y1, front]] = [s.up[0], s.to];
        if (front) parts.push(arrow(x0, y0, x1, y1, '#fffaf0', 5.4), arrow(x0, y0, x1, y1, BLUE, 3));
        parts.push(svg('circle', { cx: x0, cy: y0, r: 4, fill: INK, stroke: '#fffaf0', 'stroke-width': 1.4 }));
      }
      const pole = view.at(xyzP(0, -90));
      if (pole[2]) parts.push(svg('path', { d: `M${pole[0] - 5},${pole[1]}h10M${pole[0]},${pole[1] - 5}v10`, stroke: INK, 'stroke-width': 1.8 }), LOOK.ink(pole[0] + 9, pole[1] + 13, 'South Pole', { edge: LAND }));
      if (ma < 1) for (const s of seen) {
        const [x, y] = s.up[0];
        const end = x > W / 2 && s.name !== 'South Africa';
        parts.push(LOOK.ink(x + (end ? -8 : s.name === 'South Africa' ? 0 : 8), y + (s.name === 'Victoria' ? 17 : s.name === 'South Africa' ? 30 : -8), s.name, { anchor: end ? 'end' : s.name === 'South Africa' ? 'middle' : 'start', edge: s.name === 'Brazil' ? '#fffaf0' : LAND }));
      }
      parts.push(LOOK.ink(12, 24, ma < 1 ? 'Today' : `${Math.round(ma)} million`, { as: 'title' }), ma < 1 ? svg('g') : LOOK.ink(12, 40, 'years ago'),
        LOOK.ink(12, H - 10, iceSpread(ma) < 50 ? 'the lines meet' : `ends of the lines: ${(Math.round(iceSpread(ma) / 100) * 100).toLocaleString('en-US')} km apart`, { color: BLUE, edge: LOOK.paper[1] }));
      redraw(g, ...parts);
      const spread = iceSpread(ma);
      const lat = lonLat(centre)[1];
      f.readout.textContent = ma < 1
        ? `Today: arrows show which way the ice moved at each site, judged from the scratches; dashed lines run back up the flow. They point every which way, some from the open ocean, and their far ends lie about ${Math.round(spread / 100) * 100} km apart on average.`
        : ma >= ICE_AGE - 3
          ? `${ICE_AGE} million years ago the southern continents sit together over the South Pole, and every dashed line ends at the same spot: one ice sheet, spreading outward like spokes from a hub.`
          : `${Math.round(ma)} million years ago, the middle of the scratched ground lay at ${Math.abs(Math.round(lat))}°${lat < 0 ? 'S' : 'N'}. The far ends of the dashed lines are about ${Math.round(spread / 100) * 100} km apart on average.`;
      if (ma >= ICE_AGE - 3 && t.goal === 'hub') t.done();
    };
    const ts = slider('Back in time', 0, ICE_AGE, 1, 0, (v) => (v < 1 ? 'today' : `${v} million years ago`), (v) => { ma = v; paint(); }, 'water');
    f.controls.append(player(ts, ctx, { seconds: 10 }).node, ts.node);
    const credit = document.createElement('p');
    credit.className = 'map-credit';
    credit.textContent = PALEOMAP_CREDIT;
    f.node.append(credit);
    paint();
    guessFirst(t, f, {
      ask: 'Today the ice scratches in Africa, India, Australia and South America point every which way. Run the continents back 300 million years. What will the arrows do? Guess first.',
      options: ['Still point every which way', 'All point the same way, like a wind', 'Spread out from one centre'],
      answer: 2, reveal: 'done',
      sliders: [ts],
      after: (guess) => {
        paint();
        f.readout.textContent = `You guessed ${['every which way', 'all the same way', 'out from one centre'][guess]}. Play the continents back to ${ICE_AGE} million years ago.`;
      },
    });
  });
});
