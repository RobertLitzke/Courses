// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// botanical reference for each lesson, drawn in code in the course's look
// (figures/look.ts: pen and wash on the herbarium sheet), so a plate costs no
// image file. The kinds:
//
// `still`: one of the course's own stills, by the name a plate gives in
// "still" (Woodward's pores, a flower's parts, a slice of trunk, ten
// families ...). Its ids are renamed for each drawing, since a plate is drawn twice.
//
// `curves`: a true chart drawn from the lesson's own model, so it never
// disagrees with the lesson's figure: "light" (a sun leaf's and a shade
// leaf's gain against light, air.ts), "action" (how well each color drives
// photosynthesis, green.ts) and "pores" (when C3, C4 and CAM plants open
// their pores through a day, cam.ts).
//
// `bars`: a true bar chart on one axis, a bar per row ({ name, value, from,
// color, label, note }), colors as COL keys.
//
// `flow`: a chain of steps top to bottom, each a washed box with a name and a
// note; `loop` draws the arrow back from the last to the first.
//
// `table`: a few rows of short words, with optional column heads in COL
// colors: two things compared, a Punnett square, a key's couplets.
//
// `cells`, `spiral`, `clone`: one subject each that no figure draws still: a
// plant cell in fresh and in salty water, leaves set 137.5 degrees apart, an
// aspen clone on its one root system.
//
// Colors are COL's (figures/kit.ts) and mean what they mean in the lessons:
// green tissue, blue water, gray carbon dioxide, amber sugar, yellow light.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { COL } from './figures/kit';
import { cell as outline, curve, INK, inked, LOOK, through, wash } from './figures/look';
import { broken, shape, soil } from './figures/plate';
import { breakEven, LEAVES, net } from './figures/air';
import { hue, uses } from './figures/green';
import { KINDS, pores } from './figures/cam';
import { woodwardStill } from './figures/stomata';
import { barrelStill } from './figures/peas';
import { kindsStill } from './figures/pale';
import { trunkStill } from './figures/rings';
import { partsStill } from './figures/orchid';
import { twoStill } from './figures/abominable';
import { familiesStill } from './figures/families';

// 360 units wide: at a phone's 340 px the words come out near 12 px.
const W = 360;
const PAD = 16;

type Rec = Record<string, unknown>;
const list = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter((x): x is Rec => !!x && typeof x === 'object') : []);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/** A COL key, or a color as it is. */
const color = (v: unknown, d: string = COL.leaf): string => (COL as Record<string, string>)[str(v)] ?? (str(v) || d);

const { ink, soft, deep } = LOOK;
const ground = (h: number, dark = false) => sheet(W, h, ...(dark ? LOOK.dusk : LOOK.paper), LOOK.grain);
const label = (art: { svg: SVGSVGElement }, text: string) => art.svg.setAttribute('aria-label', text);

/** About how many letters of a note fit in `w` units. */
const fits = (w: number) => Math.max(8, Math.floor(w / 6.9));

