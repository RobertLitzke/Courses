// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// field guide for each lesson, drawn in code in the course's own look, so a
// plate costs no image file. Three kinds:
//
// `card`: rows on the gray card, each with a chip of its palette color (or a
// number, `numbered`, for steps done in order) and a name and a note; with
// `columns`, a small table of settings side by side.
//
// `chart`: a true chart on the gray card, `chart` naming which: `wedge` (the
// step wedge of tones a stop apart, with `marks` on it), `scale` (shutter
// times on a log axis, with `bands` of what each range is for), `kelvin` (the
// colors of light from figures/colour.ts, with the places it names), `grain`
// (patches of mid-gray counted from `counts` photons, the grain √N leaves)
// and `openings` (the whole f-number stops as holes, each half the area of
// the one before).
//
// `view`: a drawing of where light goes, `show` naming which: `cone` (a lens
// at a wide and a narrow aperture, and the blur disc each leaves), `angles`
// (the wedge of the world taken in at each focal length, at true angles),
// `parallax` (a deer, a forest edge and two places to stand, from above, to
// scale) and `areas` (the focus areas over a wren behind canes).
//
// The look is the course's (app/figures/look.ts): neutral gray grounds, the
// dark one for light on its way, the gray card for charts and flat drawings;
// colors keep COL's meanings, words in CARD on the card and GLOW in the dark.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { angleOfView, fromEquivalent, P950 } from './core/camera';
import { COL } from './app/figures/kit';
import { CARD, GLOW, LOOK, tone } from './app/figures/look';
import { grainOf, patch, pointer, rule } from './app/figures/strips';
import { PLACES, swatch } from './app/figures/colour';

const W = 360;
const { ink, soft, cream, pale } = LOOK;

type Obj = Record<string, unknown>;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown): string[] => list(v).map(String);
const objs = (v: unknown): Obj[] => list(v).filter((x): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x));
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** A palette key's color, for chips and marks. */
const hue = (k: string): string => (k in COL ? COL[k as keyof typeof COL] : COL.ink);
/** The same key's color dark enough for words on the card. */
const word = (k: string): string => (k in CARD ? CARD[k as keyof typeof CARD] : LOOK.color.ink);

const paper = (h: number) => sheet(W, h, ...LOOK.paper, LOOK.grain);
const dusk = (h: number) => sheet(W, h, ...LOOK.dusk, LOOK.grain);

