// Lesson 16, Rings that tell time: a trunk's parts (still), a trunk that
// lays down a ring a year from the rain the reader sets, and cross-dating an
// old beam against a master series of ring widths. The growing trunk is painted in
// ring-art.ts.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { button, COL, figure, frame, slider } from './kit';
import { cell, DROP, INK, inked, LOOK, PALE, through } from './look';
import { C, CORE, H, paintTrunk, PITH, scales } from './ring-art';

const W = 400;

// ---- A trunk's parts (still) -------------------------------------------------------------------------

/** What the reader should work out: everything grows out from one thin layer near the outside, so the newest wood is just under the bark and the oldest in the middle. */
export const trunkStill = () => {
  const s = LOOK.still(W, 292);
  const { ink, soft, deep } = LOOK;
  const [cx, cy] = [116, 128];
  const ring = (r: number, seed = 3) => cell(cx, cy, r * 2, r * 2, seed, 0, 0.018);
  const at = (r: number, deg: number): P => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const disc = (r: number, color: string, alpha = 1) => svg('path', { d: through(ring(r), true), fill: color, 'fill-opacity': alpha });
  const wood = (r: number, w: number) => [inked(ring(r), '#7d4f28', w, true)];
  // Angle, radius, name, what it does. The leaders fan out so that none crosses another.
  const tags: [number, number, string, string, string][] = [
    [-52, 102, 'bark', 'dead cork outside', COL.bark],
    [-36, 93, 'phloem', 'carries sugar down', COL.sugar],
    [-16, 86, 'cambium', 'the growing layer', COL.leaf],
    [10, 70, 'sapwood', 'carries water up', COL.water],
    [38, 38, 'heartwood', 'old, plugged wood', COL.wood],
    [80, 4, 'pith', 'the first year’s center', COL.bark],
  ];
  s.svg.append(
    disc(108, COL.bark, 0.75), inked(ring(108), INK, 2.2, true),
    ...Array.from({ length: 26 }, (_, i) => { const [p, q] = [at(100, i * 13.8), at(107, i * 13.8 + 3)]; return svg('path', { d: `M${p[0].toFixed(1)},${p[1].toFixed(1)} L${q[0].toFixed(1)},${q[1].toFixed(1)}`, stroke: INK, 'stroke-width': 1, opacity: 0.6 }); }),
    disc(97, '#e0b26a'), inked(ring(97), INK, 1.1, true),
    disc(88, '#7fb74e'), disc(84, '#f0dfb2'),
    ...[77, 70.5, 62, 56].flatMap((r) => wood(r, 1.3)),
    disc(50, '#b98a5a'), ...[50, 42, 35, 30, 22, 15, 9].flatMap((r) => wood(r, 1.4)),
    ...Array.from({ length: 40 }, (_, i) => { const [p, q] = [at(12 + (i * 17) % 40, i * 47), at(30 + (i * 23) % 50, i * 47)]; return svg('path', { d: `M${p[0].toFixed(1)},${p[1].toFixed(1)} L${q[0].toFixed(1)},${q[1].toFixed(1)}`, stroke: '#7d4f28', 'stroke-width': 0.6, opacity: 0.35 }); }),
    svg('circle', { cx, cy, r: 4, fill: INK }),
    ...tags.flatMap(([deg, r, name, says, color], i) => {
      const y = 28 + i * 38;
      const [px, py] = at(r, deg);
      return [svg('path', { d: `M${px.toFixed(1)},${py.toFixed(1)} L246,${y - 3}`, stroke: '#f1f4e3', 'stroke-width': 3, opacity: 0.6 }), svg('path', { d: `M${px.toFixed(1)},${py.toFixed(1)} L246,${y - 3}`, stroke: INK, 'stroke-width': 1.1 }), svg('circle', { cx: px, cy: py, r: 2.6, fill: INK }), ink(252, y, name, { color: deep(color) }), soft(252, y + 14, says)];
    }),
    // Which way each kind of cell is laid down.
    ink(14, 262, 'Each year the cambium adds wood on its inner side', {}), ink(14, 278, 'and phloem on its outer side.'),
  );
  return { node: s.node };
};

// ---- Growing rings ----------------------------------------------------------------------------------

/** A ring's width (mm) from a year's rain (cm): wider in wet years, never quite nothing. */
export const ringWidth = (rain: number) => 0.3 + 0.05 * rain;

