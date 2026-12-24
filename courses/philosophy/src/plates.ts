// The field guide's plates (Didactics field-guide.ts): for each lesson, the
// diagram a reader would open a year later to recall the argument, the
// dilemma or the positions it taught. Drawn in code on the course's fired
// clay (figures/look.ts), so a plate costs no image file. Four kinds:
//
// `argument`: an argument map, the lesson figure's own drawing
//   (figures/argument.ts): numbered premises on the clay strung into the
//   conclusion's black slab, and an objection pointing at the step it attacks.
//   { "steps": [{ "text": "…" }, { "text": "…", "kind": "conclusion" }, { "text": "…", "kind": "objection", "against": 2 }] }
// `fork`: one question splitting into two or three answers, each with what
//   follows from it reversed onto a black slab.
//   { "ask": "…", "horns": [{ "if": "…", "so": "…", "color": "claim" }] }
// `sorts`: two to four groups side by side (two by two for four), each with a
//   bar in the color the lesson's sorting figure gives it and a few short cases.
//   { "ask": "…", "groups": [{ "name": "…", "color": "good", "items": ["…"] }] }
// `matrix`: a table of outcomes, rows by columns, with the cells the lesson
//   turns on reversed onto black and edged in their color. `from: "veil"`
//   fills it from the veil figure's societies, so the two never disagree.
//   { "rows": ["…"], "cols": ["…"], "cells": [["…"]], "mark": [{ "r": 0, "c": 1, "color": "rawls", "label": "…" }] }
//
// Colors are COL's, meaning what they mean in the lessons: claim blue,
// objection rose, and each sorting figure's own group colors.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { argumentMap, type ArgumentStep } from './figures/argument';
import { COL, tint } from './figures/kit';
import { GLAZE, LOOK, onClay, onGlaze, wrap } from './figures/look';
import { average, RAWLS, HARSANYI, SOCIETIES, worst } from './figures/veil';

const W = 360;
const LINE = 16;

const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v));
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const hue = (key: unknown): string | undefined => (typeof key === 'string' && key in COL ? COL[key as keyof typeof COL] : undefined);

const ground = (h: number) => sheet(W, h, ...LOOK.paper, LOOK.grain);

const argument: PlateDrawing = (o) => {
  const steps = list(o.steps) as ArgumentStep[];
  return argumentMap(steps, W, false);
};

/** Lines of words, from the baseline of the first. */
const lines = (say: typeof LOOK.ink, x: number, y: number, text: string[], o: Parameters<typeof LOOK.ink>[3] = {}): SVGElement[] =>
  text.map((t, i) => say(x, y + i * LINE, t, o));

const fork: PlateDrawing = (o) => {
  const horns = list(o.horns).slice(0, 3).map((h) => h as Record<string, unknown>);
  const n = Math.max(1, horns.length);
  const ask = wrap(str(o.ask), W - 48, 'name');
  const gap = 12;
  const cw = (W - 24 - gap * (n - 1)) / n;
  const ifs = horns.map((h) => wrap(str(h.if), cw - 18, 'note'));
  const sos = horns.map((h) => wrap(str(h.so), cw - 20, 'name'));
  const ifH = Math.max(...ifs.map((l) => l.length)) * LINE + 14;
  const soH = Math.max(...sos.map((l) => l.length)) * LINE + 20;
  const askH = ask.length * LINE;
  const top = 16;
  const split = top + askH + 14;
  const hornY = split + 26;
  const soY = hornY + ifH + 22;
  const h = soY + soH + 14;
  const art = ground(h);
  const out: SVGElement[] = [];
  out.push(...lines(LOOK.ink, W / 2, top + 12, ask, { anchor: 'middle' }));
  horns.forEach((horn, i) => {
    const x = 12 + i * (cw + gap);
    const cx = x + cw / 2;
    const c = hue(horn.color) ?? COL.claim;
    const deep = onClay(c);
    // From the question down to this answer, and on to what follows.
    out.push(svg('path', { d: `M${W / 2},${split} V${split + 10} H${cx} V${hornY - 2}`, fill: 'none', stroke: deep, 'stroke-width': 1.6 }));
    out.push(svg('rect', { x, y: hornY, width: cw, height: ifH, fill: tint(c, 0.16) }), svg('rect', { x, y: hornY, width: 4, height: ifH, fill: deep }));
    out.push(...lines(LOOK.ink, x + 12, hornY + 19, ifs[i], { as: 'note' }));
    out.push(svg('path', { d: `M${cx},${hornY + ifH} V${soY - 3}`, stroke: deep, 'stroke-width': 1.6 }),
      svg('path', { d: `M${cx - 6},${soY - 9} L${cx},${soY - 2} L${cx + 6},${soY - 9}`, fill: 'none', stroke: deep, 'stroke-width': 1.6 }));
    out.push(svg('rect', { x, y: soY, width: cw, height: soH, fill: GLAZE }), svg('rect', { x, y: soY, width: 4, height: soH, fill: onGlaze(c) }));
    out.push(...lines(LOOK.cream, x + 13, soY + 22, sos[i], { as: 'name' }));
  });
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `${str(o.ask)} ${horns.map((x) => `${str(x.if)}: so ${str(x.so)}`).join('. ')}`);
  return art.node;
};

