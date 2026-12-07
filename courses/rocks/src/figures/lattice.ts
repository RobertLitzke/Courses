// The lattice: atoms and the bonds between them, drawn flat. It returns in
// several lessons, each with its own mode in the block's options:
//   carbon (lesson 1): diamond against graphite under a sideways push.
// Strong bonds are dark lines and weak ones dashed orange, in every mode and
// in the prose ([[weak bonds|weak]]).
//
// Diamond is drawn as its honeycomb projection, every atom joined to three
// neighbours on the page (the fourth bond points out of it). Graphite is
// drawn edge-on: each sheet a row of atoms joined by strong bonds, the sheets
// 2.4 times as far apart as neighbouring atoms in a sheet (0.335 nm against
// 0.142 nm), held by weak bonds. The push is in arbitrary units on a scale
// where one weak bond gives way at 1 and a strong one at about 100, which is
// roughly the ratio of the energies (about 0.05 eV per atom between sheets,
// several eV per carbon–carbon bond); the scale stops at 10.

import { svg } from 'didactics/dom';
import { label, line, redraw } from 'didactics/draw';
import { COL, choices, figure, frame, slider } from './kit';

const W = 400;
const H = 220;

interface Atom { x: number; y: number }
interface Bond { a: number; b: number; weak?: boolean }

/** A honeycomb of atoms with bond length `b`, filling a box. */
export function honeycomb(x0: number, y0: number, w: number, h: number, b: number): { atoms: Atom[]; bonds: Bond[] } {
  const atoms: Atom[] = [];
  const dx = Math.sqrt(3) * b;
  for (let j = -1; j * 1.5 * b < h + b; j++) {
    for (let i = -1; i * dx < w + dx; i++) {
      const x = x0 + i * dx + (j % 2 ? dx / 2 : 0);
      const y = y0 + j * 1.5 * b;
      for (const a of [{ x, y }, { x, y: y + b }]) if (a.x >= x0 - 1 && a.x <= x0 + w + 1 && a.y >= y0 - 1 && a.y <= y0 + h + 1) atoms.push(a);
    }
  }
  const bonds: Bond[] = [];
  for (let i = 0; i < atoms.length; i++) {
    for (let k = i + 1; k < atoms.length; k++) {
      const d = Math.hypot(atoms[i].x - atoms[k].x, atoms[i].y - atoms[k].y);
      if (d < b * 1.05) bonds.push({ a: i, b: k });
    }
  }
  return { atoms, bonds };
}

/** How far each graphite sheet slides under a push (sheet 0 is the bottom, held). */
export function graphiteSlide(push: number, sheet: number): number {
  return push <= 1 ? 0 : (push - 1) * 9 * sheet;
}

const BOX = { x: 40, y: 34, w: 320, h: 150 };

export const latticeFigure = figure(['compare'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  let kind: 'diamond' | 'graphite' = 'graphite';
  let push = 0;
  const tried = { diamond: false, graphite: false };

  const diamond = honeycomb(BOX.x + 10, BOX.y + 10, BOX.w - 20, BOX.h - 16, 17);

  const paint = () => {
    const parts: SVGElement[] = [];
    if (kind === 'diamond') {
      // A strong push barely bends diamond: a shear of a fraction of a bond.
      const shear = push * 0.25;
      const pos = diamond.atoms.map((a) => ({ x: a.x + shear * ((BOX.y + BOX.h - a.y) / BOX.h), y: a.y }));
      for (const bd of diamond.bonds) parts.push(line(pos[bd.a].x, pos[bd.a].y, pos[bd.b].x, pos[bd.b].y, COL.strong, 2.2));
      for (const p of pos) parts.push(svg('circle', { cx: p.x, cy: p.y, r: 4.5, fill: COL.carbon, stroke: COL.paper, 'stroke-width': 1 }));
      parts.push(label(BOX.x, 18, 'Diamond: every atom held by four strong bonds', { bold: true }));
    } else {
      const sheets = 4;
      const gap = 40;
      const step = 17;
      const yOf = (s: number) => BOX.y + BOX.h - 8 - s * gap;
      const xs = Array.from({ length: 20 }, (_, i) => BOX.x - 30 + i * step);
      for (let s = 0; s < sheets; s++) {
        const off = graphiteSlide(push, s);
        const y = yOf(s);
        // Weak bonds to the sheet below: whole while the sheets hold, gone once they slide.
        if (s > 0 && push <= 1) for (const x of xs) if (x >= BOX.x && x <= BOX.x + BOX.w) parts.push(line(x, y + 5, x, yOf(s - 1) - 5, COL.weak, 1.6, { 'stroke-dasharray': '3 3' }));
        const row = xs.map((x) => x + off).filter((x) => x >= BOX.x - 4 && x <= BOX.x + BOX.w + 4);
        for (let i = 1; i < row.length; i++) parts.push(line(row[i - 1], y, row[i], y, COL.strong, 2.2));
        for (const x of row) parts.push(svg('circle', { cx: x, cy: y, r: 4.5, fill: COL.carbon, stroke: COL.paper, 'stroke-width': 1 }));
      }
      parts.push(label(BOX.x, 18, 'Graphite: strong sheets, stacked and held by weak bonds', { bold: true }));
    }
    // The push: an arrow on the top, held at the bottom.
    if (push > 0) {
      const len = 10 + push * 5;
      parts.push(line(BOX.x - 20, BOX.y - 2, BOX.x - 20 + len, BOX.y - 2, COL.you, 3), svg('path', { d: `M${BOX.x - 20 + len},${BOX.y - 7} l8,5 l-8,5 z`, fill: COL.you }));
    }
    parts.push(line(BOX.x, BOX.y + BOX.h + 6, BOX.x + BOX.w, BOX.y + BOX.h + 6, COL.soft, 3), label(BOX.x + BOX.w / 2, BOX.y + BOX.h + 22, 'held at the bottom', { size: 'small', anchor: 'middle', soft: true }));
    redraw(g, ...parts);

    if (push === 0) f.readout.textContent = kind === 'diamond'
      ? 'Diamond. Push the top sideways and watch whether any bonds give way.'
      : 'Graphite, seen edge-on: each row of atoms is a sheet. Push the top sideways and watch the weak bonds between the sheets.';
    else if (kind === 'graphite') f.readout.textContent = push <= 1
      ? 'The weak bonds between the sheets are stretched but still hold.'
      : 'The weak bonds between sheets have given way and the sheets slide over each other, each still whole. A pencil leaves sheets like these on the paper.';
    else f.readout.textContent = push < 10
      ? 'The whole crystal leans a fraction of a bond length and springs back. To move any atom, strong bonds must break.'
      : 'Even the strongest push on this scale breaks no bond. The weak bonds in graphite gave way at a tenth of it.';
    if (push >= 1.5) tried[kind] = true;
    if (kind === 'diamond' && push >= 10) tried.diamond = true;
    if (tried.diamond && tried.graphite) t.done();
  };

  const pick = choices(['Graphite', 'Diamond'], (i) => { kind = i ? 'diamond' : 'graphite'; push = 0; s.set(0); paint(); });
  const s = slider('Sideways push', { min: 0, max: 10, step: 0.5, value: 0, show: (v) => (v === 0 ? 'none' : v <= 1 ? 'gentle' : v < 5 ? 'firm' : v < 10 ? 'hard' : 'as hard as it goes'), onInput: (v) => { push = v; paint(); }, color: 'you' });
  f.controls.append(pick.node, s.node);
  pick.pick(0);
  return f.node;
});
