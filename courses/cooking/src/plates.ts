// The field guide's plates (Didactics field-guide.ts): a page of a kitchen
// reference card for each lesson, drawn in code in the course's gouache look
// (figures/look.ts), so a plate costs no image file. Four kinds, each fed by
// the lesson's JSON:
//
// `scale`: a number line (temperature, pH, percent) with the ranges and the
// marks the lesson names. With `heat`, the line is painted in the heat ramp,
// so a temperature reads in the same colors as the figures; `food` on a mark
// draws that food from the pH ladder.
// `bars`: a true bar chart on one axis, a bar per thing (or a span, with
// `from`), in the palette's colors.
// `steps`: an order of work, top to bottom, a numbered dab per step.
// `tiles`: two to six things side by side, each a gouache shape with its
// name and what tells it apart; `join` puts a + or "vs" between a pair.
//
// Colors are COL keys from figures/kit.ts (water, oil, salt, hot ...), so a
// color means here what it means in the lessons; "heat:0.6" is a point on
// the heat ramp.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { mix } from '../../../models/diagram-art/src/paint';
import { COL } from './figures/kit';
import { LOOK, dab, heat, heatGradient } from './figures/look';
import { foodIcon, type FoodName } from './figures/ph-foods';
import { FOODS } from './figures/ph-ladder';

// 360 units wide: at a phone's 300 px the notes still come out near 12 px.
const W = 360;
const PAD = 18;

type Rec = Record<string, unknown>;
const list = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter((x): x is Rec => !!x && typeof x === 'object') : []);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);