/** What the reader should work out: a year's rain is written in how wide its ring is, so a run of thin and wide rings is a record of dry and wet years. */
export const growFigure = figure(['grow'], (_ctx, t) => {
  let rain = 30;
  let fresh = 1;
  const years: number[] = [];
  const art: Stage = stage(W, H, (c) => paintTrunk(c, years.map(ringWidth), fresh), 0.4);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  art.svg.append(g);
  const { lit } = LOOK;
  const flat = { edge: 'none' } as const;
  const paint = () => {
    const widths = years.map(ringWidth);
    const { core, slice, total } = scales(widths);
    let x = CORE.x + PITH * core;
    // The rain that made each ring stands over it.
    const bars = years.map((v, i) => {
      const w = widths[i] * core;
      x += w;
      return svg('rect', { x: (x - w / 2 - Math.min(5, w * 0.4)).toFixed(1), y: CORE.y - 5 - v * 0.62, width: Math.min(10, w * 0.8).toFixed(1), height: v * 0.62, fill: DROP, opacity: i === years.length - 1 ? 1 : 0.72 });
    });
    redraw(g,
      words(266, 40, `${years.length}`, { as: 'figure', edge: 'none' }), words(266 + String(years.length).length * 17 + 7, 40, years.length === 1 ? 'ring' : 'rings', { as: 'title', ...flat }),
      words(266, 70, 'cambium', { color: '#b9e88a', ...flat }), words(266, 85, 'the growing layer', { as: 'note', color: PALE, ...flat }), leader(262, 66, C[0] + (total * slice + 1) * Math.cos(-0.5), C[1] + (total * slice + 1) * Math.sin(-0.5), '#b9e88a'),
      ...(years.length ? [words(266, 116, 'pale: spring wood', { as: 'note', color: '#ffe3a0', ...flat }), words(266, 131, 'dark: late summer', { as: 'note', color: '#e0a267', ...flat })] : []),
      ...(years.length ? [words(266, 162, `last ring: ${widths[widths.length - 1].toFixed(1)} mm`, flat), words(266, 177, `from ${years[years.length - 1]} cm of rain`, { as: 'note', color: DROP, ...flat })] : []),
      ...bars,
      years.length ? words(388, 206, 'rain each year', { anchor: 'end', as: 'note', color: lit(COL.water), ...flat }) : words(CORE.x, CORE.y - 8, 'the same rings, laid flat', { as: 'note', color: PALE, ...flat }),
      words(CORE.x, H - 6, 'pith', { as: 'note', color: PALE, ...flat }),
      words(Math.min(386, CORE.x + total * core + 8), H - 6, 'bark', { as: 'note', color: PALE, anchor: 'end', ...flat }),
    );
    art.paint();
    const dry = years.some((v) => v <= 15);
    const wet = years.some((v) => v >= 45);
    f.readout.textContent = !years.length
      ? 'A seedling’s first-year stem. Set the year’s rain, then grow a year.'
      : `Each year the cambium adds a ring: wide pale wood in spring, a dark narrow band of dense wood in late summer. ${dry && wet ? 'Dry years leave thin rings and wet years thick ones, a pattern any tree in the same valley shares.' : 'Try a dry year and a wet one.'}`;
    if (years.length >= 8 && dry && wet) t.done();
  };
  const swell = glide((k) => { fresh = k; art.paint(); }, 0.7);
  const rs = slider('Rain this year', 5, 60, 1, rain, (v) => `${v} cm`, (v) => { rain = v; }, 'water');
  const grow = button('Grow a year', () => { years.push(rain); paint(); swell(); }, false);
  const reset = button('Cut it down', () => { years.length = 0; fresh = 1; paint(); });
  f.controls.append(rs.node, grow, reset);
  paint();
  return f.node;
});

// ---- Cross-dating ------------------------------------------------------------------------------------

export const MASTER_START = 1150;
export const MASTER_END = 1299;
/** The beam's outermost ring grew in this year. */
export const BEAM_END = 1258;
export const BEAM_RINGS = 36;

/** A master series of ring widths (1 = an average year), year by year from MASTER_START. Made up, with a drier run from 1276 to 1299 like the Southwest’s Great Drought. */
export function master(): number[] {
  const rng = makeRng(1929);
  const out: number[] = [];
  for (let y = MASTER_START; y <= MASTER_END; y++) {
    let w = 1 + (rng() - 0.5) * 0.9;
    if (rng() < 0.12) w = 0.15 + rng() * 0.2; // a drought year: a very thin ring
    if (y >= 1276 && y <= 1299) w *= 0.6;
    out.push(Math.max(0.1, w));
  }
  return out;
}

/** The old beam: the master's rings for the years it grew, with a little noise of its own. */
export function beam(): number[] {
  const m = master();
  const rng = makeRng(39);
  const end = BEAM_END - MASTER_START;
  return m.slice(end - BEAM_RINGS + 1, end + 1).map((w) => Math.max(0.1, w * (0.85 + rng() * 0.3)));
}

