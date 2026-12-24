// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// field guide for each lesson, drawn in code in the course's look
// (figures/look.ts: a hydrographic chart, tinted by hand), so a plate costs
// no image file. Four kinds:
//
// `still`: one of the lesson's own stills by its figure id (`figure`), drawn
// by the very code the lesson uses, where that still is already the page a
// reader would look up: where rain goes, the rating curve, the pores, the
// three loads, the bend in section, the lock. Its ids are renamed for each
// drawing, since a plate is drawn twice.
//
// `chart`: a scale or timeline chart (didactics/charts) from the lesson's
// own data: `chart` names which, the rest are that chart's options.
//
// `graph`: a true chart on the light ground, its axes `x` and `y`
// ({ min, max, ticks, names, label }) and `series` of points as a line,
// steps or bars, with words placed in data units (`marks`). It stays to scale.
//
// `section`: a drawing `h` tall on a 360 unit wide sheet, on the light ground
// (`ground: "paper"`, plans and charts) or the dark one (`"dusk"`, anything
// seen from the side, under water), built from `items` drawn in order. Each
// item names its kind in `k`:
//   box     a rectangle at `at`, `w` by `h`
//   poly    a closed shape through `pts` (`open: true` leaves it a line)
//   path    an SVG path `d`
//   land    ground under the line `pts` down to `base`, with its hachures
//   line    a line through `pts`; `arrow: true` puts a head on its end
//   circle  at `c` with radius `r`
//   text    words at `at`, in a voice (`as`) and color
//   span    a measure from `a` to `b` with a bar at each end
// Colors are COL keys (figures/kit.ts, each meaning what it means in the
// lessons; on the dark ground the NIGHT versions of water, salt, flow, moon
// and land), the inks (ink, soft, cream, pale), or any CSS color. Words in a
// palette color are darkened for the light ground or lightened for the dark.

import { svg } from 'didactics/dom';
import { charts } from 'didactics/charts';
import { testContext } from 'didactics/figure';
import { emptyProgress } from 'didactics/progress';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { COL } from './figures/kit';
import { INK, LOOK, NIGHT, hachures } from './figures/look';
import { figures as watershed } from './figures/watershed';
import { figures as floods } from './figures/floods';
import { figures as baseflow } from './figures/baseflow';
import { figures as sediment } from './figures/sediment';
import { figures as meanders } from './figures/meanders';
import { figures as lake } from './figures/lake';
import { figures as tides } from './figures/tides';
import { figures as inequality } from './figures/inequality';
import { figures as beach } from './figures/beach';
import { figures as lowering } from './figures/lowering';
import { figures as celilo } from './figures/celilo';
import { figures as bar } from './figures/bar';
import { figures as gauge } from './figures/gauge';

const W = 360;

