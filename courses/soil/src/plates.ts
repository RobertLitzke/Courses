// The field guide's plates (Didactics field-guide.ts): a page of a gardener's
// soil notebook for each lesson, drawn in code in Dirt's look
// (app/figures/look.ts), so a plate costs no image file. Three kinds, each fed
// by the lesson's "plate" options:
//
// `still`: a drawing by name (`still`). Most are the lesson's own stills
// (the grain sizes, the teaspoon census, the slake test, the leaf chart ...),
// drawn by the very code the lesson uses. Three are drawn here from the
// course's models, so they never disagree with the lesson's figures:
//   triangle  the USDA texture triangle with its twelve classes (texture.ts)
//   cores     the pore space of a sandy, a loam and a clay bed once a soaking
//             has drained, split into the water a plant can use and the rest
//             (core/water.ts, as the pores figure starts)
//   pots      pots of the same height after watering, each with the
//             saturated layer its mix holds, and one with gravel under it
//             (core/pots.ts)
//
// `steps`: an order of work or a list to run through, top to bottom, a
// numbered disc and a name and note for each (`steps`: { name, note, color }).
//
// `bars`: a true bar chart on one axis (`log` for a ratio scale), a bar per
// thing (`bars`: { name, value, color, tag }), or a named source worked out
// from the course's models (`src`: "materials" for the carbon to nitrogen
// ratio of compost materials, "settling" for how far a 30 cm raised bed sinks
// in three years by fill). `band` washes a range of the axis with its words.
//
// Colors are COL keys (app/figures/kit.ts), meaning what they mean in the
// lessons: sand gold, silt olive, clay terracotta, water blue, organic matter
// near black, growing things green. Charts sit on the light ground.
// 360 units wide: at a phone's 340 px the notes still come out near 12 px.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { MATERIAL_IDS, MATERIALS } from './core/compost';
import { sunk, type Fill } from './core/beds';
import { MIXES, type MixId } from './core/pots';
import { mixOf, TEXTURES } from './core/soil';
import { available, availableMm, hydraulics } from './core/water';
import { COL } from './app/figures/kit';
import { LOOK, WATER } from './app/figures/look';
import { HUE, rotDiagram } from './app/figures/compost';
import { methodsDiagram } from './app/figures/hot-heap';
import { teaspoonDiagram } from './app/figures/life';
import { handfulDiagram, jarDiagram, sizesDiagram, surfaceDiagram } from './app/figures/made-of';
import { leafDiagram, phDiagram } from './app/figures/nutrients';
import { slakeDiagram } from './app/figures/structure';
import { FILL, NAME_AT, placer, REGIONS } from './app/figures/texture';
import { dryingDiagram } from './app/figures/water';

const W = 360;
const PAD = 16;

type Rec = Record<string, unknown>;
const list = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter((x): x is Rec => !!x && typeof x === 'object') : []);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const f1 = (n: number) => n.toFixed(1);
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** A COL key, or a color as it is. */
function color(v: unknown, d: string = COL.soil): string {
  const s = str(v);
  if (!s) return d;
  return (COL as Record<string, string>)[s] ?? s;
}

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

// The words: the course's inks, a size up from the figures' voices, since a plate is shown small.
const SIZE = { title: [16.5, 700, 'var(--head)'], name: [14, 700, 'var(--font)'], note: [13, 500, 'var(--font)'] } as const;
type Anchor = 'start' | 'middle' | 'end';
function say(x: number, y: number, t: string, as: keyof typeof SIZE, anchor: Anchor, c: string): SVGElement {
  const [size, weight, family] = SIZE[as];
  const e = svg('text', { x: f1(x), y: f1(y), 'text-anchor': anchor, fill: c });
  e.style.cssText = `font:${weight} calc(${size}px * var(--type, 1)) ${family}`;
  e.textContent = t;
  return e;
}
const ink = (x: number, y: number, t: string, as: keyof typeof SIZE = 'name', anchor: Anchor = 'start', c?: string) => say(x, y, t, as, anchor, c ?? LOOK.color.ink);
const soft = (x: number, y: number, t: string, anchor: Anchor = 'start', c?: string) => say(x, y, t, 'note', anchor, c ?? LOOK.color.soft);

const paper = (h: number, w = W) => sheet(w, h, ...LOOK.paper, LOOK.grain);

// ---------------------------------------------------------------- still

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

