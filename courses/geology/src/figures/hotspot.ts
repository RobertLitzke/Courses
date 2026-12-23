// Lesson 12, Islands that get older in a line: the Pacific plate carried over
// a fixed plume at a speed the reader sets, against the dated volcanoes of the
// Hawaiian-Emperor chain.

import { el, svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { cellSize, fromCell, hillshade, loadRelief, mapView, reliefFor, type Relief } from 'didactics/maps';
import { asset } from '../asset';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, frame, guessFirst, player, slider } from './kit';
import { INK, LOOK } from './look';
import { arrow, tuck } from './pieces';

const W = 400;

interface Volcano {
  name: string;
  lon: number;
  lat: number;
  /** Age of the main shield, million years (potassium-argon and argon-argon dates, rounded). */
  age: number;
}

// After Clague and Dalrymple (1987) and later dates; ages rounded.
export const CHAIN: Volcano[] = [
  { name: 'Kīlauea', lon: -155.29, lat: 19.41, age: 0 },
  { name: 'West Maui', lon: -156.6, lat: 20.88, age: 1.3 },
  { name: 'East Molokaʻi', lon: -156.9, lat: 21.1, age: 1.8 },
  { name: 'Koʻolau, Oʻahu', lon: -157.75, lat: 21.4, age: 2.6 },
  { name: 'Waiʻanae, Oʻahu', lon: -158.15, lat: 21.5, age: 3.7 },
  { name: 'Kauaʻi', lon: -159.5, lat: 22.07, age: 5.1 },
  { name: 'Nihoa', lon: -161.92, lat: 23.06, age: 7.2 },
  { name: 'Necker', lon: -164.7, lat: 23.58, age: 10.3 },
  { name: 'La Pérouse', lon: -166.2, lat: 23.75, age: 12 },
  { name: 'Midway', lon: -177.37, lat: 28.2, age: 27.7 },
  { name: 'Kōko', lon: 171.6, lat: 35.25, age: 48 },
  { name: 'Suiko', lon: 170.3, lat: 44.6, age: 61 },
  { name: 'Detroit', lon: 167.7, lat: 51.0, age: 79 },
];

/** Kilometres east and north of Kīlauea on a sinusoidal sheet (east-west distances shrunk by the cosine of each point's own latitude). */
function kmXY(lon: number, lat: number): P {
  const l = lon > 0 ? lon - 360 : lon;
  return [(l - CHAIN[0].lon) * 111.2 * Math.cos((lat * Math.PI) / 180), (lat - CHAIN[0].lat) * 111.2];
}
/** Great-circle kilometres between two volcanoes. */
function gc(a: Volcano, b: Volcano): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
/** Each volcano's distance from Kīlauea, measured along the chain (round the bend, not across it). */
export const ALONG: number[] = CHAIN.reduce<number[]>((acc, v, i) => [...acc, i === 0 ? 0 : acc[i - 1] + gc(CHAIN[i - 1], v)], []);
const distance = (v: Volcano) => ALONG[CHAIN.indexOf(v)];

/** The point `km` along the chain from Kīlauea, on the sheet; past Detroit it carries on in the same direction. */
function alongChain(km: number): P {
  const pts = CHAIN.map((v) => kmXY(v.lon, v.lat));
  let i = 1;
  while (i < CHAIN.length - 1 && ALONG[i] < km) i++;
  const f = (km - ALONG[i - 1]) / (ALONG[i] - ALONG[i - 1]);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
}

/** The bend, million years ago. */
const BEND = 47;

