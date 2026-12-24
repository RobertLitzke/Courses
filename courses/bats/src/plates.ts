// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// guide for each lesson, drawn in code in the course's look (figures/look.ts),
// so a plate costs no image file. Four kinds:
//
// `sonogram`: bat calls on a true sonogram, time across and frequency up,
// each a stroke of ink with a halo of itself (`chirp`), on the light ground.
// Either `panels` side by side on one time scale (`ms` is each panel's
// width in milliseconds), each with its name, note and `calls` ({ from, to,
// ms, shape, at, color }, kHz and ms; `shape` "fm" falls steeply then
// flattens, "shallow" barely falls, "cf" holds `from` and sweeps at the end),
// or a `train` of phases along one time axis `span` ms long ({ name, note,
// every, ms, n, from, to, width }, `every` a number or a list of intervals
// in ms), with `unit` saying what the phases' notes count.
// `top` and `bottom` bound the frequency axis, `tick` spaces its numbers,
// `lines` draws dashed levels ({ kHz, label }) and `band` shades a band
// ({ from, to, label, at }, `at` the kHz its words stand at).
//
// `still`: one of the course's own stills, by figure id. Its ids are renamed
// for each drawing, since a plate is drawn twice.
//
// `chart`: a timeline or scale chart (didactics/charts) from the lesson's
// own data: `chart` names which, the rest are that chart's options.
//
// `rules`: what to do, as rows of a mark (yes, no, ask, care) and a short
// name and note.
//
// Colors keep the lessons' meanings (figures/kit.ts): violet the bat's own
// call, teal the echo, coral a miss.

import { svg } from 'didactics/dom';
import { charts } from 'didactics/charts';
import { testContext } from 'didactics/figure';
import { emptyProgress } from 'didactics/progress';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { COL } from './figures/kit';
import { DEEP, LOOK, chirp } from './figures/look';
import { darkEchoStill } from './figures/dark';
import { handWingStill } from './figures/hand';
import { delayMapStill } from './figures/buzz';
import { torporStill } from './figures/winter';
import { hoursStill } from './figures/diets';
import { rabiesStill } from './figures/lives';
import { blocksStill } from './figures/heterodyne';
import { anatomyStill, methodsStill } from './figures/sonograms';
import { exclusionStill } from './figures/people';

type Obj = Record<string, unknown>;
type P = readonly [number, number];

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)) : []);

/** A palette key or any CSS color. */
const color = (v: unknown, d: string): string => {
  const s = str(v);
  return s in COL ? COL[s as keyof typeof COL] : s || d;
};
/** The same, dark enough for words on the light ground. */
const wordColor = (v: unknown, d: string): string => {
  const s = str(v);
  return s in DEEP ? DEEP[s as keyof typeof DEEP] : s === 'noise' || s === 'bad' ? '#a03a32' : LOOK.deep(color(v, d));
};

// ---- Sonograms ----------------------------------------------------------------

const W = 360;

/** Frequency at a share `u` (0 to 1) of a call's length. */
function pitch(shape: string, from: number, to: number, u: number): number {
  if (shape === 'cf') return u < 0.86 ? from : from + (to - from) * ((u - 0.86) / 0.14);
  if (shape === 'shallow') return from + (to - from) * u;
  return to + (from - to) * (1 - u) ** 3;
}

function callPath(c: Obj, X: (ms: number) => number, Y: (khz: number) => number, start: number): SVGElement {
  const [from, to, ms] = [num(c.from), num(c.to, num(c.from)), num(c.ms, 1)];
  const shape = str(c.shape, 'fm');
  // A call too short to draw across still shows its sweep, as a stroke nearly straight down.
  const wide = Math.max(1.2, X(start + ms) - X(start));
  const steps = Math.max(2, Math.min(40, Math.round(wide)));
  const pts: P[] = Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps;
    return [X(start) + u * wide, Y(pitch(shape, from, to, u))] as const;
  });
  return chirp(pts, color(c.color, COL.call), num(c.width, 3));
}

