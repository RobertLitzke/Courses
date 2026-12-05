// Lesson 1, Winds written in sand: the dip directions of cross-beds, gathered
// into a rose diagram, give the wind's heading; a steady wind is a latitude
// clue; and the roses of the western US swung as North America drifted north.

import { svg } from 'didactics/dom';
import { arrow, line, note, redraw, small, still } from 'didactics/draw';
import { makeRng, type Rng } from 'didactics/rng';
import { segmented } from 'didactics/ui';
import { COL, dial, figure, frame, guessFirst, player, slider, tint } from './kit';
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

/** A rose diagram: petals from `cx, cy`, longest `r`, in the wind's colour. */
function rose(cx: number, cy: number, r: number, dirs: readonly number[], color: string = COL.wind): SVGElement[] {
  const counts = roseCounts(dirs);
  const top = Math.max(1, ...counts);
  const out: SVGElement[] = [
    svg('circle', { cx, cy, r, fill: 'none', stroke: COL.grid }),
    svg('circle', { cx, cy, r: r / 2, fill: 'none', stroke: COL.grid }),
    line(cx, cy - r - 4, cx, cy + r + 4, COL.grid, 1),
    line(cx - r - 4, cy, cx + r + 4, cy, COL.grid, 1),
    small(cx, cy - r - 7, 'N', { anchor: 'middle', bold: true }),
  ];
  const w = 360 / counts.length;
  counts.forEach((n, i) => {
    if (!n) return;
    const len = (r * n) / top;
    const a0 = rad(i * w - w / 2);
    const a1 = rad(i * w + w / 2);
    const p = (a: number) => `${cx + Math.sin(a) * len},${cy - Math.cos(a) * len}`;
    out.push(svg('path', { d: `M${cx},${cy} L${p(a0)} A${len},${len} 0 0 1 ${p(a1)} Z`, fill: tint(color, 0.55), stroke: color, 'stroke-width': 0.8 }));
  });
  return out;
}

/** A wind arrow drawn across a map, blowing toward `toward`. */
const windArrow = (cx: number, cy: number, toward: number, len: number) =>
  arrow(cx - Math.sin(rad(toward)) * len / 2, cy + Math.cos(rad(toward)) * len / 2, cx + Math.sin(rad(toward)) * len / 2, cy - Math.cos(rad(toward)) * len / 2, COL.wind, 2.5);

// ---- The rose: measure cross-beds, see the wind -------------------------------

