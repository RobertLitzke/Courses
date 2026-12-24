// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// guide to fungi for each lesson, drawn in code in the course's spore print
// look (figures/look.ts), so a plate costs no image file. Four kinds, each
// fed by the lesson's JSON:
//
// `still`: one of the course's own stills by name (`still`), drawn by the
// very code the lesson uses: the cells of three kingdoms, the life cycle,
// the four spore-makers, the two root fungi. Its ids are renamed for each
// drawing, since a plate is drawn twice.
//
// `chart`: a true chart on the paper ground. With `series`, lines on x and
// y axes ({ from, to, marks, name }), each from points or from the course's
// own model (`fn: "fall"`, `fn: "lichen"`), with `dots` for readings and
// `marks` for named points. With `bars`, one bar per thing on one axis, a
// span with `from`, and `lines` for named moments (a season's rain, a frost).
//
// `steps`: an order of work or a chain, top to bottom, a numbered disc per
// step joined by a thread of hypha.
//
// `tiles`: two to four things side by side, each a small drawing (`icon`)
// with its name and what tells it apart: two rots, three cell walls, the
// lichens of clean and dirty air.
//
// Colors are COL keys from figures/kit.ts (hypha, cap, spore, food, leaf,
// nitrogen ...), so a color means here what it means in the lessons.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { axes, type Axis, type Mark } from '../../../models/diagram-art/src/axes';
import { COL } from './figures/kit';
import { INK, LOOK, stipple, thread } from './figures/look';
import { fallSpeed } from './figures/spores';
import { largest, STONES } from './figures/lichenometry';
import { fruitStill } from './figures/rings';
import { cellsStill } from './figures/kingdom';
import { launchStill } from './figures/spores';
import { cycleStill } from './figures/sexes';
import { makersStill } from './figures/groups';
import { buddingStill } from './figures/yeast';
import { rootsStill } from './figures/network';
import { layersStill } from './figures/lichens';
import { cycleLightStill } from './figures/glow';
import { trapsStill } from './figures/hunters';
import { pairingStill } from './figures/individual';
import { scaleStill } from './figures/prototaxites';
import { territoriesStill } from './figures/log';
import { printsStill } from './figures/sporeprint';

// 360 units wide: at a phone's 340 px the notes still come out near 11.5 px.
const W = 360;
const PAD = 18;

type Rec = Record<string, unknown>;
type Anchor = 'start' | 'middle' | 'end';
const list = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter((x): x is Rec => !!x && typeof x === 'object') : []);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/** A COL key, or a color as it is. */
const color = (v: unknown, d: string = INK.ink): string => {
  const s = str(v);
  if (!s) return d;
  if (s === 'ink') return INK.ink;
  return (COL as Record<string, string>)[s] ?? s;
};

/** Text broken into lines of at most `n` characters, at spaces. */
function wrap(text: string, n: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    if (line && (line + ' ' + w).length > n) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(line);
  return out;
}

const paper = (h: number) => sheet(W, h, ...LOOK.paper, LOOK.grain);

// ---------------------------------------------------------------- still

/** The course's stills a plate may show, by the name a plate gives in "still". */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  fruit: fruitStill,
  cells: cellsStill,
  launch: launchStill,
  cycle: cycleStill,
  makers: makersStill,
  budding: buddingStill,
  roots: rootsStill,
  layers: layersStill,
  luciferin: cycleLightStill,
  traps: trapsStill,
  pairing: pairingStill,
  tallest: scaleStill,
  territories: territoriesStill,
  prints: printsStill,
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
    for (const a of [...e.attributes]) {
      const v = a.value.replace(/url\(#([^)]+)\)/g, (m, id) => (ids.has(id) ? `url(#${id}${tag})` : m));
      const w = (a.name === 'href' || a.name === 'xlink:href') && v.startsWith('#') && ids.has(v.slice(1)) ? v + tag : v;
      if (w !== a.value) e.setAttribute(a.name, w);
    }
  }
}

