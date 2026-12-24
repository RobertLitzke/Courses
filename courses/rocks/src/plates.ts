// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// field guide for each lesson, drawn in code from the specimens package, so
// a plate costs no image file. Four kinds:
//
// `stones`: up to four species side by side, each a drawn fresh specimen
// with its name and the field marks the home tests read: hardness on the
// Mohs scale with the fingernail and steel marks, streak, heft and how it
// breaks, plus a magnet or vinegar result where there is one. The numbers
// come from the species table, so a plate never disagrees with the tray.
// A rock shows what the hand lens sees in place of a streak.
//
// `still`: one of the course's own stills (a section, a labelled outcrop, a
// schematic map), for a lesson about a place or a process rather than a
// stone. Its ids are renamed for each drawing, since a plate is drawn twice.
//
// `rules`: who allows what, or what harms what, as rows of a mark (yes, no,
// ask, care, look) and a short name and note: collecting and cleaning.
//
// `column`: a section of beds, repeated, with the first set named, for
// layers worth counting (varves).
//
// Each plate is a still on the course's paper ground, in its inks (art.ts).

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { species as speciesOf, type Species } from 'specimens/species';
import { drawStone } from 'specimens/look';
import { heftBand, streakName } from 'specimens/tests';
import { SPECIMENS, lookOf } from 'specimens/specimens';
import { ink, soft } from './figures/art';
import { sheet } from '../../../models/diagram-art/src/sheet';
import { PAPER } from '../../../models/diagram-art/src/sheet';
import { COL } from './figures/kit';
import { meteoriteStill } from './figures/meteorite';
import { duniteStill, flowStill, sourcesStill } from './figures/pnw';
import { goreStill, karstStill, slateColourStill, springsStill, stromatoliteStill } from './figures/albany';
import { thinSectionStill } from './figures/crystals';
import { caratStill, kimberliteStill } from './figures/gems';
import { labelStill } from './figures/collecting';

const W = 420;

const BREAKS: Record<Species['breaks'], string> = {
  flat: 'flat cleavage',
  shell: 'curved fracture',
  specks: 'glinting grains',
  dull: 'dull, uneven',
  sheets: 'peels in sheets',
};

/** What the hand lens shows of a rock, in a few words. */
const LENS: Record<Species['texture'], string> = {
  crystals: 'interlocking crystals',
  grains: 'cemented grains',
  layers: 'aligned flakes or layers',
  glass: 'glass, no grains',
  holes: 'full of gas holes',
  one: 'fine, even ground',
};

const HEFT: Record<ReturnType<typeof heftBand>, string> = {
  floats: 'floats',
  light: 'light',
  ordinary: 'ordinary heft',
  heavy: 'heavy',
  'very heavy': 'very heavy',
};

