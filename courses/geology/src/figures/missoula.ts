// The ice age floods, F2: Glacial Lake Missoula filling for decades behind its
// ice dam and emptying in days across a map of eastern Washington.

import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { heightRamp, hillshade, loadRelief, mapKey, mapLabels, mapLines, mapView, reliefFor, rgb, type Relief } from 'didactics/maps';
import { axes } from '../../../../models/diagram-art/src/axes';
import { asset } from '../asset';
import { COL, figure, frame, player, slider } from './kit';
import { LOOK } from './look';
import { cellOf, fillLevels, inside, lonLats } from './mapkit';
import { tuck } from './pieces';

const WATER = rgb('#4f8fc0');
const ICE = rgb('#eef3f6');

/** The ice: the Purcell lobe damming the Clark Fork, the Cordilleran ice to the north, and the Flathead lobe. */
const ICE_OUTLINES: (readonly [number, number])[][] = [
  [[-117.2, 49.0], [-116.0, 49.0], [-116.0, 47.85], [-116.5, 47.75], [-117.2, 47.85]],
  [[-117.4, 49.1], [-113.5, 49.1], [-113.5, 48.25], [-117.4, 48.25]],
  [[-114.75, 48.3], [-113.6, 48.3], [-113.6, 47.72], [-114.0, 47.66], [-114.3, 47.66], [-114.75, 47.72]],
];
/** The lake's highest shoreline, meters. */
export const LAKE_TOP = 1280;
/** Where the floodwater ran, west of the dam: [lon, lat] paths. */
const ROUTES: [number, number][][] = [
  [[-116.35, 48.1], [-116.85, 47.8], [-117.42, 47.66], [-117.58, 47.49], [-117.9, 47.2], [-118.2, 46.85], [-118.22, 46.59], [-118.7, 46.35], [-119.1, 46.24], [-118.95, 46.06], [-119.35, 45.92], [-120.2, 45.73], [-121.18, 45.6], [-121.4, 45.65]],
  [[-117.42, 47.66], [-118.0, 47.45], [-118.45, 47.2], [-118.9, 47.0], [-119.17, 46.83], [-119.1, 46.24]],
  [[-117.42, 47.66], [-117.9, 47.85], [-118.25, 47.92], [-118.98, 47.95], [-119.32, 47.61], [-119.49, 47.39], [-119.6, 47.18], [-119.3, 46.95], [-119.17, 46.83]],
];
/** Hours from the dam to each point along a route, at an average 20 km/h (a rough figure). */
const KMH = 20;