export const roseFigure = figure(['measured'], (_ctx, t) => {
  const f = frame(W, 230, 3);
  const g = svg('g');
  f.svg.append(g);
  let from = 30; // the wind blows from the north-east to start
  let curved = true;
  let dips: number[] = [];
  const rng = makeRng(7);
  const toward = () => norm(from + 180);
  const paint = () => {
    const parts: SVGElement[] = [];
    // Left: dune crests seen from above, each slip face ticked on its downwind side.
    const cx = 105;
    const cy = 120;
    parts.push(svg('rect', { x: 10, y: 20, width: 190, height: 200, fill: tint(COL.sand, 0.25), rx: 6 }));
    parts.push(small(16, 34, 'Dune field from above', { bold: true }));
    const a = rad(toward());
    // Crests run across the wind: along (cos a, sin a) in screen terms.
    const across: [number, number] = [Math.cos(a), Math.sin(a)];
    const down: [number, number] = [Math.sin(a), -Math.cos(a)];
    for (let k = -2; k <= 2; k++) {
      const pts: [number, number][] = [];
      for (let s = -70; s <= 70; s += 7) {
        const bow = curved ? 14 * (1 - (s / 70) ** 2) + 6 * Math.sin(s / 9 + k) : 0;
        pts.push([cx + across[0] * s + down[0] * (k * 34 + bow), cy + across[1] * s + down[1] * (k * 34 + bow)]);
      }
      parts.push(svg('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: '#b9862f', 'stroke-width': 2 }));
    }
    parts.push(windArrow(cx, cy, toward(), 60));
    parts.push(small(cx, 214, `wind from the ${compass(from)}`, { anchor: 'middle', fill: COL.wind, bold: true }));
    // Right: the rose of the readings so far.
    parts.push(note(300, 34, 'Dip directions measured', { anchor: 'middle', bold: true }));
    parts.push(...rose(300, 130, 72, dips));
    if (dips.length >= 5) {
      const m = meanDirection(dips).mean;
      parts.push(arrow(300, 130, 300 + Math.sin(rad(m)) * 84, 130 - Math.cos(rad(m)) * 84, COL.ink, 1.8));
    }
    parts.push(small(300, 222, `${dips.length} readings`, { anchor: 'middle', soft: true }));
    redraw(g, ...parts);
    if (!dips.length) {
      f.readout.textContent = 'Each tap measures cross-beds at a few spots across the dune field: the compass direction each set of sloping layers dips toward.';
      return;
    }
    const { mean, strength } = meanDirection(dips);
    const off = Math.abs(((mean - toward() + 540) % 360) - 180);
    f.readout.textContent = dips.length < 20
      ? `The readings so far scatter ${curved ? 'widely, because curved crests face many ways' : 'a little'}. A handful is not enough to trust: keep measuring.`
      : `From ${dips.length} readings the beds dip on average toward the ${compass(mean)} (${Math.round(mean)}°), within ${Math.round(off)}° of where the wind was going. ${strength > 0.85 ? 'They cluster tightly.' : 'Single readings stray far, but the average holds.'}`;
    if (dips.length >= 30 && t.goal === 'measured') t.done();
  };
  const measure = button('Measure 10 more', () => {
    for (let i = 0; i < 10; i++) dips.push(sampleDip(toward(), curved, rng));
    paint();
  });
  const clear = () => { dips = []; paint(); };
  const ws = dial('Wind from', { value: from, step: 5, labels: 'compass', show: (v) => `${Math.round(v)}° (${compass(v)})`, onInput: (v) => { from = v; clear(); }, color: 'wind' });
  f.controls.append(
    segmented([{ value: 'curved', label: 'Curved crests' }, { value: 'straight', label: 'Straight crests' }] as const, 'curved', (v) => { curved = v === 'curved'; clear(); }),
    ws.node,
    measure,
  );
  paint();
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
  const s = still(W, 230);
  const top = 30;
  const bottom = 210;
  const Y = (lat: number) => bottom - (lat / 60) * (bottom - top);
  const parts: SVGElement[] = [
    small(14, 18, 'Latitude', { soft: true }),
    small(220, 18, 'Surface winds, with north up the page', { anchor: 'middle', soft: true }),
  ];
  for (const lat of [0, 30, 60]) {
    parts.push(line(40, Y(lat), 390, Y(lat), COL.grid, 1), small(34, Y(lat) + 3, `${lat}°`, { anchor: 'end' }));
  }
  parts.push(
    svg('rect', { x: 40, y: Y(33), width: 350, height: Y(27) - Y(33), fill: tint(COL.sand, 0.45) }),
    note(380, Y(30) + 4, 'deserts', { anchor: 'end', bold: true, fill: '#8a5a2b' }),
    small(380, Y(30) + 15, 'air sinks, dry and warm', { anchor: 'end', soft: true }),
    svg('rect', { x: 40, y: Y(4), width: 350, height: Y(-1) - Y(4), fill: tint(COL.water, 0.25) }),
    note(380, Y(0) - 6, 'rain belt: air rises', { anchor: 'end', bold: true, fill: COL.water }),
  );
  // Trades: from the north-east, blowing toward the south-west (down and left on this strip).
  for (const lat of [10, 20]) parts.push(arrow(160, Y(lat + 4), 100, Y(lat - 2), COL.wind, 2.4));
  parts.push(note(170, Y(15), 'trade winds, from the north-east', { fill: COL.wind, bold: true }));
  for (const lat of [42, 52]) parts.push(arrow(100, Y(lat - 3), 160, Y(lat + 1), COL.wind, 2.4));
  parts.push(note(170, Y(47), 'westerlies, from the west and south-west', { fill: COL.wind, bold: true }));
  parts.push(
    small(220, 226, 'Each arrow points where the wind goes.', { anchor: 'middle', soft: true }),
  );
  s.svg.append(...parts);
  return { node: s.node };
};

// ---- The dip needle ---------------------------------------------------------------

/** The magnetic field's dip (inclination, degrees below level) at a latitude, for the Earth's field taken as a bar magnet: tan I = 2 tan latitude. */
export const dipAt = (lat: number) => (Math.atan(2 * Math.tan(rad(lat))) * 180) / Math.PI;
/** The latitude a dip gives: the same rule run backwards. */
export const latFromDip = (dip: number) => (Math.atan(Math.tan(rad(dip)) / 2) * 180) / Math.PI;

export const dipFigure = (): { node: HTMLElement } => {
  const s = still(W, 170);
  const parts: SVGElement[] = [];
  [0, 20, 45, 90].forEach((lat, i) => {
    const x = 55 + i * 97;
    const y = 80;
    const d = dipAt(lat);
    const dx = Math.cos(rad(d)) * 34;
    const dy = Math.sin(rad(d)) * 34;
    parts.push(
      line(x - 40, y, x + 40, y, COL.grid, 1),
      svg('circle', { cx: x, cy: y, r: 3, fill: COL.ink }),
      line(x - dx, y - dy, x, y, COL.soft, 3),
      line(x, y, x + dx, y + dy, COL.warm, 3),
      note(x, 140, lat === 0 ? 'Equator' : lat === 90 ? 'Pole' : `${lat}° N`, { anchor: 'middle', bold: true }),
      small(x, 154, `dips ${Math.round(d)}°`, { anchor: 'middle', soft: true }),
    );
  });
  parts.push(small(W / 2, 20, 'A free compass needle, seen from the side, pointing north (to the right)', { anchor: 'middle', soft: true }));
  s.svg.append(...parts);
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
  const f = frame(W, 240, 3);
  const g = svg('g');
  f.svg.append(g);
  let ma = 310;
  let guessed = false;
  const top = 30;
  const bottom = 220;
  const Y = (lat: number) => bottom - ((lat + 10) / 60) * (bottom - top);
  const paint = () => {
    const s = stopAt(ma);
    // The plateau's latitude moves smoothly between the stops.
    const sorted = [...STOPS].sort((a, b) => b.ma - a.ma);
    let lat: number = sorted[0].lat;
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (ma <= a.ma && ma >= b.ma) lat = a.lat + ((a.ma - ma) / (a.ma - b.ma)) * (b.lat - a.lat);
    }
    if (ma < sorted[sorted.length - 1].ma) lat = sorted[sorted.length - 1].lat;
    const parts: SVGElement[] = [
      svg('rect', { x: 20, y: Y(4), width: 200, height: Y(-4) - Y(4), fill: tint(COL.water, 0.22) }),
      svg('rect', { x: 20, y: Y(33), width: 200, height: Y(27) - Y(33), fill: tint(COL.sand, 0.4) }),
      small(24, Y(0) + 3, 'equator', { soft: true }),
      small(24, Y(30) + 3, '30° N', { soft: true }),
      small(24, Y(15) + 3, 'trade winds', { fill: COL.wind }),
      small(24, Y(42) + 3, 'westerlies', { fill: COL.wind }),
      // The Colorado Plateau, a block riding north.
      svg('rect', { x: 110, y: Y(lat) - 9, width: 60, height: 18, rx: 4, fill: COL.sand, stroke: '#8a5a2b' }),
      small(140, Y(lat) + 3, 'Plateau', { anchor: 'middle', bold: true }),
      note(310, 34, `${Math.round(ma)} million years ago`, { anchor: 'middle', bold: true }),
      small(310, 48, `${s.period}: ${s.rock}`, { anchor: 'middle', soft: true }),
    ];
    if (guessed) {
      parts.push(note(310, 200, `measured: wind from the ${compass(s.from)}`, { anchor: 'middle', fill: COL.wind, bold: true }));
      const cx = 310;
      const cy = 125;
      const tw = norm(s.from + 180);
      const rng = makeRng(s.ma);
      parts.push(...rose(cx, cy, 52, Array.from({ length: 60 }, () => sampleDip(tw, true, rng))));
      parts.push(windArrow(cx, cy, tw, 70));
    } else {
      parts.push(small(310, 125, 'Lock in a guess to see', { anchor: 'middle', soft: true }), small(310, 138, 'the measured winds', { anchor: 'middle', soft: true }));
    }
    redraw(g, ...parts);
    if (!guessed) return;
    f.readout.textContent = `${s.period}, about ${s.ma} million years ago: the plateau sat near ${s.lat}° N. Its dunes say the wind blew from the ${compass(s.from)}. ${s.lat < 27 ? 'That is the trade-wind belt, though the continent has since turned, so the trades no longer read exactly north-east on today\'s compass.' : 'North of 30° the westerlies take over, and the dunes turn with them.'}`;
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