const sorts: PlateDrawing = (o) => {
  const groups = list(o.groups).slice(0, 4).map((g) => g as Record<string, unknown>);
  const n = Math.max(1, groups.length);
  const across = n === 4 ? 2 : n;
  const gap = 12;
  const cw = (W - 24 - gap * (across - 1)) / across;
  const ask = o.ask ? wrap(str(o.ask), W - 32, 'note') : [];
  const cells = groups.map((g) => ({
    name: wrap(str(g.name), cw - 14, 'name'),
    items: list(g.items).map((t) => wrap(str(t), cw - 26, 'note')),
    color: hue(g.color) ?? COL.soft,
  }));
  const height = (c: (typeof cells)[number]) => 14 + c.name.length * LINE + 6 + c.items.reduce((s, l) => s + l.length * LINE + 6, 0) + 6;
  const rowsN = Math.ceil(n / across);
  const rowH = Array.from({ length: rowsN }, (_, r) => Math.max(...cells.slice(r * across, r * across + across).map(height)));
  const top = ask.length ? 14 + ask.length * LINE + 6 : 12;
  const h = top + rowH.reduce((a, b) => a + b + gap, 0) + 2;
  const art = ground(h);
  const out: SVGElement[] = [...lines(LOOK.soft, W / 2, 24, ask, { anchor: 'middle', as: 'note' })];
  let y0 = top;
  cells.forEach((c, i) => {
    const r = Math.floor(i / across);
    if (i % across === 0 && r > 0) y0 += rowH[r - 1] + gap;
    const x = 12 + (i % across) * (cw + gap);
    const deep = onClay(c.color);
    out.push(svg('rect', { x, y: y0, width: cw, height: rowH[r], fill: tint(c.color, 0.12) }), svg('rect', { x, y: y0, width: cw, height: 6, fill: c.color }));
    let y = y0 + 6 + 16;
    out.push(...lines(LOOK.ink, x + 8, y, c.name, { color: deep }));
    y += (c.name.length - 1) * LINE + 6;
    for (const it of c.items) {
      y += LINE;
      out.push(svg('rect', { x: x + 9, y: y - 8, width: 6, height: 6, fill: deep }));
      out.push(...lines(LOOK.ink, x + 21, y, it, { as: 'note' }));
      y += (it.length - 1) * LINE + 6;
    }
  });
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', `${str(o.ask)} ${groups.map((g) => `${str(g.name)}: ${list(g.items).map(str).join('; ')}`).join('. ')}`);
  return art.node;
};

interface Mark { r: number; c: number; color?: string; label?: string }

/** The veil figure's societies: each one's poorest fifth and its average, in thousands a year, with Rawls's and Harsanyi's picks marked. */
function veilTable(): Record<string, unknown> {
  return {
    corner: 'thousands a year',
    rows: SOCIETIES.map((s) => s.name),
    cols: ['poorest fifth', 'average'],
    cells: SOCIETIES.map((s) => [`${worst(s)}`, `${Number(average(s).toFixed(1))}`]),
    mark: [
      { r: RAWLS, c: 0, color: 'rawls', label: 'Rawls: the best worst-off' },
      { r: HARSANYI, c: 1, color: 'harsanyi', label: 'Harsanyi: the best average' },
    ],
  };
}