/** An arrow head at (x, y) pointing along `deg`. */
const head = (x: number, y: number, deg: number, c: string = INK, s = 6): SVGElement => {
  const a = (deg * Math.PI) / 180;
  const p = (da: number): string => `${(x - s * Math.cos(a + da)).toFixed(1)},${(y - s * Math.sin(a + da)).toFixed(1)}`;
  return svg('path', { d: `M${p(0.5)} L${x},${y} L${p(-0.5)}`, fill: 'none', stroke: c, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
};

// ---- still ----------------------------------------------------------------------------------------

/** The course's stills a plate may show, by the name a plate gives in "still". */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  woodward: woodwardStill,
  barrel: barrelStill,
  mycorrhizae: kindsStill,
  trunk: trunkStill,
  parts: partsStill,
  two: twoStill,
  ten: familiesStill,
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
  // A still is drawn 400 wide, so on a phone the sheet's own type comes out
  // under 11 px: lift its words to 11.2 px there (not in the thumbnail).
  const drawing = art.querySelector('svg');
  // `pad` widens the sheet on the right, for a still whose words run to its edge.
  const pad = num(o.pad, 0);
  if (drawing && pad) {
    const vb = drawing.viewBox.baseVal;
    drawing.setAttribute('viewBox', `0 0 ${vb.width + pad} ${vb.height}`);
    drawing.setAttribute('preserveAspectRatio', 'xMinYMin meet');
  }
  const vw = drawing?.viewBox.baseVal?.width || 400;
  const px = num(o.px, 11.2);
  if (drawing && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      const cw = drawing.clientWidth;
      const want = cw > 200 && cw < 380 ? ((px / 12.5) * vw) / cw : 0;
      for (const t of drawing.querySelectorAll('text')) {
        if (want) (t as SVGElement).style.setProperty('--type', want.toFixed(3));
        else (t as SVGElement).style.removeProperty('--type');
      }
    }).observe(drawing);
  }
  return art;
};

// ---- curves ---------------------------------------------------------------------------------------

/** A plotting box: its scales, and its frame with ticks in the sheet's quiet voice. */
function box(x: number, y: number, w: number, h: number, xr: [number, number], yr: [number, number], xlog = false) {
  const tx = (v: number) => (xlog ? Math.log10(v) : v);
  const X = (v: number) => x + ((tx(v) - tx(xr[0])) / (tx(xr[1]) - tx(xr[0]))) * w;
  const Y = (v: number) => y + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  const frame = [
    svg('line', { x1: x, y1: y + h, x2: x + w, y2: y + h, stroke: INK, 'stroke-width': 1 }),
    svg('line', { x1: x, y1: y, x2: x, y2: y + h, stroke: INK, 'stroke-width': 1 }),
  ];
  const xtick = (v: number, t: string, anchor: 'start' | 'middle' | 'end' = 'middle') => [
    svg('line', { x1: X(v), y1: y + h, x2: X(v), y2: y + h + 4, stroke: INK, 'stroke-width': 1 }),
    soft(X(v), y + h + 17, t, { anchor }),
  ];
  return { X, Y, frame, xtick };
}

const lightChart = () => {
  const art = ground(250);
  const b = box(PAD + 4, 44, W - 2 * PAD - 8, 150, [2, 2000], [-6, 20], true);
  const along = (k: 'sun' | 'shade') => Array.from({ length: 61 }, (_, i): P => {
    const l = 2 * 10 ** (i / 20);
    return [b.X(l), b.Y(Math.max(-6, net(k, l)))];
  });
  const zero = b.Y(0);
  const out: SVGElement[] = [
    ink(PAD, 22, 'Sugar a leaf gains, against light', { as: 'title' }),
    svg('rect', { x: b.X(2), y: zero, width: b.X(2000) - b.X(2), height: b.Y(-6) - zero, fill: COL.co2, opacity: 0.12 }),
    svg('line', { x1: b.X(2), y1: zero, x2: b.X(2000), y2: zero, stroke: INK, 'stroke-width': 0.9, 'stroke-dasharray': '4 3' }),
    soft(b.X(2) + 6, zero + 32, 'losing'),
    ...b.frame,
    ...b.xtick(2, '0.1%', 'start'), ...b.xtick(20, '1%'), ...b.xtick(200, '10%'), ...b.xtick(2000, 'full sun', 'end'),
    soft(W / 2, 240, 'light, each step ten times brighter', { anchor: 'middle' }),
    ...curve(along('shade'), LEAVES.shade.color), ...curve(along('sun'), LEAVES.sun.color),
    ink(b.X(1400), b.Y(net('sun', 1400)) - 9, 'sun leaf', { anchor: 'end' }),
    ink(b.X(1400), b.Y(net('shade', 1400)) - 9, 'shade leaf', { anchor: 'end', color: deep(COL.leaf) }),
  ];
  // Where each breaks even: its compensation point.
  for (const [k, dy] of [['shade', -46], ['sun', 30]] as const) {
    const x = b.X(breakEven(k));
    out.push(svg('circle', { cx: x, cy: zero, r: 4, fill: k === 'sun' ? COL.light : COL.leaf, stroke: INK, 'stroke-width': 1.2 }),
      svg('line', { x1: x, y1: zero + (dy < 0 ? -5 : 5), x2: x, y2: zero + dy * 0.6, stroke: INK, 'stroke-width': 0.9 }),
      soft(x + 4, zero + dy + (dy < 0 ? 6 : 0), `${k} leaf breaks even`, { anchor: k === 'sun' ? 'start' : 'start' }));
  }
  art.svg.append(...out);
  label(art, 'A sun leaf and a shade leaf: the shade leaf breaks even in dimmer light, the sun leaf gains far more in bright light');
  return art.node;
};