/** How well the beam matches the master with its outer ring at `year`: the correlation of their widths. */
export function match(year: number): number {
  const m = master();
  const b = beam();
  const end = year - MASTER_START;
  const seg = m.slice(end - b.length + 1, end + 1);
  if (seg.length < b.length) return 0;
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const ma = mean(seg);
  const mb = mean(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < b.length; i++) {
    num += (seg[i] - ma) * (b[i] - mb);
    da += (seg[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return num / Math.sqrt(da * db);
}

/** What the reader should work out: thin rings come at uneven gaps, so a beam's run of them fits the dated series in one place only, and that gives its year. */
export const crossdateFigure = figure(['dated'], (_ctx, t) => {
  const f = LOOK.frame(W, 296, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const m = master();
  const b = beam();
  const first = 1200;
  const last = 1299;
  let year = first + BEAM_RINGS;
  const bw = 372 / (last - first + 1);
  const X = (y: number) => 14 + (y - first) * bw;
  const tried = new Map<number, number>();
  const [TOP, MID, HANG] = [32, 96, 126];
  const bars = (ws: number[], from: number, base: number, up: boolean, color: string) => ws.flatMap((w, i) => {
    const h = w * 42;
    const thin = w < 0.4;
    return [svg('rect', { x: (X(from + i) + 0.3).toFixed(1), y: up ? base - h : base, width: bw - 0.6, height: h.toFixed(1), fill: thin ? INK : color, 'fill-opacity': thin ? 1 : 0.7 })];
  });
  const paint = () => {
    const r = match(year);
    tried.set(year, r);
    const start = year - b.length + 1;
    const fits = r > 0.8;
    const thinM = m.slice(first - MASTER_START).flatMap((w, i) => (w < 0.4 ? [first + i] : []));
    const thinB = b.flatMap((w, i) => (w < 0.4 ? [start + i] : []));
    const YM = (v: number) => 265 - Math.max(-0.4, v) * 46;
    redraw(g,
      ink(14, 20, 'Dated series'), soft(386, 20, 'width of each year’s ring', { anchor: 'end' }),
      // Where the beam lies against the series.
      svg('rect', { x: X(start), y: TOP, width: b.length * bw, height: HANG + 62 - TOP, fill: COL.sugar, opacity: 0.13 }),
      // A line down from every very thin ring, to compare with the beam's.
      ...thinM.map((y) => svg('path', { d: `M${X(y) + bw / 2},${MID} V${HANG}`, stroke: INK, 'stroke-width': 1, opacity: 0.45 })),
      ...thinB.map((y) => svg('path', { d: `M${X(y) + bw / 2},${HANG + 4} V${HANG + 50}`, stroke: thinM.includes(y) ? deep(COL.good) : INK, 'stroke-width': thinM.includes(y) ? 2.2 : 1, opacity: thinM.includes(y) ? 1 : 0.45 })),
      ...bars(m.slice(first - MASTER_START), first, MID, true, COL.wood),
      svg('path', { d: `M14,${MID} H386`, stroke: INK, 'stroke-width': 1.3 }),
      ...[1200, 1225, 1250, 1275, 1299].map((y) => soft(X(y) + bw / 2, MID + 17, String(y), { anchor: y === 1200 ? 'start' : y === 1299 ? 'end' : 'middle', edge: '#ebf0dc' })),
      ...bars(b, start, HANG, false, COL.sugar),
      svg('path', { d: `M${X(start)},${HANG} h${b.length * bw}`, stroke: INK, 'stroke-width': 1.3 }),
      ...(year > 1262 ? [ink(14, 160, 'The beam'), soft(14, 175, 'black: very thin rings')] : [ink(386, 160, 'The beam', { anchor: 'end' }), soft(386, 175, 'black: very thin rings', { anchor: 'end' })]),
      // How well each place tried so far has fitted.
      ink(14, 206, 'How well it fits, everywhere tried'), ink(386, 206, r.toFixed(2).replace('-', '−'), { anchor: 'end', color: fits ? deep(COL.good) : INK }),
      ...([[1, '1'], [0, '0']] as const).flatMap(([v, s]) => [svg('path', { d: `M26,${YM(v)} H386`, stroke: INK, 'stroke-width': v ? 0.8 : 1.3, opacity: v ? 0.3 : 1 }), soft(20, YM(v) + 4, s, { anchor: 'end' })]),
      ...[...tried].map(([y, v]) => svg('path', { d: `M${X(y) + bw / 2},${YM(0)} V${YM(v).toFixed(1)}`, stroke: v > 0.8 ? COL.good : COL.co2, 'stroke-width': bw - 0.8 })),
      svg('circle', { cx: X(year) + bw / 2, cy: YM(r), r: 5, fill: fits ? COL.good : COL.co2, stroke: INK, 'stroke-width': 1.5 }),
      soft(386, 289, 'year of its outer ring', { anchor: 'end' }),
    );
    f.readout.textContent = r > 0.8
      ? `At ${year} the thin rings line up one for one, and the match jumps. The beam’s outermost ring grew in ${year}, so its tree was felled in ${year} or later.`
      : 'Slide the beam along the master until its pattern of thin rings lines up. Only one place fits well.';
    if (r > 0.8) t.done();
  };
  const ys = slider('Beam’s outer ring', first + BEAM_RINGS, last, 1, year, (v) => `${v}`, (v) => { year = v; paint(); }, 'wood');
  f.controls.append(ys.node);
  paint();
  return f.node;
});
