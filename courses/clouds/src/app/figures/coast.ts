// Figures for the Pacific coast's weather: a wind along the coast that drags
// cold water up from below, the great high offshore and the lid it presses
// down, and a bubble rising off the sea into that lid, or through it. The gray
// that comes and goes over the hills is in marine-layer.ts.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { smooth } from '../../../../../models/diagram-art/src/lines';
import { stir } from '../../../../../models/diagram-art/src/stage';
import { CEILING_M, coastBubble, coastEnvTemp, hasLid } from '../../core/coast';
import { parcelAt } from '../../core/air';
import { ask } from './ask';
import { seaMap } from './coasts';
import { letter } from './front-art';
import { SEA } from './hurricane-art';
import { COL, deg, figure, height, slider, type FigureFactory } from './kit';
import { airTraffic, along, landform, sheetCloud } from './layer-art';
import { INK, LOOK, bands, blend, heap, type Pt } from './look';
import { anvil, bend, earth, flow, gust, level, rainfall } from './storm-art';

// ---- Upwelling --------------------------------------------------------------
// What the reader should work out: a wind along the shore moves the top water
// to its right, so a north wind pulls it away and cold water has to rise in
// its place. When the sea is colder than the air's dew point, fog.

/**
 * The sea at the shore, °C, after a few days of summer wind blowing along the
 * coast at `kmh`: from the north when positive (upwelling, colder), from the
 * south when negative (the warm top water piled against the shore).
 */
export const shoreSea = (kmh: number) => (kmh >= 0 ? 15 - 0.15 * kmh : 15 - 0.05 * kmh);
/** The summer air off the sea: its dew point, °C. */
const SEA_AIR_DEW = 13;

