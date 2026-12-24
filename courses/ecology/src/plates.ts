// The field guide's plates (Didactics field-guide.ts): a page of a field
// naturalist's notebook for each lesson, drawn in code in the course's look
// (figures/look.ts), so a plate costs no image file. Four kinds, each fed by
// the lesson's "plate" options:
//
// `chart`: a true chart on the light ground. Its axes `x` and `y` are
//   diagram-art axes ({ from, to, marks, name, log }), and its `series` are
//   drawn in order, each `as` a ridge (a population: a filled hill under a
//   firm line), a line, a dash (a model or an earlier run), dots (real
//   counts, in ink, never joined) or bars. A series gives its points in `pts`
//   or names `src`, a run of the lesson's own figure code or data (SOURCES
//   below), so a plate never disagrees with the lesson's figures. `spans`
//   wash a stretch of x, `levels` and `moments` draw a dashed level or time,
//   and `marks` put words or a dot at a point in data units.
//
// `rows`: things listed down the page, each with a chip or a silhouette, a
//   name and a note. `arrows` joins them in order (a sequence), `loop` adds
//   the arrow back from the last to the first (a feedback loop). With `bars`
//   each row carries a bar to scale (`log` for a ratio scale, `centered` for
//   a pyramid). With `scale` the rows are bands up a height axis, each from
//   `from` to `to` (`src` "shore" or "mountain" takes the lesson's own bands).
//
// `web`: who eats whom or who helps whom: silhouettes or boxes at points,
//   joined by arrows that run the way food and energy go (`as` "eats"), or
//   mark a help ("helps", green) or a harm ("harms", red). `paths` draw free
//   lines under them (a trail), `words` free words.
//
// `still`: one of the lesson's own stills (warblers, barnacles, islands).
//
// Colors are COL's keys (figures/kit.ts), meaning what they mean in the
// lessons: amber eats plants, plum eats animals, green grows, ink is
// measured, violet is a model. A plate is 360 units wide, so its notes come
// out at 11 px or more on a phone.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { chart as axesChart, deep, para, rule, spot } from './figures/chart';
import { COL, tint } from './figures/kit';
import { LOOK } from './figures/look';
import { shape, type ShapeName } from './figures/shapes';
import { BEASTS, mark, type BeastName } from './figures/silhouettes';
import { CARLSON, logistic } from './figures/elephants';
import { island, KLEIN } from './figures/reindeer';
import { cycle, LEDGERS } from './figures/lynx';
import { MAUNA_LOA, reading, STATIONS } from './figures/breathes';
import { richness } from './figures/fires';
import { abundance } from './figures/gaps';
import { bands as mountainBands } from './figures/humboldt';
import { DARLINGTON, fitLine } from './figures/islands';
import { keptShare } from './figures/half';
import { WOODWELL } from './figures/eggs';
import { lake } from './figures/spirit';
import { rainAt } from './figures/notrees';
import { COUNTS, otters } from './figures/olympic';
import { after, before } from './figures/palouse';
import { lakeYears } from './figures/lakewa';
import { BANDS } from './figures/stripes';
import { warblerStill } from './figures/gause';
import { barnacleStill } from './figures/seastar';
import { islandsStill } from './figures/otters';

const W = 360;

type Pt = readonly [number, number];
type Obj = Record<string, unknown>;

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)) : []);
const pts = (v: unknown): Pt[] => (Array.isArray(v) ? v.filter(Array.isArray).map((p) => [num((p as unknown[])[0]), num((p as unknown[])[1])] as const) : []);
const pt = (v: unknown): Pt => pts([v])[0] ?? [0, 0];

/** A color by name: a COL key, one of the inks, or a CSS color as it is. */
function color(v: unknown, fallback: string = COL.ink): string {
  const s = str(v);
  if (!s) return fallback;
  if (s in COL) return COL[s as keyof typeof COL];
  if (s in LOOK.color) return LOOK.color[s as keyof typeof LOOK.color];
  return s;
}

