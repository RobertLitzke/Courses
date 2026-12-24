// Figures for hurricanes: the loop of air behind the trade winds, a ship
// sailing through a storm (the wind and the barometer, the calm of the eye and
// the wind back from the other side), the belts where they form and the paths
// they take, and the sea piled up at the shore. The heat engine that runs one
// is in heat-engine.ts.

import { svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { EYE_KM, category, pressureAt, surgeM, windAt } from '../../core/hurricane';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { pathOf, smooth } from '../../../../../models/diagram-art/src/lines';
import { ask } from './ask';
import { seaMap } from './coasts';
import { redraw } from './draw';
import { SEA, wheel } from './hurricane-art';
import { COL, choices, figure, slider, type FigureFactory } from './kit';
import { INK, LOOK, bands, heap, type Pt } from './look';
import { anvil, bend, flow, gust, house, level, rainfall } from './storm-art';

const kmh = (ms: number) => `${Math.round(ms * 3.6)} km/h`;

/** The sea in a slice or a map: two flat tones. */
const water = (w: number, y: number, h: number) => [svg('rect', { x: 0, y, width: w, height: h - y, fill: SEA.lit }), svg('rect', { x: 0, y: y + (h - y) * 0.45, width: w, height: (h - y) * 0.55, fill: '#8fb0da' })];

// ---- Trade winds -----------------------------------------------------------------

export const tradeWindsDiagram: FigureFactory = () => {
  const [W, H, SEAY] = [400, 280, 226];
  const d = LOOK.still(W, H);
  // A slice from 30° N to 30° S: rising air at the equator, sinking at 30°, trade winds blowing back in near the surface.
  const cold = LOOK.deep(COL.coldInk);
  const top = 62;
  const side = (s: 1 | -1) => {
    const x = (v: number) => 200 + s * v;
    return [
      flow(bend([x(30), top], [x(110), top - 9], [x(164), top + 2]), COL.env, 6),
      flow(bend([x(176), top + 8], [x(182), 130], [x(174), SEAY - 22]), COL.coldInk, 6),
      flow(bend([x(168), SEAY - 10], [x(110), SEAY - 9], [x(56), SEAY - 10]), INK.ink, 6),
    ];
  };
  d.svg.append(
    bands(W, SEAY), ...water(W, SEAY, H),
    ...[[-26, 104, 17, 4], [27, 116, 18, 9], [0, 142, 21, 6]].flatMap(([dx, tall, half, seed]) => [rainfall(200 + dx - half * 0.6, 200 + dx + half * 0.6, SEAY - 12, SEAY - 1, { step: 6 }), heap(200 + dx, SEAY - 12, tall, half, seed)]),
    anvil(200, SEAY - 154, 142, 258, 19, 18),
    gust(200, SEAY - 8, 200, top + 24, COL.parcel, 8),
    ...side(-1), ...side(1),
    LOOK.ink(200, 24, 'high up, the air flows toward the poles', { anchor: 'middle', color: LOOK.deep(COL.env) }),
    LOOK.soft(200, 40, 'and cools', { anchor: 'middle' }),
    LOOK.ink(38, 112, 'sinking air', { color: cold }), LOOK.soft(38, 128, 'dry, clear skies:'), LOOK.soft(38, 143, 'the Pacific High,'), LOOK.soft(38, 158, 'the deserts'),
    LOOK.ink(362, 112, 'sinking air', { anchor: 'end', color: cold }), LOOK.soft(362, 128, 'the same in', { anchor: 'end' }), LOOK.soft(362, 143, 'the south', { anchor: 'end' }),
    LOOK.ink(92, SEAY - 34, 'trade winds', { anchor: 'middle' }), LOOK.soft(92, SEAY - 20, 'from the northeast', { anchor: 'middle' }),
    LOOK.ink(308, SEAY - 34, 'trade winds', { anchor: 'middle' }), LOOK.soft(308, SEAY - 20, 'from the southeast', { anchor: 'middle' }),
    LOOK.ink(200, SEAY + 20, 'rising air, storms every day', { anchor: 'middle' }),
    LOOK.ink(12, H - 12, '30° N'), LOOK.ink(200, H - 12, 'the equator', { anchor: 'middle' }), LOOK.ink(388, H - 12, '30° S', { anchor: 'end' }),
  );
  return { node: d.node };
};

// ---- A ship through the storm -----------------------------------------------------------
// What the reader should work out: the order things come in. The barometer
// falls and the wind climbs, then calm, then the same wind from the other side.
// The storm above and the two records below share one scale of distance.

export const shipThroughFigure = figure(['eye'], (_ctx, t) => {
  const [W, H, SEAY] = [400, 316, 108];
  const f = LOOK.frame(W, H, 4);
  const box = { x: 44, w: 336 };
  const across = { from: -300, to: 300, marks: [] as number[] };
  const glass = axes(LOOK, { ...box, y: 134, h: 56, across, up: { from: 935, to: 1015, marks: [940, 975, 1010].map((p) => [p, `${p}`] as const), name: 'barometer, hPa' } });
  const gale = axes(LOOK, { ...box, y: 218, h: 60, across: { ...across, marks: [[-300, '300'], [-150, '150'], [0, 'center'], [150, '150'], [300, '300']], name: 'km from the center' }, up: { from: 0, to: 62, marks: [[0, '0'], [100 / 3.6, '100'], [200 / 3.6, '200']], name: 'wind, km/h' } });
  const X = glass.X;
  const steps = Array.from({ length: 201 }, (_, i) => -300 + i * 3);
  const [pDeep, wDeep] = [LOOK.deep(COL.env), LOOK.deep(COL.parcel)];
  const id = 'ship-sea';
  const g = svg('g');
  const logs = svg('g');
  f.svg.append(
    svg('clipPath', { id }, svg('rect', { x: 0, y: 0, width: W, height: SEAY })),
    svg('g', { 'clip-path': `url(#${id})` },
      svg('rect', { x: 0, y: 0, width: W, height: SEAY, fill: SEA.mid }),
      svg('rect', { x: 0, y: 0, width: W, height: SEAY * 0.4, fill: SEA.lit, opacity: 0.4 }),
      wheel(X(0), 54, 88, 1),
      svg('circle', { cx: X(0), cy: 54, r: (EYE_KM / 600) * box.w, fill: SEA.mid }),
      level(0, W, 54, INK.ink, '2 5')),
    ...glass.ground, ...gale.ground, logs, g,
  );
  let at = -300;
  const paint = () => {
    const [w, p] = [windAt(at), pressureAt(at)];
    // The ship sails east. The wind blows anticlockwise round the center: from the north on its west side, from the south on its east side.
    const from = Math.abs(at) < EYE_KM ? 'calm' : at < 0 ? 'north' : 'south';
    const long = 14 + w * 0.42;
    const x = X(at);
    const s = from === 'north' ? 1 : -1;
    const ax = x + (at < 0 ? (x < 62 ? 18 : -16) : x > W - 26 ? -18 : 16);
    const run = steps.filter((k) => k <= at);
    redraw(logs,
      glass.curve(steps.map((k): Pt => [k, pressureAt(k)]), pDeep, 1.3, '2 4'), gale.curve(steps.map((k): Pt => [k, windAt(k)]), wDeep, 1.3, '2 4'),
      ...(run.length > 1 ? [glass.curve(run.map((k): Pt => [k, pressureAt(k)]), COL.env, 2.6), gale.curve(run.map((k): Pt => [k, windAt(k)]), COL.parcel, 2.6)] : []));
    redraw(g,
      // Broken where the words are.
      ...[[62, 108], [134, 190], [218, 278]].map(([y0, y1]) => line(x, y0, x, y1, INK.ink, 1, { 'stroke-dasharray': '3 3' })),
      ...(from === 'calm' ? [] : [gust(ax, 54 - s * long * 0.5, ax, 54 + s * long * 0.5, COL.parcel, 6)]),
      svg('path', { d: `M${x - 10},53 H${x + 10} L${x + 6},60 H${x - 6}Z M${x - 5},51 h7 v-5 h-7Z M${x - 1},46 v-6`, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.2, 'paint-order': 'stroke' }),
      glass.dot(at, p, COL.env), gale.dot(at, w, COL.parcel),
      LOOK.ink(388, 126, `${Math.round(p)} hPa`, { anchor: 'end', color: pDeep }),
      LOOK.ink(388, 210, from === 'calm' ? 'calm' : `${kmh(w)} from the ${from}`, { anchor: 'end', color: wDeep }),
    );
    f.readout.textContent = Math.abs(at) < EYE_KM
      ? 'The eye. The wind drops to a breeze, the sun may break through, and the barometer is at its lowest. Sinking air has cleared the cloud. Half the storm is still to come.'
      : Math.abs(at) < 40
        ? 'The eyewall: the strongest winds and the heaviest rain, in the ring of storms round the eye.'
        : at < 0
          ? 'Heading in: the barometer falls faster and faster, and the wind rises, from the north.'
          : 'Out the other side: the wind is back, as strong as before, but from the opposite direction, and the barometer climbs.';
    if (t.goal === 'eye' && at > 60) t.done();
  };
  f.controls.append(slider('The ship’s course', -300, 300, 5, at, (v) => (v === 0 ? 'the center' : `${Math.abs(v)} km ${v < 0 ? 'before' : 'past'} the center`), (v) => { at = v; paint(); }, 'ink').node);
  paint();
  return f.node;
});

// ---- Where they form, and where they go ------------------------------------------------

export const hurricaneBeltDiagram: FigureFactory = () => {
  const [W, H] = [400, 252];
  const d = LOOK.still(W, H);
  const box = { lon: [95, 355] as const, lat: [-38, 48] as const, x: 0, y: 34, w: W, h: 160 };
  const map = seaMap(box, '#efe6ee', '#a795bd');
  const { xy } = map;
  // Longitudes run east from Greenwich, so the Pacific is in the middle.
  const homes: [number, number][][] = [
    [[108, 8], [128, 6], [168, 6], [178, 14], [166, 24], [128, 27], [112, 21]],
    [[262, 8], [246, 8], [222, 9], [222, 18], [248, 23], [264, 17]],
    [[340, 8], [318, 7], [296, 10], [278, 11], [264, 19], [266, 29], [284, 31], [304, 29], [332, 19]],
    [[105, -7], [138, -9], [168, -6], [204, -9], [204, -20], [174, -27], [150, -22], [108, -21]],
  ];
  const tracks: [number, number][][] = [
    [[162, 9], [146, 13], [132, 19], [127, 26], [134, 34], [150, 42]],
    [[142, 9], [128, 15], [115, 19], [106, 21]],
    [[258, 12], [246, 16], [235, 21], [228, 25]],
    [[330, 11], [310, 15], [294, 21], [283, 27], [284, 34], [298, 42]],
    [[306, 13], [290, 17], [276, 22], [270, 29]],
    [[176, -10], [166, -15], [163, -22], [172, -31]],
    [[128, -12], [118, -16], [114, -22], [121, -31]],
  ];
  const red = LOOK.deep(COL.red);
  const at = (lat: number) => xy(200, lat)[1];
  d.svg.append(
    svg('rect', { x: 0, y: box.y, width: W, height: box.h, fill: '#b9cfec' }),
    ...homes.map((h) => svg('path', { d: smooth(h.map(([x, y]) => xy(x, y)), true), fill: COL.parcel, 'fill-opacity': 0.42 })),
    map.land,
    ...[30, -30].map((lat) => line(0, at(lat), W, at(lat), INK.soft, 0.8, { opacity: 0.6 })),
    line(0, at(0), W, at(0), INK.ink, 1.3),
    ...tracks.flatMap((tr) => {
      const pts = tr.map(([x, y]) => xy(x, y));
      const fine: Pt[] = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b, c, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
        for (let j = 0; j < 6; j++) {
          const k = j / 6;
          const h = (m: 0 | 1) => 0.5 * (2 * b[m] + (c[m] - a[m]) * k + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * k * k + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * k ** 3);
          fine.push([h(0), h(1)]);
        }
      }
      fine.push(pts[pts.length - 1]);
      return [flow(fine, COL.red, 4.4), svg('circle', { cx: pts[0][0], cy: pts[0][1], r: 4, fill: COL.red, stroke: '#ffffff', 'stroke-width': 1.3 })];
    }),
    LOOK.ink(200, 22, 'a belt on each side of the equator, none on it', { anchor: 'middle' }),
    LOOK.ink(186, at(0) - 5, 'the equator', { edge: '#b9cfec' }),
    LOOK.soft(186, at(0) + 15, 'too little turn', { edge: '#b9cfec', color: INK.ink }),
    LOOK.soft(246, at(-24), 'sea too cool', { anchor: 'middle', color: INK.ink }),
    LOOK.ink(396, at(30) - 4, '30° N', { anchor: 'end', edge: '#d5dfee' }), LOOK.ink(396, at(-30) - 4, '30° S', { anchor: 'end', edge: '#d5dfee' }),
    svg('rect', { x: 12, y: H - 46, width: 16, height: 10, fill: COL.parcel, 'fill-opacity': 0.55 }), LOOK.ink(34, H - 37, 'warm sea and enough turn: they form here'),
    svg('circle', { cx: 16, cy: H - 17, r: 4, fill: COL.red, stroke: '#ffffff', 'stroke-width': 1.3 }), gust(20, H - 17, 44, H - 17, COL.red, 4),
    LOOK.ink(50, H - 13, 'carried west, then away from the equator', { color: red }),
  );
  return { node: d.node };
};