/** The texture triangle: sand's corner bottom left, silt's bottom right, clay's at the top. */
function triangle(): Element {
  const h = 350;
  const art = paper(h);
  const L = 270;
  const [x0, yb] = [44, 292];
  const at = placer(x0, yb, L);
  const g = art.svg;
  for (const c of TEXTURES) {
    g.append(svg('polygon', { points: REGIONS[c].map(([s, cl]) => at(s, cl).map(f1).join(',')).join(' '), fill: FILL[c], stroke: '#fff', 'stroke-width': 1, 'stroke-linejoin': 'round' }));
  }
  g.append(svg('path', { d: `M${at(100, 0).map(f1)}L${at(0, 0).map(f1)}L${at(0, 100).map(f1)}Z`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }));
  for (const c of TEXTURES) {
    const [s, cl, text] = NAME_AT[c];
    const [x, y] = at(s, cl);
    const lines = (text ?? c).split('\n').filter(Boolean);
    lines.forEach((ln, i) => g.append(LOOK.ink(x, y + i * 12.5 - (lines.length - 1) * 6.2 + 4, ln, { anchor: 'middle', as: c === 'loam' ? 'name' : 'note' })));
  }
  for (let v = 20; v < 100; v += 20) {
    const [sx, sy] = at(v, 0);
    const [lx, ly] = at(100 - v, v);
    const [rx, ry] = at(0, 100 - v);
    g.append(
      LOOK.soft(sx, sy + 15, String(v), { anchor: 'middle', color: LOOK.deep(COL.sand) }),
      LOOK.soft(lx - 6, ly + 4, String(v), { anchor: 'end', color: LOOK.deep(COL.clay) }),
      LOOK.soft(rx + 6, ry + 4, String(v), { color: LOOK.deep(COL.silt) }),
    );
  }
  // Sand's own corner is too small for its name: it is named under the corner.
  const [sx, sy] = at(94, 2);
  const top = at(0, 100);
  g.append(
    svg('path', { d: `M${f1(sx)},${f1(sy)}L${f1(sx - 1)},${yb + 19}`, stroke: COL.ink, 'stroke-width': 1 }),
    LOOK.ink(sx - 1, yb + 32, 'sand', { anchor: 'middle', as: 'note' }),
    ink(x0 + L / 2 + 20, yb + 44, '← more sand, %', 'name', 'middle', LOOK.deep(COL.sand)),
    ink(top[0] - 14, top[1] + 6, 'more clay, % ↑', 'name', 'end', LOOK.deep(COL.clay)),
    ink(W - 8, 120, 'more', 'name', 'end', LOOK.deep(COL.silt)),
    ink(W - 8, 136, 'silt, % ↘', 'name', 'end', LOOK.deep(COL.silt)),
  );
  g.setAttribute('aria-label', 'The soil texture triangle, with its twelve classes');
  return art.node;
}

