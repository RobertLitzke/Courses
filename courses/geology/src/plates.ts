// The field guide's plates (Didactics field-guide.ts): a page of a field
// notebook for each lesson, drawn in code in the course's look (figures/look.ts),
// so a plate costs no image file. Two kinds, each fed entirely by the
// lesson's JSON:
//
// `section`: a drawing on a 420 unit wide sheet, `h` tall, on the light
// ground (`ground: "paper"`) or the dark one (`"dusk"`), built from `items`
// drawn in order. Each item names its kind in `k`:
//   bed     a wash of rock between `top` and `base` (default the sheet's
//           foot), both left to right, with the dry brush along its top
//   poly    a closed shape through `pts` (`open: true` leaves it a line)
//   path    an SVG path `d`
//   circle  at `c` with radius `r`
//   line    a line through `pts`, `arrow: true` puts a head on its end
//   text    words at `at`, in a voice (`as`) and color (`raw: true` uses
//           the color as it is, for words on a dark bed)
//   tag     a name and its smaller lines with a leader from `at` to `to`
//   span    a measure from `a` to `b` with a bar at each end
//   grains  a swatch of rock `w` by `h` at `at`, tiled with interlocking
//           crystals `size` across (`long` stretches them sideways, for a
//           foliated rock) in the colors `fills`; size 0 is glass
// Colors are COL keys (kit.ts, each meaning what it means in the lessons),
// `b0` to `b7` for the BEDS, or any CSS color. Words in a color are darkened
// for the light ground (`deep`) or lightened for the dark one.
//
// `still`: one of the lesson stills by name (`figure`), drawn by the very
// code the lesson uses, for a lesson whose still is already the page a
// reader would look up: the fitted continents, the Wilson cycle, the kettle,
// the barnacle line, the Earth's layers, the two kinds of wave.
//
// `chart`: a true chart, its axes `x` and `y` ({ min, max, ticks, label },
// `log: true` for a log axis) and `series` of points as a line, dots or
// bars, with words placed in data units (`source: "lr04"` takes a series
// from the deep-sea record in data/lr04.json). A chart stays to scale.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { BEDS, COL } from './figures/kit';
import { bed, LOOK } from './figures/look';
import { gondwanaStill } from './figures/drift';
import { wilsonStill } from './figures/supercontinents';
import { kettleStill } from './figures/kettles';
import { barnacleStill } from './figures/megathrust';
import { earthStill } from './figures/core';
import { wavesStill } from './figures/epicentre';
import lr04 from './data/lr04.json';

const W = 420;

type Pt = readonly [number, number];
type Obj = Record<string, unknown>;

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const pts = (v: unknown): Pt[] => (Array.isArray(v) ? v.filter(Array.isArray).map((p) => [num((p as unknown[])[0]), num((p as unknown[])[1])] as const) : []);
const pt = (v: unknown): Pt => pts([v])[0] ?? [0, 0];
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)) : []);

/** A color by name: a COL key, b0 to b7 for the beds, the inks, or a CSS color as it is. */
function color(v: unknown, fallback = 'none'): string {
  const s = str(v, fallback);
  if (s in COL) return COL[s as keyof typeof COL];
  const b = /^b(\d)$/.exec(s);
  if (b) return BEDS[Number(b[1]) % BEDS.length];
  if (s in LOOK.color) return LOOK.color[s as keyof typeof LOOK.color];
  return s;
}