const actionChart = () => {
  const art = ground(238);
  const b = box(PAD + 4, 44, W - 2 * PAD - 8, 130, [400, 700], [0, 1.05]);
  const along = (alga: 'green' | 'red') => Array.from({ length: 61 }, (_, i): P => [b.X(400 + i * 5), b.Y(uses(alga, 400 + i * 5))]);
  const strip = Array.from({ length: 60 }, (_, i) => svg('rect', { x: b.X(400 + i * 5), y: 182, width: b.X(405) - b.X(400) + 0.6, height: 12, fill: hue(402 + i * 5) }));
  art.svg.append(
    ink(PAD, 22, 'How well each color drives photosynthesis', { as: 'title' }),
    ...b.frame, ...strip,
    svg('rect', { x: b.X(400), y: 182, width: b.X(700) - b.X(400), height: 12, fill: 'none', stroke: INK, 'stroke-width': 0.8 }),
    ...[[450, 'blue'], [530, 'green'], [665, 'red']].map(([nm, t]) => soft(b.X(nm as number), 210, t as string, { anchor: 'middle' })),
    ...[400, 500, 600, 700].map((nm) => soft(b.X(nm), 228, nm === 700 ? '700 nm' : String(nm), { anchor: nm === 400 ? 'start' : nm === 700 ? 'end' : 'middle' })),
    ...curve(along('red'), COL.red), ...curve(along('green'), COL.leaf),
    ink(b.X(438) + 10, b.Y(0.97) + 2, 'green alga', { color: deep(COL.leaf) }),
    ink(b.X(560) - 2, b.Y(0.99) - 4, 'red seaweed', { anchor: 'middle', color: deep(COL.red) }),
  );
  label(art, 'Action spectra: a green alga uses blue and red light most, a red seaweed uses green');
  return art.node;
};

const poresChart = () => {
  const rowH = 44;
  const top = 44;
  const art = ground(top + KINDS.length * (rowH + 10) + 34);
  const [x0, x1] = [PAD + 40, W - PAD];
  const X = (h: number) => x0 + (h / 24) * (x1 - x0);
  const out: SVGElement[] = [ink(PAD, 22, 'When the pores are open, hot dry day', { as: 'title' })];
  // Night, the same on every row.
  const bottom = top + KINDS.length * (rowH + 10) - 10;
  for (const [a, b] of [[0, 6], [18, 24]]) out.push(svg('rect', { x: X(a), y: top - 4, width: X(b) - X(a), height: bottom - top + 8, fill: '#1d3d2d', opacity: 0.13 }));
  KINDS.forEach((k, i) => {
    const y = top + i * (rowH + 10);
    const floor = y + rowH;
    const pts = Array.from({ length: 97 }, (_, j) => `L${X(j / 4).toFixed(1)},${(floor - pores(k, j / 4 - 0.001) * rowH * 0.95).toFixed(1)}`).join(' ');
    out.push(svg('path', { d: `M${X(0)},${floor} ${pts} L${X(24)},${floor} Z`, fill: COL.leaf, 'fill-opacity': 0.55, stroke: deep(COL.leaf), 'stroke-width': 1.6 }),
      svg('line', { x1: X(0), y1: floor, x2: X(24), y2: floor, stroke: INK, 'stroke-width': 1 }),
      ink(PAD, floor - rowH / 2 + 5, k, { as: 'title' }));
  });
  for (const [h, t] of [[0, 'midnight'], [6, '6 am'], [12, 'noon'], [18, '6 pm'], [24, 'midnight']] as const) {
    out.push(soft(X(h), bottom + 22, t, { anchor: h === 0 ? 'start' : h === 24 ? 'end' : 'middle' }));
  }
  art.svg.append(...out);
  label(art, 'C3 and C4 plants open their pores by day, CAM plants by night');
  return art.node;
};