const still: PlateDrawing = (o) => {
  const make = STILLS[str(o.still)];
  if (!make) throw new Error(`no still called ${str(o.still)}`);
  const { node } = make();
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  floorType(art);
  return art;
};

/**
 * A still is 400 units wide and its words shrink with it; on a phone a plate
 * is narrower than the lesson's column, so the words are held at 11 px or
 * more by a group that sets the type scale for everything in the drawing.
 */
function floorType(art: Element): void {
  const drawing = art.querySelector('svg');
  if (!drawing || typeof ResizeObserver === 'undefined') return;
  const w = drawing.viewBox?.baseVal?.width || 400;
  const g = svg('g', {});
  g.append(...drawing.childNodes);
  drawing.append(g);
  new ResizeObserver(() => {
    const cw = drawing.clientWidth || (art as HTMLElement).clientWidth;
    if (!cw) return;
    const k = cw / w;
    const sheetType = Math.min(1.04, (11.5 + Math.max(0, Math.min(1, (cw - 366) / 330)) * 3) / (12.5 * k));
    g.style.setProperty('--type', Math.max(sheetType, 11 / (12.5 * k)).toFixed(3));
  }).observe(art);
}

// ---------------------------------------------------------------- chart

/** The course's own models, so a plate's line is the lesson's line. */
const MODELS: Record<string, (x: number) => number> = {
  fall: fallSpeed,
  lichen: largest,
};

const axis = (v: unknown, d: Axis): Axis => {
  const a = (v && typeof v === 'object' ? v : {}) as Rec;
  const marks = (Array.isArray(a.marks) ? a.marks : d.marks) as Mark[];
  return { from: num(a.from, d.from), to: num(a.to, d.to), marks, name: str(a.name) || undefined };
};

const pt = (v: unknown): [number, number] => (Array.isArray(v) ? [num(v[0]), num(v[1])] : [0, 0]);

function lineChart(o: Rec): Element {
  const x = axis(o.x, { from: 0, to: 10, marks: [0, 5, 10] });
  const y = axis(o.y, { from: 0, to: 10, marks: [0, 5, 10] });
  const h = num(o.h, 250);
  const art = paper(h);
  const ax = axes(LOOK, { x: 46, y: 34, w: W - 46 - PAD, h: h - 34 - 54 - (o.foot ? 16 : 0), across: x, up: y });
  const g = art.svg;
  g.append(...ax.ground);
  for (const s of list(o.series)) {
    const c = color(s.color, COL.model);
    const fn = MODELS[str(s.fn)];
    const pts: [number, number][] = fn
      ? Array.from({ length: 61 }, (_, i) => x.from + ((x.to - x.from) * i) / 60).map((v) => [v, Math.min(y.to, fn(v))] as [number, number])
      : (Array.isArray(s.pts) ? s.pts : []).map(pt);
    g.append(ax.curve(pts, c, 2.5, s.dash ? '5 4' : ''));
    if (s.label) {
      const [lx, ly] = pt(s.at);
      g.append(LOOK.ink(ax.X(lx), ax.Y(ly), str(s.label), { color: LOOK.deep(c), anchor: str(s.anchor, 'start') as Anchor }));
    }
  }
  // Readings: dots in ink, as everywhere in the course; `stones` are the lesson's dated gravestones.
  const dots = o.dots === 'stones' ? STONES.map(([a, b]) => [a, b] as [number, number]) : (Array.isArray(o.dots) ? o.dots : []).map(pt);
  for (const [a, b] of dots) g.append(ax.dot(a, b, COL.data, 3.6));
  if (o.dotsLabel) {
    const [lx, ly] = pt(o.dotsAt);
    g.append(LOOK.soft(ax.X(lx), ax.Y(ly), str(o.dotsLabel)));
  }
  for (const m of list(o.marks)) {
    const [a, b] = pt(m.at);
    const [px, py] = [ax.X(a), ax.Y(b)];
    const anchor = str(m.anchor, 'start') as Anchor;
    const dx = anchor === 'end' ? -10 : anchor === 'middle' ? 0 : 10;
    // `below`: the words under the point, clear of a line that rises to the right.
    const [ny, sy] = m.below ? [py + 20, py + 35] : [py - 8, py + 8];
    g.append(
      svg('path', { d: `M${px.toFixed(1)},${ax.Y(y.from).toFixed(1)}V${py.toFixed(1)}`, stroke: INK.ink, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.6 }),
      ax.dot(a, b, color(m.color, INK.ink), 4.6),
      LOOK.ink(px + dx, ny, str(m.label), { anchor }),
      ...(m.note ? [LOOK.soft(px + dx, sy, str(m.note), { anchor })] : []),
    );
  }
  if (o.foot) g.append(LOOK.soft(46, h - 10, str(o.foot)));
  g.setAttribute('aria-label', str(o.label, 'A chart'));
  return art.node;
}