/** Words broken into lines of at most about `chars` letters. */
function wrap(text: string, chars: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    if (line && (line + ' ' + w).length > chars) {
      out.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(line);
  return out;
}

// ---- card ------------------------------------------------------------------

/** A round chip of a palette color, or a numbered one. */
function chip(key: string, cx: number, cy: number, r: number, n?: number): SVGElement {
  const g = svg('g', {}, svg('circle', { cx, cy, r, fill: hue(key) }));
  if (n !== undefined) {
    const t = svg('text', { x: cx, y: cy + 4.5, 'text-anchor': 'middle', fill: '#f7f5f0' });
    t.style.cssText = 'font:800 calc(13px * var(--type, 1)) var(--head)';
    t.textContent = String(n);
    g.append(t);
  }
  return g;
}

const card: PlateDrawing = (o) => {
  const rows = list(o.rows).map(strs).filter((r) => r.length >= 2);
  const columns = strs(o.columns);
  const numbered = o.numbered === true;
  const out: SVGElement[] = [];
  let y = 12;
  if (columns.length) {
    // A table: a name column, then a column per case.
    const [nameW, x0] = [86, 14];
    const colW = (W - x0 - nameW - 10) / columns.length;
    const chars = Math.floor(colW / 6.7);
    columns.forEach((c, i) => out.push(ink(x0 + nameW + i * colW, y + 14, c, { as: 'title' })));
    y += 26;
    for (const [key, name, ...cells] of rows) {
      const lines = cells.map((c) => wrap(c, chars));
      const tall = 14 + 15 * Math.max(1, ...lines.map((l) => l.length));
      out.push(rule(x0, y, W - 12, y, COL.ink, 1, 0.2));
      out.push(chip(key, x0 + 5, y + 15, 5), ink(x0 + 15, y + 19, name, { color: word(key) }));
      lines.forEach((ls, i) => ls.forEach((l, j) => out.push(soft(x0 + nameW + i * colW, y + 19 + j * 15, l, { color: LOOK.color.ink }))));
      y += tall;
    }
  } else {
    rows.forEach(([key, name, note], i) => {
      const lines = note ? wrap(note, 47) : [];
      const tall = 26 + 15 * lines.length;
      if (i > 0) out.push(rule(12, y, W - 12, y, COL.ink, 1, 0.2));
      out.push(chip(key, 26, y + 18, numbered ? 11 : 9, numbered ? i + 1 : undefined), ink(46, y + 22, name, { color: word(key) }));
      lines.forEach((l, j) => out.push(soft(46, y + 37 + j * 15, l)));
      y += tall + 4;
    });
  }
  const art = paper(y + 8);
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', rows.map((r) => r.slice(1).join(': ')).join('; '));
  return art.node;
};

// ---- chart -----------------------------------------------------------------

/** Tones a stop apart, the meter's mid-gray at 0, with marks over a stop or a span of stops. */
function wedge(o: Obj): Element {
  const [from, to] = [num(o.from, -3), num(o.to, 3)];
  const n = to - from + 1;
  const [x0, cw, wy, wh] = [18, (W - 36) / n, 92, 46];
  const at = (s: number) => x0 + (s - from + 0.5) * cw;
  const art = paper(o.compensation ? 220 : 196);
  const out: SVGElement[] = [];
  for (let s = from; s <= to; s++) {
    out.push(svg('rect', { x: x0 + (s - from) * cw, y: wy, width: cw + 0.3, height: wh, fill: tone(s) }));
    out.push(soft(at(s), wy + wh + 16, s === 0 ? '0' : s > 0 ? `+${s}` : `−${-s}`, { anchor: 'middle', color: LOOK.color.ink }));
  }
  out.push(svg('rect', { x: x0, y: wy, width: n * cw, height: wh, fill: 'none', stroke: COL.ink, 'stroke-width': 1, opacity: 0.4 }));
  out.push(soft(W / 2, wy + wh + 32, 'stops from the meter\'s gray', { anchor: 'middle' }));
  // Marks over the wedge: a pointer at a stop, or a bracket over a span.
  for (const m of objs(o.marks)) {
    const a = num(m.at, 0);
    const b = num(m.to, a);
    const row = num(m.row, 0);
    const ty = 26 + row * 34;
    const anchor = (m.anchor as 'start' | 'middle' | 'end') ?? 'middle';
    const tx = anchor === 'middle' ? (at(a) + at(b)) / 2 : at(a);
    if (b === a) out.push(pointer(at(a), wy - 2, COL.ink), rule(at(a), ty + 18, at(a), wy - 12, COL.ink, 1, 0.5));
    else out.push(svg('path', { d: `M${at(a)},${wy - 4} v-6 H${at(b)} v6`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.5 }), rule((at(a) + at(b)) / 2, ty + 18, (at(a) + at(b)) / 2, wy - 10, COL.ink, 1, 0.5));
    out.push(ink(tx, ty, String(m.label ?? ''), { anchor, color: word(String(m.color ?? 'ink')) }));
    if (m.note) out.push(soft(tx, ty + 14, String(m.note), { anchor }));
  }
  // What the +/− button does, under the wedge.
  if (o.compensation) {
    const y = 210;
    out.push(rule(at(0) - 10, y - 4, at(from) + 4, y - 4, COL.ink, 1.5), svg('path', { d: `M${at(from)},${y - 4} l8,-4 v8z`, fill: COL.ink }));
    out.push(rule(at(0) + 10, y - 4, at(to) - 4, y - 4, COL.ink, 1.5), svg('path', { d: `M${at(to)},${y - 4} l-8,-4 v8z`, fill: COL.ink }));
    out.push(ink(at(0) - 18, y - 10, '− darker', { anchor: 'end' }), ink(at(0) + 18, y - 10, '+ brighter'));
  }
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `A step wedge from ${from} to +${to} stops, ${objs(o.marks).map((m) => String(m.label)).join(', ')}`);
  return art.node;
}

/** "1/250 s", "2 s". */
const time = (t: number): string => (t >= 1 ? `${t} s` : `1/${Math.round(1 / t)}`);