const range = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const logRange = (from: number, to: number, n: number) => range(Math.log10(from), Math.log10(to), n).map((v) => 10 ** v);

/** Runs of the lessons' own models and data, by the name a series gives in `src`. */
const SOURCES: Record<string, (o: Obj) => readonly Pt[]> = {
  /** Carlson's yeast, hour by hour (lesson 2). */
  carlson: () => CARLSON.map((v, h) => [h, v] as const),
  /** The logistic curve from `n0` toward `k` at rate `r`, from 0 to `to`. */
  logistic: (o) => range(0, num(o.to, 18), 72).map((t) => [t, logistic(num(o.r, 0.8), num(o.k, 665), num(o.n0, CARLSON[0]), t)] as const),
  /** Growth with no brake, from `n0` at rate `r`, up to `cap`. */
  exp: (o) => range(0, num(o.to, 18), 72).map((t) => [t, num(o.n0, CARLSON[0]) * Math.exp(num(o.r, 0.8) * t)] as const).filter((p) => p[1] <= num(o.cap, Infinity)),
  /** Klein's counts on St Matthew Island (lesson 3). */
  klein: () => KLEIN,
  /** The lesson's model of the island's herd, a point a year. */
  island: (o) => island(num(o.regrow, 40), o.hard !== false).map((y) => [y.year, y.herd] as const),
  /** Lotka and Volterra's hares (`k` 0) or lynx (`k` 1), in thousands, from 1900. */
  cycle: (o) => cycle({ births: num(o.births, 0.5), hunting: num(o.hunting, 0.025), food: o.food === true }, num(o.years, 20))
    .filter((_, i) => i % 5 === 0).map((y, i) => [1900 + i * 0.1, y[num(o.k)]] as const),
  /** The Hudson's Bay Company's furs, hares (`k` 0) or lynx (`k` 1), in thousands. */
  ledgers: (o) => LEDGERS.map((r) => [r[0], r[1 + num(o.k)]] as const),
  /** A bell of `n` at `mean`, spread `sd`, as a share per unit (an illustration). */
  normal: (o) => range(num(o.from), num(o.to, 1), 80).map((x) => [x, num(o.n, 1) * Math.exp(-0.5 * ((x - num(o.mean)) / num(o.sd, 1)) ** 2)] as const),
  /** Mauna Loa's CO₂, monthly, the lesson's smooth record (lesson 11). */
  keeling: (o) => range(num(o.from, 1958), num(o.to, 2024), Math.round((num(o.to, 2024) - num(o.from, 1958)) * 12)).map((t) => [t, reading(STATIONS[num(o.station)], t)] as const),
  /** NOAA's yearly means at Mauna Loa. */
  maunaloa: () => MAUNA_LOA,
  /** Kinds of seaweed on a boulder against flips a year, with or without the trade-off (lesson 16). */
  richness: (o) => logRange(0.02, 20, 60).map((r) => [r, richness(r, o.tradeoff !== false)] as const),
  /** One of Whittaker's trees along the slope, by index (lesson 15). */
  slope: (o) => range(500, 2000, 60).map((m) => [m, abundance(num(o.i), m)] as const),
  /** Darlington's islands, area against kinds (lesson 18). */
  darlington: () => DARLINGTON.map((d) => [d.area, d.kinds] as const),
  /** The species-area line S = cA^z through Darlington's islands. */
  area: (o) => logRange(1, 200000, 40).map((a) => [a, fitLine(num(o.z, 0.3))(a)] as const),
  /** Share of species kept in the long run against share of land kept (lesson 19). */
  kept: (o) => range(0, 1, 60).map((k) => [k, keptShare(k, o.spread === true)] as const),
  /** Woodwell's DDT up the marsh's food chain, step by step, ppm (H1). */
  woodwell: () => WOODWELL.map((v, i) => [i, v] as const),
  /** A stock's yearly growth against its size, the logistic rule (H3). */
  surplus: (o) => range(0, num(o.k, 100), 50).map((n) => [n, num(o.r, 0.4) * n * (1 - n / num(o.k, 100))] as const),
  /** Spirit Lake's oxygen, mg per liter, by years since May 1980 (M3). */
  spirit: (o) => lake(num(o.load, 1)).oxygen.map((v, m) => [1980.4 + m / 12, v] as const),
  /** Rain and snow along the line from Seattle east, cm a year, by km (S1). */
  rain: () => range(0, 260, 52).map((km) => [km, rainAt(km)] as const),
  /** Washington's sea otters, the lesson's model summed along the coast, from 1977 (T3). */
  otters: () => otters().map((n, i) => [1977 + i, n.reduce((a, b) => a + b, 0)] as const),
  /** The release and the survey counts of Washington's otters. */
  otterCounts: () => COUNTS,
  /** Kinds a Palouse patch held in the unbroken prairie (`when` "before") or can keep as an island (S3). */
  prairie: (o) => logRange(0.1, 10000, 40).map((ha) => [ha, (o.when === 'before' ? before : after)(ha)] as const),
  /** Lake Washington's phosphorus (`k` "p"), algae or clarity (W3). */
  lakewa: (o) => lakeYears({ divert: o.divert !== false, daphnia: o.daphnia !== false })[str(o.k, 'p') as 'p' | 'algae' | 'clear'].map((v, i) => [1940 + i, v] as const),
};