/** What the top 30 cm of three beds hold once a soaking has drained, as the pores figure starts (1% organic matter). */
function cores(): Element {
  const SOILS = [
    { name: 'Sandy', mix: mixOf(85, 5), body: '#8a6a43' },
    { name: 'Loam', mix: mixOf(40, 20), body: '#6f5338' },
    { name: 'Clay', mix: mixOf(25, 50), body: '#8a4d33' },
  ];
  const h = 300;
  const art = paper(h);
  const g = art.svg;
  const [top, tall, wide, gap] = [32, 190, 62, 18];
  const base = top + tall;
  const left = (i: number) => PAD + i * (wide + gap);
  const fills = ['', WATER.held, WATER.loose, '#fafcf3'];
  const ends: number[] = [];
  g.append(soft(PAD, 20, 'share of the soil’s volume, top 30 cm'));
  SOILS.forEach((soil, i) => {
    const hy = hydraulics(soil.mix, 1);
    const shares = [1 - hy.saturated, hy.wilt, available(hy), hy.saturated - hy.field];
    let y = base;
    shares.forEach((share, k) => {
      const y1 = y;
      y -= tall * share;
      g.append(svg('rect', { x: left(i), y: f1(y), width: wide, height: f1(y1 - y), fill: k === 0 ? soil.body : fills[k] }));
      if (i === 2) ends.push((y + y1) / 2);
      if (share >= 0.05) g.append(LOOK.ink(left(i) + wide / 2, (y + y1) / 2 + 4.5, `${Math.round(share * 100)}%`, { anchor: 'middle', as: k === 2 ? 'name' : 'note', color: k === 0 || k === 2 ? '#fff' : COL.ink }));
    });
    g.append(svg('rect', { x: left(i), y: top, width: wide, height: tall, fill: 'none', stroke: COL.ink, 'stroke-width': 1 }));
    const mid = left(i) + wide / 2;
    g.append(ink(mid, base + 22, soil.name, 'title', 'middle'), ink(mid, base + 42, `${Math.round(availableMm(hy, 300))} mm`, 'name', 'middle', WATER.word));
  });
  g.append(soft(PAD, base + 62, 'water a plant can use in the top 30 cm'));
  // Each part named once, level with it in the clay, pushed apart where the layers are thin.
  const NAMES = [['solid', 'grains'], ['water held', 'too tight'], ['water a', 'plant can use'], ['drains, then', 'holds air']];
  const nx = left(2) + wide + 16;
  let limit = top + 8;
  for (let k = 3; k >= 0; k--) {
    const y = Math.max(limit, ends[k]);
    limit = y + 38;
    const c = k === 2 ? WATER.word : LOOK.color.soft;
    g.append(
      svg('path', { d: `M${left(2) + wide + 2},${f1(ends[k])} L${nx - 4},${f1(y - 4)}`, stroke: COL.soft, 'stroke-width': 1, fill: 'none' }),
      say(nx, y - 1, NAMES[k][0], k === 2 ? 'name' : 'note', 'start', c), say(nx, y + 14, NAMES[k][1], k === 2 ? 'name' : 'note', 'start', c),
    );
  }
  g.setAttribute('aria-label', 'Water a plant can use, water held too tight, and air in sandy, loam and clay soil after draining');
  return art.node;
}

