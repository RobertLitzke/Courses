// The field guide's plates (Didactics field-guide.ts): a page of an
// engineer's notebook for each lesson, drawn in code with the course's own
// diagram library, so a plate costs no image file. Four kinds:
//
// `system`: an architecture drawing from models/sysdiagram, machines and the
// roads between them on paper, as the lesson's live figures draw them but
// still. `parts` and `links` are a SystemSpec's; `down` parts and links are
// crossed; `groups` are dashed boxes (a region, a cell); `subs` put a line
// under a part's name; `notes` are free words.
//
// `sequence`: a message timeline (sysdiagram sequenceView) drawn to its end:
// lanes, messages and marks as the lesson's protocol figures give them.
//
// `chart`: a true chart on the course's plot ground (figures/look.ts), its
// curves given as points or by a named formula the lesson uses (`queue`,
// 1 / (1 - utilization); `fanout`, 1 - (1 - p)^n).
//
// `cells`: rows of labelled cells, for what is a record, a log, a key or a
// table: a row's cells take a width, a palette color and words.
//
// Colors are COL's palette keys (figures/kit.ts) and keep their meaning:
// blue a request, green an answer, red a failure, amber load and waiting,
// purple data at rest, teal a cache, plum a leader, rust a write.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { System, type LinkSpec, type PartSpec } from 'sysdiagram/model';
import { systemView, type Group, type Side } from 'sysdiagram/view';
import { sequenceView, type Lane, type Mark, type Message } from 'sysdiagram/sequence';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { DIAGRAM, SEQUENCE } from './figures/diagram';
import { COL, tint } from './figures/kit';
import { LOOK, TONE, code, plot } from './figures/look';
import { hitRate, TITLES } from './figures/edge';

const W = 420;
const GROUND = LOOK.paper;

type Obj = Record<string, unknown>;
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object') : []);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);

/** A palette key's color, or the color itself. */
const color = (v: unknown, d: string = TONE.ink): string => {
  const s = str(v);
  return s in COL ? COL[s as keyof typeof COL] : s || d;
};
/** The same, dark enough for words on paper. */
const wordColor = (v: unknown): string => (str(v) ? LOOK.deep(color(v)) : TONE.ink);

interface Note { x: number; y: number; text: string; color?: string; anchor?: 'start' | 'middle' | 'end'; quiet?: boolean; mono?: boolean; bold?: boolean }
/** Free words on the plate: a name in ink, a quiet note, or code. */
function notes(v: unknown): SVGElement[] {
  return list(v).map((n) => {
    const o = n as unknown as Note;
    const at = { anchor: o.anchor ?? 'start' } as const;
    if (o.mono) return code(o.x, o.y, o.text, { ...at, color: wordColor(o.color), bold: o.bold });
    const say = o.quiet ? LOOK.soft : LOOK.ink;
    return say(o.x, o.y, o.text, { ...at, ...(o.color ? { color: wordColor(o.color) } : {}) });
  });
}

const ground = (h: number, label: string) => {
  const art = sheet(W, h, ...GROUND, LOOK.grain);
  art.svg.setAttribute('aria-label', label);
  return art;
};

// ---- system

const system: PlateDrawing = (o) => {
  const h = num(o.h, 200);
  const parts = list(o.parts) as unknown as PartSpec[];
  const links = list(o.links) as unknown as LinkSpec[];
  const sys = new System({ parts: parts.map((p) => ({ ...p })), links: links.map((l) => ({ ...l })), seed: 7 });
  const art = ground(h, str(o.label, 'A system diagram'));
  const subs = (o.subs ?? {}) as Record<string, unknown>;
  const names = (o.names ?? {}) as Record<string, Side>;
  const groups = list(o.groups).map((g) => ({ ...(g as unknown as Group), color: g.color ? color(g.color) : undefined }));
  const view = systemView(sys, art.svg, {
    colors: DIAGRAM,
    load: false,
    groups,
    names: (p) => names[p.id] ?? ((str(o.side) || 'below') as Side),
    sub: (p) => {
      const s = subs[p.id];
      if (typeof s === 'string') return s;
      if (s && typeof s === 'object') return { text: str((s as Obj).text), color: wordColor((s as Obj).color) };
      return undefined;
    },
  });
  view.draw();
  art.svg.append(...notes(o.notes));
  return art.node;
};

// ---- sequence