function barChart(o: Rec): Element {
  const items = list(o.bars).slice(0, 7);
  const lines = list(o.lines);
  const [min, max] = [num(o.min), num(o.max, Math.max(1, ...items.map((b) => num(b.value))))];
  const [x0, x1] = [PAD, W - PAD];
  const at = (v: number) => x0 + ((v - min) / (max - min)) * (x1 - x0);
  const rowH = 46;
  const top = 10 + (lines.length ? 22 * Math.max(1, ...lines.map((l) => num(l.level) + 1)) : 0);
  const base = top + items.length * rowH + 4;
  const h = base + 30 + (o.unit ? 18 : 0) + (o.foot ? 18 : 0);
  const art = paper(h);
  const g = art.svg;
  const marks = (Array.isArray(o.marks) ? o.marks : [min, max]) as Mark[];
  for (const m of marks) {
    const [v, t] = typeof m === 'number' ? [m, m.toLocaleString('en-US')] : m;
    const x = at(v);
    g.append(svg('line', { x1: x, y1: top, x2: x, y2: base, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.16 }),
      svg('line', { x1: x, y1: base, x2: x, y2: base + 5, stroke: INK.ink, 'stroke-width': 1.2 }),
      LOOK.soft(x, base + 18, t, { anchor: x < x0 + 10 ? 'start' : x > x1 - 10 ? 'end' : 'middle' }));
  }
  g.append(svg('line', { x1: x0, y1: base, x2: x1, y2: base, stroke: INK.ink, 'stroke-width': 1.3 }));
  if (o.unit) g.append(LOOK.soft(x1, base + 36, str(o.unit), { anchor: 'end' }));
  items.forEach((b, i) => {
    const y = top + i * rowH;
    const c = color(b.color, COL.food);
    const [a, z] = [at(b.from === undefined ? min : num(b.from)), at(num(b.value))];
    const tag = str(b.tag);
    // The name over its bar, or beside it where the bar starts late.
    const nameX = a > x0 + 90 ? a : x0;
    g.append(LOOK.ink(nameX, y + 15, str(b.name)));
    g.append(svg('rect', { x: a, y: y + 21, width: Math.max(4, z - a), height: 17, rx: 3, fill: c }));
    g.append(stipple([a, y + 21, Math.max(4, z - a), 17], (_, py) => 0.08 + (py - y - 21) / 30, '#2c1922', { size: 0.9, gap: 2.4, seed: 7 + i, opacity: 0.35 }));
    if (tag) {
      const inside = z > x1 - 90;
      g.append(inside ? LOOK.soft(a - 6 > x0 ? a - 6 : z - 6, y + 34, tag, { anchor: 'end', color: a - 6 > x0 ? INK.soft : INK.cream }) : LOOK.soft(z + 6, y + 34, tag));
    }
  });
  for (const l of lines) {
    const x = at(num(l.at));
    const ly = 10 + num(l.level) * 22 + 12;
    const c = color(l.color, INK.ink);
    const anchor = str(l.anchor, x < x0 + 60 ? 'start' : x > x1 - 60 ? 'end' : 'middle') as Anchor;
    g.append(svg('line', { x1: x, y1: ly + 5, x2: x, y2: base, stroke: c, 'stroke-width': 1.6, 'stroke-dasharray': '4 3', 'stroke-linecap': 'round' }),
      LOOK.ink(x + (anchor === 'start' ? -2 : anchor === 'end' ? 2 : 0), ly, str(l.label), { anchor, color: LOOK.deep(c) }));
  }
  if (o.foot) g.append(LOOK.soft(x0, h - 10, str(o.foot)));
  g.setAttribute('aria-label', str(o.label, 'A bar chart'));
  return art.node;
}