export const upwellingFigure = figure(['fog'], (ctx, t) => {
  const [W, H, SURF, SHORE] = [400, 312, 146, 304];
  const f = LOOK.frame(W, H, 5);
  let wind = 0;
  const [sea, air] = [svg('g'), svg('g')];
  const water = airTraffic({ edge: INK.ink });
  const [teal, blue, warm] = [LOOK.deep(COL.dew), LOOK.deep(COL.blue), LOOK.deep(COL.parcel)];
  const shoreline = [[SHORE - 34, H], [SHORE - 12, 214], [SHORE, SURF], [SHORE + 24, SURF - 8], [SHORE + 60, SURF - 30], [W, SURF - 44]] as const;
  const land = landform([...shoreline].map(([x, y]): Pt => [x, y]), H, { high: '#9c86b4', low: '#4a3d6b' });
  const tones = ['#a9cbe2', '#8db4dc', '#7399d0', '#5a7cc0', '#4661ab'];
  // The sea against the air's dew point: the one comparison the fog turns on.
  const T = (c: number) => 22 + ((c - 8) / 9) * 150;
  f.svg.append(
    bands(W, SURF), sea, land, water.node, air,
    LOOK.ink(12, 21, 'sea at the shore, against'), LOOK.ink(12, 36, 'the air’s dew point, 13 °C', { color: teal }),
    line(T(8), 62, T(17), 62, INK.ink, 1.4), ...[8, 11, 14, 17].flatMap((c) => [line(T(c), 62, T(c), 67, INK.ink, 1.2), LOOK.soft(T(c), 80, `${c}°`, { anchor: 'middle' })]),
    line(T(SEA_AIR_DEW), 48, T(SEA_AIR_DEW), 68, teal, 2.4),
  );
  const paint = () => {
    const sst = shoreSea(wind);
    const k = Math.max(0, wind) / 40;
    const pile = Math.max(0, -wind) / 20;
    // Layers of water, each colder than the one above, bowed up at the shore by the upwelling and down by the pile.
    redraw(sea, svg('rect', { x: 0, y: SURF, width: W, height: H - SURF, fill: tones[0] }), ...[0, 1, 2, 3].map((i) => {
      const y = SURF + 30 + i * 32;
      const pts = along(-6, SHORE + 4, (x) => {
        const near = Math.exp(-(((SHORE - x) / 105) ** 2));
        return Math.max(SURF + 1, y - k * (y - SURF) * (1.02 - i * 0.16) * near + pile * 22 * near);
      }, 10);
      return svg('path', { d: `${smooth(pts)}V${H}H-6Z`, fill: tones[i + 1] });
    }), line(0, SURF, SHORE, SURF, '#ffffff', 1.6, { opacity: 0.8 }));
    const fast = 280;
    const up: Pt[] = bend([SHORE - 150, H - 16], [SHORE - 34, H - 18], [SHORE - 30, SURF + 60]).concat(bend([SHORE - 30, SURF + 56], [SHORE - 28, SURF + 12], [SHORE - 74, SURF + 11]), [[-6, SURF + 11]]);
    const down: Pt[] = [[-6, SURF + 11], ...bend([SHORE - 74, SURF + 11], [SHORE - 24, SURF + 12], [SHORE - 32, SURF + 66]), ...bend([SHORE - 34, SURF + 72], [SHORE - 44, SURF + 98], [SHORE - 96, SURF + 100])];
    water.set(wind > 0 ? [{ key: 'n', pts: up, color: '#e6f5ff', speed: fast, gap: 170 - 90 * k }] : wind < 0 ? [{ key: 's', pts: down, color: COL.parcel, speed: fast, gap: 150 - 50 * pile }] : []);
    const fog = Math.max(0, SEA_AIR_DEW - sst) * 13;
    const mark = T(sst);
    redraw(air,
      ...(fog > 0 ? [sheetCloud(along(SHORE - 70 - fog * 2.4, W + 10, (x) => SURF - 14 - fog * Math.min(1, (x - (SHORE - 70 - fog * 2.4)) / 40) - Math.sin(x / 13) * 3), along(SHORE - 70 - fog * 2.4, W + 10, () => SURF - 1), 0.25, 0.93), LOOK.ink(SHORE - 6, SURF - 14 - fog * 0.4, 'fog', { anchor: 'middle', as: 'title' })] : []),
      svg('path', { d: `M${mark},58l-6,-10h12Z`, fill: sst <= SEA_AIR_DEW ? COL.blue : COL.parcel, stroke: '#ffffff', 'stroke-width': 1 }),
      // The wind along the shore, end on: a point coming at you, a cross going away.
      ...(wind ? [
        svg('circle', { cx: 222, cy: 34, r: 13, fill: '#ffffff', stroke: INK.ink, 'stroke-width': 2 }),
        wind > 0 ? svg('circle', { cx: 222, cy: 34, r: 4, fill: INK.ink }) : svg('path', { d: 'M213,25L231,43M231,25L213,43', stroke: INK.ink, 'stroke-width': 2.2 }),
        LOOK.ink(243, 21, `wind from the ${wind > 0 ? 'north' : 'south'}`), LOOK.ink(243, 36, `${Math.abs(Math.round(wind))} km/h`), LOOK.soft(243, 51, wind > 0 ? 'toward you' : 'away from you'),
      ] : [LOOK.ink(243, 28, 'no wind')]),
      LOOK.ink(12, SURF + 44, `${deg(Math.round(sst))} at the shore`, { as: 'title' }),
      ...(wind > 0 ? [LOOK.ink(12, SURF - 8, 'top water drifts out to sea', { color: blue }), LOOK.cream(12, H - 12, 'cold water, from 100 m down')] : []),
      ...(wind < 0 ? [LOOK.ink(12, SURF - 8, 'top water drifts to the shore', { color: warm }), LOOK.cream(12, H - 12, 'warm top water pushed down')] : []),
      LOOK.cream(W - 8, H - 12, 'the coast', { anchor: 'end' }), LOOK.pale(W - 8, H - 28, 'looking north', { anchor: 'end' }),
    );
    const what = sst <= SEA_AIR_DEW
      ? 'The sea is now colder than the air’s dew point, so the air lying on it is chilled until it fogs.'
      : wind > 0
        ? 'The air on the sea is cooled, but not yet to its dew point.'
        : wind < 0 ? 'The warm water stays at the shore, and the air over it stays clear.' : 'No wind: the sea stays as the summer left it.';
    f.readout.textContent = (wind > 0 ? 'The top water drifts to the right of the wind, away from the shore, and cold water rises to replace it. ' : wind < 0 ? 'Now the top water drifts to the right of a south wind: toward the shore, where it piles up and sinks. ' : '') + what;
    if (t.goal === 'fog' && sst <= SEA_AIR_DEW - 1) t.done();
  };
  const motion = stir(f.node, ctx, (dt) => water.move(dt), 4);
  f.controls.append(slider('Wind along the coast', -20, 40, 5, 0, (v) => (v > 0 ? `${v} km/h from the north` : v < 0 ? `${-v} km/h from the south` : 'calm'), (v) => { wind = v; paint(); motion.wake(); }, 'ink').node);
  paint();
  return f.node;
});