const CURVES: Record<string, () => HTMLElement> = { light: lightChart, action: actionChart, pores: poresChart };

const curves: PlateDrawing = (o) => {
  const make = CURVES[str(o.model)];
  if (!make) throw new Error(`no chart called ${str(o.model)}`);
  return make();
};

// ---- bars -----------------------------------------------------------------------------------------

const fmt = (v: number) => (Number.isInteger(v) ? v.toLocaleString('en-US') : String(v));

const bars: PlateDrawing = (o) => {
  const rows = list(o.rows);
  const [min, max] = [num(o.min, 0), num(o.max, Math.max(...rows.map((r) => num(r.value)), 1))];
  const unit = str(o.unit);
  const foot = str(o.foot) ? broken(str(o.foot), fits(W - 2 * PAD)) : [];
  const [x0, x1] = [PAD, W - PAD];
  const X = (v: number) => x0 + ((v - min) / (max - min)) * (x1 - x0);
  const tall = rows.map((r) => (str(r.note) ? 64 : 48));
  const top = 40;
  const axisY = top + tall.reduce((a, b) => a + b, 0) + 4;
  const ticks = Array.isArray(o.ticks) ? o.ticks.map(Number) : [min, max];
  const h = axisY + 26 + foot.length * 16 + (foot.length ? 8 : 0);
  const art = ground(h);
  const out: SVGElement[] = [ink(PAD, 22, str(o.title), { as: 'title' })];
  for (const t of ticks) out.push(svg('line', { x1: X(t), y1: top, x2: X(t), y2: axisY, stroke: INK, 'stroke-width': 0.6, opacity: 0.18 }));
  let y = top;
  rows.forEach((r, i) => {
    const c = color(r.color);
    const [a, b] = r.from !== undefined ? [num(r.from), num(r.value)] : [min, num(r.value)];
    const bw = Math.max(3, X(b) - X(a));
    const words = str(r.label, `${fmt(num(r.value))}${unit ? ` ${unit}` : ''}`);
    // The value goes after the bar, else before it, else inside its end.
    const need = words.length * 7 + 10;
    const after = x1 - (X(a) + bw) >= need;
    const before = !after && X(a) - x0 >= need;
    out.push(ink(PAD, y + 14, str(r.name)),
      svg('rect', { x: X(a), y: y + 21, width: bw, height: 15, fill: c, 'fill-opacity': 0.62, stroke: deep(c), 'stroke-width': 1.2, rx: 1.5 }),
      after ? ink(X(a) + bw + 6, y + 33, words, { color: deep(c) }) : before ? ink(X(a) - 6, y + 33, words, { anchor: 'end', color: deep(c) }) : ink(X(a) + bw - 6, y + 33, words, { anchor: 'end', color: INK }));
    if (str(r.note)) out.push(soft(PAD, y + 54, str(r.note)));
    y += tall[i];
  });
  out.push(svg('line', { x1: x0, y1: axisY, x2: x1, y2: axisY, stroke: INK, 'stroke-width': 1 }));
  ticks.forEach((t, i) => out.push(soft(X(t), axisY + 16, `${fmt(t)}${i === ticks.length - 1 && unit ? ` ${unit}` : ''}`, { anchor: i === 0 && X(t) - x0 < 12 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle' })));
  foot.forEach((t, i) => out.push(soft(PAD, axisY + 42 + i * 16, t)));
  art.svg.append(...out);
  label(art, `${str(o.title)}: ${rows.map((r) => `${str(r.name)} ${str(r.label, fmt(num(r.value)))}`).join('; ')}`);
  return art.node;
};

// ---- flow -----------------------------------------------------------------------------------------

const flow: PlateDrawing = (o) => {
  const steps = list(o.steps);
  const loop = str(o.loop);
  const [x0, x1] = [PAD, W - PAD - (loop ? 34 : 0)];
  const lines = steps.map((s) => (str(s.note) ? broken(str(s.note), fits(x1 - x0 - 24)) : []));
  const boxH = lines.map((l) => 30 + l.length * 15);
  const gap = 22;
  const top = str(o.title) ? 40 : 14;
  const h = top + boxH.reduce((a, b) => a + b, 0) + gap * (steps.length - 1) + 14;
  const art = ground(h);
  const out: SVGElement[] = str(o.title) ? [ink(PAD, 24, str(o.title), { as: 'title' })] : [];
  let y = top;
  const mids: number[] = [];
  steps.forEach((s, i) => {
    const c = color(s.color, COL.soft);
    out.push(svg('rect', { x: x0, y, width: x1 - x0, height: boxH[i], rx: 6, fill: c, 'fill-opacity': 0.16, stroke: deep(c), 'stroke-width': 1.3 }),
      ink(x0 + 12, y + 20, str(s.name), { color: deep(c) }),
      ...lines[i].map((t, j) => soft(x0 + 12, y + 37 + j * 15, t)));
    mids.push(y + boxH[i] / 2);
    y += boxH[i];
    if (i < steps.length - 1) {
      const cx = (x0 + x1) / 2;
      out.push(svg('line', { x1: cx, y1: y + 3, x2: cx, y2: y + gap - 3, stroke: INK, 'stroke-width': 1.6 }), head(cx, y + gap - 3, 90));
      y += gap;
    }
  });
  if (loop) {
    // Back from the last step to the first, round the right-hand side.
    const [a, b] = [mids[mids.length - 1], mids[Math.max(0, Math.min(mids.length - 1, num(o.loopTo, 0)))]];
    const xr = x1 + 18;
    out.push(svg('path', { d: `M${x1 + 2},${a} H${xr} V${b} H${x1 + 5}`, fill: 'none', stroke: INK, 'stroke-width': 1.6 }), head(x1 + 4, b, 180));
    const t = soft(xr + 12, (a + b) / 2, loop, { anchor: 'middle' });
    t.setAttribute('transform', `rotate(90 ${xr + 12} ${(a + b) / 2})`);
    out.push(t);
  }
  art.svg.append(...out);
  label(art, steps.map((s) => `${str(s.name)}${str(s.note) ? `: ${str(s.note)}` : ''}`).join(', then ') + (loop ? `, and round again (${loop})` : ''));
  return art.node;
};

// ---- table ----------------------------------------------------------------------------------------

/** Words, with any part written *like this* in italics. */
function cellText(x: number, y: number, t: string, say: typeof ink, o: Parameters<typeof ink>[3] = {}): SVGElement {
  const parts = t.split(/(\*[^*]+\*)/).filter(Boolean);
  const el = say(x, y, parts.length === 1 && !/^\*.*\*$/.test(t) ? t : '', o);
  if (el.textContent) return el;
  for (const p of parts) {
    const italic = /^\*.*\*$/.test(p);
    const span = svg('tspan', italic ? { 'font-style': 'italic' } : {});
    span.textContent = italic ? p.slice(1, -1) : p;
    el.append(span);
  }
  return el;
}

const table: PlateDrawing = (o) => {
  const head = strs(o.head);
  const colors = strs(o.colors);
  const rowColors = strs(o.rowColors);
  const rows = (Array.isArray(o.rows) ? o.rows : []).map(strs);
  const n = Math.max(head.length, ...rows.map((r) => r.length - 1), 1);
  const labelW = num(o.labelWidth, rows.some((r) => r[0]) ? 96 : 0);
  // Column widths, as shares of what the labels leave.
  const shares = Array.isArray(o.widths) ? o.widths.map(Number) : Array.from({ length: n }, () => 1);
  const total = shares.reduce((a, b) => a + b, 0) || 1;
  const widths = Array.from({ length: n }, (_, j) => ((shares[j] ?? 1) / total) * (W - 2 * PAD - labelW));
  const top = str(o.title) ? 38 : 12;
  const headH = head.length ? 30 : 0;
  // Each cell broken into lines that fit its column; a row is as tall as its tallest cell.
  const cells = rows.map((r) => r.slice(1).map((t, j) => (/^\*.*\*$/.test(t) ? [t] : broken(t, fits(widths[j] - 10)))));
  const labels = rows.map((r) => (/^\*.*\*$/.test(r[0] ?? '') ? [r[0]] : broken(r[0] ?? '', fits(labelW - 8))));
  const step = 16;
  const rowH = cells.map((c, i) => 16 + step * Math.max(1, labels[i].length, ...c.map((l) => l.length)));
  const foot = str(o.foot) ? broken(str(o.foot), fits(W - 2 * PAD)) : [];
  const h = top + headH + rowH.reduce((a, b) => a + b, 0) + 10 + (foot.length ? 8 + foot.length * 16 : 0);
  const art = ground(h);
  const out: SVGElement[] = str(o.title) ? [ink(PAD, 24, str(o.title), { as: 'title' })] : [];
  const cx = (j: number) => PAD + labelW + widths.slice(0, j).reduce((a, b) => a + b, 0) + 6;
  head.forEach((t, j) => {
    const c = colors[j] ? color(colors[j]) : INK;
    out.push(svg('rect', { x: cx(j) - 6, y: top, width: widths[j] - 4, height: headH - 6, rx: 4, fill: c, 'fill-opacity': colors[j] ? 0.2 : 0.06 }),
      cellText(cx(j), top + 17, t, ink, { color: colors[j] ? deep(c) : INK }));
  });
  let y = top + headH;
  rows.forEach((_r, i) => {
    if (i > 0 || head.length) out.push(svg('line', { x1: PAD, y1: y, x2: W - PAD, y2: y, stroke: INK, 'stroke-width': 0.8, opacity: 0.22 }));
    labels[i].forEach((t, k) => out.push(cellText(PAD, y + 20 + k * step, t, ink, rowColors[i] ? { color: deep(color(rowColors[i])) } : {})));
    cells[i].forEach((ls, j) => ls.forEach((t, k) => out.push(cellText(cx(j), y + 20 + k * step, t, o.bold ? ink : soft, { color: INK }))));
    y += rowH[i];
  });
  foot.forEach((t, i) => out.push(soft(PAD, y + 20 + i * 16, t)));
  art.svg.append(...out);
  label(art, [head.join(', '), ...rows.map((r) => r.filter(Boolean).join(': '))].filter(Boolean).join('; '));
  return art.node;
};

// ---- cells ----------------------------------------------------------------------------------------

const cells: PlateDrawing = () => {
  const art = ground(250, true);
  const { cream, pale } = LOOK;
  const one = (cx: number, swollen: boolean, seed: number): SVGElement[] => {
    const wall = outline(cx, 112, 112, 120, seed, 0.75, 0.04);
    const inner = swollen ? outline(cx, 112, 100, 108, seed + 1, 0.75, 0.04) : outline(cx, 112, 62, 70, seed + 2, 0.3, 0.08);
    const vac = swollen ? outline(cx + 4, 114, 70, 76, seed + 3, 0.5, 0.05) : outline(cx + 2, 113, 34, 40, seed + 4, 0.3, 0.06);
    const arrows: SVGElement[] = [];
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const [ax, ay] = [cx + dx * 84, 112 + dy * 82];
      const [bx, by] = [cx + dx * 64, 112 + dy * 68];
      const [from, to] = swollen ? [[ax, ay], [bx, by]] : [[bx, by], [ax, ay]];
      const deg = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
      arrows.push(svg('line', { x1: from[0], y1: from[1], x2: to[0], y2: to[1], stroke: '#a9ddf4', 'stroke-width': 2 }), head(to[0], to[1], deg, '#a9ddf4', 5));
    }
    return [
      wash(through(wall, true), '#cfe3b8', 0.12), inked(wall, '#e9f0d6', 2.2, true),
      wash(through(inner, true), COL.leaf, 0.55), inked(inner, '#cfe3b8', 1.1, true),
      wash(through(vac, true), COL.water, 0.45), inked(vac, '#a9ddf4', 1, true),
      ...arrows,
    ];
  };
  art.svg.append(
    ...one(92, true, 3), ...one(268, false, 9),
    cream(92, 206, 'Fresh water', { anchor: 'middle' }), pale(92, 222, 'water flows in, the cell', { anchor: 'middle' }), pale(92, 237, 'presses on its wall: turgor', { anchor: 'middle' }),
    cream(268, 206, 'Saltier than the sap', { anchor: 'middle' }), pale(268, 222, 'water flows out, the cell', { anchor: 'middle' }), pale(268, 237, 'pulls from its wall', { anchor: 'middle' }),
    pale(268, 30, 'wall', { anchor: 'middle' }), pale(92, 30, 'wall', { anchor: 'middle' }),
  );
  label(art, 'A plant cell in fresh water, swollen against its wall, and in salty water, shrunk away from it');
  return art.node;
};

// ---- spiral ---------------------------------------------------------------------------------------

const GOLDEN = 137.508;

const spiral: PlateDrawing = () => {
  const art = ground(300);
  const [cx, cy, R, n] = [122, 160, 116, 89];
  // Leaf k at k times the golden angle, its distance growing as the tip grows: the oldest outermost.
  const at = (k: number): P => {
    const a = ((k * GOLDEN - 90) * Math.PI) / 180;
    const r = R * Math.sqrt((k + 0.6) / n);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const runs = (step: number, c: string) => Array.from({ length: step }, (_, s) => {
    const pts: P[] = [];
    // Only the outer leaves, where the runs read as spirals.
    for (let k = s + step * Math.ceil(Math.max(0, 22 - s) / step); k < n; k += step) pts.push(at(k));
    return svg('path', { d: `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')}`, fill: 'none', stroke: c, 'stroke-width': 1.4, opacity: 0.85 });
  });
  const dots = Array.from({ length: n }, (_, k) => {
    const [x, y] = at(k);
    const r = 2.2 + 4.6 * Math.sqrt(k / n);
    return svg('circle', { cx: x, cy: y, r, fill: COL.leaf, 'fill-opacity': 0.6, stroke: INK, 'stroke-width': 0.8 });
  });
  // The angle itself, beside it.
  const [ax, ay, ar] = [292, 84, 36];
  const ray = (deg: number) => [ax + ar * Math.cos(((deg - 90) * Math.PI) / 180), ay + ar * Math.sin(((deg - 90) * Math.PI) / 180)];
  const [bx, by] = ray(GOLDEN);
  art.svg.append(
    ...runs(8, deep(COL.sugar)), ...runs(13, deep(COL.water)), ...dots,
    svg('circle', { cx: ax, cy: ay, r: ar, fill: 'none', stroke: INK, 'stroke-width': 0.8, opacity: 0.4 }),
    svg('path', { d: `M${ax},${ay - ar} L${ax},${ay} L${bx.toFixed(1)},${by.toFixed(1)}`, fill: 'none', stroke: INK, 'stroke-width': 1.5 }),
    svg('path', { d: `M${ax},${ay - 16} A16,16 0 0 1 ${(ax + 16 * Math.sin((GOLDEN * Math.PI) / 180)).toFixed(1)},${(ay - 16 * Math.cos((GOLDEN * Math.PI) / 180)).toFixed(1)}`, fill: 'none', stroke: deep(COL.heat), 'stroke-width': 1.6 }),
    svg('circle', { cx: ax, cy: ay - ar, r: 5, fill: COL.leaf, stroke: INK, 'stroke-width': 1 }), svg('circle', { cx: bx, cy: by, r: 5, fill: COL.leaf, stroke: INK, 'stroke-width': 1 }),
    ink(ax, ay + ar + 20, '137.5°', { as: 'title', anchor: 'middle', color: deep(COL.heat) }),
    soft(ax, ay + ar + 36, 'from one leaf', { anchor: 'middle' }), soft(ax, ay + ar + 51, 'to the next', { anchor: 'middle' }),
    ink(246, 236, '8 spirals', { color: deep(COL.sugar) }), soft(246, 252, 'one way'),
    ink(246, 274, '13 the other', { color: deep(COL.water) }),
  );
  label(art, 'Leaves set 137.5 degrees apart fall into 8 spirals one way and 13 the other');
  return art.node;
};

// ---- clone ----------------------------------------------------------------------------------------

const clone: PlateDrawing = () => {
  const art = ground(300);
  const top = 232;
  // Trunks of every age along the one root: height, and how far along.
  const trunks: [number, number][] = [[52, 150], [96, 118], [136, 0], [178, 120], [222, 70], [262, 138], [306, 26]];
  const out: SVGElement[] = [...soil(0, top, W, 74)];
  // The root: one long ribbon under all of them.
  const root: P[] = [[14, top + 30], [80, top + 26], [150, top + 34], [220, top + 28], [290, top + 33], [346, top + 27]];
  out.push(svg('path', { d: through(root), fill: 'none', stroke: INK, 'stroke-width': 7, 'stroke-linecap': 'round' }), svg('path', { d: through(root), fill: 'none', stroke: COL.wood, 'stroke-width': 4.6, 'stroke-linecap': 'round' }));
  for (const [x, tall] of trunks) {
    out.push(svg('path', { d: `M${x},${top + 29} V${top}`, stroke: COL.wood, 'stroke-width': 2.4 }));
    if (!tall) {
      // A sucker, just up.
      out.push(...shape([[x - 1.5, top], [x - 1.5, top - 14], [x + 1.5, top - 14], [x + 1.5, top]], COL.leaf, 0.6, 1));
      continue;
    }
    const w = 4 + tall / 40;
    out.push(...shape([[x - w / 2, top], [x - w / 2 + 1, top - tall], [x + w / 2 - 1, top - tall], [x + w / 2, top]], '#f3f1e6', 0.95, 1.3),
      ...shape(outline(x, top - tall - 4, 20 + tall / 7, 22 + tall / 5, x, 0.1, 0.14), COL.leaf, 0.5, 1.2));
  }
  out.push(
    ink(PAD, 22, 'One clone, one set of genes', { as: 'title' }),
    ink(W - PAD, top + 56, 'one root system joins every trunk', { anchor: 'end', color: '#fbf8f1' }),
    soft(136, top - 22, 'sucker', { anchor: 'middle' }),
    soft(W - PAD, 22, 'not to scale', { anchor: 'end' }),
    soft(178, top - 172, 'a trunk lives', { anchor: 'middle' }), soft(178, top - 158, 'about a century', { anchor: 'middle' }),
  );
  art.svg.append(...out);
  label(art, 'An aspen clone: trunks of many ages rising as suckers from one root system');
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { still, curves, bars, flow, table, cells, spiral, clone };