// What it is for: working out how fast the plate moves from the ages and
// distances of its volcanoes. The map shows it as places, the chart as a slope.
export const plumeFigure = figure(['speed'], (_ctx, t) => {
  const H = 344;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'Top: the Hawaiian-Emperor chain seen from above, Kīlauea over the plume at the bottom right, the chain running west-northwest to Midway and then bending north to Detroit Seamount. Circles are dated volcanoes; red dots are where volcanoes of each age would be if the plate moved at the chosen speed, with a thin line joining each dated volcano to the red dot of its own age. Bottom: age against distance along the chain.');
  let cm = 3;
  const MAP_H = 212;
  // Plan view: Kīlauea at the bottom right; 1 px = 20 km.
  const MX = (x: number) => 372 + x / 20;
  const MY = (y: number) => 192 - y / 20;
  const RED = LOOK.deep(COL.heat);
  // Age against distance along the chain, in its own panel below.
  const MAX_KM = 6000;
  const MAX_AGE = 80;
  const chart = axes(LOOK, { x: 40, y: MAP_H + 26, w: 348, h: 70, across: { from: 0, to: MAX_KM, marks: [0, 2000, 4000, [6000, '6,000 km']] }, up: { from: 0, to: MAX_AGE, marks: [0, 40, 80], name: 'age, million years, against distance along the chain' } });
  tuck(chart.ground, 392, '6,000 km');
  f.svg.insertBefore(svg('g', {}, svg('rect', { width: W, height: MAP_H, fill: '#d5e3e4' }), line(0, MAP_H, W, MAP_H, INK, 1.2), ...chart.ground), g);
  const paint = () => {
    const parts: SVGElement[] = [
      LOOK.ink(12, 24, 'Seen from above', { as: 'title' }),
      line(12, MAP_H - 12, 12 + 1000 / 20, MAP_H - 12, INK, 1.6), line(12, MAP_H - 16, 12, MAP_H - 8, INK, 1.6), line(62, MAP_H - 16, 62, MAP_H - 8, INK, 1.6),
      LOOK.soft(12, MAP_H - 21, '1,000 km', { color: INK }),
      svg('circle', { cx: 18, cy: 44, r: 5, fill: '#fffaf0', stroke: INK, 'stroke-width': 1.8 }), LOOK.soft(29, 48, 'dated volcano', { color: INK }),
      svg('circle', { cx: 18, cy: 62, r: 4.4, fill: COL.heat }), LOOK.soft(29, 66, 'at your speed', { color: RED }),
    ];
    // The plume, fixed.
    parts.push(svg('circle', { cx: MX(0), cy: MY(0), r: 15, fill: COL.heat, opacity: 0.28 }));
    const kmPerMyr = cm * 10;
    const modelPt = (age: number) => alongChain(kmPerMyr * age);
    const onMap = (x: number, y: number) => MX(x) > 2 && MY(y) > 2;
    // Each dated volcano joined to the model's volcano of the same age: the joins shrink to nothing when the speed is right.
    for (const v of CHAIN.slice(1)) {
      const [x, y] = kmXY(v.lon, v.lat);
      const [mx, my] = modelPt(v.age);
      parts.push(line(MX(x), MY(y), MX(mx), Math.max(-20, MY(my)), COL.heat, 1.3, { opacity: 0.6 }));
    }
    // The model: a volcano every 2 million years, carried off by the plate.
    for (let a = 2; a <= 80; a += 2) {
      const [x, y] = modelPt(a);
      if (onMap(x, y)) parts.push(svg('circle', { cx: MX(x).toFixed(1), cy: MY(y).toFixed(1), r: a % 10 === 0 ? 4 : 2, fill: COL.heat }));
    }
    // The real volcanoes.
    for (const v of CHAIN) {
      const [x, y] = kmXY(v.lon, v.lat);
      parts.push(svg('circle', { cx: MX(x).toFixed(1), cy: MY(y).toFixed(1), r: 4.4, fill: '#fffaf0', 'fill-opacity': 0.55, stroke: INK, 'stroke-width': 1.8 }));
    }
    const tag = (name: string, text: string, dx: number, dy: number, anchor: 'start' | 'end' | 'middle' = 'start') => {
      const v = CHAIN.find((c) => c.name === name)!;
      const [x, y] = kmXY(v.lon, v.lat);
      parts.push(LOOK.ink(MX(x) + dx, MY(y) + dy, text, { anchor, edge: '#d5e3e4' }));
    };
    tag('Detroit', 'Detroit, 79 million years', 11, 4);
    tag('Kōko', 'Kōko, 48 million: the bend', 11, 4);
    tag('Midway', 'Midway, 27.7', -8, 17, 'end');
    tag('Kauaʻi', 'Kauaʻi, 5.1', 2, -10, 'middle');
    tag('Kīlauea', 'Kīlauea, over the plume', -22, 13, 'end');
    // Age against distance.
    const endKm = Math.min(MAX_KM, kmPerMyr * MAX_AGE);
    parts.push(
      line(chart.X(0), chart.Y(BEND), chart.X(MAX_KM), chart.Y(BEND), INK, 1, { 'stroke-dasharray': '3 3', opacity: 0.6 }), LOOK.soft(chart.X(0) + 6, chart.Y(BEND) - 4, 'the bend'),
      chart.curve([[0, 0], [endKm, endKm / kmPerMyr]], RED),
      ...CHAIN.map((v) => svg('circle', { cx: chart.X(distance(v)).toFixed(1), cy: chart.Y(v.age).toFixed(1), r: 4, fill: '#fffaf0', stroke: INK, 'stroke-width': 1.6 })),
      LOOK.ink(chart.X(MAX_KM) - 4, chart.Y(5), `${cm.toFixed(1)} cm a year`, { as: 'title', anchor: 'end', color: RED }),
    );
    redraw(g, ...parts);
    const kauai = distance(CHAIN[5]);
    const ok = cm >= 8 && cm <= 10.5;
    f.readout.textContent = `At ${cm.toFixed(1)} cm a year, a volcano built over the plume is carried ${Math.round(cm * 10)} km in a million years; Kauaʻi, ${Math.round(kauai / 10) * 10} km away, would be ${(kauai / (cm * 10)).toFixed(1)} million years old (measured: 5.1). ${ok ? 'The red dots now sit on the dated volcanoes as far as Midway. Past the bend they overshoot: the Emperor seamounts are closer together than this speed predicts, because before 47 million years ago the plume itself was drifting south.' : cm < 8 ? 'Too slow: each red dot falls short of the volcano of its age, so the model’s islands are too old for their distance.' : 'Too fast: each red dot runs past the volcano of its age, so the model’s islands are too young for their distance.'}`;
    if (ok && t.goal === 'speed') t.done();
  };
  const sp = slider('Plate speed', 1, 20, 0.1, cm, (v) => `${v.toFixed(1)} cm a year`, (v) => { cm = v; paint(); }, 'heat');
  f.controls.append(sp.node);
  paint();
  guessFirst(t, f, {
    ask: 'Kauaʻi is about 520 km from Kīlauea and about 5 million years old. How fast must the Pacific plate be moving? Guess first.',
    options: ['About 1 mm a year', 'About 10 cm a year', 'About 10 m a year'],
    answer: 1, reveal: 'done',
    sliders: [sp],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['about 1 mm a year', 'about 10 cm a year', 'about 10 m a year'][guess]}. Set the plate’s speed so the model’s volcanoes (red dots) land on the real ones (circles).`;
    },
  });
  return f.node;
});

// ---- The islands carried off the plume, played on the map ---------------------------------

/** The shield volcanoes on the map, with rounded ages of their main shield stage, million years. */
const SHIELDS: { name: string; lon: number; lat: number; age: number }[] = [
  { name: 'Kauaʻi', lon: -159.5, lat: 22.07, age: 5.1 },
  { name: 'Niʻihau', lon: -160.15, lat: 21.9, age: 4.9 },
  { name: 'Waiʻanae', lon: -158.15, lat: 21.5, age: 3.7 },
  { name: 'Koʻolau', lon: -157.75, lat: 21.4, age: 2.6 },
  { name: 'West Molokaʻi', lon: -157.2, lat: 21.15, age: 1.9 },
  { name: 'East Molokaʻi', lon: -156.9, lat: 21.1, age: 1.8 },
  { name: 'Lānaʻi', lon: -156.93, lat: 20.83, age: 1.3 },
  { name: 'West Maui', lon: -156.6, lat: 20.88, age: 1.3 },
  { name: 'Kahoʻolawe', lon: -156.6, lat: 20.55, age: 1.1 },
  { name: 'Haleakalā', lon: -156.25, lat: 20.71, age: 0.9 },
  { name: 'Kohala', lon: -155.73, lat: 20.08, age: 0.45 },
  { name: 'Mauna Kea', lon: -155.47, lat: 19.82, age: 0.25 },
  { name: 'Hualālai', lon: -155.87, lat: 19.69, age: 0.13 },
  { name: 'Mauna Loa', lon: -155.6, lat: 19.47, age: 0.1 },
  { name: 'Kīlauea', lon: -155.29, lat: 19.41, age: 0 },
];
/**
 * The plate's motion over the plume, km per million years east and north:
 * the direction of the straight-line fit to the shields' ages and places,
 * at the speed that carries Kauaʻi to where it is in its 5.1 million years
 * (the young shields on Hawaiʻi alone would make it faster).
 */
export const PLATE_VEL: P = (() => {
  const k = SHIELDS[SHIELDS.length - 1];
  const kx = 111.32 * Math.cos((20.5 * Math.PI) / 180);
  let ae = 0;
  let an = 0;
  let aa = 0;
  for (const v of SHIELDS) {
    ae += v.age * (v.lon - k.lon) * kx;
    an += v.age * (v.lat - k.lat) * 110.6;
    aa += v.age * v.age;
  }
  const n = Math.hypot(ae, an);
  const kauai = Math.hypot((SHIELDS[0].lon - k.lon) * kx, (SHIELDS[0].lat - k.lat) * 110.6) / SHIELDS[0].age;
  return [(ae / n) * kauai, (an / n) * kauai];
})();
/** The same, cm a year. */
const PLATE_CM = Math.round(Math.hypot(...PLATE_VEL)) / 10;
/** The deep-ocean floor around the chain, m. */
const ABYSS = -4600;
/** How far a volcano has sunk since it was built, m, by its age in million years: fast at first, then slower. */
export const sunk = (age: number) => 1500 * (1 - Math.exp(-Math.max(0, age) / 1.5));
/** How long a volcano takes to grow from the sea floor to its full height, million years. */
const GROW = 0.6;

/** An arrow showing the plate's travel, centered at (x, y), with its speed. */
function arrowAlong(x: number, y: number): SVGElement[] {
  const n = Math.hypot(...PLATE_VEL);
  const [ux, uy] = [(PLATE_VEL[0] / n) * 44, (-PLATE_VEL[1] / n) * 44];
  const [head, tail] = [[x + ux, y + uy], [x - ux, y - uy]];
  return [
    arrow(tail[0], tail[1], head[0], head[1], '#fffaf0', 8), arrow(tail[0], tail[1], head[0], head[1], INK, 4.4),
    LOOK.ink(x - 52, y + 42, 'Pacific plate', { edge: '#e9f1f2' }), LOOK.ink(x - 52, y + 58, `${PLATE_CM} cm a year`, { edge: '#e9f1f2' }),
  ];
}

/** The islands named on the map, by one volcano each, and where the name goes from it. */
const NAMED: readonly [string, number, number][] = [['Kauaʻi', 0, 30], ['Koʻolau', 0, 28], ['East Molokaʻi', 0, -16], ['Haleakalā', 22, -20], ['Mauna Loa', -8, -46]];

export const driftMapFigure = figure(['played'], (ctx, t) => {
  const holder = el('div', {}, el('p.map-note', {}, 'Loading the map…'));
  const f = frame({ drawing: holder, lines: 5 });
  const START = 5.5;
  let pos = 0;
  let base: Relief | null = null;
  let live: Relief | null = null;
  let owner: Int16Array | null = null;
  let weight: Float32Array | null = null;
  let view: ReturnType<typeof mapView> | null = null;
  let painted = -1;
  const marks = svg('g');
  const paint = () => {
    const ma = START - pos / 100;
    if (pos >= START * 100 && t.goal === 'played') t.done();
    const over = SHIELDS.filter((v) => v.age >= ma - 0.15).sort((a, b) => a.age - b.age)[0];
    const away = Math.round(Math.hypot(...PLATE_VEL) * ma);
    f.readout.textContent = ma < 0.05
      ? 'Today. Kīlauea sits over the plume. Every older volcano has been carried west-northwest, and the farther it has gone, the lower it has sunk: Kauaʻi, 5 million years old and about 500 km away, has sunk about 1,500 m and been worn down too.'
      : `${ma.toFixed(1)} million years ago, with today’s islands ${away} km back toward the plume. ${over ? `Growing over the plume: ${over.name}.` : 'Kauaʻi is still to come.'} The plate carries each volcano off the plume at about ${PLATE_CM} cm a year; cut off from its magma, it stops growing and starts to sink.`;
    if (!base || !live || !owner || !weight || !view) return;
    const key = Math.round(ma * 50);
    if (key === painted) return;
    painted = key;
    // The plate as it lay `ma` million years ago: everything moved back toward the plume (east-southeast),
    // the volcanoes younger than that not yet built, and the older ones not yet sunk so far.
    const cell = cellSize(base) / 1000;
    const dx = (-PLATE_VEL[0] * ma) / cell;
    const dy = (PLATE_VEL[1] * ma) / cell;
    const { width: w, height: h, z } = base;
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const sc = Math.round(col - dx);
        const sr = Math.round(row - dy);
        let v = ABYSS;
        if (sc >= 0 && sc < w && sr >= 0 && sr < h) {
          const j = sr * w + sc;
          v = z[j];
          if (owner[j * 3] >= 0) {
            let lift = 0;
            let grown = 0;
            for (let k = 0; k < 3; k++) {
              const o = owner[j * 3 + k];
              if (o < 0) continue;
              const a = SHIELDS[o].age;
              const then = a - ma;
              const wk = weight[j * 3 + k];
              lift += wk * (sunk(a) - sunk(then));
              grown += wk * Math.max(0, Math.min(1, then / GROW + 1));
            }
            v = ABYSS + (v + lift - ABYSS) * grown;
          }
        }
        live.z[row * w + col] = v;
      }
    }
    view.paint({ shade: hillshade(live, undefined, 3), water: 0, relief: 0.8 });
    const [px, py] = view.xy(SHIELDS[SHIELDS.length - 1].lon, SHIELDS[SHIELDS.length - 1].lat);
    // Each island named once it stands above the sea, where the plate has it by then.
    const names = NAMED.filter(([name]) => SHIELDS.find((v) => v.name === name)!.age >= ma - 0.05).map(([name, dx, dy]) => {
      const v = SHIELDS.find((k) => k.name === name)!;
      const [x, y] = view!.xy(v.lon, v.lat);
      const shift = [(-PLATE_VEL[0] * ma) / cell, (PLATE_VEL[1] * ma) / cell].map((c) => (c * view!.w) / w);
      return [LOOK.ink(x + shift[0] + dx, y + dy + shift[1], v.name === 'Mauna Loa' ? 'Hawaiʻi' : v.name === 'Koʻolau' ? 'Oʻahu' : v.name === 'Haleakalā' ? 'Maui' : v.name === 'East Molokaʻi' ? 'Molokaʻi' : v.name, { anchor: 'middle', edge: '#e9f1f2' }), x + shift[0]] as const;
    }).filter(([, x]) => x < view!.w - 10).map(([node]) => node);
    redraw(marks,
      svg('circle', { cx: px, cy: py, r: 32, fill: COL.heat, opacity: 0.2 }),
      svg('circle', { cx: px, cy: py, r: 32, fill: 'none', stroke: LOOK.deep(COL.heat), 'stroke-width': 2, 'stroke-dasharray': '5 4' }),
      LOOK.ink(px, py + 48, 'plume below', { anchor: 'middle', color: LOOK.deep(COL.heat), edge: '#e9f1f2' }),
      ...names,
      ...arrowAlong(70, view.h - 82),
    );
  };
  const ts = slider('Time', 0, START * 100, 1, 0, (v) => (v >= START * 100 ? 'today' : `${(START - v / 100).toFixed(1)} million years ago`), (v) => { pos = v; paint(); }, 'heat');
  f.controls.append(player(ts, ctx, { seconds: 18 }).node, ts.node);
  paint();
  t.waitFor(
    reliefFor((p) => loadRelief(asset(p)), 'maps/hawaii').then((r) => {
      base = r;
      live = { ...r, z: new Float32Array(r.z.length) };
      // Each cell standing above the deep floor belongs to its three nearest shield volcanoes, the nearest
      // counting most, so the join between two volcanoes of different ages is a slope, not a cliff.
      owner = new Int16Array(r.z.length * 3).fill(-1);
      weight = new Float32Array(r.z.length * 3);
      const kx = 111.32 * Math.cos((20.5 * Math.PI) / 180);
      for (let row = 0; row < r.height; row++) {
        for (let col = 0; col < r.width; col++) {
          const i = row * r.width + col;
          if (r.z[i] < -3800) continue;
          const [lon, lat] = fromCell(r, col, row);
          const near = SHIELDS.map((v, k) => ({ k, d: Math.hypot((lon - v.lon) * kx, (lat - v.lat) * 110.6) })).sort((a, b) => a.d - b.d).slice(0, 3);
          if (near[0].d > 140) continue;
          const ws = near.map((n) => Math.exp(-(((n.d - near[0].d) / 12) ** 2)));
          const sum = ws.reduce((a, b) => a + b, 0);
          near.forEach((n, m) => { owner![i * 3 + m] = n.k; weight![i * 3 + m] = ws[m] / sum; });
        }
      }
      view = mapView(live, { alt: 'A shaded relief map of the main Hawaiian Islands, played over the last 5.5 million years: the islands rise one after another over the plume at the southeast and are carried northwest, sinking as they go.' });
      view.svg.append(marks);
      holder.replaceChildren(view.node, el('p.map-credit', {}, `Heights: ${r.meta.credit}. Past heights simplified: each volcano grows over the plume, then sinks; wear by rain and waves is left out.`));
      painted = -1;
      paint();
    }).catch(() => holder.replaceChildren(el('p.map-note', {}, 'The map could not be loaded here.'))),
  );
  return f.node;
});
