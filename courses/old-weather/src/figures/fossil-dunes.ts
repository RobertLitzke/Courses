// Lesson 1, Winds written in sand: the dip directions of cross-beds, gathered
// into a rose diagram, give the wind's heading; a steady wind is a latitude
// clue; and the roses of the western US swung as North America drifted north.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import { segmented } from 'didactics/ui';
import { COL, dial, figure, guessFirst, player, slider } from './kit';
import { gust, LOOK, slab, wind } from './look';
import { button } from './plot';

const W = 400;
const rad = (d: number) => (d * Math.PI) / 180;
/** Degrees into 0 to 360. */
export const norm = (d: number) => ((d % 360) + 360) % 360;

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** A compass bearing in words: 40 → "north-east". */
export const compass = (deg: number) => COMPASS[Math.round(norm(deg) / 45) % 8];

/**
 * The mean of directions (degrees), as a vector average, with its strength
 * from 0 (spread all round) to 1 (all the same way). A plain average of 350
 * and 10 would give 180; the vector average gives 0.
 */
export function meanDirection(dirs: readonly number[]): { mean: number; strength: number } {
  if (!dirs.length) return { mean: 0, strength: 0 };
  let x = 0;
  let y = 0;
  for (const d of dirs) {
    x += Math.sin(rad(d));
    y += Math.cos(rad(d));
  }
  return { mean: norm((Math.atan2(x, y) * 180) / Math.PI), strength: Math.hypot(x, y) / dirs.length };
}

/** Counts in each of `bins` equal sectors, the first centred on north. */
export function roseCounts(dirs: readonly number[], bins = 16): number[] {
  const out = new Array<number>(bins).fill(0);
  const w = 360 / bins;
  for (const d of dirs) out[Math.floor(norm(d + w / 2) / w) % bins] += 1;
  return out;
}

/**
 * One cross-bed's dip direction, from a dune field under a wind blowing
 * toward `toward`: straight crests face almost exactly downwind; curved
 * (crescent and wavy) crests send their slip faces out over a fan up to
 * about 70 degrees either side.
 */
export function sampleDip(toward: number, curved: boolean, rng: Rng): number {
  const spread = curved ? 70 : 15;
  // Most of a curved crest faces near downwind, its horns less so: a triangular spread.
  const u = rng() + rng() - 1;
  return norm(toward + u * spread);
}

/** A rose diagram: petals from `cx, cy`, longest `r`, in the wind's color. */
function rose(cx: number, cy: number, r: number, dirs: readonly number[]): SVGElement[] {
  const counts = roseCounts(dirs);
  const top = Math.max(1, ...counts);
  const faint = { stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.25, fill: 'none' };
  const out: SVGElement[] = [
    svg('circle', { cx, cy, r, fill: '#ffffff', 'fill-opacity': 0.45 }),
    ...[r, r / 2].map((k) => svg('circle', { cx, cy, r: k, ...faint })),
    svg('path', { d: `M${cx},${cy - r}V${cy + r}M${cx - r},${cy}H${cx + r}`, ...faint }),
    LOOK.ink(cx, cy - r - 5, 'N', { anchor: 'middle' }),
  ];
  const w = 360 / counts.length;
  counts.forEach((n, i) => {
    if (!n) return;
    const len = (r * n) / top;
    const p = (a: number) => `${cx + Math.sin(rad(a)) * len},${cy - Math.cos(rad(a)) * len}`;
    out.push(svg('path', { d: `M${cx},${cy} L${p(i * w - w / 2)} A${len},${len} 0 0 1 ${p(i * w + w / 2)} Z`, fill: '#e2a066', stroke: LOOK.deep(COL.wind), 'stroke-width': 1 }));
  });
  return out;
}

// ---- The rose: measure cross-beds, see the wind -------------------------------

/** How far the crests bend, and where the four dunes of the plate lie downwind of its middle. */
const CREST = { half: 78, gap: 46 };
const bow = (s: number, k: number, curved: boolean) => (curved ? 13 * Math.cos((s / CREST.half) * 1.5) + 8.5 * Math.sin(s / 8.5 + k * 1.3) : 0);