// ---- The Pacific High and its lid -------------------------------------------
// What the reader should work out: one great high does two things at once. Its
// winds blow south along the coast, and its sinking air, warmed on the way
// down, lies over the cold sea air as a lid.

export const pacificHighDiagram: FigureFactory = (ctx) => {
  const [W, H, MAPW, X0, GROUND, KM] = [400, 300, 232, 244, 262, 50];
  const d = LOOK.still(W, H);
  const map = seaMap({ lon: [200, 254], lat: [16, 56], x: 0, y: 30, w: MAPW, h: H - 30 }, '#efe6d6', '#ffffff');
  const C = map.xy(220, 37.5);
  const [blue, red] = [LOOK.deep(COL.blue), LOOK.deep(COL.red)];
  const yOf = (km: number) => GROUND - km * KM;
  const swirl = (start: number): Pt[] => Array.from({ length: 25 }, (_, i) => { const [a, r] = [start + (i / 24) * 1.35, 56 + i * 0.75]; return [C[0] + Math.cos(a) * r * 1.12, C[1] + Math.sin(a) * r * 1.12] as const; });
  const warm = blend([0, 0, 0, 1], [[0, '#fbe0cf', 0.3], [1, '#f3a27c', 0.75]]);
  const sf = map.xy(237.6, 37.8);
  const units = ctx.save.units;
  d.svg.append(
    warm.node, bands(W, H),
    svg('rect', { x: 0, y: 30, width: MAPW, height: H - 30, fill: SEA.lit }), map.land,
    ...[82, 58, 34].map((r) => svg('ellipse', { cx: C[0], cy: C[1], rx: r * 1.1, ry: r, fill: COL.blue, opacity: 0.08 })),
    ...[82, 58, 34].map((r) => svg('ellipse', { cx: C[0], cy: C[1], rx: r * 1.1, ry: r, fill: 'none', stroke: blue, 'stroke-width': 1.1, opacity: 0.45 })),
    ...[1.5, 3.05, 4.6].map((a) => flow(swirl(a), COL.blue, 6)),
    // The north wind along the coast.
    flow([[43.5, 233.2], [40.5, 233.4], [37, 234.8], [33.5, 237.6], [30.5, 240.4]].map(([lat, lon]) => map.xy(lon, lat)), COL.env, 9),
    letter(C[0], C[1] - 4, 'H'), LOOK.ink(C[0], C[1] + 24, 'sinking air', { anchor: 'middle', color: blue }),
    svg('circle', { cx: sf[0], cy: sf[1], r: 3.6, fill: INK.ink, stroke: '#ffffff', 'stroke-width': 1.2 }),
    LOOK.ink(sf[0] + 9, sf[1] - 6, 'San', { edge: '#efe6d6' }), LOOK.ink(sf[0] + 9, sf[1] + 8, 'Francisco', { edge: '#efe6d6' }),
    LOOK.ink(12, 52, 'the Pacific High, summer', { color: blue }),
    LOOK.ink(12, H - 26, 'its winds blow south', { color: LOOK.deep(COL.env) }), LOOK.ink(12, H - 11, 'along the coast', { color: LOOK.deep(COL.env) }),
    LOOK.ink(12, 20, 'from above'), LOOK.ink(X0, 20, 'a slice off the coast'),
    // The slice: sinking air warming as it comes down onto the cool layer over the sea.
    svg('rect', { x: X0, y: 30, width: W - X0, height: yOf(0.6) - 30, fill: warm.fill }),
    svg('rect', { x: X0, y: yOf(0.6), width: W - X0, height: GROUND - yOf(0.6), fill: '#bcd3ec' }),
    sheetCloud(along(X0, W + 6, (x) => yOf(0.58) + Math.sin(x / 9) * 1.2), along(X0, W + 6, (x) => yOf(0.32) + Math.sin(x / 7) * 1.4), 0.5),
    earth(W, GROUND, H, X0), svg('rect', { x: X0, y: GROUND, width: W - X0, height: H - GROUND, fill: SEA.deep }),
    ...[[260, 42], [X0 + 78, 172], [384, 42]].map(([x, y]) => gust(x, y, x, 206, COL.parcel, 8)),
    level(X0, W, yOf(0.6), red, '6 4'),
    ...[['sinking air,', 112], ['squeezed and', 128], ['warmed on', 144], ['the way down', 160]].map(([s, y]) => LOOK.ink(X0 + 78, y as number, s as string, { anchor: 'middle', edge: '#f7cdb8', color: red })),
    svg('rect', { x: X0 + 4, y: yOf(0.6) - 19, width: 46, height: 16, rx: 3, fill: '#ffffff', opacity: 0.8 }), LOOK.ink(X0 + 8, yOf(0.6) - 7, 'the lid', { color: red }),
    LOOK.soft(W - 4, yOf(0.6) - 7, units === 'metric' ? '600 m' : '2,000 ft', { anchor: 'end', edge: '#f5b699' }),
    LOOK.ink(X0 + 8, GROUND - 3, 'cool, damp air'),
    LOOK.cream(X0 + 8, GROUND + 23, 'cold sea'),
  );
  return { node: d.node };
};