const matrix: PlateDrawing = (given) => {
  const o = given.from === 'veil' ? { ...veilTable(), ...given } : given;
  const rows = list(o.rows).map(str);
  const cols = list(o.cols).map(str);
  const cells = list(o.cells).map((r) => list(r).map(str));
  const marks = list(o.mark).map((m) => m as Mark);
  const headW = 112;
  const cw = (W - 12 - headW) / Math.max(1, cols.length);
  const colHead = cols.map((c) => wrap(c, cw - 10, 'name'));
  const rowHead = rows.map((r) => wrap(r, headW - 16, 'name'));
  const text = rows.map((_, r) => cols.map((_, c) => wrap(cells[r]?.[c] ?? '', cw - 16, 'note')));
  const corner = o.corner ? wrap(str(o.corner), headW - 16, 'note') : [];
  const headH = Math.max(corner.length, ...colHead.map((l) => l.length)) * LINE + 14;
  const rowH = rows.map((_, r) => Math.max(rowHead[r].length, ...text[r].map((l) => l.length)) * LINE + 18);
  const labelled = marks.filter((m) => m.label);
  const top = 10;
  const body = top + headH;
  const tableH = rowH.reduce((a, b) => a + b, 0);
  const h = body + tableH + (labelled.length ? 14 + labelled.length * 20 : 0) + 10;
  const art = ground(h);
  const out: SVGElement[] = [];
  const x0 = 12 + headW;
  out.push(...lines(LOOK.soft, 14, top + 18, corner, { as: 'note' }));
  colHead.forEach((l, c) => out.push(...lines(LOOK.ink, x0 + c * cw + cw / 2, top + 18 + (Math.max(...colHead.map((k) => k.length)) - l.length) * LINE, l, { anchor: 'middle' })));
  let y = body;
  rows.forEach((_, r) => {
    out.push(svg('line', { x1: 12, x2: W - 12, y1: y, y2: y, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.35 }));
    const mid = y + rowH[r] / 2;
    out.push(...lines(LOOK.ink, 14, mid + 4.5 - ((rowHead[r].length - 1) * LINE) / 2, rowHead[r]));
    cols.forEach((_, c) => {
      const x = x0 + c * cw;
      const m = marks.find((k) => k.r === r && k.c === c);
      const t = text[r][c];
      const ty = mid + 4.5 - ((t.length - 1) * LINE) / 2;
      if (m) {
        const k = hue(m.color) ?? COL.claim;
        out.push(svg('rect', { x: x + 3, y: y + 3, width: cw - 6, height: rowH[r] - 6, fill: GLAZE }), svg('rect', { x: x + 3, y: y + 3, width: 4, height: rowH[r] - 6, fill: onGlaze(k) }));
        out.push(...lines(LOOK.cream, x + cw / 2 + 2, ty, t, { anchor: 'middle' }));
      } else out.push(...lines(LOOK.ink, x + cw / 2, ty, t, { anchor: 'middle', as: 'note' }));
    });
    y += rowH[r];
  });
  out.push(svg('line', { x1: 12, x2: W - 12, y1: y, y2: y, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.35 }));
  for (let c = 0; c < cols.length; c++) out.push(svg('line', { x1: x0 + c * cw, x2: x0 + c * cw, y1: body, y2: y, stroke: LOOK.color.ink, 'stroke-width': 0.8, opacity: 0.25 }));
  y += 14;
  for (const m of labelled) {
    const k = hue(m.color) ?? COL.claim;
    out.push(svg('rect', { x: 14, y: y + 2, width: 14, height: 14, fill: GLAZE }), svg('rect', { x: 14, y: y + 2, width: 4, height: 14, fill: onGlaze(k) }));
    out.push(LOOK.ink(36, y + 13.5, m.label!, { as: 'note', color: onClay(k) }));
    y += 20;
  }
  art.svg.append(...out);
  art.svg.setAttribute('aria-label', rows.map((r, i) => `${r}: ${cols.map((c, j) => `${c} ${cells[i]?.[j] ?? ''}`).join(', ')}`).join('. '));
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { argument, fork, sorts, matrix };
