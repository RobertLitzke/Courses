// Figures for dust and dry winds: a high-based storm whose rain never lands
// blowing a wall of dust off the fields, a parcel of air warming and drying as
// it sinks down a slope, the wind through the one sea-level gap in the
// Cascades, and the Santa Ana pouring down to the California coast.

import { el, svg } from 'didactics/dom';
import { line } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { downdraftChill, dustWall, gapWind, outflowKmh, rainLands, sinkTo, type Soil } from '../../core/east-wind';
import { pathOf, smooth } from '../../../../../models/diagram-art/src/lines';
import { blend as between } from '../../../../../models/diagram-art/src/tone';
import { ask } from './ask';
import { redraw } from './draw';
import { SEA } from './hurricane-art';
import { COL, choices, deg, figure, height, slider, type FigureFactory } from './kit';
import { INK, LOOK, bands, blend, heap, type Pt } from './look';
import { bend, bolt, earth, flow, gust } from './storm-art';

// ---- A wall of dust -----------------------------------------------------------------------
// What the reader should work out: rain that never lands has not gone to
// waste. What evaporates chills the air under the storm, and colder air comes
// down harder. Heights, the dust's too, are to one scale.

const SOILS: readonly Soil[] = ['ploughed', 'stubble', 'wet'];
const SOIL_NAMES = ['Dry, plowed', 'Stubble', 'Wet after rain'] as const;
const DUST_GUESSES = ['Weaker: less rain reaches the ground', 'Stronger', 'The same: it is the same storm'] as const;

/** A strip of field: furrows, straw, or mud with water standing in it. */
function soilStrip(w: number, y: number, kind: number): SVGElement[] {
  const top = ['#a98f62', '#b9a368', '#6f5a55'][kind];
  const marks = Array.from({ length: kind === 2 ? 8 : 50 }, (_, i) => (kind === 0
    ? line(i * 8, y + 7, i * 8 + 5, y + 1, '#7d6547', 1.4)
    : kind === 1 ? line(i * 8 + 2, y + 1, i * 8 + 3, y - 4, '#b9a368', 1.4)
      : svg('ellipse', { cx: 24 + i * 50, cy: y + 4, rx: 13, ry: 2, fill: SEA.lit })));
  return [svg('rect', { x: 0, y, width: w, height: 8, fill: top }), ...marks];
}