const line = (p: readonly Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** An arrowhead at `to`, pointing away from `from`. */
function head(from: Pt, to: Pt, fill: string, size = 7): SVGElement {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const at = (da: number): Pt => [to[0] - size * Math.cos(a + da), to[1] - size * Math.sin(a + da)];
  return svg('polygon', { points: line([to, at(0.45), at(-0.45)]), fill });
}

/** A swatch of crystals: a jittered grid, so the cells tile it with no gaps, each cell one crystal. */
function grains(it: Obj): SVGElement[] {
  const [x0, y0] = pt(it.at);
  const [w, h] = [num(it.w, 80), num(it.h, 80)];
  const size = num(it.size, 0);
  const fills = Array.isArray(it.fills) && it.fills.length ? it.fills.map((f) => color(f)) : [COL.glass];
  const g = svg('g', {});
  g.append(svg('rect', { x: x0, y: y0, width: w, height: h, fill: fills[0] }));
  if (size > 0) {
    const rng = makeRng(num(it.seed, 3));
    const long = num(it.long, 1);
    const [nx, ny] = [Math.max(1, Math.round(w / (size * long))), Math.max(1, Math.round(h / size))];
    const [cw, ch] = [w / nx, h / ny];
    const v: Pt[][] = [];
    for (let j = 0; j <= ny; j++) {
      v.push([]);
      for (let i = 0; i <= nx; i++) {
        const edgeX = i === 0 || i === nx;
        const edgeY = j === 0 || j === ny;
        v[j].push([x0 + i * cw + (edgeX ? 0 : (rng() - 0.5) * cw * 0.7), y0 + j * ch + (edgeY ? 0 : (rng() - 0.5) * ch * 0.7)]);
      }
    }
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const fill = fills[Math.floor(rng() * fills.length) % fills.length];
        g.append(svg('polygon', { points: line([v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]]), fill, stroke: 'rgba(43,33,24,0.35)', 'stroke-width': 0.5 }));
      }
    }
  } else {
    // Glass: one flat dark color and a curved shine.
    g.append(svg('path', { d: `M${x0 + w * 0.2},${y0 + h * 0.75} Q${x0 + w * 0.3},${y0 + h * 0.25} ${x0 + w * 0.75},${y0 + h * 0.2}`, fill: 'none', stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
  }
  g.append(svg('rect', { x: x0, y: y0, width: w, height: h, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 0.8 }));
  return [g];
}

function drawItem(it: Obj, dusk: boolean, h: number): SVGElement[] {
  const raw = it.raw === true;
  const ink = dusk ? LOOK.color.cream : LOOK.color.ink;
  const wordColor = (v: unknown, quiet: boolean) => {
    if (v === undefined) return quiet ? (dusk ? LOOK.color.pale : LOOK.color.soft) : ink;
    const c = color(v);
    if (raw) return c;
    return dusk ? LOOK.lit(c) : LOOK.deep(c);
  };
  const stroke = (o: Obj, d = 'none') => ({
    stroke: o.stroke === undefined ? d : color(o.stroke),
    'stroke-width': num(o.w, 1.2),
    ...(o.dash ? { 'stroke-dasharray': o.dash === true ? '5 4' : String(o.dash) } : {}),
    ...(o.opacity !== undefined ? { opacity: num(o.opacity, 1) } : {}),
  });
  switch (it.k) {
    case 'bed': {
      const top = pts(it.top);
      const base = it.base ? pts(it.base) : [[top[0]?.[0] ?? 0, h + 1], [top[top.length - 1]?.[0] ?? W, h + 1]] as Pt[];
      return [bed(top, base, color(it.fill, COL.sand), num(it.seed, 1), num(it.brush, 1))];
    }
    case 'poly': {
      const p = pts(it.pts);
      return [svg(it.open ? 'polyline' : 'polygon', { points: line(p), fill: it.open ? 'none' : color(it.fill), 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...stroke(it) })];
    }
    case 'path':
      return [svg('path', { d: str(it.d), fill: color(it.fill), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...stroke(it) })];
    case 'circle': {
      const [cx, cy] = pt(it.c);
      return [svg('circle', { cx, cy, r: num(it.r, 4), fill: color(it.fill), ...stroke(it) })];
    }
    case 'line': {
      const p = pts(it.pts);
      const c = it.stroke === undefined ? ink : color(it.stroke);
      const out: SVGElement[] = [svg('polyline', { points: line(p), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...stroke(it, c) })];
      if (it.arrow && p.length > 1) out.push(head(p[p.length - 2], p[p.length - 1], c, num(it.head, 7)));
      if (it.arrow === 'both' && p.length > 1) out.push(head(p[1], p[0], c, num(it.head, 7)));
      return out;
    }
    case 'text': {
      const [x, y] = pt(it.at);
      const as = str(it.as, 'name') as 'title' | 'name' | 'note' | 'figure';
      const t = (dusk ? LOOK.cream : LOOK.ink)(x, y, str(it.text), { as, anchor: str(it.anchor, 'start') as 'start', color: wordColor(it.color, as === 'note') });
      if (it.rotate !== undefined) t.setAttribute('transform', `rotate(${num(it.rotate)} ${x} ${y})`);
      return [t];
    }
    case 'tag':
      return LOOK.tag(it.at ? pt(it.at) : null, pt(it.to), str(it.name), Array.isArray(it.subs) ? it.subs.map(String) : [], {
        dusk, anchor: str(it.anchor, 'start') as 'start', ...(it.color !== undefined ? { color: wordColor(it.color, false) } : {}),
      });
    case 'span': {
      const [a, b] = [pt(it.a), pt(it.b)];
      const c = it.stroke === undefined ? ink : color(it.stroke);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(-(b[1] - a[1]) / len) * 4, ((b[0] - a[0]) / len) * 4];
      return [svg('path', { d: `M${a[0] + nx},${a[1] + ny}L${a[0] - nx},${a[1] - ny}M${a[0]},${a[1]}L${b[0]},${b[1]}M${b[0] + nx},${b[1] + ny}L${b[0] - nx},${b[1] - ny}`, fill: 'none', stroke: c, 'stroke-width': num(it.w, 1.3), 'stroke-linecap': 'round' })];
    }
    case 'grains':
      return grains(it);
    default:
      throw new Error(`No plate item ${String(it.k)}`);
  }
}

const section: PlateDrawing = (o) => {
  const h = num(o.h, 260);
  const dusk = o.ground === 'dusk';
  const art = sheet(W, h, ...(dusk ? LOOK.dusk : LOOK.paper), LOOK.grain);
  for (const it of objs(o.items)) art.svg.append(...drawItem(it, dusk, h));
  art.svg.setAttribute('aria-label', str(o.label, 'A drawing'));
  return art.node;
};

interface Axis { min: number; max: number; log: boolean; ticks: number[]; names: string[]; label: string }
const axis = (v: unknown): Axis => {
  const a = (v && typeof v === 'object' ? v : {}) as Obj;
  const ticks = Array.isArray(a.ticks) ? a.ticks.map((t) => num(t)) : [];
  return {
    min: num(a.min), max: num(a.max, 1), log: a.log === true, ticks,
    names: Array.isArray(a.names) ? a.names.map(String) : ticks.map((t) => t.toLocaleString('en-US')),
    label: str(a.label),
  };
};

/** The deep-sea oxygen isotope record (LR04, as the lesson charts it), thousand years ago against δ18O, every `step` thousand years. */
function record(from: number, to: number, step: number): Pt[] {
  const [age, d] = [lr04.age_ka as number[], lr04.d18o as number[]];
  const out: Pt[] = [];
  let next = from;
  age.forEach((a, i) => {
    if (a >= next && a <= to) { out.push([a, d[i]]); next = a + step; }
  });
  return out;
}

const chart: PlateDrawing = (o) => {
  const h = num(o.h, 250);
  const [x, y] = [axis(o.x), axis(o.y)];
  const [l, r, t, b] = [num(o.left, 52), W - num(o.right, 18), num(o.top, 26), h - num(o.bottom, 42)];
  const f = (a: Axis, v: number) => (a.log ? (Math.log10(v) - Math.log10(a.min)) / (Math.log10(a.max) - Math.log10(a.min)) : (v - a.min) / (a.max - a.min));
  const px = (v: number) => l + f(x, v) * (r - l);
  const py = (v: number) => b - f(y, v) * (b - t);
  const at = (p: Pt): Pt => [px(p[0]), py(p[1])];
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const s = art.svg;
  const ink = LOOK.color.ink;
  // Bands under everything: a span of x washed in a color.
  for (const band of objs(o.bands)) {
    const [x0, x1] = [px(num(band.from)), px(num(band.to))];
    s.append(svg('rect', { x: Math.min(x0, x1), y: t, width: Math.abs(x1 - x0), height: b - t, fill: color(band.fill, COL.grid), opacity: num(band.opacity, 0.25) }));
  }
  for (const v of y.ticks) s.append(svg('line', { x1: l, y1: py(v), x2: r, y2: py(v), stroke: COL.grid, 'stroke-width': 0.8 }));
  s.append(svg('polyline', { points: line([[l, t - 4], [l, b], [r + 4, b]]), fill: 'none', stroke: ink, 'stroke-width': 1.2 }));
  x.ticks.forEach((v, i) => s.append(
    svg('line', { x1: px(v), y1: b, x2: px(v), y2: b + 4, stroke: ink, 'stroke-width': 1.2 }),
    LOOK.soft(px(v), b + 17, x.names[i] ?? '', { anchor: 'middle' })));
  y.ticks.forEach((v, i) => s.append(LOOK.soft(l - 6, py(v) + 4, y.names[i] ?? '', { anchor: 'end' })));
  if (x.label) s.append(LOOK.soft((l + r) / 2, h - 6, x.label, { anchor: 'middle' }));
  if (y.label) s.append(LOOK.soft(l - 4, t - 10, y.label, { anchor: o.yLabelAnchor === 'end' ? 'end' : 'start' }));
  for (const se of objs(o.series)) {
    const p = se.source === 'lr04' ? record(Math.min(x.min, x.max), Math.max(x.min, x.max), num(se.step, 2)) : pts(se.pts);
    const c = color(se.stroke, COL.ink);
    const kind = str(se.kind, 'line');
    if (kind === 'bars') {
      const bw = num(se.width, 16);
      for (const q of p) {
        const [qx, qy] = at(q);
        s.append(svg('rect', { x: qx - bw / 2, y: Math.min(qy, b), width: bw, height: Math.abs(b - qy), fill: c }));
      }
    } else if (kind === 'dots') {
      for (const q of p) s.append(svg('circle', { cx: at(q)[0], cy: at(q)[1], r: num(se.r, 3.6), fill: c }));
    } else {
      s.append(svg('polyline', { points: line(p.map(at)), fill: 'none', stroke: c, 'stroke-width': num(se.w, 1.6), 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(se.dash ? { 'stroke-dasharray': '5 4' } : {}) }));
    }
  }
  // Words and marks placed in data units, over the series.
  for (const m of objs(o.marks)) {
    const [mx, my] = at(pt(m.at));
    if (m.dot) s.append(svg('circle', { cx: mx, cy: my, r: 3.2, fill: color(m.dot) }));
    if (m.text) {
      const as = str(m.as, 'name') as 'name' | 'note';
      s.append(LOOK.ink(mx + num(m.dx), my + num(m.dy), str(m.text), { as, anchor: str(m.anchor, 'start') as 'start', color: m.color !== undefined ? LOOK.deep(color(m.color)) : as === 'note' ? LOOK.color.soft : ink }));
    }
  }
  // Items in plate units, as in a section, for an arrow or a word off the data.
  for (const it of objs(o.items)) s.append(...drawItem(it, false, h));
  s.setAttribute('aria-label', str(o.label, 'A chart'));
  return art.node;
};

const STILLS: Record<string, () => { node: HTMLElement }> = {
  gondwana: gondwanaStill, wilson: wilsonStill, kettle: kettleStill, barnacles: barnacleStill, earth: earthStill, waves: wavesStill,
};

const still: PlateDrawing = (o) => {
  const make = STILLS[str(o.figure)];
  if (!make) throw new Error(`No still ${String(o.figure)}`);
  const { node } = make();
  // The still's drawing without the figure's frame around it.
  return (node.querySelector('.fig-drawing') as HTMLElement | null) ?? node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { section, chart, still };