const sequence: PlateDrawing = (o) => {
  const h = num(o.h, 260);
  const art = ground(h, str(o.label, 'A message timeline'));
  const lanes = list(o.lanes) as unknown as Lane[];
  const messages = list(o.messages).map((m) => ({ ...(m as unknown as Message), color: m.color ? color(m.color) : undefined }));
  const marks = list(o.marks).map((m) => ({ ...(m as unknown as Mark), color: m.color ? color(m.color) : undefined }));
  const tMax = num(o.tMax, Math.max(1, ...messages.map((m) => m.arrive), ...marks.map((m) => m.at)));
  const v = sequenceView(art.svg, { x: num(o.x, 14), y: 6, w: num(o.w, W - 28), h: h - 12, lanes, tMax, colors: SEQUENCE });
  v.draw(messages, marks, tMax * 1.001);
  // The dashed line for "now" is the playing figure's; a still has no now.
  v.node.querySelector('line[stroke-dasharray="3 4"]')?.remove();
  art.svg.append(...notes(o.notes));
  return art.node;
};

// ---- chart

type Axis = { min: number; max: number; log?: boolean; ticks?: [number, string][]; name?: string };
const scale = (a: Axis) => (v: number) => (a.log ? (Math.log10(v) - Math.log10(a.min)) / (Math.log10(a.max) - Math.log10(a.min)) : (v - a.min) / (a.max - a.min));

/** The formulas a lesson's chart is drawn from. */
const FORMULAS: Record<string, (x: number, p: Obj) => number> = {
  /** Time at a server, in service times, at utilization x (M/M/1). */
  queue: (x) => 1 / (1 - x),
  /** The chance a request that fans out to x servers meets at least one slow reply, each slow with chance p. */
  fanout: (x, p) => 1 - (1 - num(p.p, 0.01)) ** x,
  /** The share of views an edge cache serves holding the most popular share x of the catalog (Zipf, as figures/edge.ts). */
  zipf: (x, p) => hitRate(TITLES, num(p.s, 1), Math.round(x * TITLES)),
};

const chart: PlateDrawing = (o) => {
  const h = num(o.h, 250);
  const art = ground(h, str(o.label, 'A chart'));
  const xa = (o.x ?? { min: 0, max: 1 }) as Axis;
  const ya = (o.y ?? { min: 0, max: 1 }) as Axis;
  const left = num(o.left, 52);
  const box = { x: left, y: 26, w: W - left - 22, h: h - 74 };
  const p = plot({ ...box, xs: xa.ticks ?? [], ys: ya.ticks ?? [], fx: scale(xa), fy: scale(ya) });
  art.svg.append(...p.ground);
  if (xa.name) art.svg.append(LOOK.soft(box.x + box.w / 2, h - 10, xa.name, { anchor: 'middle' }));
  if (ya.name) art.svg.append(LOOK.soft(box.x - 2, 12, ya.name, { anchor: 'start' }));
  const clampY = (v: number) => Math.max(ya.min, Math.min(ya.max, v));
  for (const l of list(o.levels)) {
    const c = color(l.color, TONE.soft);
    if (typeof l.x === 'number') art.svg.append(svg('line', { x1: p.X(l.x), y1: box.y, x2: p.X(l.x), y2: box.y + box.h, stroke: c, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }));
    if (typeof l.y === 'number') art.svg.append(svg('line', { x1: box.x, y1: p.Y(l.y), x2: box.x + box.w, y2: p.Y(l.y), stroke: c, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }));
  }
  for (const s of list(o.series)) {
    let pts: [number, number][] = [];
    const f = FORMULAS[str(s.fn)];
    if (f) {
      const [a, b] = [num(s.from, xa.min), num(s.to, xa.max)];
      const n = 120;
      pts = Array.from({ length: n + 1 }, (_, i) => {
        const x = xa.log ? 10 ** (Math.log10(a) + ((Math.log10(b) - Math.log10(a)) * i) / n) : a + ((b - a) * i) / n;
        return [x, f(x, s)] as [number, number];
      }).filter(([, y]) => y <= ya.max * 1.0001);
    } else if (Array.isArray(s.pts)) pts = (s.pts as unknown[][]).map((q) => [Number(q[0]), clampY(Number(q[1]))]);
    if (s.bars === true) {
      const bw = num(s.width, 18);
      for (const [x, y] of pts) art.svg.append(svg('rect', { x: p.X(x) - bw / 2, y: p.Y(y), width: bw, height: box.y + box.h - p.Y(y), fill: tint(color(s.color), 0.55), stroke: color(s.color), 'stroke-width': 1.3 }));
    } else art.svg.append(p.curve(pts, color(s.color), num(s.wide, 2.6), str(s.dash)));
  }
  for (const d of list(o.dots)) {
    const [x, y] = [p.X(num(d.x, 0)), p.Y(num(d.y, 0))];
    art.svg.append(svg('circle', { cx: x, cy: y, r: 4.2, fill: color(d.color), stroke: '#ffffff', 'stroke-width': 1.3 }));
    if (d.text) art.svg.append(LOOK.ink(x + num(d.dx, 8), y + num(d.dy, -7), str(d.text), { anchor: (str(d.anchor) || 'start') as 'start', color: wordColor(d.color) }));
  }
  art.svg.append(...notes(o.notes));
  return art.node;
};