// ---- Storm surge --------------------------------------------------------------------------
// What the reader should work out: over deep water the push spreads down and
// water runs back underneath; over a shallow shelf it can only pile up. Heights
// above the sea are to one scale, with a house to measure them by.

const SURGE_GUESSES = ['Higher on the shallow coast', 'Higher on the steep coast', 'The same: it is the same wind'] as const;

export const surgeFigure = figure(['surge'], (_ctx, t) => {
  const [W, H, SEAY, COAST, M] = [400, 262, 156, 286, 9.4];
  const f = LOOK.frame(W, H, 4);
  let wind = 58;
  let shallow = 0;
  const g = svg('g');
  f.svg.append(bands(W, 140), g);
  const deep = LOOK.deep(COL.blue);
  const paint = () => {
    const flat = shallow === 1;
    const s = surgeM(wind, flat);
    const bed = (x: number) => (flat ? SEAY + 5 + ((COAST - x) / COAST) * 30 : x > COAST - 44 ? SEAY + 5 + ((COAST - x) / 44) * 66 : SEAY + 71 + (COAST - 44 - x) * 0.03);
    const xs = Array.from({ length: 30 }, (_, i) => (i / 29) * COAST);
    const top = xs.map((x): Pt => [x, SEAY - s * M * Math.exp(-(((COAST - x) / 95) ** 2))]);
    // Inland the flood thins out over rising ground.
    const reach = Math.min(W + 40, COAST + 10 + s * 24);
    const land = (x: number) => SEAY - 2 - (x - COAST) * 0.05;
    const flood: Pt[] = [[COAST, SEAY - s * M], [(COAST + reach) / 2, SEAY - s * M * 0.72], [reach, land(reach)]];
    const home = 346;
    redraw(g,
      svg('path', { d: pathOf([...xs.map((x): Pt => [x, bed(x)]), [COAST, SEAY], [COAST + 2, land(COAST)], [W, land(W)], [W, H], [0, H]], true), fill: COL.ground }),
      house(home, land(home) + 1, 48),
      svg('path', { d: pathOf([...top, ...xs.map((x): Pt => [x, bed(x)]).reverse()], true), fill: SEA.mid }),
      svg('path', { d: `${smooth(flood)}L${COAST},${land(COAST).toFixed(1)}Z`, fill: SEA.mid, 'fill-opacity': 0.8 }),
      svg('path', { d: `${pathOf(top)}${smooth(flood).replace('M', 'L')}`, fill: 'none', stroke: deep, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
      level(0, COAST, SEAY, INK.ink, '4 3'),
      LOOK.ink(12, SEAY + 17, 'normal sea level'),
      gust(24, 44, 40 + wind * 1.9, 44, INK.ink, 3 + wind / 12),
      LOOK.ink(24, 28, `wind onto the shore, ${kmh(wind)}`),
      ...(flat
        ? [gust(150, SEAY + 12, 262, SEAY - 6, COL.blue, 4.6), LOOK.cream(150, H - 36, 'a wide, shallow shelf', { anchor: 'middle' }), LOOK.pale(150, H - 20, 'no room to flow back', { anchor: 'middle' })]
        : [flow(bend([140, SEAY + 10], [276, SEAY + 4], [240, SEAY + 40]), COL.blue, 4.6), gust(222, SEAY + 52, 96, SEAY + 54, COL.blue, 4.6), LOOK.cream(150, H - 12, 'steep: deep water close in, room to flow back', { anchor: 'middle' })]),
      line(COAST - 8, SEAY, COAST - 8, SEAY - s * M, deep, 1.6), line(COAST - 12, SEAY, COAST - 4, SEAY, deep, 1.6), line(COAST - 12, SEAY - s * M, COAST - 4, SEAY - s * M, deep, 1.6),
      LOOK.ink(COAST - 16, SEAY - s * M * 0.5 - (s > 3 ? 0 : 16), `${s.toFixed(1)} m`, { as: 'title', anchor: 'end', color: deep, edge: '#eee4ee' }),
    );
    if (q.asking()) {
      f.readout.textContent = `A Category 4 hurricane blows straight onshore. Here the sea floor drops away steeply near the coast, and the sea at the shore rises ${s.toFixed(1)} m. The same storm hits a coast with a wide, shallow shelf…`;
      return;
    }
    if (q.picked() >= 0) q.mark();
    f.readout.textContent = `${flat ? 'Over a wide, shallow shelf the water the wind pushes in has nowhere to go but up' : 'Over deep water the push spreads through a deep layer, and water flows back underneath'}: ${s.toFixed(1)} m of surge${s >= 4 ? ', with waves on top. Enough to sweep houses away' : ''}.`;
    if (t.goal === 'surge' && flat && s >= 5) t.done();
  };
  const windS = slider('Wind', 20, 80, 2, wind, (v) => `${kmh(v)}, ${category(v)}`, (v) => { wind = v; paint(); }, 'ink');
  let made = false;
  const shelf = choices(['Steep shelf', 'Shallow shelf'], (i) => { shallow = i; if (made) paint(); });
  const q = ask(t, f.controls, {
    goal: 'surge', options: SURGE_GUESSES, right: 0, button: 'Send it to the shallow coast', sliders: [windS], also: shelf.node,
    go: () => shelf.pick(1),
  });
  shelf.pick(0);
  made = true;
  q.begin();
  paint();
  return f.node;
});