/** Shutter times on a log axis, slow on the left, with a bar for each use. */
function scale(o: Obj): Element {
  const [slow, fast] = [num(o.slow, 2), num(o.fast, 1 / 4000)];
  const [x0, x1] = [20, W - 20];
  const x = (t: number) => x0 + (Math.log(slow / t) / Math.log(slow / fast)) * (x1 - x0);
  const bands = objs(o.bands);
  const ay = 34;
  const h = ay + 30 + bands.length * 40 + 6;
  const art = paper(h);
  const out: SVGElement[] = [rule(x0, ay, x1, ay, COL.ink, 1)];
  for (const t of list(o.ticks).map(Number)) {
    out.push(rule(x(t), ay - 5, x(t), ay + 5, COL.ink, 1), soft(x(t) > x1 - 16 ? x1 + 4 : x(t), ay - 10, time(t), { anchor: x(t) > x1 - 16 ? 'end' : 'middle', color: LOOK.color.ink }));
    out.push(rule(x(t), ay + 5, x(t), h - 8, COL.ink, 1, 0.12));
  }
  out.push(soft(x0, ay + 20, 'slower, more blur', { color: LOOK.color.soft }), soft(x1, ay + 20, 'faster, frozen', { anchor: 'end', color: LOOK.color.soft }));
  bands.forEach((b, i) => {
    const [a, z] = [x(num(b.from, 1)), x(num(b.to, 1))];
    const y = ay + 44 + i * 40;
    const name = String(b.name ?? '');
    // The name over the bar, kept inside the plate.
    const end = a + name.length * 6.9 > x1;
    out.push(svg('rect', { x: a, y: y + 6, width: Math.max(4, z - a), height: 12, rx: 6, fill: COL.time, opacity: 0.85 }));
    out.push(ink(end ? z : a, y, name, { anchor: end ? 'end' : 'start', color: CARD.time }));
    if (b.note) out.push(soft(end ? a - 6 : z + 6, y + 16, String(b.note), { anchor: end ? 'end' : 'start' }));
  });
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', bands.map((b) => `${String(b.name)}: ${time(num(b.from, 1))} to ${time(num(b.to, 1))}`).join('; '));
  return art.node;
}

/** The colors of light, warm and low on the left, blue and high on the right. */
function kelvin(o: Obj): Element {
  const [lo, hi] = [num(o.lo, 1800), num(o.hi, 10000)];
  const [x0, x1, y, h] = [18, W - 18, 92, 30];
  const x = (k: number) => x0 + (Math.log(k / lo) / Math.log(hi / lo)) * (x1 - x0);
  const art = paper(190);
  const n = 36;
  const out: SVGElement[] = Array.from({ length: n }, (_, i) => svg('rect', {
    x: (x0 + ((x1 - x0) * i) / n).toFixed(1), y, width: ((x1 - x0) / n + 0.4).toFixed(1), height: h, fill: swatch(lo * (hi / lo) ** ((i + 0.5) / n)),
  }));
  out.push(svg('rect', { x: x0, y, width: x1 - x0, height: h, fill: 'none', stroke: '#fafaf9', 'stroke-width': 2 }));
  out.push(ink(x0, 20, 'warm light: low numbers', { color: CARD.light }), ink(x1, 20, 'blue light: high numbers', { anchor: 'end', color: '#2c5a92' }));
  const names = strs(o.places);
  const places = PLACES.filter((p) => !names.length || names.includes(p.name));
  places.forEach((p, i) => {
    const up = i % 2 === 0;
    const px = x(p.k);
    const anchor = px < 60 ? 'start' : px > W - 60 ? 'end' : 'middle';
    const tx = anchor === 'start' ? Math.max(x0, px - 8) : anchor === 'end' ? x1 : px;
    if (up) out.push(rule(px, 62, px, y - 2, COL.ink, 1, 0.6), ink(tx, 44, p.name, { anchor }), soft(tx, 58, `${p.k} K`, { anchor }));
    else out.push(rule(px, y + h + 2, px, y + h + 14, COL.ink, 1, 0.6), ink(tx, y + h + 28, p.name, { anchor }), soft(tx, y + h + 42, `${p.k} K`, { anchor }));
  });
  if (o.preset) {
    const px = x(5500);
    out.push(pointer(px, y - 1, COL.ink), soft(W / 2, 184, String(o.preset), { anchor: 'middle', color: LOOK.color.ink }));
  }
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `Color temperature from ${lo} K to ${hi} K: ${places.map((p) => `${p.name} ${p.k} K`).join(', ')}`);
  return art.node;
}