/** A COL key, "heat:f" for the heat ramp, or a color as it is. */
function color(v: unknown, d: string = COL.steel): string {
  const s = str(v);
  if (!s) return d;
  if (s.startsWith('heat:')) return heat(Number(s.slice(5)));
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

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
// The words: the course's inks, a size up from the figures' four voices, since a plate is shown small.
const SIZE = { title: [17, 700, 'var(--head)'], name: [14.5, 700, 'var(--font)'], note: [13.5, 500, 'var(--font)'] } as const;
function say(x: number, y: number, t: string, as: keyof typeof SIZE, anchor: 'start' | 'middle' | 'end', c: string): SVGElement {
  const [size, weight, family] = SIZE[as];
  const e = svg('text', { x: x.toFixed(1), y: y.toFixed(1), 'text-anchor': anchor, fill: c });
  e.style.cssText = `font:${weight} calc(${size}px * var(--type, 1)) ${family}`;
  e.textContent = t;
  return e;
}
const ink = (x: number, y: number, t: string, as: 'title' | 'name' | 'note' = 'name', anchor: 'start' | 'middle' | 'end' = 'start', c?: string) =>
  say(x, y, t, as, anchor, c ?? LOOK.color.ink);
const soft = (x: number, y: number, t: string, anchor: 'start' | 'middle' | 'end' = 'start') => say(x, y, t, 'note', anchor, LOOK.color.soft);

/** A rounded block as a path. */
const block = (x: number, y: number, w: number, h: number, r = 4) =>
  `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;
const disc = (cx: number, cy: number, r: number) => `M${cx - r},${cy} a${r},${r} 0 1 1 ${2 * r},0 a${r},${r} 0 1 1 ${-2 * r},0 Z`;

let ids = 0;

// ---------------------------------------------------------------- scale

const scale: PlateDrawing = (o) => {
  const [from, to] = [num(o.from), num(o.to, 100)];
  const unit = str(o.unit);
  const bands = list(o.bands);
  // `foods`: the pH ladder's foods, at the pH the lesson's figure gives them.
  const marks = [...list(o.marks), ...(Array.isArray(o.foods) ? (o.foods as unknown[]).map(String) : []).flatMap((name, i) => {
    const f = FOODS.find((x) => x.name === name);
    const lv = Array.isArray(o.foodLevels) ? num((o.foodLevels as unknown[])[i]) : i % 2;
    const label = Array.isArray(o.foodLabels) ? str((o.foodLabels as unknown[])[i], f?.name) : f?.name;
    return f ? [{ at: f.ph, label, food: f.name, level: lv } as Rec] : [];
  })];
  const rows = Math.max(0, ...bands.map((b) => num(b.row))) + (bands.length ? 1 : 0);
  const levels = Math.max(0, ...marks.map((m) => num(m.level))) + 1;
  const foods = marks.some((m) => m.food);
  const [x0, x1] = [PAD + 6, W - PAD - 6];
  const at = (v: number) => x0 + ((Math.max(from, Math.min(to, v)) - from) / (to - from)) * (x1 - x0);
  const top = 16 + (foods ? 40 : 0);
  const axisY = top + rows * 40 + 10;
  // A short unit rides on the last number; a long one goes under the scale.
  const short = unit.length <= 3;
  const h = axisY + 44 + levels * 32 + (marks.some((m) => m.note) ? 14 : 0) + (unit && !short ? 18 : 0);
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const g = art.svg;

  // The ranges, as gouache blocks above the line, each with its name.
  for (const b of bands) {
    const [a, z] = [at(num(b.from)), at(num(b.to))];
    const y = top + num(b.row) * 40;
    const c = color(b.color);
    g.append(dab(block(a, y + 16, Math.max(6, z - a), 16, 3), c, '', 1.6));
    const label = str(b.label);
    const mid = (a + z) / 2;
    const anchor = mid < x0 + 60 ? 'start' : mid > x1 - 60 ? 'end' : 'middle';
    g.append(ink(anchor === 'start' ? a : anchor === 'end' ? z : mid, y + 11, label, 'note', anchor, LOOK.deep(c)));
  }

  // The line itself: painted in the heat ramp, or plain.
  const hr = Array.isArray(o.heat) ? (o.heat as unknown[]).map(Number) : null;
  if (hr) {
    const id = `plate-heat-${++ids}`;
    g.append(svg('defs', {}, heatGradient(id, [x0, 0], [x1, 0], (k) => (from + k * (to - from) - hr[0]) / (hr[1] - hr[0]))));
    g.append(svg('rect', { x: x0 - 4, y: axisY - 6, width: x1 - x0 + 8, height: 12, rx: 6, fill: `url(#${id})` }));
  } else {
    g.append(svg('rect', { x: x0 - 4, y: axisY - 4, width: x1 - x0 + 8, height: 8, rx: 4, fill: mix(LOOK.paper[1], COL.ink, 0.22) }));
  }
  const step = num(o.step, (to - from) / 5);
  for (let v = from; v <= to + 1e-9; v += step) {
    const x = at(v);
    g.append(svg('line', { x1: x, y1: axisY + 7, x2: x, y2: axisY + 12, stroke: COL.soft, 'stroke-width': 1.2, 'stroke-linecap': 'round' }));
    const last = v + step > to + 1e-9;
    g.append(last && unit && short ? soft(x + 6, axisY + 25, `${fmt(v)} ${unit}`, 'end') : soft(x, axisY + 25, fmt(v), 'middle'));
  }
  if (unit && !short) g.append(soft(x1 + 4, h - 10, unit, 'end'));

  // The marks, pinned to the line, their names below it.
  for (const m of marks) {
    const x = at(num(m.at));
    const lv = num(m.level);
    const c = color(m.color, COL.ink);
    const y = axisY + 48 + lv * 32;
    g.append(svg('line', { x1: x, y1: axisY + 31, x2: x, y2: y - 13, stroke: COL.ink, 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.7 }));
    g.append(svg('circle', { cx: x, cy: axisY, r: 4.2, fill: c, stroke: LOOK.paper[0], 'stroke-width': 1.6 }));
    const anchor = (str(m.anchor) || (x < x0 + 50 ? 'start' : x > x1 - 50 ? 'end' : 'middle')) as 'start' | 'middle' | 'end';
    const tx = anchor === 'start' ? x - 4 : anchor === 'end' ? x + 4 : x;
    g.append(ink(tx, y, str(m.label), 'name', anchor));
    if (m.note) g.append(soft(tx, y + 14, str(m.note), anchor));
    if (m.food) {
      const icon = foodIcon(str(m.food) as FoodName);
      icon.setAttribute('transform', `translate(${x} 30) scale(1.2)`);
      g.append(icon, svg('line', { x1: x, y1: 46, x2: x, y2: axisY - 8, stroke: COL.ink, 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: 0.5 }));
    }
  }
  g.setAttribute('aria-label', str(o.label, `A scale from ${from} to ${to} ${unit}`));
  return art.node;
};

// ---------------------------------------------------------------- bars