/** A spot on some dune's slip face that faces about the way a reading dips: s along the crest, k which dune. */
function spotFor(dip: number, toward: number, curved: boolean, rng: Rng): { s: number; k: number } {
  const want = ((dip - toward + 540) % 360) - 180;
  let best = { s: 0, k: 0 };
  let miss = 999;
  for (let i = 0; i < 40; i++) {
    const at = { s: (rng() * 2 - 1) * 62, k: Math.floor(rng() * 4) - 1.5 };
    const lean = (-Math.atan(bow(at.s + 1, at.k, curved) - bow(at.s - 1, at.k, curved)) * 90) / Math.PI;
    const off = Math.abs(lean - want);
    if (off < miss - 6) { miss = off; best = at; }
  }
  return best;
}

export const roseFigure = figure(['measured'], (_ctx, t) => {
  const f = LOOK.frame(W, 244, 4);
  const [cx, cy] = [104, 128];
  const field = svg('g', { 'clip-path': 'url(#dune-field)' });
  const g = svg('g');
  f.svg.append(svg('clipPath', { id: 'dune-field' }, svg('rect', { x: 10, y: 34, width: 188, height: 184, rx: 4 })), field, g);
  let from = 30; // the wind blows from the north-east to start
  let curved = true;
  let dips: { dip: number; s: number; k: number }[] = [];
  const rng = makeRng(7);
  const toward = () => norm(from + 180);
  /** A place on the field: `s` along a crest, `d` downwind of the middle. */
  const at = (s: number, d: number): [number, number] => {
    const a = rad(toward());
    return [cx + Math.cos(a) * s + Math.sin(a) * d, cy + Math.sin(a) * s - Math.cos(a) * d];
  };
  const dunes = () => {
    const parts: SVGElement[] = [svg('rect', { x: 10, y: 34, width: 188, height: 184, fill: '#ecd29a' })];
    for (let k = -3.5; k <= 3.5; k++) {
      const run = Array.from({ length: 41 }, (_, i) => -150 + i * 7.5);
      const crest = run.map((s) => at(s, k * CREST.gap + bow(s, k, curved)));
      const foot = run.map((s) => at(s, k * CREST.gap + bow(s, k, curved) + 13));
      parts.push(
        svg('polygon', { points: [...crest, ...foot.reverse()].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '), fill: '#c08f42' }),
        svg('polyline', { points: crest.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: '#fff4d6', 'stroke-width': 1.8 }));
    }
    redraw(field, ...parts);
  };
  const paint = () => {
    const parts: SVGElement[] = [
      LOOK.ink(10, 24, 'Dune field from above'),
      LOOK.soft(104, 235, 'dark bands: slip faces', { anchor: 'middle' }),
      LOOK.ink(300, 24, 'Dip directions', { anchor: 'middle' }),
      ...rose(300, 128, 74, dips.map((d) => d.dip)),
      LOOK.soft(300, 235, `${dips.length} readings`, { anchor: 'middle' }),
    ];
    // Each reading stands on a slip face, the last ten strong.
    dips.forEach((d, i) => {
      const fresh = i >= dips.length - 10;
      const [x, y] = at(d.s, d.k * CREST.gap + bow(d.s, d.k, curved) + 6);
      if (x < 16 || x > 192 || y < 40 || y > 212) return;
      const [ux, uy] = [Math.sin(rad(d.dip)), -Math.cos(rad(d.dip))];
      parts.push(svg('path', { d: `M${x - ux * 7},${y - uy * 7}L${x + ux * 7},${y + uy * 7}m${-ux * 5 - uy * 3.4},${-uy * 5 + ux * 3.4}L${x + ux * 7},${y + uy * 7}l${-ux * 5 + uy * 3.4},${-uy * 5 - ux * 3.4}`, stroke: LOOK.color.ink, 'stroke-width': fresh ? 1.8 : 1.1, fill: 'none', opacity: fresh ? 1 : 0.4, 'stroke-linecap': 'round' }));
    });
    parts.push(gust(cx, cy, toward(), 84, LOOK.deep(COL.wind), { wide: 7, edge: '#fff4dc' }), svg('rect', { x: 10, y: 34, width: 102, height: 21, fill: LOOK.paper[0] }), LOOK.ink(15, 49, `wind from ${Math.round(from)}°`, { color: LOOK.deep(COL.wind) }));
    if (dips.length) {
      const [w, m] = [rad(toward()), rad(meanDirection(dips.map((d) => d.dip)).mean)];
      parts.push(svg('path', { d: `M300,128L${300 + Math.sin(w) * 88},${128 - Math.cos(w) * 88}`, stroke: LOOK.deep(COL.wind), 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }));
      if (dips.length >= 5) {
        const [ux, uy] = [Math.sin(m), -Math.cos(m)];
        parts.push(svg('path', { d: `M300,128L${300 + ux * 74},${128 + uy * 74}`, stroke: LOOK.color.ink, 'stroke-width': 2.4 }),
          svg('polygon', { points: `${300 + ux * 84},${128 + uy * 84} ${300 + ux * 72 - uy * 5},${128 + uy * 72 + ux * 5} ${300 + ux * 72 + uy * 5},${128 + uy * 72 - ux * 5}`, fill: LOOK.color.ink }));
      }
    }
    redraw(g, ...parts);
    if (!dips.length) {
      f.readout.textContent = 'Each tap measures ten cross-beds across the dune field: the compass direction each set of sloping layers dips toward.';
      return;
    }
    const { mean, strength } = meanDirection(dips.map((d) => d.dip));
    const off = Math.abs(((mean - toward() + 540) % 360) - 180);
    f.readout.textContent = dips.length < 20
      ? `The readings so far scatter ${curved ? 'widely, because curved crests face many ways' : 'a little'}. A handful is not enough to trust: keep measuring.`
      : `From ${dips.length} readings the beds dip on average toward the ${compass(mean)} (${Math.round(mean)}°), within ${Math.max(1, Math.round(off))}° of where the wind was going. ${strength > 0.95 ? 'Single readings hardly stray.' : 'Single readings stray far, but the average holds.'}`;
    if (dips.length >= 30 && t.goal === 'measured') t.done();
  };
  const measure = button('Measure 10 more', () => {
    for (let i = 0; i < 10; i++) {
      const dip = sampleDip(toward(), curved, rng);
      dips.push({ dip, ...spotFor(dip, toward(), curved, rng) });
    }
    paint();
  });
  const clear = () => { dips = []; dunes(); paint(); };
  const ws = dial('Wind from', { value: from, step: 5, labels: 'compass', show: (v) => `${Math.round(v)}° (${compass(v)})`, onInput: (v) => { from = v; clear(); }, color: 'wind' });
  f.controls.append(
    segmented([{ value: 'curved', label: 'Curved crests' }, { value: 'straight', label: 'Straight crests' }] as const, 'curved', (v) => { curved = v === 'curved'; clear(); }),
    ws.node,
    measure,
  );
  clear();
  return f.node;
});

// ---- The wind belts ------------------------------------------------------------

/** The surface wind belts of the Northern Hemisphere: where each runs, and the way it blows from. */
export const BELTS = [
  { name: 'trade winds', from: 0, to: 30, blowsFrom: 45 },
  { name: 'westerlies', from: 30, to: 60, blowsFrom: 250 },
] as const;

/** The steady wind expected at a latitude (north), as a bearing it blows from; null near 30° where air sinks and winds are light and changeable. */
export function beltWind(lat: number): number | null {
  if (lat < 27) return 45;
  if (lat <= 33) return null;
  return 250;
}

export const beltsFigure = (): { node: HTMLElement } => {
  const s = LOOK.still(W, 290, LOOK.dusk);
  const [top, bottom] = [44, 262];
  const Y = (lat: number) => bottom - (lat / 60) * (bottom - top);
  const orange = '#ff9d66'; // Clouds' orange on its dusk
  const band = (a: number, b: number, fill: string, alpha: number) => svg('rect', { x: 44, y: Y(b), width: 346, height: Y(a) - Y(b), fill, 'fill-opacity': alpha });
  // Air going up or down, seen from the side, at the right-hand end of its band.
  const lift = (x: number, y: number, way: 1 | -1, color: string) => svg('path', { d: wind([0, 1, 2, 3, 4].map((i) => [x + Math.sin(i) * 1.5, y + way * (i * 7 - 14)] as const), 6), fill: color });
  const parts: SVGElement[] = [
    LOOK.pale(12, 20, 'Latitude'), LOOK.pale(390, 20, 'north is up; each stroke points where the wind goes', { anchor: 'end' }),
    band(27, 33, '#ffd28a', 0.3), band(-1, 5, '#9cc0f2', 0.34),
    ...[0, 30, 60].flatMap((lat) => [svg('line', { x1: 44, y1: Y(lat), x2: 390, y2: Y(lat), stroke: LOOK.color.cream, 'stroke-width': 0.8, opacity: 0.35 }), LOOK.cream(38, Y(lat) + 4, `${lat}°`, { anchor: 'end' })]),
    ...[[84, 53], [150, 50], [84, 42], [150, 39]].map(([x, lat]) => gust(x, Y(lat), 70, 56, orange, { wide: 6 })),
    ...[[84, 22], [150, 19], [84, 11.5], [150, 9]].map(([x, lat]) => gust(x, Y(lat), 225, 40, orange, { wide: 6 })),
    LOOK.cream(196, Y(55), 'Westerlies', { as: 'title' }), LOOK.pale(196, Y(55) + 17, 'from the west and south-west'),
    LOOK.cream(196, Y(17), 'Trade winds', { as: 'title' }), LOOK.pale(196, Y(17) + 17, 'from the north-east'),
    LOOK.cream(54, Y(30) + 4, 'Deserts', { color: '#ffe2ae' }), LOOK.cream(110, Y(30) + 4, 'air sinks, dry and warm', { as: 'note' }), lift(374, Y(30), 1, '#ffd28a'),
    LOOK.cream(54, Y(2) + 4, 'Rain belt', { color: '#cfe1ff' }), LOOK.cream(118, Y(2) + 4, 'moist air rises', { as: 'note' }), lift(374, Y(2), -1, '#b4d8ff'),
    // Where the dunes stand now: the puzzle the lesson turns on.
    svg('circle', { cx: 300, cy: Y(43), r: 4.5, fill: LOOK.color.cream, stroke: '#2c2458', 'stroke-width': 1.4 }), LOOK.cream(309, Y(43) + 4, 'Wyoming'), LOOK.pale(309, Y(43) + 18, 'today, 43° N'),
  ];
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- The dip needle ---------------------------------------------------------------

/** The magnetic field's dip (inclination, degrees below level) at a latitude, for the Earth's field taken as a bar magnet: tan I = 2 tan latitude. */
export const dipAt = (lat: number) => (Math.atan(2 * Math.tan(rad(lat))) * 180) / Math.PI;
/** The latitude a dip gives: the same rule run backwards. */
export const latFromDip = (dip: number) => (Math.atan(Math.tan(rad(dip)) / 2) * 180) / Math.PI;

export const dipFigure = (): { node: HTMLElement } => {
  const s = LOOK.still(W, 196);
  const red = LOOK.deep(COL.warm);
  [0, 20, 45, 90].forEach((lat, i) => {
    const [x, y, d] = [54 + i * 97, 88, dipAt(lat)];
    const [ux, uy] = [Math.cos(rad(d)), Math.sin(rad(d))];
    const half = (way: 1 | -1, fill: string) => svg('polygon', { points: `${x + ux * 38 * way},${y + uy * 38 * way} ${x - uy * 4.5},${y + ux * 4.5} ${x + uy * 4.5},${y - ux * 4.5}`, fill });
    s.svg.append(
      svg('line', { x1: x - 40, y1: y, x2: x + 40, y2: y, stroke: LOOK.color.ink, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.5 }),
      ...(d ? [svg('path', { d: `M${x + 24},${y}A24,24 0 0 1 ${x + 24 * ux},${y + 24 * uy}`, fill: 'none', stroke: red, 'stroke-width': 1.6 })] : []),
      half(-1, '#a89887'), half(1, red), svg('circle', { cx: x, cy: y, r: 3.4, fill: LOOK.color.ink, stroke: '#fff', 'stroke-width': 1 }),
      LOOK.ink(x, 152, lat === 0 ? 'Equator' : lat === 90 ? 'Pole' : `${lat}° N`, { anchor: 'middle', as: 'title' }),
      LOOK.soft(x, 170, d ? `dips ${Math.round(d)}°` : 'hangs level', { anchor: 'middle' }),
    );
  });
  s.svg.append(LOOK.soft(14, 22, 'A free needle seen from the side. North is to the right,'), LOOK.soft(14, 37, 'and the dashed line is level.'));
  return { node: s.node };
};

// ---- The film: North America drifts north under the wind belts ---------------------

/**
 * Stops in the film: age, period, the Colorado Plateau's rough latitude,
 * and the wind its dune sandstones record (the bearing it blew from, in
 * today's compass directions; Peterson 1988, Parrish and Peterson 1988).
 */
export const STOPS = [
  { ma: 305, period: 'Pennsylvanian', rock: 'Weber and Tensleep sandstones', lat: 5, from: 40 },
  { ma: 275, period: 'Permian', rock: 'Coconino Sandstone', lat: 10, from: 20 },
  { ma: 190, period: 'Early Jurassic', rock: 'Navajo Sandstone', lat: 18, from: 340 },
  { ma: 155, period: 'Late Jurassic', rock: 'Bluff Sandstone', lat: 34, from: 250 },
] as const;

/** The stop nearest an age. */
export const stopAt = (ma: number) => STOPS.reduce((a, b) => (Math.abs(b.ma - ma) < Math.abs(a.ma - ma) ? b : a));

export const driftFigure = figure(['westerlies'], (ctx, t) => {
  const f = LOOK.frame(W, 272, 4);
  const g = svg('g');
  let ma = 310;
  let guessed = false;
  const [top, bottom] = [14, 258];
  const Y = (lat: number) => bottom - ((lat + 10) / 56) * (bottom - top);
  const orange = LOOK.deep(COL.wind);
  const band = (a: number, b: number, fill: string, alpha: number) => svg('rect', { x: 10, y: Y(b), width: 204, height: Y(a) - Y(b), fill, 'fill-opacity': alpha });
  f.svg.append(
    band(-10, 46, '#ffffff', 0.4), band(-4, 4, COL.water, 0.3), band(27, 33, COL.sand, 0.4),
    LOOK.soft(204, Y(-7.4) + 4, 'dots: millions of years ago', { anchor: 'end' }), LOOK.soft(16, Y(0) + 4, 'equator'), LOOK.soft(16, Y(30) + 4, '30° N'),
    LOOK.ink(16, Y(41), 'westerlies', { color: orange }), LOOK.ink(16, Y(20), 'trade winds', { color: orange }), g);
  const paint = () => {
    const s = stopAt(ma);
    // The plateau's latitude moves smoothly between the stops.
    const sorted = [...STOPS].sort((a, b) => b.ma - a.ma);
    let lat: number = sorted[0].lat;
    for (let i = 0; i < sorted.length - 1; i++) {
      const [a, b] = [sorted[i], sorted[i + 1]];
      if (ma <= a.ma && ma >= b.ma) lat = a.lat + ((a.ma - ma) / (a.ma - b.ma)) * (b.lat - a.lat);
    }
    if (ma < sorted[sorted.length - 1].ma) lat = sorted[sorted.length - 1].lat;
    const y = Y(lat);
    const parts: SVGElement[] = [
      // The way north, with the four dune sandstones along it.
      svg('line', { x1: 150, y1: Y(5), x2: 150, y2: Y(34), stroke: LOOK.color.ink, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }),
      ...STOPS.flatMap((p) => [svg('circle', { cx: 150, cy: Y(p.lat), r: 3.4, fill: p === s ? LOOK.color.ink : '#fff', stroke: LOOK.color.ink, 'stroke-width': 1.3 }), ...(Math.abs(Y(p.lat) - y) > 17 ? [LOOK.soft(158, Y(p.lat) + 4, `${p.ma}`)] : [])]),
      slab(116, y - 11, 68, 22, COL.sand, 4), LOOK.ink(150, y + 5, 'Plateau', { anchor: 'middle' }),
      LOOK.ink(308, 28, `${Math.round(ma)} million years ago`, { anchor: 'middle', as: 'title' }),
      LOOK.soft(308, 46, s.period, { anchor: 'middle' }), LOOK.soft(308, 61, s.rock.replace(' sandstones', ''), { anchor: 'middle' }),
    ];
    if (guessed) {
      const tw = norm(s.from + 180);
      const rng = makeRng(s.ma);
      parts.push(
        gust(98, Y(39.5), 70, 44, orange, { wide: 5 }), gust(60, Y(12), 225, 40, orange, { wide: 5 }),
        ...rose(308, 158, 62, Array.from({ length: 60 }, () => sampleDip(tw, true, rng))),
        gust(308, 158, tw, 104, orange, { wide: 7, edge: '#fff8ea' }),
        LOOK.ink(308, 246, 'The dunes say:', { anchor: 'middle' }), LOOK.ink(308, 262, `wind from the ${compass(s.from)}`, { anchor: 'middle', color: orange }));
    } else parts.push(svg('circle', { cx: 308, cy: 158, r: 62, fill: '#fff', 'fill-opacity': 0.45, stroke: LOOK.color.ink, 'stroke-width': 0.8, 'stroke-dasharray': '3 4' }), LOOK.ink(308, 168, '?', { as: 'figure', anchor: 'middle', color: orange }), LOOK.soft(308, 246, 'the winds in its dunes', { anchor: 'middle' }));
    redraw(g, ...parts);
    if (!guessed) return;
    f.readout.textContent = `${s.period}: the plateau sat near ${s.lat}° N, and its dunes record a wind from the ${compass(s.from)}. ${s.lat < 27 ? `${s.from > 180 ? 'Those are still the trade winds: the continent has turned since, so they no longer read north-east.' : 'That fits the trade winds, allowing for how the continent has turned since.'}` : 'North of 30° the westerlies take over, and the dunes turn with them.'}`;
    if (ma <= 160 && t.goal === 'westerlies') t.done();
  };
  const ts = slider('Time', { min: 150, max: 310, step: 1, value: ma, show: (v) => `${Math.round(v)} million years ago`, onInput: (v) => { ma = v; paint(); }, color: 'sand' });
  // The slider runs from old (left) to young (right).
  ts.input.style.direction = 'rtl';
  const play = player(ts, ctx);
  f.controls.append(play.node, ts.node);
  paint();
  guessFirst(t, f, {
    ask: 'By 155 million years ago North America had drifted north, and the plateau sat beyond 30° N. Which way will its fossil dunes say the wind blew?',
    options: ['From the north-east, as before', 'From the west', 'No steady direction'],
    answer: 1,
    sliders: [ts],
    buttons: [play.node],
    why: [
      'North-east winds are the trade winds, which blow only between the equator and about 30°.',
      'Poleward of 30° the steady surface winds are the westerlies, and the Late Jurassic dunes turn to face them.',
      'Winds are light and changeable only in the narrow band of sinking air near 30°; beyond it the westerlies are steady.',
    ],
    after: () => {
      guessed = true;
      paint();
      f.readout.textContent = 'Now play the film from the Pennsylvanian and watch the measured winds swing as the plateau rides north.';
    },
  });
  return f.node;
});

export const FIGS = {
  rose: roseFigure,
  'wind-belts': beltsFigure,
  'dip-needle': dipFigure,
  'drift-winds': driftFigure,
};