const chart: PlateDrawing = (o) => (o.bars ? barChart(o) : lineChart(o));

// ---------------------------------------------------------------- steps

const steps: PlateDrawing = (o) => {
  const items = list(o.steps).slice(0, 6);
  const cx = PAD + 18;
  const tx = cx + 30;
  const notes = items.map((s) => wrap(str(s.note), Math.floor((W - tx - PAD) / 6.4)));
  const rowH = notes.map((n) => Math.max(50, 32 + n.length * 15));
  const ys = rowH.map((_, i) => 12 + rowH.slice(0, i).reduce((a, b) => a + b, 0));
  const h = 16 + rowH.reduce((a, b) => a + b, 0);
  const art = paper(h);
  const g = art.svg;
  const at = (i: number) => ys[i] + 20;
  // The steps hang on one thread of hypha, a cord where it carries on.
  if (items.length > 1) g.append(thread(`M${cx},${at(0)} C${cx - 5},${(at(0) + at(items.length - 1)) / 2} ${cx + 5},${(at(0) + at(items.length - 1)) / 2} ${cx},${at(items.length - 1)}`, 3));
  items.forEach((s, i) => {
    const cy = at(i);
    const c = color(s.color, INK.ink);
    g.append(svg('circle', { cx, cy, r: 15, fill: c }),
      stipple([cx - 15, cy - 15, 30, 30], (px, py) => ((px - cx) ** 2 + (py - cy) ** 2 < 180 ? 0.1 + 0.6 * Math.max(0, (px - cx) / 15) : 0), '#2c1922', { size: 0.9, gap: 2, seed: 3 + i, opacity: 0.45 }),
      LOOK.ink(cx, cy + 5, String(i + 1), { as: 'title', anchor: 'middle', color: INK.cream }),
      LOOK.ink(tx, cy + (notes[i].length ? -1 : 5), str(s.name)));
    notes[i].forEach((l, j) => g.append(LOOK.soft(tx, cy + 15 + j * 15, l)));
  });
  g.setAttribute('aria-label', str(o.label, items.map((s) => str(s.name)).join(', then ')));
  return art.node;
};

// ---------------------------------------------------------------- tiles

const CELL = '#fdf4e2';