// ---- A bubble off the sea ---------------------------------------------------
// What the reader should work out: how high air off the sea can rise is set by
// two numbers, how warm the sea is and how warm the air is aloft, and on this
// coast in summer both are against it.

const BUBBLE_GUESSES = ['Up to the lid, a few hundred meters', 'Halfway up the sky', 'All the way: a thunderstorm'] as const;
const BUBBLE_RIGHT = 0;

export const coastSoundingFigure = figure(['storm'], (ctx, t) => {
  const [W, H, SKY] = [400, 280, 296];
  const f = LOOK.frame(W, H, 4);
  const units = ctx.save.units;
  let sea = 13;
  let aloft = 20;
  const marks = units === 'metric' ? [0, 3000, 6000, 9000, 12000] : [0, 3048, 6096, 9144];
  const a = axes(LOOK, { x: 68, y: 36, w: 218, h: 198, across: { from: -72, to: 34, marks: [[-60, '−60°'], [-30, '−30°'], [0, '0°'], [30, '30°']], name: 'temperature, °C' }, up: { from: 0, to: CEILING_M, marks: marks.map((m) => [m, m ? height(m, units) : 'sea']) } });
  const [violet, orange] = [LOOK.deep(COL.env), LOOK.deep(COL.parcel)];
  const under = blend([0, 0, 0, 1], [[0, '#c3d6f3'], [1, '#fbe3da']]);
  const live = svg('g');
  f.svg.append(
    under.node, bands(W, H), ...a.ground,
    svg('rect', { x: SKY, y: 0, width: W - SKY, height: a.Y(0), fill: under.fill }), svg('rect', { x: SKY, y: a.Y(0), width: W - SKY, height: H - a.Y(0), fill: SEA.mid }),
    LOOK.ink(SKY + 8, 20, 'the cloud'), LOOK.ink(12, 18, 'height'), live);
  const paint = () => {
    const now = { seaC: sea, aloftC: aloft };
    const { baseM, topM } = coastBubble(now);
    const steps = Array.from({ length: CEILING_M / 100 + 1 }, (_, i) => i * 100);
    const env = steps.map((h): Pt => [coastEnvTemp(h, now), h]);
    const rise = steps.filter((h) => h <= topM).map((h): Pt => [parcelAt(h, sea + 1.5, sea).tempC, h]);
    const waiting = guess.asking();
    const mid = (SKY + W) / 2;
    const [y0, y1] = [a.Y(baseM), a.Y(Math.max(topM, baseM + 150))];
    const clip = (pts: readonly Pt[]) => pts.filter(([c]) => c >= -72);
    redraw(live,
      a.curve(clip(env), COL.env, 2.6),
      LOOK.ink(a.X(coastEnvTemp(6000, now)) - 8, a.Y(6000) + 4, 'the air', { anchor: 'end', color: violet, edge: '#f6f1f4' }),
      ...(hasLid(now) ? [LOOK.ink(Math.min(a.X(aloft) + 7, 258), a.Y(1500) - 4, 'lid', { color: violet })] : []),
      LOOK.cream(mid, a.Y(0) + 20, `${deg(Math.round(sea))} sea`, { anchor: 'middle' }),
      ...(waiting ? [
        // The start of the climb and no more, until the guess is in.
        svg('circle', { cx: a.X(sea + 1.5), cy: a.Y(0) - 7, r: 7, fill: '#ffffff', stroke: COL.parcel, 'stroke-width': 2.6 }),
        LOOK.ink(a.X(sea + 1.5) - 14, a.Y(0) - 22, 'a bubble off the sea', { anchor: 'end', color: orange }),
        LOOK.ink(mid, 146, '?', { as: 'figure', anchor: 'middle' }),
      ] : [
        a.between(clip(rise), clip(steps.filter((h) => h <= topM).map((h): Pt => [coastEnvTemp(h, now), h])), COL.parcel, 0.32),
        a.curve(clip(rise), COL.parcel, 2.8),
        level(a.X(-72), W, a.Y(topM), orange),
        LOOK.ink(a.X(-72) + 4, a.Y(topM) + -6, `stops at ${height(topM, units)}`, { color: orange, edge: '#f6f1f4' }),
        ...(topM > 2500 ? [LOOK.ink(Math.min(a.X(parcelAt(topM * 0.55, sea + 1.5, sea).tempC) + 8, 226), a.Y(topM * 0.55), 'the bubble', { color: orange })] : []),
        a.dot(rise[rise.length - 1][0], topM, COL.parcel, 5),
        topM < baseM + 50 ? null
          : topM < 1200 ? sheetCloud(along(SKY, W + 6, (x) => y1 + Math.sin(x / 8) * 0.8), along(SKY, W + 6, (x) => y0 + Math.sin(x / 6) * 0.8), 0.45)
            : heap(mid, y0, y0 - y1 - (topM > 7500 ? 8 : 0), 24 + (y0 - y1) * 0.1, topM > 7500 ? 4 : 6),
        ...(topM > 7500 ? [anvil(mid, y1, SKY + 2, W + 2, 34, 24), rainfall(mid - 26, mid + 26, y0, a.Y(0), { step: 6 })] : []),
      ]),
    );
    const kind = topM < 1200 ? 'a flat gray deck under the lid, and nothing more' : topM < 4000 ? 'heaps that stop well short of the ice, so no thunder' : topM < 7500 ? 'deep showers with ice and hail in their tops: thunder is possible' : 'a towering thunderstorm';
    f.readout.textContent = waiting
      ? `A summer day on the coast: a ${deg(sea)} sea, and air at ${deg(aloft)} a kilometer and a half up, kept warm by the sinking air. How high will a bubble off the sea get?`
      : `The bubble rises while it is warmer than the air around it (the orange area is its fuel) and stops at ${height(topM, units)}: ${kind}.`;
    if (!waiting && guess.picked() >= 0 && topM < 1200 && sea === 13 && aloft === 20) guess.mark();
    if (t.goal === 'storm' && !waiting && topM >= 8000) t.done();
  };
  const guess = ask(t, f.controls, {
    goal: 'storm', options: BUBBLE_GUESSES, right: BUBBLE_RIGHT, button: 'Let it rise', go: () => paint(),
    sliders: [
      slider('Sea temperature', 8, 30, 1, sea, (v) => deg(Math.round(v)), (v) => { sea = v; paint(); }, 'dew'),
      slider('Air 1.5 km up', -10, 25, 1, aloft, (v) => deg(Math.round(v)), (v) => { aloft = v; paint(); }, 'env'),
    ],
  });
  paint();
  guess.begin();
  return f.node;
});