const bars: PlateDrawing = (o) => {
  const items = list(o.bars).slice(0, 7);
  const max = num(o.max, Math.max(1, ...items.map((b) => num(b.value))));
  const min = num(o.min);
  const unit = str(o.unit);
  const [x0, x1] = [PAD, W - PAD - 56];
  const at = (v: number) => x0 + ((v - min) / (max - min)) * (x1 - x0);
  const rowH = 48;
  const top = 14;
  const h = top + items.length * rowH + 52;
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const g = art.svg;
  const base = top + items.length * rowH + 4;
  const step = num(o.step, (max - min) / 4);
  for (let v = min; v <= max + 1e-9; v += step) {
    const x = at(v);
    g.append(svg('line', { x1: x, y1: top + 4, x2: x, y2: base, stroke: COL.grid, 'stroke-width': 1 }));
    g.append(soft(x, base + 16, fmt(v), 'middle'));
  }
  if (unit) g.append(soft(W - PAD, base + 34, unit, 'end'));
  for (const m of list(o.lines)) {
    const x = at(num(m.at));
    g.append(svg('line', { x1: x, y1: top, x2: x, y2: base, stroke: COL.ink, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', 'stroke-linecap': 'round' }));
  }
  items.forEach((b, i) => {
    const y = top + i * rowH;
    const c = color(b.color);
    const [a, z] = [at(b.from === undefined ? min : num(b.from)), at(num(b.value))];
    g.append(ink(x0, y + 15, str(b.name), 'name'));
    g.append(dab(block(a, y + 21, Math.max(4, z - a), 20, 3), c, '', 1.6));
    const tag = str(b.tag, b.from === undefined ? fmt(num(b.value)) : `${fmt(num(b.from))} to ${fmt(num(b.value))}`);
    g.append(soft(z + 6, y + 36, tag));
  });
  g.setAttribute('aria-label', str(o.label, 'A bar chart'));
  return art.node;
};

// ---------------------------------------------------------------- steps

const steps: PlateDrawing = (o) => {
  const items = list(o.steps).slice(0, 7);
  const cx = PAD + 20;
  const tx = cx + 30;
  const notes = items.map((s) => wrap(str(s.note), Math.floor((W - tx - PAD) / 7)));
  const rowH = notes.map((n) => Math.max(48, 30 + n.length * 16));
  const ys = rowH.map((_, i) => 10 + rowH.slice(0, i).reduce((a, b) => a + b, 0));
  const h = 14 + rowH.reduce((a, b) => a + b, 0);
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const g = art.svg;
  const at = (i: number) => ys[i] + 22;
  if (items.length > 1) g.append(svg('line', { x1: cx, y1: at(0), x2: cx, y2: at(items.length - 1), stroke: COL.soft, 'stroke-width': 1.3, 'stroke-dasharray': '1 5', 'stroke-linecap': 'round' }));
  items.forEach((s, i) => {
    const cy = at(i);
    const c = color(s.color);
    g.append(dab(disc(cx, cy, 16), c, `M${cx - 10},${cy - 3} A11,11 0 0 1 ${cx - 4},${cy - 10}`));
    g.append(ink(cx, cy + 6, String(i + 1), 'title', 'middle', LOOK.color.cream));
    g.append(ink(tx, cy + (notes[i].length ? -2 : 5), str(s.name), 'name'));
    notes[i].forEach((l, j) => g.append(soft(tx, cy + 15 + j * 16, l)));
  });
  g.setAttribute('aria-label', str(o.label, items.map((s) => str(s.name)).join(', then ')));
  return art.node;
};

// ---------------------------------------------------------------- tiles

/** The shapes a tile can take, about 64 units across, round (0, 0). */
const SHAPES: Record<string, string> = {
  disc: disc(0, 0, 30),
  drop: 'M0,-34 C10,-18 26,-4 26,10 C26,25 14,32 0,32 C-14,32 -26,25 -26,10 C-26,-4 -10,-18 0,-34 Z',
  leaf: 'M-30,24 C-30,-8 -8,-30 30,-30 C30,8 8,30 -30,24 Z',
  block: block(-30, -24, 60, 48, 6),
  bean: 'M-30,2 C-30,-18 -10,-24 4,-18 C12,-14 18,-24 28,-12 C36,0 26,24 0,24 C-20,24 -30,16 -30,2 Z',
  bowl: 'M-34,-6 H34 C32,16 18,28 0,28 C-18,28 -32,16 -34,-6 Z',
  pan: 'M-34,-8 H34 V8 C34,16 28,20 20,20 H-20 C-28,20 -34,16 -34,8 Z',
  pod: 'M-36,10 C-26,-8 -2,-14 20,-14 C30,-14 36,-9 36,-3 C36,3 30,5 22,5 C4,6 -16,16 -36,10 Z',
  jar: 'M-18,-30 H18 V-22 C26,-18 26,-12 26,-6 V26 C26,30 22,32 18,32 H-18 C-22,32 -26,30 -26,26 V-6 C-26,-12 -26,-18 -18,-22 Z',
};
const SHINE: Record<string, string> = {
  disc: 'M-20,-8 A22,22 0 0 1 -8,-20',
  drop: 'M-16,6 C-16,-2 -10,-10 -6,-16',
  leaf: 'M-18,10 C-14,-6 0,-18 16,-20',
  block: 'M-24,12 V-16 Q-24,-18 -20,-18',
  bean: 'M-22,0 C-22,-10 -14,-16 -4,-14',
  bowl: 'M-26,0 C-24,10 -16,18 -8,20',
  pan: 'M-28,-2 V6',
  jar: 'M-20,-2 V22',
  pod: 'M-20,0 C-10,-8 4,-10 16,-10',
};

const tiles: PlateDrawing = (o) => {
  const items = list(o.tiles).slice(0, 6);
  const cols = Math.max(1, Math.min(3, num(o.cols, items.length <= 2 || items.length === 4 ? 2 : 3)));
  const cw = (W - 2 * PAD) / cols;
  const chars = cols === 3 ? 15 : 22;
  const lines = items.map((t) => (Array.isArray(t.lines) ? (t.lines as unknown[]).map(String) : []).flatMap((s) => wrap(s, chars)));
  const rows = Math.ceil(items.length / cols);
  const names = items.map((t) => wrap(str(t.name), cols === 3 ? 13 : 19));
  const tall = (k: number) => names[k].length * 17 + lines[k].length * 16;
  const rowH = (r: number) => 88 + Math.max(0, ...items.slice(r * cols, r * cols + cols).map((_, i) => tall(r * cols + i)));
  const h = 10 + Array.from({ length: rows }, (_, r) => rowH(r)).reduce((a, b) => a + b, 0);
  const art = sheet(W, h, ...LOOK.paper, LOOK.grain);
  const g = art.svg;
  let y = 10;
  for (let r = 0; r < rows; r++) {
    const row = items.slice(r * cols, r * cols + cols);
    const left = PAD + ((cols - row.length) * cw) / 2;
    row.forEach((t, i) => {
      const k = r * cols + i;
      const cx = left + cw * (i + 0.5);
      const cy = y + 40;
      const food = str(t.food);
      if (food) {
        const icon = foodIcon(food as FoodName);
        icon.setAttribute('transform', `translate(${cx} ${cy}) scale(2.7)`);
        g.append(icon);
      } else {
        const shape = SHAPES[str(t.shape, 'disc')] ? str(t.shape, 'disc') : 'disc';
        const part = svg('g', { transform: `translate(${cx} ${cy})` });
        // `coat`: a block in a crust `coat` units thick, `inner` showing through.
        const coat = num(t.coat);
        if (coat) part.append(dab(block(-30 - coat, -22 - coat, 60 + 2 * coat, 44 + 2 * coat, 6 + coat), color(t.color), '', 2), dab(block(-30, -22, 60, 44, 5), color(t.inner, '#f3ecd6'), SHINE.block, 1.4));
        else part.append(dab(SHAPES[shape], color(t.color), SHINE[shape], 2.6));
        g.append(part);
      }
      names[k].forEach((l, j) => g.append(ink(cx, y + 94 + j * 17, l, 'name', 'middle')));
      lines[k].forEach((l, j) => g.append(soft(cx, y + 94 + names[k].length * 17 + j * 16, l, 'middle')));
    });
    const join = str(o.join);
    if (join && row.length === 2) g.append(ink(PAD + cw, y + 47, join, 'title', 'middle', COL.soft));
    y += rowH(r);
  }
  g.setAttribute('aria-label', str(o.label, items.map((t) => str(t.name)).join(', ')));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { scale, bars, steps, tiles };