/** The front of the dust: a billowing wall `tall` high whose foot is at `x`. */
function dust(x: number, ground: number, tall: number): SVGElement {
  const lights = blend([0.86, 0.08, 0.26, 0.9], [[0, '#eadbc6'], [0.35, '#dcc7ae'], [0.62, '#b99d88'], [1, '#93796f', 0]]);
  const mass = blend([1, 0, 0, 0], [[0, '#a08779'], [0.55, '#a08779', 0.9], [1, '#a08779', 0]]);
  const rng = makeRng(5);
  const puffs = Array.from({ length: 34 }, () => {
    const [a, b, c] = [rng(), rng(), rng()];
    // Tallest near the front, trailing away behind.
    const back = a * 1.25;
    const top = tall * (1 - 0.32 * back) * (back < 0.12 ? 0.86 : 1);
    const r = Math.max(3.5, tall * (0.13 + 0.13 * c));
    return [x - 2 - back * tall - r * 0.7, ground - Math.max(r * 0.6, (top - r) * b), r] as const;
  }).sort((p, q) => p[1] - q[1]);
  return svg('g', {}, lights.node, mass.node,
    svg('path', { d: `M${x},${ground} C${x + 3},${ground - tall * 0.5} ${x - tall * 0.12},${ground - tall * 0.95} ${x - tall * 0.4},${ground - tall * 0.95} C${x - tall * 0.9},${ground - tall * 0.95} ${x - tall * 1.4},${ground - tall * 0.5} ${x - tall * 1.7},${ground}Z`, fill: mass.fill }),
    ...puffs.map(([cx, cy, r]) => svg('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: r.toFixed(1), fill: lights.fill })));
}

export const dustWallFigure = figure(['dust'], (ctx, t) => {
  const [W, H, GROUND, KM, CX] = [400, 278, 244, 52, 92];
  const f = LOOK.frame(W, H, 4);
  const units = ctx.save.units;
  const g = svg('g');
  const cool = blend([0, 0, 0, 1], [[0, '#9cc0f2', 0.35], [1, '#7fa8d8', 0.9]]);
  const falling = blend([0, 0, 0, 1], [[0, COL.blue, 0.9], [1, COL.blue, 0]]);
  f.svg.append(cool.node, falling.node, bands(W, GROUND), g);
  const cold = LOOK.deep(COL.coldInk);
  let base = 1;
  let soil = 0;
  const paint = () => {
    const lands = rainLands(base);
    const chill = downdraftChill(base);
    const wind = outflowKmh(chill);
    const wall = dustWall(wind, SOILS[soil]);
    const by = GROUND - base * KM;
    const front = 176 + wind * 2.4;
    const tall = (wall / 1000) * KM;
    // Rain that thins to nothing on the way down.
    const rain = Array.from({ length: 10 }, (_, i) => {
      const x = CX - 34 + i * 7;
      const y1 = by + (GROUND - by) * Math.min(1, Math.max(0.3, lands + 0.12) * (0.86 + (i % 3) * 0.07));
      return svg('path', { d: `M${x},${by} L${x - (y1 - by) * 0.06},${y1} h1.8 L${x + 1.8},${by}Z`, fill: lands > 0.6 ? COL.blue : falling.fill, opacity: 0.35 + 0.5 * Math.max(0.35, lands) });
    });
    redraw(g,
      svg('path', { d: `M${CX - 30},${GROUND} C${CX - 34},${GROUND - 26} ${CX},${GROUND - 34} ${CX + 40},${GROUND - 26} L${front - 46},${GROUND - 24} C${front - 16},${GROUND - 26} ${front - 2},${GROUND - 14} ${front},${GROUND}Z`, fill: cool.fill }),
      ...rain,
      heap(CX, by, Math.max(30, by - 18), 38, 6),
      base >= 2 ? bolt([[CX - 6, by + 2], [CX - 15, by + 26], [CX - 5, by + 30], [CX - 18, by + 66], [CX - 12, by + 70], [CX - 20, GROUND]], false) : null,
      wall > 0 ? dust(front, GROUND, tall) : null,
      gust(CX + 28, by + 8, CX + 28, GROUND - 6, COL.coldInk, 3 + chill * 0.55),
      gust(CX + 48, GROUND - 11, wall > 0 ? Math.max(CX + 92, front - tall * 1.25) : front - 6, GROUND - 11, COL.coldInk, 3 + wind / 13),
      earth(W, GROUND, H), ...soilStrip(W, GROUND, soil),
      line(4, GROUND, 4, by, INK.soft, 1.3), line(1, by, 9, by, INK.soft, 1.3),
      LOOK.ink(392, 24, `gust front ${wind} km/h`, { as: 'title', anchor: 'end' }),
      LOOK.ink(392, 43, `cloud base ${height(base * 1000, units)}`, { anchor: 'end' }),
      LOOK.ink(392, 59, `rain that lands: ${Math.round(lands * 100)}%`, { anchor: 'end', color: LOOK.deep(COL.blue) }),
      LOOK.ink(392, 75, `downdraft ${deg(chill)} colder than the air`, { anchor: 'end', color: cold }),
      LOOK.ink(392, 91, wall > 0 ? `dust ${height(wall, units)} high` : 'no dust lifted', { anchor: 'end', color: '#6b4f3c' }),
      LOOK.cream(12, H - 10, ['dry, plowed fields', 'fields of stubble', 'fields wet after rain'][soil]),
      LOOK.pale(392, H - 10, 'heights to scale', { anchor: 'end' }),
    );
    if (q.asking()) {
      f.readout.textContent = `A storm with its base ${height(1000, units)} up: most of its rain lands, and its gust front blows ${wind} km/h. Raise its base to ${height(3000, units)}, over the same dry fields. What happens to the gust?`;
      return;
    }
    if (q.picked() >= 0 && base >= 2.9) q.mark();
    f.readout.textContent = (lands < 0.25
      ? `The rain evaporates on the way down and chills the air by ${deg(chill)}. That heavy air slams down and spreads out at ${wind} km/h. Lightning without rain is dry lightning.`
      : `${Math.round(lands * 100)}% of the rain lands. What evaporates on the way down chills the downdraft by ${deg(chill)}, and it spreads out along the ground at ${wind} km/h.`)
      + (wall > 0 ? '' : ' No dust lifts here.');
    if (t.goal === 'dust' && wall >= 1000) t.done();
  };
  const baseS = slider('Cloud base', 0.5, 3.5, 0.1, base, (v) => height(v * 1000, units), (v) => { base = v; paint(); }, 'ink');
  let made = false;
  const soilC = choices(SOIL_NAMES, (i) => { soil = i; if (made) paint(); });
  const q = ask(t, f.controls, {
    goal: 'dust', options: DUST_GUESSES, right: 1, button: 'Raise the base', sliders: [baseS], also: soilC.node,
    go: () => { base = 3; baseS.set(3); paint(); },
  });
  soilC.pick(0);
  made = true;
  q.begin();
  paint();
  return f.node;
});

// ---- Down the slope ------------------------------------------------------------------------
// What the reader should work out: sinking air warms by 10 °C a kilometer
// because it is squeezed, and dries because warmer air could hold more.

const TOP_M = 1500;
const TOP_C = 15;
const TOP_DEW = -2;
const SLOPE_GUESSES = ['About the same, 15 °C', 'About 20 °C', 'About 30 °C'] as const;

export const downslopeFigure = figure(['sink'], (ctx, t) => {
  const [W, H] = [400, 262];
  const f = LOOK.frame(W, H, 4);
  const yOf = (m: number) => 226 - m * 0.108;
  // The slope: a plateau on the left, falling away to the lowlands on the right.
  const xAt = (m: number) => 84 + ((TOP_M - m) / TOP_M) * 262 + 12 * Math.sin(m / 160);
  const slope: Pt[] = [[-4, yOf(TOP_M)], [70, yOf(TOP_M)]];
  for (let m = TOP_M; m >= 0; m -= 75) slope.push([xAt(m), yOf(m)]);
  slope.push([362, yOf(0)], [380, yOf(0)], [W + 4, yOf(0)]);
  const g = svg('g');
  const land = blend([0, 0, 1, 1], [[0, '#8f7fb5'], [0.6, '#5a4c80'], [1, COL.ground]]);
  f.svg.append(bands(W, 226), land.node,
    svg('path', { d: `${smooth(slope)}L${W + 4},${H}L-4,${H}Z`, fill: land.fill }),
    LOOK.cream(12, yOf(TOP_M) + 20, 'the plateau'), LOOK.pale(12, yOf(TOP_M) + 36, height(TOP_M, ctx.save.units)),
    LOOK.cream(390, yOf(0) + 20, 'the lowlands', { anchor: 'end' }), g);
  let at = TOP_M;
  const first = sinkTo(TOP_M, TOP_C, TOP_DEW, TOP_M);
  const [BX, BW] = [214, 174];
  /** A gauge: a bar to a value, with a tick where it started. */
  const gauge = (y: number, name: string, value: string, share: number, was: number, color: string) => [
    LOOK.ink(BX, y, name), LOOK.ink(BX + BW, y, value, { anchor: 'end', color: LOOK.deep(color) }),
    svg('rect', { x: BX, y: y + 6, width: BW, height: 9, rx: 2, fill: '#ffffff', opacity: 0.7 }),
    svg('rect', { x: BX, y: y + 6, width: Math.max(2, BW * share), height: 9, rx: 2, fill: color }),
    line(BX + BW * was, y + 3, BX + BW * was, y + 18, INK.ink, 1.6),
  ];
  const paint = () => {
    const p = sinkTo(TOP_M, TOP_C, TOP_DEW, at);
    const k = (TOP_M - at) / TOP_M;
    const [px, py] = [Math.min(382, xAt(at) + 5), yOf(at) - 21];
    const path: Pt[] = [];
    for (let m = TOP_M; m >= at; m -= 50) path.push([Math.min(382, xAt(m) + 5), yOf(m) - 21]);
    // Squeezed smaller as it sinks (drawn more strongly than it is).
    const r = 16 - 5 * k;
    redraw(g,
      ...(path.length > 2 ? [svg('path', { d: pathOf(path), fill: 'none', stroke: LOOK.deep(COL.parcel), 'stroke-width': 1.6, 'stroke-dasharray': '4 4' }), svg('circle', { cx: path[0][0], cy: path[0][1], r: 16, fill: 'none', stroke: LOOK.deep(COL.parcel), 'stroke-width': 1.3, 'stroke-dasharray': '3 3' })] : []),
      svg('circle', { cx: px, cy: py, r, fill: between('#f2c3a6', COL.parcel, k), stroke: LOOK.deep(COL.parcel), 'stroke-width': 1.6 }),
      ...(k > 0.05 ? [0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        return line(px + Math.cos(a) * (r + 9), py + Math.sin(a) * (r + 9) * 0.8, px + Math.cos(a) * (r + 3), py + Math.sin(a) * (r + 3) * 0.8, INK.ink, 1.6);
      }) : []),
      LOOK.ink(px - r - 8, py + 4 + (k > 0 ? 14 : 0), k > 0 ? height(at, ctx.save.units) : '', { anchor: 'end', edge: '#e6dbe9' }),
      ...gauge(24, 'temperature', deg(Math.round(p.c)), p.c / 40, first.c / 40, COL.parcel),
      ...gauge(60, 'humidity', `${p.humidity}%`, p.humidity / 100, first.humidity / 100, COL.dew),
      LOOK.soft(BX + BW, 94, k > 0 ? 'ticks: on the plateau' : 'on the plateau', { anchor: 'end' }),
    );
    if (q.asking()) {
      f.readout.textContent = `Air on the plateau, ${height(TOP_M, ctx.save.units)} up: ${deg(TOP_C)}, humidity ${p.humidity}%. The wind carries it down the slope to the lowlands near sea level. How warm is it at the bottom?`;
      return;
    }
    if (q.picked() >= 0 && at <= 0) q.mark();
    f.readout.textContent = at >= TOP_M
      ? 'On the plateau. Bring it down the slope.'
      : `Sunk ${height(TOP_M - at, ctx.save.units)}. Squeezed by the heavier air below, it has warmed ${deg(Math.round(p.c - TOP_C))}, 10 °C a kilometer, with no heat added. It could now hold far more vapor, so its humidity is only ${p.humidity}%.`;
    if (t.goal === 'sink' && at <= 100) t.done();
  };
  const atS = slider('Height', 0, TOP_M, 50, at, (v) => height(v, ctx.save.units), (v) => { at = v; paint(); }, 'parcel');
  const q = ask(t, f.controls, { goal: 'sink', options: SLOPE_GUESSES, right: 2, button: 'Let it sink', sliders: [atS], go: paint });
  q.begin();
  paint();
  return f.node;
});

// ---- Through the gap -----------------------------------------------------------------------
// What the reader should work out: a few hectopascals across the mountains
// drive a gale through the one low gap in them. Seen from above.

/** A mountain range on a map, in a strip from `y0` to `y1`: a few big peaks, each lit on its right. */
function range(x: number, y0: number, y1: number): SVGElement[] {
  const out: SVGElement[] = [];
  for (let y = y0, i = 0; y <= y1; y += 17, i++) {
    const [cx, r] = [x + (i % 2 ? 15 : -15) + Math.sin(i * 2.3) * 3, 19 + (i % 3) * 2];
    const [top, foot] = [y - r * 1.05, y];
    out.push(
      svg('path', { d: `M${cx - r},${foot} L${cx},${top} L${cx + 3},${foot}Z`, fill: '#6f5d99' }),
      svg('path', { d: `M${cx},${top} L${cx + r},${foot} L${cx + 3},${foot} L${cx - 3},${foot - r * 0.55}Z`, fill: '#b9a4d0' }),
      svg('path', { d: `M${cx},${top} L${cx + r * 0.34},${top + r * 0.36} L${cx + 1},${top + r * 0.32} L${cx - r * 0.3},${top + r * 0.34}Z`, fill: '#fff6ea' }));
  }
  return out;
}

export const gorgeGapFigure = figure(['gap'], (_ctx, t) => {
  const [W, H, GAP] = [400, 268, 134];
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const over = svg('g');
  const coast: Pt[] = [[30, -5], [36, 34], [31, 70], [40, 104], [37, 134], [31, 170], [35, 210], [29, 272]];
  f.svg.append(
    svg('path', { d: `${smooth(coast)}L-4,272L-4,-4Z`, fill: SEA.lit, stroke: '#ffffff', 'stroke-width': 1.5 }),
    g,
    svg('path', { d: `M400,${GAP - 6} C330,${GAP - 12} 290,${GAP + 8} 236,${GAP} S150,${GAP + 8} 110,${GAP - 4} S60,${GAP + 5} 34,${GAP}`, fill: 'none', stroke: SEA.mid, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    ...range(218, 12, GAP - 16), ...range(218, GAP + 40, H + 8),
    over);
  const name = (x: number, y: number, text: string, anchor: 'start' | 'middle' | 'end' = 'middle') => LOOK.ink(x, y, text, { anchor });
  let dp = 2;
  let season = 0;
  const paint = () => {
    const v = gapWind(dp);
    const color = season ? COL.parcel : COL.coldInk;
    const deep = LOOK.deep(color);
    const wide = 3 + v / 11;
    const pool = blend([0, 0, 1, 0], [[0, season ? '#f2a27c' : '#7fa8d8', 0.1], [0.3, season ? '#f2a27c' : '#7fa8d8', 0.55], [1, season ? '#f2a27c' : '#7fa8d8', 0.7]]);
    redraw(g, pool.node, svg('rect', { x: 236, y: 0, width: W - 236, height: H, fill: pool.fill }));
    const reach = 176 - (14 + v * 1.12);
    redraw(over,
      ...(v > 0 ? [
        flow(bend([382, GAP - 44], [310, GAP - 6], [256, GAP - 3]), color, wide * 0.8),
        flow(bend([382, GAP + 44], [310, GAP + 8], [256, GAP + 4]), color, wide * 0.8),
        gust(252, GAP, 182, GAP, color, wide * 1.25),
      ] : []),
      ...(v > 10 ? [-1, 0, 1].map((s) => flow(bend([174, GAP + s * 5], [150, GAP + s * 8], [reach, GAP + s * (16 + v * 0.42)]), color, wide)) : []),
      name(14, 22, 'Pacific', 'start'),
      svg('rect', { x: 186, y: 8, width: 64, height: 20, rx: 4, fill: LOOK.paper[0], opacity: 0.92 }), name(218, 22, 'Cascades'),
      svg('rect', { x: 184, y: GAP + 44, width: 68, height: 20, rx: 4, fill: LOOK.paper[1], opacity: 0.92 }), name(218, GAP + 58, 'the Gorge'),
      LOOK.ink(108, 52, 'L', { as: 'figure', anchor: 'middle', color: LOOK.deep(COL.red) }),
      LOOK.ink(322, 52, 'H', { as: 'figure', anchor: 'middle', color: LOOK.deep(COL.blue) }), LOOK.ink(322, 70, `${dp} hPa higher`, { anchor: 'middle', color: LOOK.deep(COL.blue) }),
      LOOK.ink(322, 208, season ? `${deg(32)}, humidity 15%` : `${deg(-6)}: a cold pool`, { anchor: 'middle', color: deep }),
      LOOK.ink(112, 211, `${v} km/h`, { as: 'title', anchor: 'middle' }),
      ...(!season && v >= 40 ? ['freezing rain here', 'if a storm rides in'] : ['out of the Gorge']).map((words, i) => LOOK.soft(112, 228 + i * 15, words, { anchor: 'middle', color: INK.ink })),
      name(112, H - 10, 'west: the lowlands'), name(322, H - 10, 'east: the basin'),
    );
    f.readout.textContent = season
      ? `${v} km/h out of the Gorge. Late summer: hot, dry air from the interior pours west through the gap and dries further as it sinks. A spark in that wind becomes a fire that runs.`
      : `${v} km/h out of the Gorge. Winter: the cold pool east of the mountains pours west through the gap as a bitter wind${v >= 40 ? '. A Pacific storm riding over it brings freezing rain to the mouth of the Gorge' : ''}.`;
    if (t.goal === 'gap' && v >= 60) t.done();
  };
  const dpS = slider('Pressure, east minus west', 0, 12, 0.5, dp, (v) => `${v} hPa`, (v) => { dp = v; paint(); }, 'ink');
  const seasonC = choices(['Winter', 'Late summer'], (i) => { season = i; paint(); });
  f.controls.append(el('div.fig-guess', {}, seasonC.node), dpS.node);
  seasonC.pick(0);
  return f.node;
});

// ---- The Santa Ana ---------------------------------------------------------------------------

/** A smooth line through points given from left to right, their heights eased from one to the next. */
const along = (pts: readonly Pt[]): Pt[] => Array.from({ length: 41 }, (_, i) => {
  const x = pts[0][0] + ((pts[pts.length - 1][0] - pts[0][0]) * i) / 40;
  // A weighted mean of the straight line's heights round about.
  const at = (v: number) => { const j = Math.max(1, pts.findIndex((p) => p[0] >= v)); const [p, q] = [pts[j - 1], pts[j]]; return p[1] + ((q[1] - p[1]) * (v - p[0])) / (q[0] - p[0]); };
  const near = [-20, -10, 0, 10, 20].map((o) => at(Math.min(pts[pts.length - 1][0], Math.max(pts[0][0], x + o))));
  return [x, near.reduce((m, y) => m + y, 0) / near.length] as const;
});

export const santaAnaDiagram: FigureFactory = (ctx) => {
  const [W, H] = [400, 256];
  const d = LOOK.still(W, H);
  const yOf = (m: number) => 214 - m * 0.082;
  const high = sinkTo(1200, 18, -6, 1200);
  const coast = sinkTo(1200, 18, -6, 0);
  const land: Pt[] = [[-4, yOf(1200)], [80, yOf(1210)], [140, yOf(1260)], [184, yOf(1500)], [226, yOf(1180)], [262, yOf(640)], [302, yOf(240)], [334, yOf(40)], [346, yOf(-10)]];
  const far = blend([0, 0, 0, 1], [[0, '#c9bade'], [1, '#a694c6']]);
  const near = blend([0, 0, 1, 1], [[0, '#7a69a2'], [1, COL.ground]]);
  const warm = LOOK.deep(COL.parcel);
  const spot = (x: number, y: number, r: number, color: string) => svg('circle', { cx: x, cy: y, r, fill: color, stroke: warm, 'stroke-width': 1.6 });
  d.svg.append(
    bands(W, 214), far.node, near.node,
    svg('path', { d: `M120,${yOf(1200)} L146,${yOf(1720)} L158,${yOf(1660)} L170,${yOf(2000)} L186,${yOf(1580)} L200,${yOf(1620)} L214,${yOf(1900)} L226,${yOf(1700)} L252,${yOf(800)}Z`, fill: far.fill }),
    svg('rect', { x: 330, y: 214, width: 70, height: H - 214, fill: SEA.mid }),
    svg('path', { d: `${smooth(land)}L346,${H}L-4,${H}Z`, fill: near.fill }),
    flow(along([[48, yOf(1200) - 22], [100, yOf(1240) - 21], [150, yOf(1390) - 21], [184, yOf(1500) - 19], [214, yOf(1330) - 19], [240, yOf(960) - 20], [270, yOf(560) - 21], [304, yOf(240) - 20], [344, yOf(60) - 16]]), COL.parcel, 7),
    spot(34, yOf(1200) - 22, 13, '#f2c3a6'), spot(362, yOf(60) - 15, 9.5, COL.parcel),
    LOOK.ink(34, yOf(1200) - 46, 'H', { as: 'figure', anchor: 'middle', color: LOOK.deep(COL.blue) }),
    LOOK.ink(192, 38, 'mountain passes', { anchor: 'middle' }),
    LOOK.cream(12, yOf(1200) + 22, `high desert, ${height(1200, ctx.save.units)}`),
    LOOK.cream(12, yOf(1200) + 38, `${deg(Math.round(high.c))}, humidity ${high.humidity}%`, { color: '#ffd0b8' }),
    LOOK.ink(388, 150, 'the coast', { anchor: 'end' }), LOOK.ink(388, 166, `${deg(Math.round(coast.c))}, ${coast.humidity}%`, { anchor: 'end', color: warm }),
    LOOK.cream(12, H - 13, `The same air, sinking ${height(1200, ctx.save.units)}: hotter and drier.`),
  );
  return { node: d.node };
};