/** Mid-gray patches counted from fewer and fewer photons, each with the spread √N gives it. */
function grain(o: Obj): Element {
  const counts = list(o.counts).map(Number).filter((c) => c > 0).slice(0, 4);
  const notes = strs(o.notes);
  const across = 12;
  const size = 6;
  const pw = across * size;
  const gap = (W - counts.length * pw) / (counts.length + 1);
  const art = paper(o.caption ? 206 : 186);
  const out: SVGElement[] = [];
  if (o.caption) out.push(soft(W / 2, 198, String(o.caption), { anchor: 'middle' }));
  counts.forEach((c, i) => {
    const px = gap + i * (pw + gap);
    const cx = px + pw / 2;
    const off = Math.round(Math.sqrt(c));
    const pct = 100 / Math.sqrt(c);
    out.push(ink(cx, 22, c.toLocaleString('en-US'), { anchor: 'middle', as: 'title', color: CARD.sensor }));
    out.push(soft(cx, 37, 'photons', { anchor: 'middle' }));
    out.push(...patch(px, 48, across, size, grainOf(across * across, 0.18 / Math.sqrt(c), 11 + i)));
    out.push(ink(cx, 140, `± ${off}`, { anchor: 'middle' }), soft(cx, 155, `${pct < 3 ? pct.toFixed(0) : pct < 10 ? pct.toFixed(1) : Math.round(pct)}%`, { anchor: 'middle', color: LOOK.color.ink }));
    if (notes[i]) out.push(ink(cx, 176, notes[i], { anchor: 'middle' }));
  });
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `Mid-gray from ${counts.join(', ')} photons: the fewer, the rougher`);
  return art.node;
}

/** The whole stops as holes in one lens: each the last over √2 across, half its area. */
function openings(o: Obj): Element {
  const stops = list(o.stops).map(Number);
  const step = (W - 24) / stops.length;
  const big = Math.min(17, step / 2 - 2);
  const art = paper(160);
  const out: SVGElement[] = [
    ink(W / 2, 24, 'f-number = focal length ÷ opening width', { anchor: 'middle', color: CARD.aperture }),
  ];
  stops.forEach((n, i) => {
    const cx = 12 + step * (i + 0.5);
    const r = (big * stops[0]) / n;
    out.push(svg('circle', { cx, cy: 74, r: big + 2, fill: '#2b2d31' }));
    out.push(svg('circle', { cx, cy: 74, r, fill: '#fbdc9f', stroke: COL.aperture, 'stroke-width': r > 3 ? 2 : 1 }));
    out.push(ink(cx, 114, `f/${n}`, { anchor: 'middle', color: CARD.aperture }));
  });
  out.push(soft(W / 2, 144, 'each stop: width ÷ 1.41, half the light', { anchor: 'middle', color: LOOK.color.ink }));
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `The whole stops ${stops.map((n) => `f/${n}`).join(', ')}, each letting in half the light of the one before`);
  return art.node;
}

const CHARTS: Record<string, (o: Obj) => Element> = { wedge, scale, kelvin, grain, openings };

const chart: PlateDrawing = (o) => {
  const make = CHARTS[String(o.chart)];
  if (!make) throw new Error(`no chart called ${String(o.chart)}`);
  return make(o);
};

// ---- view ------------------------------------------------------------------

