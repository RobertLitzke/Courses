// The Cascadia branch, C2: a lahar from Mount Rainier running down the White
// River valley, on a map and along a line of the towns in its way.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { slider as logSlider } from 'didactics/figure';
import { cellSize, heightRamp, hillshade, loadRelief, mapLabels, mapView, reliefFor, rgb, type Relief } from 'didactics/maps';
import { asset } from '../asset';
import { COL, figure, frame, player, slider } from './kit';
import { INK, LOOK } from './look';
import { cellOf } from './mapkit';

/** The lahar's path from Rainier's summit down the White River to Auburn and Kent, [lon, lat]. */
const WHITE: [number, number][] = [[-121.76, 46.853], [-121.7, 46.885], [-121.62, 46.92], [-121.55, 46.97], [-121.535, 47.02], [-121.575, 47.075], [-121.64, 47.14], [-121.76, 47.15], [-121.88, 47.15], [-121.96, 47.165], [-122.04, 47.2], [-122.15, 47.26], [-122.23, 47.31], [-122.24, 47.38]];
const TOWNS: { name: string; at: [number, number] }[] = [
  { name: 'Greenwater', at: [-121.63, 47.14] },
  { name: 'Enumclaw', at: [-121.99, 47.2] },
  { name: 'Auburn', at: [-122.23, 47.31] },
  { name: 'Kent', at: [-122.24, 47.38] },
];

/** Cross-section and footprint of a lahar of `v` cubic meters (Iverson, Schilling and Vallance, 1998). */
export const laharSection = (v: number) => 0.05 * v ** (2 / 3);
export const laharArea = (v: number) => 200 * v ** (2 / 3);

/** Stations along the path, about every 100 m: position, km from the summit, and the direction across. */
function stations(): { lon: number; lat: number; km: number; nx: number; ny: number }[] {
  const out: { lon: number; lat: number; km: number; nx: number; ny: number }[] = [];
  let km = 0;
  for (let k = 1; k < WHITE.length; k++) {
    const [x0, y0] = WHITE[k - 1];
    const [x1, y1] = WHITE[k];
    const ex = (x1 - x0) * 76;
    const ey = (y1 - y0) * 111;
    const len = Math.hypot(ex, ey);
    const n = Math.max(1, Math.round(len / 0.1));
    for (let s = 0; s < n; s++) {
      const u = s / n;
      out.push({ lon: x0 + (x1 - x0) * u, lat: y0 + (y1 - y0) * u, km: km + len * u, nx: -ey / len, ny: ex / len });
    }
    km += len;
  }
  return out;
}
const STATIONS = stations();
/** Length of the path, km. */
const LENGTH = Math.ceil(STATIONS[STATIONS.length - 1].km);
/** Past this the lahar has run off the end of the path, not stopped. */
const END = LENGTH - 1.5;

/** Which cells a lahar of `v` m³ covers, and the km along the path each is reached at. */
export function inundation(r: Relief, v: number): Float32Array {
  const at = new Float32Array(r.width * r.height).fill(Infinity);
  const A = laharSection(v);
  let B = laharArea(v);
  const cell = cellSize(r);
  const half = 30; // samples each side
  for (const s of STATIONS) {
    if (B <= 0) break;
    const prof: { i: number; z: number }[] = [];
    for (let k = -half; k <= half; k++) {
      const lon = s.lon + (s.nx * k * cell) / 1000 / 76;
      const lat = s.lat + (s.ny * k * cell) / 1000 / 111;
      const i = cellOf(r, lon, lat);
      prof.push({ i, z: r.z[i] });
    }
    const zmin = Math.min(...prof.map((p) => p.z));
    let lo = zmin;
    let hi = zmin + 400;
    for (let it = 0; it < 24; it++) {
      const mid = (lo + hi) / 2;
      let area = 0;
      for (const p of prof) area += Math.max(0, mid - p.z) * cell;
      if (area < A) lo = mid; else hi = mid;
    }
    for (const p of prof) {
      if (p.z < lo && at[p.i] === Infinity) {
        at[p.i] = s.km;
        B -= cell * 100; // stations are 100 m apart, so each cell crossed adds a strip that long
      }
    }
  }
  return at;
}