/** Pots of one height after watering and draining: the saturated layer each mix holds, and the same peat mix over gravel. */
function pots(): Element {
  const POTS: { mix: MixId; name: string[]; say: string; gravel?: number }[] = [
    { mix: 'garden', name: ['garden', 'soil'], say: '15 cm +' },
    { mix: 'peat', name: ['peat or', 'coir mix'], say: 'about 5 cm' },
    { mix: 'bark', name: ['bark and', 'grit mix'], say: '2 to 3 cm' },
    { mix: 'peat', name: ['peat mix', 'on gravel'], say: 'lifted', gravel: 5 },
  ];
  const BODY: Record<MixId, string> = { garden: '#6f5338', peat: '#4a3524', bark: '#7d5c3a' };
  const CM = 7.5;
  const tall = 20;
  const [top, potW, botW] = [36, 66, 48];
  const base = top + tall * CM;
  const h = base + 70;
  const art = paper(h);
  const g = art.svg;
  const step = (W - PAD - 30) / POTS.length;
  g.append(svg('path', { d: `M${PAD + 8},${top} v${tall * CM} M${PAD + 4},${top} h8 M${PAD + 4},${base} h8`, stroke: COL.ink, 'stroke-width': 1.2, fill: 'none' }));
  const t = ink(PAD + 1, top + (tall * CM) / 2, '20 cm pots', 'note', 'middle', LOOK.color.soft);
  t.setAttribute('transform', `rotate(-90 ${PAD + 1} ${top + (tall * CM) / 2})`);
  g.append(t);
  POTS.forEach((p, i) => {
    const cx = PAD + 30 + step * (i + 0.5);
    const half = (z: number) => (botW + (potW - botW) * (z / tall)) / 2;
    const y = (z: number) => base - z * CM;
    const band = (z0: number, z1: number) => `M${f1(cx - half(z0))},${f1(y(z0))}L${f1(cx + half(z0))},${f1(y(z0))}L${f1(cx + half(z1))},${f1(y(z1))}L${f1(cx - half(z1))},${f1(y(z1))}Z`;
    const gravel = p.gravel ?? 0;
    const wet = MIXES[p.mix].perched;
    g.append(svg('path', { d: band(gravel, tall - 1), fill: BODY[p.mix] }));
    if (gravel) {
      g.append(svg('path', { d: band(0, gravel), fill: '#b7b2a3' }));
      for (let k = 0; k < 9; k++) g.append(svg('circle', { cx: f1(cx - 18 + (k % 5) * 9 + (k > 4 ? 4 : 0)), cy: f1(y(gravel) + 9 + (k > 4 ? 14 : 0)), r: 4, fill: '#8f8a7b' }));
    }
    // The saturated layer.
    g.append(svg('path', { d: band(gravel, Math.min(tall - 1, gravel + wet)), fill: WATER.loose, opacity: 0.9 }));
    g.append(svg('path', { d: `M${f1(cx - half(tall) - 2)},${f1(y(tall))}L${f1(cx - half(0))},${base}H${f1(cx + half(0))}L${f1(cx + half(tall) + 2)},${f1(y(tall))}`, fill: 'none', stroke: '#9a5a36', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
    g.append(
      ink(cx, base + 20, p.name[0], 'name', 'middle'), ink(cx, base + 36, p.name[1], 'name', 'middle'),
      ink(cx, base + 55, p.say, 'note', 'middle', WATER.word),
    );
  });
  g.append(soft(PAD + 30, 22, 'saturated layer after watering', 'start', WATER.word));
  g.setAttribute('aria-label', 'The saturated layer in pots of garden soil, peat or coir mix, bark and grit mix, and peat mix over gravel');
  return art.node;
}

/** The drawings a plate may show, by the name a plate gives in "still". */
const STILLS: Record<string, () => Element> = {
  triangle,
  cores,
  pots,
  handful: () => handfulDiagram().node,
  sizes: () => sizesDiagram().node,
  surface: () => surfaceDiagram().node,
  jar: () => jarDiagram().node,
  drying: () => dryingDiagram().node,
  teaspoon: () => teaspoonDiagram().node,
  rot: () => rotDiagram().node,
  methods: () => methodsDiagram().node,
  slake: () => slakeDiagram().node,
  ph: () => phDiagram().node,
  leaf: () => leafDiagram().node,
};

const still: PlateDrawing = (o) => {
  const make = STILLS[str(o.still)];
  if (!make) throw new Error(`no still called ${str(o.still)}`);
  const node = make();
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  // The lesson's stills are 400 units wide, so on a phone their smallest
  // words (12.5 units) would come out under 11 px. After the sheet has set
  // its type scale for the width, raise it just enough to keep them at 11 px.
  // (A thumbnail, 80 px wide, is left alone.)
  const drawing = art.querySelector('svg');
  if (drawing && art instanceof HTMLElement && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      const cw = art.clientWidth;
      const vw = drawing.viewBox.baseVal?.width || 400;
      // A thumbnail is not read: leave its type as the sheet sets it.
      if (cw < 200) return;
      const need = 11.1 / ((12.5 * cw) / vw);
      const now = parseFloat(drawing.style.getPropertyValue('--type')) || 1;
      if (need > now) drawing.style.setProperty('--type', need.toFixed(3));
    }).observe(art);
  }
  return art;
};

// ---------------------------------------------------------------- steps

const steps: PlateDrawing = (o) => {
  const items = list(o.steps).slice(0, 7);
  const cx = PAD + 18;
  const tx = cx + 28;
  const notes = items.map((s) => wrap(str(s.note), Math.floor((W - tx - PAD) / 6.6)));
  const rowH = notes.map((n) => Math.max(48, 32 + n.length * 16));
  const ys = rowH.map((_, i) => 10 + rowH.slice(0, i).reduce((a, b) => a + b, 0));
  const h = 14 + rowH.reduce((a, b) => a + b, 0);
  const art = paper(h);
  const g = art.svg;
  const at = (i: number) => ys[i] + 20;
  if (items.length > 1) g.append(svg('line', { x1: cx, y1: at(0), x2: cx, y2: at(items.length - 1), stroke: COL.soft, 'stroke-width': 1.3, 'stroke-dasharray': '1 5', 'stroke-linecap': 'round' }));
  items.forEach((s, i) => {
    const cy = at(i);
    g.append(svg('circle', { cx, cy, r: 14, fill: color(s.color) }));
    g.append(ink(cx, cy + 5.5, String(i + 1), 'title', 'middle', '#fff'));
    g.append(ink(tx, cy + (notes[i].length ? -1 : 5), str(s.name), 'name'));
    notes[i].forEach((l, j) => g.append(soft(tx, cy + 16 + j * 16, l)));
  });
  g.setAttribute('aria-label', str(o.label, items.map((s) => str(s.name)).join(', then ')));
  return art.node;
};

// ---------------------------------------------------------------- bars

/** The bars a source gives, from the course's models. */
function source(name: string): { bars: Rec[]; o: Rec } {
  if (name === 'materials') {
    // Greens first, then browns, each by its ratio.
    const ids = [...MATERIAL_IDS].sort((a, b) => MATERIALS[a].cn - MATERIALS[b].cn);
    return {
      bars: ids.map((id) => ({ name: MATERIALS[id].name, value: MATERIALS[id].cn, color: HUE[id], tag: `${MATERIALS[id].cn} : 1` })),
      o: { log: true, min: 10, max: 400, ticks: [10, 25, 50, 100, 200, 400], unit: 'carbon to nitrogen, by weight', band: { from: 25, to: 30, label: 'heap 25 to 30' } },
    };
  }
  if (name === 'settling') {
    const FILLS: [string, Fill, string][] = [
      ['2 topsoil : 1 compost', { depth: 30, compost: 1 / 3, wood: 0 }, '#7d5c3a'],
      ['pure compost', { depth: 30, compost: 1, wood: 0 }, COL.organic],
      ['mix over logs', { depth: 30, compost: 1 / 3, wood: 0.5 }, '#8a6a43'],
    ];
    return {
      bars: FILLS.map(([n, f, c]) => ({ name: n, value: Math.round(sunk(f, 3)), color: c, tag: `${Math.round(sunk(f, 3))} cm (${Math.round(sunk(f, 1))} in year 1)` })),
      o: { min: 0, max: 15, step: 5, unit: 'cm a 30 cm bed sinks in 3 years' },
    };
  }
  return { bars: [], o: {} };
}

const bars: PlateDrawing = (given) => {
  const src = source(str(given.src));
  const o: Rec = { ...src.o, ...given };
  const items = (src.bars.length ? src.bars : list(o.bars)).slice(0, 8);
  const log = o.log === true;
  const min = num(o.min, log ? 1 : 0);
  const max = num(o.max, Math.max(1, ...items.map((b) => num(b.value))));
  const unit = str(o.unit);
  const [x0, x1] = [PAD, W - PAD];
  const k = (v: number) => (log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min));
  const at = (v: number) => x0 + Math.max(0, Math.min(1, k(v))) * (x1 - x0);
  const rowH = 44;
  const top = 14;
  const base = top + items.length * rowH + 4;
  const h = base + 44;
  const art = paper(h);
  const g = art.svg;
  const band = o.band && typeof o.band === 'object' ? (o.band as Rec) : null;
  if (band) {
    const [a, z] = [at(num(band.from)), at(num(band.to))];
    g.append(svg('rect', { x: f1(a), y: top - 4, width: f1(Math.max(3, z - a)), height: base - top + 4, fill: COL.leaf, opacity: 0.22 }));
  }
  const ticks = Array.isArray(o.ticks) ? (o.ticks as unknown[]).map(Number) : Array.from({ length: Math.floor((max - min) / num(o.step, (max - min) / 4)) + 1 }, (_, i) => min + i * num(o.step, (max - min) / 4));
  for (const v of ticks) {
    const x = at(v);
    g.append(svg('line', { x1: x, y1: top, x2: x, y2: base, stroke: COL.grid, 'stroke-width': 1 }));
    g.append(soft(x, base + 16, fmt(v), x < x0 + 6 ? 'start' : x > x1 - 6 ? 'end' : 'middle'));
  }
  g.append(svg('line', { x1: x0, y1: base, x2: x1, y2: base, stroke: COL.ink, 'stroke-width': 1.2 }));
  if (unit) g.append(soft(x1, base + 34, unit, 'end'));
  if (band) g.append(ink(x0, base + 34, str(band.label), 'note', 'start', LOOK.deep(COL.good)));
  items.forEach((b, i) => {
    const y = top + i * rowH;
    const z = at(num(b.value));
    const c = color(b.color);
    g.append(svg('rect', { x: x0, y: y + 20, width: f1(Math.max(4, z - x0)), height: 14, rx: 3, fill: c }));
    g.append(ink(x0, y + 14, str(b.name), 'name'));
    const tag = str(b.tag, fmt(num(b.value)));
    const after = z + 8 + tag.length * 6.6 < x1;
    g.append(after ? soft(z + 6, y + 32, tag) : soft(x1, y + 14, tag, 'end'));
  });
  g.setAttribute('aria-label', str(o.label, 'A bar chart'));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, steps, bars };