const axis = (v: unknown) => {
  const a = (v && typeof v === 'object' ? v : {}) as Obj;
  const marks = Array.isArray(a.marks) ? a.marks.map((m) => (Array.isArray(m) ? [num(m[0]), String(m[1])] as const : num(m))) : [];
  return { from: num(a.from), to: num(a.to, 1), marks, ...(a.name ? { name: str(a.name) } : {}), ...(a.log ? { log: true } : {}) };
};

const chart: PlateDrawing = (o) => {
  const h = num(o.h, 250);
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const s = art.svg;
  const [x0, top] = [num(o.left, 48), num(o.top, 34)];
  const box = { x: x0, y: top, w: W - x0 - num(o.right, 18), h: h - top - num(o.bottom, 52) };
  const a = axesChart({ ...box, across: axis(o.x), up: axis(o.y) });
  const inside = (v: number, lo: number, hi: number) => v >= Math.min(lo, hi) - 1e-9 && v <= Math.max(lo, hi) + 1e-9;
  const ax = axis(o.x);
  const ay = axis(o.y);
  const keep = (p: readonly Pt[]) => p.filter(([u, v]) => inside(u, ax.from, ax.to) && inside(v, ay.from, ay.to));
  for (const sp of objs(o.spans)) {
    const [u0, u1] = [a.X(num(sp.from)), a.X(num(sp.to))];
    s.append(svg('rect', { x: Math.min(u0, u1), y: box.y, width: Math.abs(u1 - u0), height: box.h, fill: color(sp.color, COL.soft), opacity: num(sp.opacity, 0.14) }));
  }
  s.append(...a.ground);
  for (const lv of objs(o.levels)) s.append(a.level(num(lv.v), deep(color(lv.color, COL.soft))));
  for (const m of objs(o.moments)) s.append(a.moment(num(m.v), deep(color(m.color, COL.soft))));
  for (const se of objs(o.series)) {
    const src = SOURCES[str(se.src)];
    if (se.src !== undefined && !src) throw new Error(`No plate source ${String(se.src)}`);
    const p = keep(src ? src(se) : pts(se.pts));
    const c = color(se.color, COL.ink);
    const as = str(se.as, 'line');
    if (as === 'ridge') s.append(...a.ridge(p, c, { fill: num(se.fill, 0.5) }));
    else if (as === 'dots') s.append(...p.map(([u, v]) => a.dot(u, v, c, num(se.r, 4.2))));
    else if (as === 'bars') {
      const bw = num(se.width, 18);
      const floor = box.y + box.h;
      s.append(...p.map(([u, v]) => svg('rect', { x: a.X(u) - bw / 2, y: Math.min(a.Y(v), floor), width: bw, height: Math.abs(floor - a.Y(v)), fill: c, opacity: num(se.opacity, 0.85) })));
    } else s.append(a.curve(p, c, num(se.width, as === 'dash' ? 1.6 : 2.4), as === 'dash' ? '5 4' : ''));
  }
  for (const m of objs(o.marks)) {
    const [u, v] = pt(m.at);
    const [mx, my] = [a.X(u), a.Y(v)];
    if (m.dot) s.append(spot(mx, my, 3.4, color(m.dot)));
    if (m.text) {
      const as = str(m.as, 'note') as 'name' | 'note' | 'title';
      const say = as === 'note' ? LOOK.soft : LOOK.ink;
      const c = m.color !== undefined ? deep(color(m.color)) : undefined;
      String(m.text).split('\n').forEach((line, i) => s.append(say(mx + num(m.dx), my + num(m.dy) + i * 14, line, { as, anchor: str(m.anchor, 'start') as 'start', ...(c ? { color: c } : {}) })));
    }
  }
  s.setAttribute('aria-label', str(o.label, 'A chart'));
  return art.node;
};