// ---- cells

/**
 * Rows of cells. A row: `y` (its top), `x` (its left, default 20), `name`
 * (words above it), `h` (default 30), `cells`. A cell: `w`, `text`, `color`
 * (a palette key), `fill` ('solid', 'pale' default, or 'none'), `mono`, `dash`,
 * `cross` (struck out). `rings` are circles over the cells (a search radius),
 * `arrows` lines with a head, `notes` free words.
 */
const cells: PlateDrawing = (o) => {
  const h = num(o.h, 200);
  const art = ground(h, str(o.label, 'A table'));
  for (const r of list(o.rows)) {
    const [x0, y0, rh] = [num(r.x, 20), num(r.y, 20), num(r.h, 30)];
    if (r.name) art.svg.append(LOOK.soft(x0, y0 - 7, str(r.name)));
    let x = x0;
    for (const c of list(r.cells)) {
      const w = num(c.w, 40);
      const col = color(c.color, TONE.soft);
      const fill = str(c.fill, 'pale');
      if (fill !== 'gap') {
        art.svg.append(svg('rect', {
          x, y: y0, width: w, height: rh,
          fill: fill === 'solid' ? col : fill === 'none' ? '#f7fafc' : tint(col, 0.2),
          'fill-opacity': fill === 'none' ? 0.8 : 1,
          stroke: col, 'stroke-width': 1.3, ...(c.dash ? { 'stroke-dasharray': '4 3' } : {}),
        }));
      }
      if (c.text) {
        const ty = y0 + rh / 2 + 4.5;
        const ink = fill === 'solid' ? '#ffffff' : wordColor(c.color);
        art.svg.append(c.mono ? code(x + w / 2, ty, str(c.text), { anchor: 'middle', color: ink, bold: c.bold === true }) : LOOK.ink(x + w / 2, ty, str(c.text), { anchor: 'middle', color: ink, as: c.bold === false ? 'note' : 'name' }));
      }
      if (c.cross) art.svg.append(svg('path', { d: `M${x + 4},${y0 + 4}L${x + w - 4},${y0 + rh - 4}M${x + w - 4},${y0 + 4}L${x + 4},${y0 + rh - 4}`, stroke: COL.error, 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      x += w + num(r.gap, 0);
    }
  }
  for (const r of list(o.rings)) {
    art.svg.append(svg('circle', { cx: num(r.x, 0), cy: num(r.y, 0), r: num(r.r, 10), fill: r.fill ? tint(color(r.color), 0.15) : 'none', stroke: color(r.color), 'stroke-width': num(r.wide, 2.6), ...(r.dash ? { 'stroke-dasharray': '5 4' } : {}) }));
    if (r.dot) art.svg.append(svg('circle', { cx: num(r.x, 0), cy: num(r.y, 0), r: 4.2, fill: color(r.color), stroke: '#ffffff', 'stroke-width': 1.3 }));
  }
  for (const a of list(o.arrows)) {
    const [x1, y1, x2, y2] = [num(a.x1, 0), num(a.y1, 0), num(a.x2, 0), num(a.y2, 0)];
    const c = color(a.color, TONE.soft);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const k = 7;
    art.svg.append(
      svg('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': num(a.wide, 1.6), ...(a.dash ? { 'stroke-dasharray': '4 3' } : {}) }),
      svg('path', { d: `M${x2},${y2}L${x2 - k * Math.cos(ang - 0.45)},${y2 - k * Math.sin(ang - 0.45)}L${x2 - k * Math.cos(ang + 0.45)},${y2 - k * Math.sin(ang + 0.45)}Z`, fill: c }));
  }
  art.svg.append(...notes(o.notes));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { system, sequence, chart, cells };