/** A lens at two apertures: the focused point meets on the sensor, a nearer one leaves a disc. */
function cone(o: Obj): Element {
  const panels = objs(o.panels);
  const ph = 124;
  const art = dusk(panels.length * ph + 26);
  const out: SVGElement[] = [];
  const [far, near, lx, sx, meet] = [16, 62, 132, 262, 318];
  panels.forEach((p, i) => {
    const top = i * ph;
    const cy = top + 66;
    const a = num(p.open, 30);
    // Light from each point, to the lens, then on toward where it meets.
    const beam = (from: number, to: number, color: string) => {
      out.push(svg('path', { d: `M${from},${cy} L${lx},${cy - a} L${lx},${cy + a} Z`, fill: GLOW.light, opacity: 0.16 }));
      out.push(svg('path', { d: `M${from},${cy} L${lx},${cy - a} M${from},${cy} L${lx},${cy + a}`, stroke: color, 'stroke-width': 1.2, fill: 'none' }));
      const k = (sx - lx) / (to - lx);
      const [ex, ey] = to > sx ? [sx, a * (1 - k)] : [to, 0];
      out.push(svg('path', { d: `M${lx},${cy - a} L${ex},${cy - ey} L${ex},${cy + ey} L${lx},${cy + a} Z`, fill: GLOW.light, opacity: 0.16 }));
      out.push(svg('path', { d: `M${lx},${cy - a} L${ex},${cy - ey} M${lx},${cy + a} L${ex},${cy + ey}`, stroke: color, 'stroke-width': 1.2, fill: 'none' }));
      if (to > sx) out.push(svg('path', { d: `M${sx},${cy - ey} L${to},${cy} L${sx},${cy + ey}`, stroke: color, 'stroke-width': 1, fill: 'none', 'stroke-dasharray': '2 3', opacity: 0.6 }));
      return ey;
    };
    beam(far, sx, GLOW.focus);
    const disc = beam(near, meet, GLOW.blur);
    // The lens, with the iris round its opening.
    out.push(svg('ellipse', { cx: lx, cy, rx: 6, ry: 44, fill: 'rgba(200,222,232,0.18)', stroke: 'rgba(232,243,248,0.6)', 'stroke-width': 1 }));
    out.push(svg('rect', { x: lx - 2.5, y: cy - 46, width: 5, height: 46 - a, fill: COL.aperture }), svg('rect', { x: lx - 2.5, y: cy + a, width: 5, height: 46 - a, fill: COL.aperture }));
    // The sensor, the disc it cuts from the near point's light, and that disc face on.
    out.push(svg('rect', { x: sx, y: cy - 34, width: 4, height: 68, fill: COL.sensor }));
    out.push(svg('line', { x1: sx - 1, y1: cy - disc, x2: sx - 1, y2: cy + disc, stroke: GLOW.blur, 'stroke-width': 3 }));
    out.push(svg('circle', { cx: far, cy, r: 3.5, fill: GLOW.focus }), svg('circle', { cx: near, cy, r: 3.5, fill: GLOW.blur }));
    out.push(svg('circle', { cx: 336, cy: cy - 18, r: 2.5, fill: GLOW.focus }), svg('circle', { cx: 336, cy: cy + 16, r: disc, fill: GLOW.blur, opacity: 0.85 }));
    out.push(cream(14, top + 20, String(p.label ?? ''), { color: GLOW.aperture }));
    if (p.note) out.push(pale(W - 14, top + 20, String(p.note), { anchor: 'end' }));
    if (i === 0) {
      out.push(pale(far - 6, cy + 22, 'focused', {}), pale(near - 10, cy + 37, 'nearer', {}));
      out.push(pale(sx - 6, cy + 50, 'sensor', { anchor: 'middle', color: GLOW.sensor }));
    }
  });
  out.push(pale(W - 14, panels.length * ph + 14, 'not to scale', { anchor: 'end' }));
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', 'A lens at a wide and a narrow aperture: a focused point meets on the sensor, a nearer one spreads into a disc, smaller when the aperture is narrow');
  return art.node;
}