type Pt = readonly [number, number];
type Obj = Record<string, unknown>;

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const pts = (v: unknown): Pt[] => (Array.isArray(v) ? v.filter(Array.isArray).map((p) => [num((p as unknown[])[0]), num((p as unknown[])[1])] as const) : []);
const pt = (v: unknown): Pt => pts([v])[0] ?? [0, 0];
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)) : []);
const line = (p: readonly Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

const save = () => testContext(emptyProgress('metric'));

// ---- Stills -------------------------------------------------------------------

/** The lessons' stills a plate may show, by figure id. */
const STILLS: Record<string, unknown> = {
  'watershed-paths': watershed['watershed-paths'],
  'floods-rating': floods['floods-rating'],
  'baseflow-pores': baseflow['baseflow-pores'],
  'sediment-loads': sediment['sediment-loads'],
  'meanders-section': meanders['meanders-section'],
  'lake-density': lake['lake-density'],
  'tides-turn': tides['tides-turn'],
  'inequality-year': inequality['inequality-year'],
  'beach-swash': beach['beach-swash'],
  'lowering-locks': lowering['lowering-locks'],
  'celilo-falls': celilo['celilo-falls'],
  'bar-mouth': bar['bar-mouth'],
  'gauge-profile': gauge['gauge-profile'],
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
  const make = STILLS[str(o.figure)] as ((ctx: ReturnType<typeof save>) => { node: HTMLElement }) | undefined;
  if (!make) throw new Error(`No still ${String(o.figure)}`);
  const { node } = make(save());
  // The still's drawing without the figure's frame around it.
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  return art;
};

// ---- Charts -------------------------------------------------------------------

const CHARTS = charts({ palette: COL });

const chart: PlateDrawing = (o) => {
  const kind = String(o.chart) as keyof typeof CHARTS;
  const draw = CHARTS[kind];
  if (!draw || (kind !== 'timeline' && kind !== 'scale')) throw new Error(`No chart ${String(o.chart)}`);
  const problems = draw.options?.(o) ?? [];
  if (problems.length) throw new Error(problems.join('; '));
  return draw(save(), undefined, o).node;
};

// ---- Drawings from JSON -------------------------------------------------------

/** A color by name: COL, NIGHT on the dark ground, the inks, or a CSS color as it is. */
function color(v: unknown, dusk: boolean, fallback = 'none'): string {
  const s = str(v, fallback);
  if (dusk && s in NIGHT) return NIGHT[s as keyof typeof NIGHT];
  if (s in COL) return COL[s as keyof typeof COL];
  if (s in INK) return INK[s as keyof typeof INK];
  return s;
}

/** An arrowhead at `to`, pointing away from `from`. */
function head(from: Pt, to: Pt, fill: string, size = 8): SVGElement {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const at = (da: number): Pt => [to[0] - size * Math.cos(a + da), to[1] - size * Math.sin(a + da)];
  return svg('polygon', { points: line([to, at(0.45), at(-0.45)]), fill });
}

/** The height of a line through `p` at x, for hachures. */
const along = (p: readonly Pt[]) => (x: number): number => {
  for (let i = 1; i < p.length; i++) {
    const [[x0, y0], [x1, y1]] = [p[i - 1], p[i]];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return p[p.length - 1]?.[1] ?? 0;
};

function drawItem(it: Obj, dusk: boolean, h: number): SVGElement[] {
  const ink = dusk ? INK.cream : LOOK.color.ink;
  const wordColor = (v: unknown, quiet: boolean) => {
    if (v === undefined) return quiet ? (dusk ? INK.pale : LOOK.color.soft) : ink;
    const c = color(v, dusk);
    if (it.raw === true) return c;
    return dusk ? LOOK.lit(c) : LOOK.deep(c);
  };
  const stroke = (o: Obj, d = 'none'): Record<string, string | number> => ({
    stroke: o.stroke === undefined ? d : color(o.stroke, dusk),
    'stroke-width': num(o.w, 1.2),
    ...(o.dash ? { 'stroke-dasharray': o.dash === true ? '5 3' : String(o.dash) } : {}),
  });
  const opacity: Record<string, number> = it.opacity !== undefined ? { opacity: num(it.opacity, 1) } : {};
  switch (it.k) {
    case 'box': {
      const [x, y] = pt(it.at);
      return [svg('rect', { x, y, width: num(it.w), height: num(it.h), fill: color(it.fill, dusk), ...stroke(it), ...opacity })];
    }
    case 'poly': {
      const p = pts(it.pts);
      return [svg(it.open ? 'polyline' : 'polygon', { points: line(p), fill: it.open ? 'none' : color(it.fill, dusk), 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...stroke(it), ...opacity })];
    }
    case 'path':
      return [svg('path', { d: str(it.d), fill: color(it.fill, dusk), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...stroke(it), ...opacity })];
    case 'land': {
      // Plain, quiet ground: a firm shoreline and short hachures hanging from it.
      const p = pts(it.pts);
      const base = num(it.base, h + 1);
      const area = [...p, [p[p.length - 1][0], base], [p[0][0], base]] as Pt[];
      return [
        svg('polygon', { points: line(area), fill: color(it.fill, dusk, dusk ? '#33545a' : '#e1e6dc') }),
        hachures(along(p), p[0][0] + 3, p[p.length - 1][0] - 3, { color: dusk ? INK.pale : INK.ink, every: num(it.every, 7) }),
        svg('polyline', { points: line(p), fill: 'none', stroke: dusk ? INK.cream : INK.ink, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }),
      ];
    }
    case 'circle': {
      const [cx, cy] = pt(it.c);
      return [svg('circle', { cx, cy, r: num(it.r, 4), fill: color(it.fill, dusk), ...stroke(it), ...opacity })];
    }
    case 'line': {
      const p = pts(it.pts);
      const c = it.stroke === undefined ? ink : color(it.stroke, dusk);
      const out: SVGElement[] = [svg('polyline', { points: line(p), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...stroke(it, c), ...opacity })];
      if (it.arrow && p.length > 1) out.push(head(p[p.length - 2], p[p.length - 1], c, num(it.head, 8)));
      return out;
    }
    case 'text': {
      const [x, y] = pt(it.at);
      const as = str(it.as, 'name') as 'title' | 'name' | 'note' | 'figure';
      const say = dusk ? LOOK.cream : LOOK.ink;
      const t = say(x, y, str(it.text), { as, anchor: str(it.anchor, 'start') as 'start', color: wordColor(it.color, as === 'note') });
      return [t];
    }
    case 'span': {
      const [a, b] = [pt(it.a), pt(it.b)];
      const c = it.stroke === undefined ? ink : color(it.stroke, dusk);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(-(b[1] - a[1]) / len) * 4, ((b[0] - a[0]) / len) * 4];
      return [svg('path', { d: `M${a[0] + nx},${a[1] + ny}L${a[0] - nx},${a[1] - ny}M${a[0]},${a[1]}L${b[0]},${b[1]}M${b[0] + nx},${b[1] + ny}L${b[0] - nx},${b[1] - ny}`, fill: 'none', stroke: c, 'stroke-width': num(it.w, 1.2), 'stroke-linecap': 'round' })];
    }
    default:
      throw new Error(`No plate item ${String(it.k)}`);
  }
}

const section: PlateDrawing = (o) => {
  const h = num(o.h, 240);
  const dusk = o.ground === 'dusk';
  const art = sheet(W, h, ...(dusk ? LOOK.dusk : LOOK.paper), LOOK.grain);
  for (const it of objs(o.items)) art.svg.append(...drawItem(it, dusk, h));
  art.svg.setAttribute('aria-label', str(o.label, 'A drawing'));
  return art.node;
};

interface Axis { min: number; max: number; ticks: number[]; names: string[]; label: string }
const axis = (v: unknown): Axis => {
  const a = (v && typeof v === 'object' ? v : {}) as Obj;
  const ticks = Array.isArray(a.ticks) ? a.ticks.map((t) => num(t)) : [];
  return { min: num(a.min), max: num(a.max, 1), ticks, names: Array.isArray(a.names) ? a.names.map(String) : ticks.map((t) => t.toLocaleString('en-US')), label: str(a.label) };
};

const graph: PlateDrawing = (o) => {
  const h = num(o.h, 240);
  const [x, y] = [axis(o.x), axis(o.y)];
  const [l, r, t, b] = [num(o.left, 46), W - num(o.right, 16), num(o.top, 28), h - num(o.bottom, 42)];
  const px = (v: number) => l + ((v - x.min) / (x.max - x.min)) * (r - l);
  const py = (v: number) => b - ((v - y.min) / (y.max - y.min)) * (b - t);
  const at = (p: Pt): Pt => [px(p[0]), py(p[1])];
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const s = art.svg;
  const ink = LOOK.color.ink;
  for (const v of y.ticks) s.append(svg('line', { x1: l, y1: py(v), x2: r, y2: py(v), stroke: COL.grid, 'stroke-width': 0.8 }));
  for (const se of objs(o.series)) {
    const p = pts(se.pts);
    const c = color(se.stroke, false, COL.ink);
    const kind = str(se.kind, 'line');
    if (kind === 'bars') {
      // Bars from `from` (default the axis floor) up to each value, `width` in x units.
      const bw = (num(se.width, 0.8) / (x.max - x.min)) * (r - l);
      const from = Array.isArray(se.from) ? se.from.map((v) => num(v)) : [];
      p.forEach((q, i) => {
        const [qx, qy] = at(q);
        const y0 = from.length ? py(from[i] ?? y.min) : b;
        s.append(svg('rect', { x: qx - bw / 2, y: Math.min(qy, y0), width: bw, height: Math.abs(y0 - qy), fill: c, opacity: num(se.opacity, 0.35) }));
      });
    } else {
      s.append(svg('polyline', { points: line(p.map(at)), fill: 'none', stroke: c, 'stroke-width': num(se.w, 2.4), 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(se.dash ? { 'stroke-dasharray': '5 3' } : {}) }));
      if (se.dots) for (const q of p) s.append(svg('circle', { cx: at(q)[0], cy: at(q)[1], r: 3.2, fill: c }));
    }
  }
  s.append(svg('polyline', { points: line([[l, t - 4], [l, b], [r + 4, b]]), fill: 'none', stroke: ink, 'stroke-width': 1.2 }));
  x.ticks.forEach((v, i) => s.append(
    svg('line', { x1: px(v), y1: b, x2: px(v), y2: b + 4, stroke: ink, 'stroke-width': 1.2 }),
    LOOK.soft(px(v), b + 17, x.names[i] ?? '', { anchor: 'middle' })));
  y.ticks.forEach((v, i) => s.append(LOOK.soft(l - 6, py(v) + 4, y.names[i] ?? '', { anchor: 'end' })));
  if (x.label) s.append(LOOK.soft((l + r) / 2, h - 6, x.label, { anchor: 'middle' }));
  if (y.label) s.append(LOOK.soft(l - 4, t - 12, y.label));
  for (const m of objs(o.marks)) {
    const [mx, my] = at(pt(m.at));
    const as = str(m.as, 'name') as 'name' | 'note';
    s.append(LOOK.ink(mx + num(m.dx), my + num(m.dy), str(m.text), { as, anchor: str(m.anchor, 'start') as 'start', color: m.color !== undefined ? LOOK.deep(color(m.color, false)) : as === 'note' ? LOOK.color.soft : ink }));
  }
  s.setAttribute('aria-label', str(o.label, 'A chart'));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, chart, graph, section };
