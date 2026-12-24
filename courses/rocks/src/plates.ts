// The field guide's plates (Didactics field-guide.ts): a page of a pocket
// field guide for each lesson, drawn in code from the specimens package, so
// a plate costs no image file. One kind so far:
//
// `stones`: up to four species side by side, each a drawn fresh specimen
// with its name and the field marks the home tests read: hardness on the
// Mohs scale with the fingernail and steel marks, streak, heft and how it
// breaks, plus a magnet or vinegar result where there is one. The numbers
// come from the species table, so a plate never disagrees with the tray.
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

const W = 420;

const BREAKS: Record<Species['breaks'], string> = {
  flat: 'flat cleavage',
  shell: 'curved fracture',
  specks: 'glinting grains',
  dull: 'dull, uneven',
  sheets: 'peels in sheets',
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
  const left = cx - barW / 2;
  out.push(...hardnessBar(left, y0 + 166, barW, s.hardness));
  let y = y0 + 206;
  const streak = streakName(s.streak).replace('grey', 'gray');
  out.push(svg('rect', { x: left, y: y - 10, width: 18, height: 12, rx: 2, fill: s.streak ?? 'none', stroke: COL.soft, 'stroke-width': 0.8, 'stroke-dasharray': s.streak ? '' : '2 2' }));
  out.push(ink(left + 24, y, streak === 'none' ? 'no streak' : `${streak} streak`, { as: 'note' }));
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

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { stones };