/** The wedge of the world each focal length takes in, at its true angle. */
function angles(o: Obj): Element {
  const lens = objs(o.lenses);
  const h = 262;
  const [ax, ay, R] = [26, 150, 214];
  const art = dusk(h);
  const out: SVGElement[] = [];
  const wedges = lens.map((l) => ({ mm: l.mm, angle: l.angle, deg: angleOfView(P950, fromEquivalent(P950, num(l.mm, 24))) }));
  for (const w of wedges) {
    const half = (w.deg / 2) * (Math.PI / 180);
    const [ex, ey] = [ax + R * Math.cos(half), R * Math.sin(half)];
    out.push(svg('path', { d: `M${ax},${ay} L${ex.toFixed(1)},${(ay - ey).toFixed(1)} A${R},${R} 0 0 1 ${ex.toFixed(1)},${(ay + ey).toFixed(1)} Z`, fill: GLOW.light, opacity: 0.2, stroke: GLOW.light, 'stroke-width': 1.2, 'stroke-opacity': 0.8 }));
  }
  // Labels at the end of each wedge; the widest at its upper edge, the narrow ones stacked to the right.
  wedges.forEach((w, i) => {
    const half = (w.deg / 2) * (Math.PI / 180);
    const [ex, ey] = [ax + R * Math.cos(half), ay - R * Math.sin(half)];
    const text = `${num(w.mm, 24)} mm, ${String(w.angle ?? `${Math.round(w.deg)}°`)}`;
    if (i === 0) out.push(cream(ex + 8, ey + 4, text, {}));
    else {
      const ty = ay - 34 + (i - 1) * 30;
      out.push(svg('line', { x1: ex + 2, y1: ey, x2: ax + R + 18, y2: ty - 4, stroke: LOOK.color.pale, 'stroke-width': 1 }), cream(ax + R + 22, ty, text, {}));
    }
  });
  out.push(svg('rect', { x: ax - 16, y: ay - 8, width: 16, height: 16, rx: 3, fill: '#16171a', stroke: LOOK.color.pale, 'stroke-width': 1 }));
  if (o.note) out.push(pale(14, h - 12, String(o.note), {}));
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `Angle of view: ${wedges.map((w) => `${num(w.mm, 24)} mm, ${Math.round(w.deg * 10) / 10} degrees`).join('; ')}`);
  return art.node;
}

/** From above, to scale: two places to stand, the deer, and where each sight line meets the forest edge. */
function parallax(o: Obj): Element {
  const [deer, behind, step] = [num(o.deer, 40), num(o.behind, 60), num(o.step, 8)];
  const u = 2.1;
  const h = 316;
  const cx = 150;
  const y = (m: number) => h - 46 - m * u;
  const [dy, ey] = [y(deer), y(deer + behind)];
  const hit = (s: number) => cx + s * u * (1 - (deer + behind) / deer);
  const art = paper(h);
  const out: SVGElement[] = [];
  // Hills far off, and the forest edge ending just behind the deer.
  out.push(svg('path', { d: `M${cx - 4},${ey - 26} q40,-22 80,-6 q40,-16 92,-4 q30,-6 50,0 V${ey - 14} H${cx - 4} Z`, fill: '#b9b0a0', opacity: 0.8 }));
  out.push(ink(W - 14, ey + 4, 'open hills', { anchor: 'end' }));
  for (let x = 20; x <= cx; x += 13) out.push(svg('path', { d: `M${x},${ey - 4} l7,-20 l7,20 z`, fill: '#3e4a3e' }));
  out.push(ink(18, ey - 44, 'forest edge'), soft(18, ey - 30, `${behind} m behind the deer`));
  // Sight lines from each place, through the deer, to the background.
  for (const [s, word] of [[step, 'forest behind'], [-step, 'hills behind']] as const) {
    const [fx, tx] = [cx + s * u, hit(s)];
    out.push(svg('line', { x1: fx, y1: y(0), x2: tx, y2: ey, stroke: COL.focus, 'stroke-width': 1.5 }));
    out.push(svg('circle', { cx: tx, cy: ey, r: 3, fill: COL.focus }));
    out.push(svg('circle', { cx: fx, cy: y(0), r: 5, fill: COL.subject }));
    const left = tx < cx;
    out.push(ink(tx + (left ? -8 : 8), ey + 20, word, { anchor: left ? 'end' : 'start', color: CARD.focus }));
  }
  out.push(svg('ellipse', { cx, cy: dy, rx: 5, ry: 3.5, fill: '#8a5a32' }));
  out.push(ink(cx + 12, dy + 4, `deer, ${deer} m away`));
  out.push(svg('path', { d: `M${cx - step * u},${y(0) + 14} v4 H${cx + step * u} v-4`, fill: 'none', stroke: COL.ink, 'stroke-width': 1 }));
  out.push(soft(cx, y(0) + 36, `you: two places ${2 * step} m apart`, { anchor: 'middle', color: LOOK.color.ink }));
  out.push(soft(cx + 22, (y(0) + dy) / 2 + 30, 'one step sideways moves', {}), soft(cx + 22, (y(0) + dy) / 2 + 45, 'a far background a long way', {}));
  out.push(soft(W - 14, 14, 'from above, to scale', { anchor: 'end' }));
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `From above: two places ${2 * step} m apart, a deer ${deer} m away and a forest edge ${behind} m behind it; the sight lines through the deer meet the background far apart`);
  return art.node;
}