// What it is for: seeing how large the lake was, and that the flood crossed
// eastern Washington in days, after decades of filling.
export const missoulaFigure = figure(['drained'], (ctx, t) => {
  const holder = el('div', {}, el('p.map-note', {}, 'Loading the map…'));
  const f = frame({ drawing: holder, lines: 4 });
  const FILL = 50; // years the lake takes to fill, on the slider
  let pos = 0;
  let relief: Relief | null = null;
  let view: ReturnType<typeof mapView> | null = null;
  let need: Float32Array | null = null;
  let iceMask: Uint8Array | null = null;
  let shade: Float32Array | null = null;
  let ramp: ReturnType<typeof heightRamp> | null = null;
  const marks = svg('g');
  // The lake's level through the years it fills and the hours it empties, under the map.
  const strip = LOOK.still(400, 122);
  const chart = axes(LOOK, { x: 48, y: 28, w: 340, h: 58,
    across: { from: 0, to: 100, marks: [[0, 'year 0'], [25, 'year 25'], [FILL, 'dam breaks'], [75, '36 hours'], [100, '72 hours']] },
    up: { from: 700, to: 1340, marks: [[750, '750'], [1000, '1,000'], [1250, '1,250']], name: 'the lake’s level at the dam, m above the sea' } });
  tuck(chart.ground, 48, 'year 0', 'start');
  tuck(chart.ground, 392, '72 hours');
  const tide = svg('g');
  const levelAt = (p: number) => {
    if (p <= FILL) return 750 + (LAKE_TOP - 750) * Math.sqrt(p / FILL);
    const hours = ((p - FILL) / (100 - FILL)) * 72;
    return Math.max(750, LAKE_TOP - (LAKE_TOP - 750) * Math.min(1, hours / 48) ** 0.7);
  };
  const course = Array.from({ length: 201 }, (_, i) => [i / 2, levelAt(i / 2)] as const);
  const BLUE = LOOK.deep(COL.water);
  strip.svg.append(...chart.ground, line(chart.X(FILL), 28, chart.X(FILL), 86, LOOK.deep(COL.heat), 1.4, { 'stroke-dasharray': '4 3' }),
    chart.between(course.map(([x]) => [x, 700] as const), course, COL.water), chart.curve(course, BLUE, 1.2), tide);
  const paint = () => {
    redraw(tide, chart.curve(course.slice(0, Math.round(pos * 2) + 1), BLUE), chart.dot(pos, levelAt(pos), COL.water, 5));
    const filling = pos < FILL;
    const hours = filling ? 0 : ((pos - FILL) / (100 - FILL)) * 72;
    const level = levelAt(pos);
    f.readout.textContent = filling
      ? `Year ${Math.round(pos)}. The ice blocks the Clark Fork, and the lake behind it creeps up the valleys of western Montana: it now stands at ${Math.round(level)} m above sea level.`
      : hours === 0
        ? `The lake has reached ${LAKE_TOP} m, about 600 m deep at the dam, holding some 2,000 km³ of water. The ice dam floats and breaks.`
        : `${Math.round(hours)} hours after the dam broke. The lake is down to ${Math.round(level)} m. The water has poured across the Rathdrum Prairie into the Spokane valley and spread over the plateau in several channels at once, ${hours < 30 ? 'heading for the narrow gap at Wallula' : 'and backed up behind Wallula Gap before squeezing through the Columbia Gorge toward the sea'}.`;
    if (hours >= 60 && t.goal === 'drained') t.done();
    if (!relief || !view || !need || !iceMask || !shade || !ramp) return;
    const ground = ramp;
    view.paint({
      shade, relief: 0.85, ground,
      colorAt: (i) => (iceMask![i] ? ICE : need![i] <= level ? WATER : null),
    });
    const reach = hours * KMH;
    const lines = ROUTES.map((r, k) => {
      // The part of each route the water has reached by now.
      const start = k === 0 ? 0 : 90; // side routes start at Spokane, about 90 km from the dam
      const got = reach - start;
      if (got <= 0) return null;
      const pts: [number, number][] = [r[0]];
      let d = 0;
      for (let j = 1; j < r.length; j++) {
        const seg = Math.hypot((r[j][0] - r[j - 1][0]) * 75, (r[j][1] - r[j - 1][1]) * 111);
        if (d + seg <= got) {
          pts.push(r[j]);
          d += seg;
        } else {
          const u = (got - d) / seg;
          pts.push([r[j - 1][0] + (r[j][0] - r[j - 1][0]) * u, r[j - 1][1] + (r[j][1] - r[j - 1][1]) * u]);
          break;
        }
      }
      return { points: pts, width: k === 0 ? 7 : 5 };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
    const names = mapLabels(view, [
      { lon: -114.0, lat: 46.87, text: 'Missoula', side: 'below' },
      { lon: -116.35, lat: 48.1, text: 'ice dam', side: 'above' },
      { lon: -117.42, lat: 47.66, text: 'Spokane', side: 'below' },
      { lon: -118.9, lat: 46.03, text: 'Wallula Gap', side: 'left' },
      { lon: -119.32, lat: 47.61, text: 'Dry Falls', side: 'left' },
    ]);
    for (const n of names) if (n.tagName === 'text') n.style.fontSize = '13px';
    // The floodwater, edged in cream so it stands off the hills.
    redraw(marks, ...mapLines(view, lines.map((l) => ({ ...l, color: LOOK.color.cream, width: l.width + 3 }))), ...mapLines(view, lines.map((l) => ({ ...l, color: '#2f6f9f' }))), ...names);
  };
  const ts = slider('Time', 0, 100, 0.5, 0, (v) => (v < FILL ? `year ${Math.round(v)} of filling` : `${Math.round(((v - FILL) / (100 - FILL)) * 72)} hours after the dam broke`), (v) => { pos = v; paint(); }, 'water');
  f.controls.append(player(ts, ctx, { seconds: 20 }).node, ts.node);
  paint();
  t.waitFor(
    reliefFor((p) => loadRelief(asset(p)), 'maps/missoula').then((r) => {
      relief = r;
      const ll = lonLats(r);
      const ground = new Float32Array(r.z);
      iceMask = new Uint8Array(r.z.length);
      for (let i = 0; i < r.z.length; i++) {
        const lon = ll[i * 2];
        const lat = ll[i * 2 + 1];
        if (ICE_OUTLINES.some((o) => inside(lon, lat, o))) {
          ground[i] = Math.max(ground[i], 1500);
          if (r.z[i] < 1900) iceMask[i] = 1;
        }
      }
      need = fillLevels(r, ground, cellOf(r, -114.0, 46.87));
      shade = hillshade(r, undefined, 2);
      ramp = heightRamp(r);
      view = mapView(r, { alt: 'A shaded relief map from the Cascades to western Montana. Ice blocks the Clark Fork valley at the Idaho border; behind it a lake fills the valleys around Missoula. When the dam breaks, the lake shrinks and floodwater spreads west across eastern Washington to Wallula Gap and the Columbia Gorge.' });
      view.svg.append(marks);
      holder.replaceChildren(view.node, mapKey([{ text: 'Ice', color: '#eef3f6' }, { text: 'Lake and floodwater', color: '#4f8fc0' }]), strip.node, el('p.map-credit', {}, `Heights: ${r.meta.credit}. Ice outlines simplified; flood routes and timing approximate.`));
      paint();
    }).catch(() => holder.replaceChildren(el('p.map-note', {}, 'The map could not be loaded here.'))),
  );
  return f.node;
});