const sonogram: PlateDrawing = (o) => {
  const top = num(o.top, 100);
  const bottom = num(o.bottom, 0);
  const step = num(o.tick, 20);
  const panels = objs(o.panels);
  const train = objs(o.train);
  const x0 = 46;
  const x1 = W - 12;
  const y0 = 26;
  const plotH = num(o.height, 150);
  const foot = y0 + plotH;
  const pw0 = panels.length ? (W - 58 - 10 * (panels.length + 1)) / panels.length : 0;
  const twoLine = panels.some((p) => str(p.name).length * 7 > pw0 + 10 && str(p.name).includes(' '));
  const notes = (panels.some((p) => p.note) ? 2 : 1) + (twoLine ? 1 : 0);
  const h = foot + (train.length ? 70 : 30 + notes * 16) + 6;
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const Y = (k: number) => foot - ((k - bottom) / (top - bottom)) * plotH;
  const g = art.svg;
  // Frequency grid and numbers.
  for (let k = Math.ceil(bottom / step) * step; k <= top + 1e-9; k += step) {
    g.append(svg('path', { d: `M${x0},${Y(k).toFixed(1)} H${x1}`, stroke: COL.bat, 'stroke-width': 0.8, opacity: k === bottom ? 0.6 : 0.17 }));
    g.append(LOOK.soft(x0 - 6, Y(k) + 4, String(Math.round(k * 10) / 10), { anchor: 'end' }));
  }
  g.append(LOOK.soft(x0 - 6, y0 - 12, 'kHz', { anchor: 'end' }));
  const band = o.band && typeof o.band === 'object' ? (o.band as Obj) : null;
  if (band) {
    const [a, b] = [Y(num(band.to)), Y(num(band.from))];
    g.append(svg('rect', { x: x0, y: a, width: x1 - x0, height: Math.max(2, b - a), fill: color(band.color, COL.echo), opacity: 0.16 }));
    if (band.label) g.append(LOOK.soft(x1, band.at === undefined ? a - 5 : Y(num(band.at)), str(band.label), { anchor: 'end', color: wordColor(band.color, COL.echo) }));
  }
  for (const l of objs(o.lines)) {
    const y = Y(num(l.kHz));
    g.append(svg('path', { d: `M${x0},${y.toFixed(1)} H${x1}`, stroke: LOOK.color.soft, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }));
    g.append(LOOK.soft(x1, y - 5, str(l.label), { anchor: 'end' }));
  }

  if (panels.length) {
    const span = num(o.ms, 20);
    const gap = 10;
    const pw = (x1 - x0 - gap * (panels.length + 1)) / panels.length;
    panels.forEach((p, i) => {
      const px = x0 + gap + i * (pw + gap);
      const X = (ms: number) => px + (ms / span) * pw;
      for (const c of objs(p.calls)) g.append(callPath(c, X, Y, num(c.at)));
      const cx = px + pw / 2;
      // When a name is too long for its panel, every name goes on two lines.
      const name = str(p.name);
      const lines = twoLine && name.includes(' ') ? [name.slice(0, name.indexOf(' ')), name.slice(name.indexOf(' ') + 1)] : [name];
      lines.forEach((t, k) => g.append(LOOK.ink(cx, foot + 20 + k * 15, t, { anchor: 'middle' })));
      if (p.note) g.append(LOOK.soft(cx, foot + 36 + (twoLine ? 15 : 0), str(p.note), { anchor: 'middle' }));
      if (i) g.append(svg('path', { d: `M${px - gap / 2},${y0} V${foot}`, stroke: COL.bat, 'stroke-width': 0.8, opacity: 0.17 }));
    });
    // The time scale every panel shares.
    const bar = (10 / span) * pw;
    const by = foot + 30 + notes * 16;
    if (o.scale !== false) g.append(svg('path', { d: `M${x1 - bar},${by} h${bar}`, stroke: LOOK.color.ink, 'stroke-width': 2 }), LOOK.soft(x1 - bar - 6, by + 4, '10 ms', { anchor: 'end' }));
  } else {
    const span = num(o.span, 1000);
    const X = (ms: number) => x0 + (ms / span) * (x1 - x0);
    let t = 0;
    train.forEach((ph, i) => {
      const start = t;
      const every = Array.isArray(ph.every) ? ph.every.map((v) => num(v)) : [];
      const n = every.length || Math.max(1, num(ph.n, 1));
      for (let k = 0; k < n; k++) {
        g.append(callPath(ph, X, Y, t));
        t += every.length ? every[k] : num(ph.every, 100);
      }
      const end = i === train.length - 1 ? t - (every.length ? every[n - 1] : num(ph.every, 100)) + num(ph.ms, 1) : t;
      const [a, b] = [X(start), X(end) - 4];
      g.append(svg('path', { d: `M${a.toFixed(1)},${foot + 8} v6 H${Math.max(a + 6, b).toFixed(1)} v-6`, fill: 'none', stroke: LOOK.color.ink, 'stroke-width': 1.2 }));
      const mid = (a + Math.max(a + 6, b)) / 2;
      const anchor = i === train.length - 1 ? 'end' : i === 0 ? 'start' : 'middle';
      const lx = anchor === 'end' ? x1 : anchor === 'start' ? a : mid;
      g.append(LOOK.ink(lx, foot + 32, str(ph.name), { anchor }));
      if (ph.note) g.append(LOOK.soft(lx, foot + 48, str(ph.note), { anchor }));
    });
    const bar = (100 / span) * (x1 - x0);
    g.append(svg('path', { d: `M${x0},${foot + 62} h${bar}`, stroke: LOOK.color.ink, 'stroke-width': 2 }), LOOK.soft(x0 + bar + 6, foot + 66, '0.1 s'));
    if (o.unit) g.append(LOOK.soft(x1, foot + 66, str(o.unit), { anchor: 'end' }));
  }
  art.svg.setAttribute('aria-label', str(o.label, 'Bat calls on a sonogram'));
  return art.node;
};