const START = 'Old mud lies in the ground under all four towns. Let this lahar go and see which of them it reaches. Then send more mud.';

/** Speed of the lahar's front, km/h, at `km` from the summit: fast on the mountain, slower on the lowland. */
const frontKmh = (km: number) => (km < 30 ? 70 : km < 60 ? 45 : 30);
const frontHours = (km: number) => {
  let h = 0;
  for (let d = 0; d < km; d += 1) h += 1 / frontKmh(d);
  return h;
};

// What it is for: feeling what more mud does. A small lahar stays in the
// canyon and stops; a bigger one runs farther, and only a very big one climbs
// out of the canyon onto the flat land beside it. The old mud lies under all
// four towns (rings on the strip), so the reader adds mud until the lahar
// explains it. Enumclaw, on a bench above the river, is the last to go.
export const laharFigure = figure(['reached'], (ctx, t) => {
  const holder = el('div', {}, el('p.map-note', {}, 'Loading the map…'));
  const f = frame({ drawing: holder, lines: 4 });
  let vol = 0.02; // km³
  let mins = 0;
  let relief: Relief | null = null;
  /** The cells around each town, so a lahar that keeps to the canyon below a town has not buried it. */
  let near: number[][] = [];
  let view: ReturnType<typeof mapView> | null = null;
  let shade: Float32Array | null = null;
  let ramp: ReturnType<typeof heightRamp> | null = null;
  const cache = new Map<number, Float32Array>();
  const marks = svg('g');
  // The same run laid out straight, so the front can be read against the towns.
  const strip = LOOK.still(400, 82);
  const [X0, X1, Y] = [14, 386, 46];
  const X = (km: number) => X0 + ((X1 - X0) * Math.min(km, LENGTH)) / LENGTH;
  const tide = svg('g');
  const MUD = rgb('#8a6d4e');
  const townKm = TOWNS.map((tw) => {
    let best = Infinity;
    let k = 0;
    for (const s of STATIONS) {
      const d = Math.hypot((s.lon - tw.at[0]) * 76, (s.lat - tw.at[1]) * 111);
      if (d < best) { best = d; k = s.km; }
    }
    return k;
  });
  strip.svg.append(tide);
  /** Why a lahar that has stopped leaves some of the old mud unexplained. */
  const why = (hit: readonly { name: string }[]) => (hit.some((h) => h.name === 'Kent')
    ? 'Enumclaw stands above the canyon, and the mud passed below it. More would spill over.'
    : 'It has spread thin and set. Something bigger laid the old mud farther on.');
  const paint = () => {
    const front = ((): number => {
      let km = 0;
      while (frontHours(km + 1) * 60 <= mins && km < 140) km++;
      return km;
    })();
    if (mins === 0) f.readout.textContent = START;
    if (!relief || !view || !shade || !ramp) return;
    const key = Math.round(vol * 100);
    let at = cache.get(key);
    if (!at) {
      at = inundation(relief, vol * 1e9);
      cache.set(key, at);
    }
    let reach = 0;
    for (let i = 0; i < at.length; i++) if (at[i] < Infinity) reach = Math.max(reach, at[i]);
    const shown = Math.min(front, reach);
    const a = at;
    const buried = near.map((cells) => cells.some((i) => a[i] <= shown));
    view.paint({ shade, relief: 0.85, ground: ramp, colorAt: (i) => (a[i] <= shown ? MUD : null) });
    const RED = LOOK.deep(COL.heat);
    redraw(tide,
      svg('rect', { x: X0, y: Y - 7, width: X1 - X0, height: 14, rx: 7, fill: '#ffffff', opacity: 0.55 }),
      shown > 0 ? svg('rect', { x: X0, y: Y - 7, width: X(shown) - X0, height: 14, rx: 7, fill: '#8a6d4e' }) : null,
      ...TOWNS.flatMap((tw, k) => {
        const [x, over] = [X(townKm[k]), buried[k]];
        const up = k % 2 === 1;
        return [svg('circle', { cx: x, cy: Y, r: 5.4, fill: over ? RED : '#fffaf0', stroke: over ? '#fffaf0' : '#6b4a2c', 'stroke-width': over ? 1.4 : 2.6 }), line(x, Y - (up ? 15 : -6), x, Y + (up ? -6 : 15), over ? RED : INK, 1.8), LOOK.ink(x, up ? Y - 20 : Y + 28, `${tw.name} ${Math.round(townKm[k])}`, { anchor: x > 340 ? 'end' : 'middle', color: over ? RED : INK })];
      }),
      LOOK.ink(X0, 18, mins === 0 ? 'Rings: old mud' : shown >= END ? `front past Kent, ${LENGTH} km` : `front at ${Math.round(shown)} km${front > reach ? ', stopped' : ''}`, { as: 'title' }),
      LOOK.soft(X0, Y + 28, 'Rainier 0 km'),
    );
    const hit = TOWNS.filter((_, k) => buried[k]);
    const names = mapLabels(view, [{ lon: -121.76, lat: 46.853, text: 'Mount Rainier', side: 'left' as const }, ...TOWNS.map((tw) => ({ lon: tw.at[0], lat: tw.at[1], text: tw.name, side: 'right' as const, color: hit.includes(tw) ? '#c0392b' : undefined }))]);
    for (const n of names) if (n.tagName === 'text') n.style.fontSize = '13px';
    redraw(marks, ...names);
    f.readout.textContent = mins === 0
      ? START
      : hit.length === TOWNS.length ? `${mins} minutes: all four towns are buried. To reach Enumclaw the mud had to fill the canyon and spill over. The Osceola was bigger still, 3.8 km³: more than Lake Washington holds.`
        : `${mins} minutes: ${hit.length ? `the mud has buried ${hit.map((h) => h.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : 'no town is buried yet'}. ${front <= reach ? `The front is ${Math.round(shown)} km down the valley and still moving.` : why(hit)}`;
    if (hit.length === TOWNS.length && t.goal === 'reached') t.done();
  };
  const vs = logSlider('How much mud', { value: vol, min: 0.01, max: 4, scale: 'log', step: 0.01, show: (v) => `${v} km³`, onInput: (v) => { vol = v; paint(); }, color: COL.mud });
  const ms = slider('Minutes', 0, 240, 1, 0, (v) => `${v}`, (v) => { mins = v; paint(); }, 'old');
  f.controls.append(vs.node, player(ms, ctx, { seconds: 14 }).node, ms.node);
  paint();
  t.waitFor(
    reliefFor((p) => loadRelief(asset(p)), 'maps/rainier').then((r) => {
      relief = r;
      const [c, wide] = [cellSize(r), Math.ceil(400 / cellSize(r))];
      near = TOWNS.map((tw) => {
        const at = cellOf(r, ...tw.at);
        const cells: number[] = [];
        for (let dy = -wide; dy <= wide; dy++) for (let dx = -wide; dx <= wide; dx++) if (Math.hypot(dx, dy) * c <= 400) cells.push(at + dy * r.width + dx);
        return cells;
      });
      shade = hillshade(r, undefined, 1.5);
      ramp = heightRamp(r);
      view = mapView(r, { alt: 'A shaded relief map from Mount Rainier north-west to Auburn and Kent. A brown lahar spreads from the summit down the White River valley and out over the lowland around Enumclaw and Auburn.' });
      view.svg.append(marks);
      // The land south of Rainier is left off the foot of the map, so that map, strip, sliders and readout fit one phone screen.
      const crop = el('div', {}, view.node);
      crop.style.cssText = `overflow:hidden;aspect-ratio:400 / ${Math.round(view.h * 0.91)};`;
      holder.replaceChildren(crop, strip.node, el('p.map-credit', {}, `Heights: ${r.meta.credit}. Mud: LAHARZ (Iverson and others, 1998), simplified.`));
      paint();
    }).catch(() => holder.replaceChildren(el('p.map-note', {}, 'The map could not be loaded here.'))),
  );
  return f.node;
});