/** The small drawings a tile can show, about 80 units across, round (0, 0). */
const ICONS: Record<string, (seed: number) => SVGElement[]> = {
  // Wood under white rot: pale and stringy, pulled into strands.
  'white-rot': (seed) => [
    svg('path', { d: 'M-38,-22 H38 V22 H-38 Z', fill: '#efe2c8', stroke: COL.wood, 'stroke-width': 1.4 }),
    ...[-14, -6, 2, 10, 18].map((y, i) => svg('path', { d: `M-38,${y - 8} C-20,${y - 12 + (i % 2) * 6} 10,${y - 4} 38,${y - 9 + (i % 3) * 3}`, stroke: '#d6c29e', 'stroke-width': 1.6, fill: 'none' })),
    svg('path', { d: 'M38,-12 q5,4 7,10 M38,2 q4,3 5,8 M38,14 q3,3 3,7', stroke: '#e6d5b4', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }),
    stipple([-38, -22, 76, 44], () => 0.12, COL.wood, { size: 0.9, gap: 3, seed, opacity: 0.4 }),
  ],
  // Wood under brown rot: dark, shrunk and cracked into cubes.
  'brown-rot': (seed) => [
    ...[-38, -13, 12].flatMap((x, i) => [-22, -1].map((y, j) => svg('path', { d: `M${x + 1},${y + 1 + ((i + j) % 2)} h${23 - ((i * 3 + j) % 3)} v${19 - ((i + j) % 2) * 2} h${-(23 - ((i * 3 + j) % 3))} Z`, fill: ['#7a4a2a', '#6a3e22', '#83512e'][(i + j) % 3] }))),
    stipple([-38, -22, 76, 44], () => 0.35, '#2c1610', { size: 1, gap: 2.4, seed, opacity: 0.55 }),
    svg('path', { d: 'M-30,24 h4 M2,24 h3 M24,24 h5', stroke: '#83512e', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }),
  ],
  // A rod bacterium, its wall a mesh of cross-linked chains.
  bacterium: () => [
    svg('rect', { x: -38, y: -17, width: 76, height: 34, rx: 17, fill: '#e3e6cf', stroke: '#6f7a52', 'stroke-width': 4 }),
    svg('rect', { x: -38, y: -17, width: 76, height: 34, rx: 17, fill: 'none', stroke: '#e3e6cf', 'stroke-width': 1.4, 'stroke-dasharray': '2 3' }),
    svg('path', { d: 'M-16,-4 q8,-6 16,0 t16,0 M-12,6 q6,-4 12,0 t12,0', stroke: '#8d9670', 'stroke-width': 1.4, fill: 'none' }),
  ],
  // One of our cells: a membrane and no wall.
  cell: () => [
    svg('ellipse', { rx: 36, ry: 26, fill: '#f6dcd2', stroke: '#c79a8c', 'stroke-width': 1.2 }),
    svg('circle', { cx: 6, cy: -2, r: 10, fill: '#d7a8a0' }),
  ],
  // A hypha: a tube with a firm chitin wall, its tip rounded.
  hypha: () => [
    svg('path', { d: 'M-42,-11 H24 A11,11 0 0 1 24,11 H-42', fill: CELL, stroke: COL.hypha, 'stroke-width': 4.5, 'stroke-linejoin': 'round' }),
    svg('path', { d: 'M-14,-9 V9', stroke: COL.hypha, 'stroke-width': 2 }),
    svg('circle', { cx: 26, cy: 0, r: 3.4, fill: '#d6b98a' }),
  ],
  // A gray crust on bark, in rings.
  crust: (seed) => [
    ...bark(seed),
    svg('ellipse', { cx: -4, cy: 2, rx: 26, ry: 20, fill: '#b9bcb2' }),
    svg('ellipse', { cx: -4, cy: 2, rx: 17, ry: 12, fill: 'none', stroke: '#8f948a', 'stroke-width': 1.4 }),
    svg('ellipse', { cx: -4, cy: 2, rx: 26, ry: 20, fill: 'none', stroke: '#6f736a', 'stroke-width': 1.2 }),
    ...[-12, -2, 8].map((x, i) => svg('circle', { cx: x, cy: -2 + (i % 2) * 7, r: 2.2, fill: '#55594f' })),
  ],
  // Leafy lichen: lobed gray-green flakes.
  leafy: (seed) => [...bark(seed), ...lobes('#9fb39a', '#7d9479')],
  // A beard lichen hanging in gray-green threads.
  beard: (seed) => [
    ...bark(seed),
    ...Array.from({ length: 9 }, (_, i) => svg('path', { d: `M${-14 + i * 3.5},-28 C${-18 + i * 4},${-6 + (i % 3) * 4} ${-6 + i * 2},${8 + (i % 2) * 6} ${-12 + i * 3.2},${30 - (i % 3) * 5}`, stroke: i % 2 ? '#a7b69a' : '#8c9e82', 'stroke-width': 1.5, fill: 'none', 'stroke-linecap': 'round' })),
  ],
  // The orange wall lichen: bright orange lobes.
  orange: (seed) => [...bark(seed), ...lobes('#e39a2a', '#c77a18')],
};