// ---- Stills -------------------------------------------------------------------

/** The course's stills a plate may show, by figure id. */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  'dark-echo': darkEchoStill,
  'hand-wing': handWingStill,
  'buzz-delay-map': delayMapStill,
  'torpor-still': torporStill,
  'vampire-hours': hoursStill,
  'rabies-numbers': rabiesStill,
  'het-blocks': blocksStill,
  'sono-methods': methodsStill,
  'sono-anatomy': anatomyStill,
  exclusion: exclusionStill,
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
  return art;
};

// ---- Charts -------------------------------------------------------------------

const CHARTS = charts({ palette: COL });

const chart: PlateDrawing = (o) => {
  const kind = str(o.chart) as keyof typeof CHARTS;
  const draw = CHARTS[kind];
  if (!draw || (kind !== 'timeline' && kind !== 'scale')) throw new Error(`No chart ${str(o.chart)}`);
  const problems = draw.options?.(o) ?? [];
  if (problems.length) throw new Error(problems.join('; '));
  return draw(testContext(emptyProgress('metric')), undefined, o).node;
};

// ---- Rules --------------------------------------------------------------------

type Mark = 'yes' | 'no' | 'ask' | 'care';

/** A round mark: a tick, a cross, a question or a warning. */
function mark(m: Mark, cx: number, cy: number): SVGElement {
  const fill = m === 'yes' ? COL.good : m === 'no' ? COL.bad : '#9a7420';
  const g = svg('g', {}, svg('circle', { cx, cy, r: 12, fill }));
  const pen = { fill: 'none', stroke: '#fbf8ff', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (m === 'yes') g.append(svg('path', { d: `M${cx - 5.5},${cy + 0.5} l4,4 l7,-8.5`, ...pen }));
  else if (m === 'no') g.append(svg('path', { d: `M${cx - 5},${cy - 5} l10,10 M${cx + 5},${cy - 5} l-10,10`, ...pen }));
  else {
    const word = svg('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', fill: '#fbf8ff' });
    word.style.cssText = 'font:800 15px var(--head)';
    word.textContent = m === 'ask' ? '?' : '!';
    g.append(word);
  }
  return g;
}

const MARKS: Record<Mark, string> = { yes: 'do', no: 'do not', ask: 'call for advice', care: 'take care' };

const rules: PlateDrawing = (o) => {
  const rows = (Array.isArray(o.rows) ? o.rows : []).map((r) => (Array.isArray(r) ? r.map(String) : [])) as string[][];
  const words = { ...MARKS, ...(o.key && typeof o.key === 'object' ? (o.key as Record<string, string>) : {}) };
  const RW = 340;
  const RH = 46;
  const h = 14 + rows.length * RH + 34;
  const art = sheet(RW, h, ...LOOK.paper, LOOK.grain);
  rows.forEach(([m, name, note], i) => {
    const y = 14 + i * RH;
    if (i > 0) art.svg.append(svg('line', { x1: 12, y1: y, x2: RW - 12, y2: y, stroke: COL.grid, 'stroke-width': 1 }));
    art.svg.append(mark(m as Mark, 28, y + RH / 2), LOOK.ink(50, y + 20, name), LOOK.soft(50, y + 36, note ?? ''));
  });
  const used = [...new Set(rows.map((r) => r[0] as Mark))].filter((m) => m in MARKS);
  let x = 12;
  const ky = h - 14;
  for (const m of used) {
    const g = mark(m, x + 7, ky - 4);
    g.setAttribute('transform', `translate(${(x + 7) * 0.45} ${(ky - 4) * 0.45}) scale(0.55)`);
    art.svg.append(g, LOOK.soft(x + 18, ky, words[m]));
    x += 28 + words[m].length * 6.3;
  }
  art.svg.setAttribute('aria-label', rows.map(([m, n, t]) => `${n}: ${words[m as Mark] ?? m}, ${t}`).join('; '));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { sonogram, still, chart, rules };