/** Hardness on a 1 to 10 bar, `w` wide from x, with the nail and steel marks. */
function hardnessBar(x: number, y: number, w: number, h: [number, number]): SVGElement[] {
  const at = (v: number) => x + ((v - 1) / 9) * w;
  const out: SVGElement[] = [
    svg('line', { x1: x, y1: y, x2: x + w, y2: y, stroke: COL.grid, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    svg('line', { x1: at(h[0]), y1: y, x2: at(h[1]) + (h[1] === h[0] ? 0.01 : 0), y2: y, stroke: COL.ink, 'stroke-width': 6, 'stroke-linecap': 'round' }),
  ];
  for (const [v, name] of [[2.5, 'nail'], [5.5, 'steel']] as const) {
    out.push(svg('line', { x1: at(v), y1: y - 6, x2: at(v), y2: y + 6, stroke: COL.weak, 'stroke-width': 1.3, 'stroke-dasharray': '2 2' }));
    out.push(soft(at(v), y + 17, name, { anchor: 'middle' }));
  }
  const words = h[0] === h[1] ? `${h[0]}` : `${h[0]} to ${h[1]}`;
  out.push(ink(x, y - 9, `hardness ${words}`, { as: 'note' }));
  return out;
}

const ROW = 250;
const COL_W = W / 2;

/** One stone's cell, centred on cx, its top at y0. */
function cell(s: Species, cx: number, y0: number): SVGElement[] {
  const fresh = SPECIMENS.find((x) => x.species === s.id && !x.weathered && !x.note) ?? SPECIMENS.find((x) => x.species === s.id)!;
  const out: SVGElement[] = [drawStone(lookOf(fresh), { cx, cy: y0 + 62, size: 104, seed: fresh.seed, view: { lit: true } })];
  out.push(ink(cx, y0 + 134, s.name, { as: 'title', anchor: 'middle' }));
  const barW = 150;
  // Left of centre, so the longest line (heft and SG) stays inside the right-hand cell.
  const left = cx - barW / 2 - 14;
  out.push(...hardnessBar(left, y0 + 166, barW, s.hardness));
  let y = y0 + 206;
  if (s.kind === 'rock') out.push(ink(left, y, LENS[s.texture], { as: 'note' }));
  else {
    const streak = streakName(s.streak).replace('grey', 'gray');
    out.push(svg('rect', { x: left, y: y - 10, width: 18, height: 12, rx: 2, fill: s.streak ?? 'none', stroke: COL.soft, 'stroke-width': 0.8, 'stroke-dasharray': s.streak ? '' : '2 2' }));
    out.push(ink(left + 24, y, streak === 'none' ? 'no streak' : `${streak} streak`, { as: 'note' }));
  }
  const rows = [HEFT[heftBand((s.sg[0] + s.sg[1]) / 2)] + `, SG ${s.sg[0] === s.sg[1] ? s.sg[0] : `${s.sg[0]} to ${s.sg[1]}`}`, BREAKS[s.breaks]];
  if (s.magnet !== 'no') rows.push(s.magnet === 'strong' ? 'a magnet grabs it' : 'a magnet tugs weakly');
  if (s.fizz !== 'no') rows.push(s.fizz === 'fizzes' ? 'fizzes in vinegar' : 'its powder fizzes');
  for (const r of rows) {
    y += 17;
    out.push(ink(left, y, r, { as: 'note' }));
  }
  return out;
}

const extraRows = (s: Species) => (s.magnet !== 'no' ? 1 : 0) + (s.fizz !== 'no' ? 1 : 0);

const stones: PlateDrawing = (o) => {
  const ids = (Array.isArray(o.species) ? o.species : []).map(String).slice(0, 4);
  const all = ids.map((id) => speciesOf(id));
  // Two to a row: big enough to see the stone and read its marks on a phone.
  const rows = Math.ceil(all.length / 2);
  const tall = Array.from({ length: rows }, (_, r) => ROW + 17 * Math.max(0, ...all.slice(r * 2, r * 2 + 2).map(extraRows)));
  const h = tall.reduce((a, b) => a + b, 0) + 6;
  const art = sheet(W, h, ...PAPER);
  let top = 0;
  tall.forEach((rh, r) => {
    const two = all.slice(r * 2, r * 2 + 2);
    two.forEach((s, i) => art.svg.append(...cell(s, two.length === 1 ? W / 2 : COL_W * (i + 0.5), top)));
    top += rh;
  });
  art.svg.setAttribute('aria-label', `Field marks of ${ids.join(', ')}`);
  return art.node;
};

/** The course's stills a plate may show, by the name a plate gives in "still". */
const STILLS: Record<string, () => { node: HTMLElement }> = {
  meteorite: meteoriteStill,
  sources: sourcesStill,
  flow: flowStill,
  dunite: duniteStill,
  stromatolite: stromatoliteStill,
  springs: springsStill,
  karst: karstStill,
  slatecolour: slateColourStill,
  gore: goreStill,
  thinsection: thinSectionStill,
  kimberlite: kimberliteStill,
  carat: caratStill,
  label: labelStill,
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
  const make = STILLS[String(o.still)];
  if (!make) throw new Error(`no still called ${String(o.still)}`);
  const { node } = make();
  const art = node.querySelector('.fig-drawing') ?? node;
  ownIds(art);
  return art;
};

type Mark = 'yes' | 'no' | 'ask' | 'care' | 'look';

/** A round mark: a tick, a cross, a question, a warning or an eye. */
function mark(m: Mark, cx: number, cy: number): SVGElement {
  const color = m === 'yes' ? COL.good : m === 'no' ? COL.bad : m === 'look' ? COL.water : '#9a7420';
  const g = svg('g', {}, svg('circle', { cx, cy, r: 12, fill: color }));
  const pen = { fill: 'none', stroke: '#fffaf0', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (m === 'yes') g.append(svg('path', { d: `M${cx - 5.5},${cy + 0.5} l4,4 l7,-8.5`, ...pen }));
  else if (m === 'no') g.append(svg('path', { d: `M${cx - 5},${cy - 5} l10,10 M${cx + 5},${cy - 5} l-10,10`, ...pen }));
  else if (m === 'look') g.append(svg('path', { d: `M${cx - 7},${cy} q7,-7 14,0 q-7,7 -14,0 Z`, ...pen, 'stroke-width': 1.8 }), svg('circle', { cx, cy, r: 2.2, fill: '#fffaf0' }));
  else {
    const word = svg('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', fill: '#fffaf0' });
    word.style.cssText = 'font:800 15px var(--head)';
    word.textContent = m === 'ask' ? '?' : '!';
    g.append(word);
  }
  return g;
}

const MARKS: Record<Mark, string> = { yes: 'allowed', no: 'not allowed', ask: 'ask first', care: 'take care', look: 'look only' };

const rules: PlateDrawing = (o) => {
  const rows = (Array.isArray(o.rows) ? o.rows : []).map((r) => (Array.isArray(r) ? r.map(String) : [])) as string[][];
  // What each mark means here: "allowed" for land, "safe" for cleaning.
  const words = { ...MARKS, ...(o.key && typeof o.key === 'object' ? (o.key as Record<string, string>) : {}) };
  // Narrower than the stones, so its words read larger on a phone.
  const RW = 340;
  const RH = 46;
  const h = 14 + rows.length * RH + 34;
  const art = sheet(RW, h, ...PAPER);
  rows.forEach(([m, name, note], i) => {
    const y = 14 + i * RH;
    if (i > 0) art.svg.append(svg('line', { x1: 12, y1: y, x2: RW - 12, y2: y, stroke: COL.grid, 'stroke-width': 1 }));
    art.svg.append(mark(m as Mark, 28, y + RH / 2), ink(50, y + 20, name), soft(50, y + 36, note ?? ''));
  });
  // A key to the marks used.
  const used = [...new Set(rows.map((r) => r[0] as Mark))].filter((m) => m in MARKS);
  let x = 12;
  const ky = h - 14;
  for (const m of used) {
    const g = mark(m, x + 7, ky - 4);
    g.setAttribute('transform', `translate(${(x + 7) * 0.45} ${(ky - 4) * 0.45}) scale(0.55)`);
    art.svg.append(g, soft(x + 18, ky, words[m]));
    x += 28 + words[m].length * 6.3;
  }
  art.svg.setAttribute('aria-label', rows.map(([m, n, t]) => `${n}: ${words[m as Mark] ?? m}, ${t}`).join('; '));
  return art.node;
};

/** Words broken onto two lines at the space nearest the middle. */
function words2(x: number, y: number, text: string): SVGElement[] {
  if (text.length < 18) return [ink(x, y, text)];
  const mid = text.length / 2;
  const at = [...text].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0] ?? text.length;
  return [ink(x, y, text.slice(0, at)), ink(x, y + 16, text.slice(at + 1))];
}

const column: PlateDrawing = (o) => {
  const beds = (Array.isArray(o.beds) ? o.beds : []).map((b) => (Array.isArray(b) ? b : [])) as [string, string, string, number][];
  const repeat = Math.max(1, Math.min(12, Number(o.repeat) || 1));
  const cycle = beds.reduce((a, b) => a + Number(b[3]), 0);
  const CW = 340;
  const [x0, x1, top] = [40, 150, 20];
  const h = top + cycle * repeat + 20;
  const art = sheet(CW, h, ...PAPER);
  const g = svg('g', {});
  art.svg.append(g);
  let y = top;
  for (let r = 0; r < repeat; r++) {
    for (const [, , fill, th] of beds) {
      // A slightly wavy top to each bed, as laid on a lake floor.
      const w = (k: number) => (Math.sin(k * 0.09 + r * 1.7 + y * 0.05) * 1.2).toFixed(1);
      const pts = Array.from({ length: 12 }, (_, k) => `${x0 + (k * (x1 - x0)) / 11},${(y + Number(w(k * 12))).toFixed(1)}`);
      g.append(svg('path', { d: `M${pts.join(' L')} L${x1},${y + th + 1} L${x0},${y + th + 1} Z`, fill }));
      y += Number(th);
    }
  }
  g.append(svg('rect', { x: x0, y: top - 2, width: x1 - x0, height: cycle * repeat + 2, fill: 'none', stroke: COL.soft, 'stroke-width': 1 }));
  // Name the beds of the top set, and bracket it as one.
  let by = top;
  beds.forEach(([name, note, , th], i) => {
    const my = by + Number(th) / 2;
    const ly = i === 0 ? my - 4 : my + 22;
    art.svg.append(svg('line', { x1: x1 - 8, y1: my, x2: x1 + 18, y2: ly, stroke: COL.ink, 'stroke-width': 1.3 }), svg('circle', { cx: x1 - 8, cy: my, r: 2.4, fill: COL.ink }),
      ink(x1 + 24, ly + 4, name), soft(x1 + 24, ly + 20, note));
    by += Number(th);
  });
  art.svg.append(svg('path', { d: `M${x0 - 5},${top} h-6 v${cycle} h6`, fill: 'none', stroke: COL.ink, 'stroke-width': 1.6 }));
  const label = String(o.cycle ?? 'one year');
  const t = soft(x0 - 17, top + cycle / 2, label, { anchor: 'middle' });
  t.setAttribute('transform', `rotate(-90 ${x0 - 17} ${top + cycle / 2})`);
  art.svg.append(t);
  if (o.drop) {
    // A lone stone sitting in the layers, the layers bent under it.
    const [cx, cy] = [x0 + (x1 - x0) * 0.6, top + cycle * (repeat - 1.5)];
    const ly = Math.max(cy, top + cycle + 52);
    art.svg.append(svg('ellipse', { cx, cy, rx: 15, ry: 10, fill: '#8c8f96', stroke: COL.ink, 'stroke-width': 1 }),
      svg('line', { x1: cx + 14, y1: cy, x2: x1 + 18, y2: ly, stroke: COL.ink, 'stroke-width': 1.3 }), ...words2(x1 + 24, ly + 4, String(o.drop)));
  }
  art.svg.setAttribute('aria-label', `A section of ${beds.map((b) => b[0]).join(' and ')}, repeated`);
  return art.node;
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { stones, still, rules, column };