/** A strip of bark behind a lichen. */
function bark(seed: number): SVGElement[] {
  return [
    svg('path', { d: 'M-40,-32 H40 V32 H-40 Z', fill: '#8a7560' }),
    ...[-28, -14, 2, 18, 30].map((x, i) => svg('path', { d: `M${x},-32 C${x + 3},-10 ${x - 3},10 ${x + (i % 2 ? 2 : -2)},32`, stroke: '#6c5a48', 'stroke-width': 1.6, fill: 'none' })),
    stipple([-40, -32, 80, 64], () => 0.2, '#3d2f24', { size: 0.9, gap: 3, seed, opacity: 0.5 }),
  ];
}

/** Lobes of a leafy lichen, round (0, 0). */
function lobes(fill: string, edge: string): SVGElement[] {
  return [[-14, -10, 0], [10, -12, 50], [16, 8, 120], [-6, 12, 200], [-20, 4, 260]].map(([x, y, a]) =>
    svg('path', { d: 'M0,0 C-6,-6 -4,-18 6,-20 C12,-24 20,-16 16,-8 C22,-6 20,4 12,4 C6,8 2,4 0,0 Z', fill, stroke: edge, 'stroke-width': 1.2, transform: `translate(${x} ${y}) rotate(${a})` }));
}

const tiles: PlateDrawing = (o) => {
  const items = list(o.tiles).slice(0, 4);
  const cols = Math.max(1, Math.min(3, num(o.cols, items.length === 3 ? 3 : 2)));
  const cw = (W - 2 * PAD) / cols;
  const chars = cols === 3 ? 18 : 24;
  const lines = items.map((t) => strs(t.lines).flatMap((s) => wrap(s, chars)));
  const names = items.map((t) => wrap(str(t.name), cols === 3 ? 14 : 22));
  const rows = Math.ceil(items.length / cols);
  const tall = (k: number) => names[k].length * 16 + lines[k].length * 15;
  const big = cols < 3;
  const [iconY, nameY] = big ? [58, 128] : [44, 102];
  const rowH = (r: number) => nameY + 2 + Math.max(0, ...items.slice(r * cols, r * cols + cols).map((_, i) => tall(r * cols + i)));
  const h = 8 + Array.from({ length: rows }, (_, r) => rowH(r)).reduce((a, b) => a + b, 0);
  const art = paper(h);
  const g = art.svg;
  let y = 8;
  for (let r = 0; r < rows; r++) {
    const row = items.slice(r * cols, r * cols + cols);
    const left = PAD + ((cols - row.length) * cw) / 2;
    row.forEach((t, i) => {
      const k = r * cols + i;
      const cx = left + cw * (i + 0.5);
      const icon = ICONS[str(t.icon)];
      if (icon) {
        const part = svg('g', { transform: `translate(${cx} ${y + iconY}) scale(${big ? 1.4 : 0.95})` });
        part.append(...icon(5 + k));
        g.append(part);
      }
      names[k].forEach((l, j) => g.append(LOOK.ink(cx, y + nameY + j * 16, l, { anchor: 'middle' })));
      lines[k].forEach((l, j) => g.append(LOOK.soft(cx, y + nameY + names[k].length * 16 + j * 15, l, { anchor: 'middle' })));
    });
    y += rowH(r);
  }
  g.setAttribute('aria-label', str(o.label, items.map((t) => str(t.name)).join(', ')));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, chart, steps, tiles };