/** The focus areas over a wren behind canes: the big ones catch a cane, the spot only the bird. */
function areas(o: Obj): Element {
  const h = 210;
  const [fx, fy, fw, fh] = [14, 26, 222, 168];
  const art = paper(h);
  const out: SVGElement[] = [svg('rect', { x: fx, y: fy, width: fw, height: fh, fill: '#9aa38c' })];
  // The wren on a cane, far back, and the canes in front of it, crisp.
  const [bx, by] = [126, 108];
  out.push(svg('path', { d: `M${fx},${by + 16} L${fx + fw},${by + 6}`, stroke: '#6f6253', 'stroke-width': 3, opacity: 0.6 }));
  out.push(svg('ellipse', { cx: bx, cy: by, rx: 15, ry: 11, fill: '#7b5a3a' }), svg('circle', { cx: bx + 12, cy: by - 9, r: 7.5, fill: '#7b5a3a' }));
  out.push(svg('path', { d: `M${bx - 12},${by - 3} l-10,-16 l6,-1 z`, fill: '#7b5a3a' }), svg('path', { d: `M${bx + 19},${by - 10} l7,1 l-7,2 z`, fill: '#4c3826' }));
  out.push(svg('circle', { cx: bx + 14, cy: by - 10, r: 1.6, fill: '#1d1712' }));
  for (const [x1, x2] of [[36, 74], [66, 52], [176, 206], [214, 196]]) out.push(svg('line', { x1, y1: fy, x2, y2: fy + fh, stroke: '#5a3d2a', 'stroke-width': 4 }));
  out.push(svg('path', { d: `M${fx},${fy + 140} C${fx + 70},${fy + 120} ${fx + 150},${fy + 132} ${fx + fw},${fy + 112}`, stroke: '#5a3d2a', 'stroke-width': 4, fill: 'none' }));
  // The three areas.
  const box = (x: number, yy: number, w: number, hh: number, color: string, dash: string, width: number) =>
    svg('rect', { x, y: yy, width: w, height: hh, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-dasharray': dash });
  out.push(box(fx + 8, fy + 8, fw - 16, fh - 16, '#f7f5f0', '6 4', 1.6));
  out.push(box(bx - 44, by - 34, 100, 78, LOOK.color.ink, '4 3', 1.6));
  out.push(box(bx + 5, by - 17, 15, 15, COL.focus, '', 2.6));
  const lab = (to: [number, number], ty: number, name: string, note: string, color: string) => {
    out.push(svg('line', { x1: to[0], y1: to[1], x2: fx + fw + 10, y2: ty - 4, stroke: LOOK.color.ink, 'stroke-width': 1 }), svg('circle', { cx: to[0], cy: to[1], r: 2.4, fill: LOOK.color.ink }));
    out.push(ink(fx + fw + 14, ty, name, { color }), soft(fx + fw + 14, ty + 14, note));
  };
  lab([fx + fw - 8, fy + 30], fy + 34, 'wide area', 'the nearest cane', LOOK.color.ink);
  lab([bx + 56, by + 30], by + 40, 'center box', 'can still catch one', LOOK.color.ink);
  lab([bx + 20, by - 12], by - 8, 'spot', "the wren's eye", CARD.focus);
  out.push(soft(fx, 16, 'through the viewfinder', {}));
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', String(o.label ?? 'Three focus areas over a wren behind canes: the wide area and the center box take in canes nearer than the wren; a small spot on its head sees only the wren'));
  return art.node;
}

const VIEWS: Record<string, (o: Obj) => Element> = { cone, angles, parallax, areas };

const view: PlateDrawing = (o) => {
  const make = VIEWS[String(o.show)];
  if (!make) throw new Error(`no view called ${String(o.show)}`);
  return make(o);
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { card, chart, view };