/** A silhouette by name, from either set, `size` long with its feet (or middle) at (x, y). */
function silhouette(name: string, x: number, y: number, size: number, fill: string): SVGElement {
  if (name in BEASTS) return mark(name as BeastName, x - size * 0.05, y, size, fill);
  return shape(name as ShapeName, x, y, size, fill);
}

/** Whether a silhouette floats (centered on its y) rather than standing on it. */
const FLOATS = new Set(['fish', 'star', 'otter', 'urchin', 'shark', 'cell', 'beetle', 'ant', 'flea']);

/** An arrowhead at `to`, pointing away from `from`. */
function head(from: Pt, to: Pt, fill: string, size = 7): SVGElement {
  const t = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const at = (da: number): Pt => [to[0] - size * Math.cos(t + da), to[1] - size * Math.sin(t + da)];
  return svg('polygon', { points: [to, at(0.45), at(-0.45)].map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '), fill });
}

/** An arrow from a to b, with a head at b and (with `back`) at a too. */
function arrow(a: Pt, b: Pt, c: string, width = 1.6, back = false, dash = ''): SVGElement[] {
  return [
    svg('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: c, 'stroke-width': width, 'stroke-linecap': 'round', ...(dash ? { 'stroke-dasharray': dash } : {}) }),
    head(a, b, c, 6 + width), ...(back ? [head(b, a, c, 6 + width)] : []),
  ];
}

const rows: PlateDrawing = (o) => {
  const list = objs(o.rows);
  const sc = o.scale && typeof o.scale === 'object' ? (o.scale as Obj) : null;
  if (sc) return bandsPlate(o, sc, list);
  const bars = o.bars && typeof o.bars === 'object' ? (o.bars as Obj) : null;
  const arrows = o.arrows === true || o.loop === true;
  const chars = num(o.chars, 44);
  const base = num(o.rowHeight, bars ? (bars.centered ? 44 : 50) : 0);
  // A listed row is as tall as its wrapped note, with room for the arrow under it.
  const heights = list.map((r) => base || 30 + 14 * Math.max(1, para(0, 0, str(r.note), chars).length) + (arrows ? 16 : 4));
  const tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0));
  const top = num(o.top, 14);
  const h = top + heights.reduce((a, b) => a + b, 0) + num(o.foot, 8);
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const s = art.svg;
  const left = o.loop ? 68 : 58;
  const max = num(bars?.max, Math.max(1e-9, ...list.map((r) => num(r.value))));
  const min = num(bars?.min, 1);
  const share = (v: number) => (bars?.log ? Math.max(0, Math.log10(v / min) / Math.log10(max / min)) : v / max);
  list.forEach((r, i) => {
    const y = top + tops[i];
    const RH = heights[i];
    const c = color(r.color, COL.soft);
    if (bars?.centered) {
      const bw = Math.max(3, share(num(r.value)) * (W - 40));
      s.append(svg('rect', { x: W / 2 - bw / 2, y: y + 22, width: bw, height: 18, rx: 2, fill: c, opacity: 0.85 }),
        LOOK.ink(W / 2, y + 16, str(r.name) + (r.says ? `  ${str(r.says)}` : ''), { anchor: 'middle', color: deep(c) }));
      return;
    }
    if (bars) {
      const room = 16 + Math.max(...list.map((q) => str(q.says).length)) * 6.6;
      const bw = Math.max(2, share(num(r.value)) * (W - 24 - room));
      s.append(LOOK.ink(12, y + 17, str(r.name), { color: deep(c) }), LOOK.soft(W - 12, y + 17, str(r.note), { anchor: 'end' }),
        svg('rect', { x: 12, y: y + 25, width: bw, height: 14, rx: 2, fill: c, opacity: 0.85 }),
        LOOK.ink(12 + bw + 6, y + 37, str(r.says), { as: 'note' }));
      return;
    }
    const cy = y + 22;
    if (r.shape) {
      const size = num(r.size, 34);
      const floats = FLOATS.has(str(r.shape));
      s.append(silhouette(str(r.shape), left - 28, floats ? cy + 4 : cy + 4 + size * 0.42, size, c));
    } else s.append(svg('rect', { x: left - 40, y: cy - 7, width: 22, height: 22, rx: 4, fill: c }));
    s.append(LOOK.ink(left, cy - 2, str(r.name), { color: r.color ? deep(c) : LOOK.color.ink }));
    s.append(...para(left, cy + 15, str(r.note), chars, { step: 14 }));
    if (arrows && i < list.length - 1) s.append(...arrow([left - 28, cy + 23], [left - 28, y + RH + 3], LOOK.color.soft, 1.6));
  });
  if (o.loop && list.length > 1) {
    // The way back up, down the left margin.
    const [y1, y2] = [top + tops[list.length - 1] + 26, top + 26];
    s.append(svg('path', { d: `M${left - 44},${y1} H${14} V${y2} H${left - 50}`, fill: 'none', stroke: deep(color(o.loopColor, COL.heat)), 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      head([14, y2], [left - 48, y2], deep(color(o.loopColor, COL.heat)), 7.6));
  }
  s.setAttribute('aria-label', list.map((r) => `${str(r.name)}${r.says ? ` ${str(r.says)}` : ''}`).join('; '));
  return art.node;
};

/** The rows as bands up a height axis, each from `from` to `to`, its name level with its middle. */
function bandsPlate(o: Obj, sc: Obj, list: Obj[]): Element {
  const src = str(o.src);
  const items = src === 'shore'
    ? BANDS.map((b) => ({ name: b.name, from: b.from, to: b.to, color: b.color }))
    : src === 'mountain'
      ? mountainBands(num(o.warming)).map((b) => ({ name: b.name, from: b.from / 1000, to: b.to / 1000, color: b.color }))
      : list.map((r) => ({ name: str(r.name), from: num(r.from), to: num(r.to), color: color(r.color, COL.soft) }));
  const notes = list.map((r) => str(r.note));
  const h = num(o.h, 300);
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const s = art.svg;
  const [y0, y1] = [num(o.top, 30), h - 24];
  const [lo, hi] = [num(sc.from), num(sc.to, 1)];
  const Y = (v: number) => y1 - ((v - lo) / (hi - lo)) * (y1 - y0);
  const [bx, bw] = [46, num(o.bandWidth, 64)];
  s.append(svg('line', { x1: bx - 6, y1: Y(lo), x2: bx - 6, y2: Y(hi), stroke: LOOK.color.ink, 'stroke-width': 1.2 }));
  for (const m of Array.isArray(sc.marks) ? sc.marks : []) {
    const [v, t] = Array.isArray(m) ? [num(m[0]), String(m[1])] : [num(m), String(m)];
    s.append(rule(bx - 10, Y(v), bx - 6, Y(v), LOOK.color.ink, 1.2), LOOK.soft(bx - 13, Y(v) + 4, t, { anchor: 'end' }));
  }
  if (sc.name) s.append(LOOK.ink(12, y0 - 12, str(sc.name)));
  items.forEach((b) => {
    const [t, f] = [Y(Math.min(hi, b.to)), Y(Math.max(lo, b.from))];
    s.append(svg('rect', { x: bx, y: t, width: bw, height: Math.max(0, f - t), fill: b.color }));
  });
  const mids = items.map((b) => (Y(Math.min(hi, b.to)) + Y(Math.max(lo, b.from))) / 2);
  const gap = notes.some(Boolean) ? 30 : 16;
  const at = apartRows(mids, gap, y0 - 4, y1 + 6);
  const tx = bx + bw + 22;
  items.forEach((b, i) => {
    s.append(svg('path', { d: `M${bx + bw},${mids[i]} L${tx - 6},${at[i] - 4}`, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1 }));
    s.append(LOOK.ink(tx, at[i], b.name));
    if (notes[i]) s.append(LOOK.soft(tx, at[i] + 14, notes[i]));
  });
  for (const ln of objs(o.lines)) {
    const y = Y(num(ln.v));
    s.append(rule(bx - 4, y, bx + bw + 4, y, deep(color(ln.color, COL.water)), 1.2, '5 4'));
    if (ln.text) s.append(LOOK.soft(bx + bw / 2, y - 4, str(ln.text), { anchor: 'middle', color: deep(color(ln.color, COL.water)) }));
  }
  s.setAttribute('aria-label', items.map((b) => b.name).join(', '));
  return art.node;
}

/** Heights for labels level with `ys`, pushed `gap` apart and kept between lo and hi. */
function apartRows(ys: readonly number[], gap: number, lo: number, hi: number): number[] {
  const order = ys.map((y, i) => [y, i] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const out = [...ys].map((y) => y + 4);
  for (let k = 0; k < 60; k++) {
    for (let j = 1; j < order.length; j++) {
      const [a, b] = [order[j - 1], order[j]];
      const near = gap - (out[b] - out[a]);
      if (near > 0) { out[a] -= near / 2; out[b] += near / 2; }
    }
    for (const i of order) out[i] = Math.max(lo + 12, Math.min(hi - (gap > 16 ? 14 : 0), out[i]));
  }
  return out;
}

const web: PlateDrawing = (o) => {
  const h = num(o.h, 260);
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const s = art.svg;
  const nodes = new Map<string, { at: Pt; r: number }>();
  const drawn: SVGElement[] = [];
  // Free lines under everything: a path or trail, `d` in plate units.
  for (const p of objs(o.paths)) {
    s.append(svg('path', { d: str(p.d), fill: 'none', stroke: color(p.color, COL.soft), 'stroke-width': num(p.width, 2), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: num(p.opacity, 1), ...(p.dash ? { 'stroke-dasharray': '5 4' } : {}) }));
  }
  for (const n of objs(o.nodes)) {
    const [x, y] = pt(n.at);
    const c = color(n.color, COL.soft);
    const size = num(n.size, 44);
    const anchor = str(n.anchor, 'middle') as 'middle' | 'start' | 'end';
    if (n.box || !n.shape) {
      const words = str(n.name);
      const bw = Math.max(54, words.length * 7.2 + 18);
      drawn.push(svg('rect', { x: x - bw / 2, y: y - 14, width: bw, height: 28, rx: 6, fill: tint(c, 0.22), stroke: c, 'stroke-width': 1.2 }),
        LOOK.ink(x, y + 4.5, words, { anchor: 'middle', color: deep(c) }));
      if (n.note) drawn.push(LOOK.soft(x, y + 30, str(n.note), { anchor: 'middle' }));
      nodes.set(str(n.id), { at: [x, y], r: Math.max(18, bw / 2 - 4) });
      continue;
    }
    const floats = FLOATS.has(str(n.shape));
    drawn.push(silhouette(str(n.shape), x, floats ? y : y + size * 0.4, size, c));
    const ty = y + size * 0.4 + 18 + num(n.dy);
    const tx = x + num(n.dx);
    drawn.push(LOOK.ink(tx, ty, str(n.name), { anchor, color: deep(c) }));
    if (n.note) drawn.push(LOOK.soft(tx, ty + 14, str(n.note), { anchor }));
    nodes.set(str(n.id), { at: [x, y], r: num(n.r, size * 0.55) });
  }
  const KINDS: Record<string, string> = { eats: LOOK.color.ink, helps: COL.good, harms: COL.bad, gives: COL.soft };
  for (const l of objs(o.links)) {
    const a = nodes.get(str(l.from));
    const b = nodes.get(str(l.to));
    if (!a || !b) throw new Error(`A plate link joins ${String(l.from)} and ${String(l.to)}, which are not both nodes`);
    const c = l.color !== undefined ? deep(color(l.color)) : deep(KINDS[str(l.as, 'eats')] ?? LOOK.color.ink);
    const bend = num(l.bend);
    const [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
    const len = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / len, dy / len];
    // Off the centre line by `bend`, so two arrows between one pair run side by side.
    const [nx, ny] = [-uy * bend, ux * bend];
    const p: Pt = [a.at[0] + ux * a.r + nx, a.at[1] + uy * a.r + ny];
    const q: Pt = [b.at[0] - ux * b.r + nx, b.at[1] - uy * b.r + ny];
    s.append(...arrow(p, q, c, num(l.width, 1.6), l.back === true, l.dash ? '5 4' : ''));
    if (l.text) {
      const [mx, my] = [(p[0] + q[0]) / 2 + num(l.tx), (p[1] + q[1]) / 2 + num(l.ty)];
      String(l.text).split('\n').forEach((line, i) => s.append(LOOK.soft(mx, my + i * 14, line, { anchor: str(l.anchor, 'middle') as 'middle', color: c })));
    }
  }
  s.append(...drawn);
  for (const t of objs(o.words)) {
    const [x, y] = pt(t.at);
    const as = str(t.as, 'note') as 'note' | 'name' | 'title';
    String(t.text).split('\n').forEach((line, i) => s.append((as === 'note' ? LOOK.soft : LOOK.ink)(x, y + i * 14, line, { as, anchor: str(t.anchor, 'start') as 'start', ...(t.color ? { color: deep(color(t.color)) } : {}) })));
  }
  for (const d of objs(o.rules)) {
    const [a, b] = [pt(d.from), pt(d.to)];
    s.append(rule(a[0], a[1], b[0], b[1], deep(color(d.color, COL.soft)), 1, '4 4'));
  }
  s.setAttribute('aria-label', str(o.label, 'Who eats and helps whom'));
  return art.node;
};

/** The course's stills a plate may show, by the name a plate gives in `still`. */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  warblers: warblerStill,
  barnacles: barnacleStill,
  islands: islandsStill,
};

let drawn = 0;

/** Gives every id in `node` a suffix of its own and mends the references to it, so two copies can share a page. */
function ownIds(node: Element): void {
  const tag = `-p${++drawn}`;
  const named = [...node.querySelectorAll('[id]')];
  if (!named.length) return;
  const ids = new Set(named.map((e) => e.id));
  for (const e of named) e.id += tag;
  for (const e of node.querySelectorAll('*')) {
    for (const at of [...e.attributes]) {
      const v = at.value.replace(/url\(#([^)]+)\)/g, (m, id) => (ids.has(id) ? `url(#${id}${tag})` : m));
      const w = (at.name === 'href' || at.name === 'xlink:href') && v.startsWith('#') && ids.has(v.slice(1)) ? v + tag : v;
      if (w !== at.value) e.setAttribute(at.name, w);
    }
  }
}

const still: PlateDrawing = (o) => {
  const make = STILLS[str(o.still)];
  if (!make) throw new Error(`No still called ${String(o.still)}`);
  const { node } = make();
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  return art;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { chart, rows, web, still };
