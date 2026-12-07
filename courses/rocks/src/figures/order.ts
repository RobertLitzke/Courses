// Lesson 1: a crystal against a glass, as a still. The same atoms, silicon
// and oxygen, drawn flat: on the left in a repeating pattern (a crystal, as
// in quartz), on the right in a jumbled network with the same bonds but no
// repeat (a glass, as in obsidian or a window). The flat drawing is the usual
// textbook picture (Zachariasen, 1932): each silicon joined to three oxygens
// on the page, standing for the four it has in three dimensions.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { label, line, still } from 'didactics/draw';
import { honeycomb } from './lattice';
import { COL } from './kit';

const W = 400;
const H = 210;

function network(x0: number, y0: number, w: number, h: number, jitter: number, seed: number): SVGElement[] {
  const rng = makeRng(seed);
  // A honeycomb of silicons with an oxygen in the middle of every bond.
  const { atoms, bonds } = honeycomb(x0, y0, w, h, 24);
  const pos = atoms.map((a) => {
    const edge = a.x <= x0 + 1 || a.x >= x0 + w - 1 || a.y <= y0 + 1 || a.y >= y0 + h - 1;
    const j = edge ? 0.3 : 1;
    return { x: a.x + (rng() - 0.5) * jitter * j, y: a.y + (rng() - 0.5) * jitter * j };
  });
  const out: SVGElement[] = [];
  for (const b of bonds) {
    const p = pos[b.a];
    const q = pos[b.b];
    const mx = (p.x + q.x) / 2 + (rng() - 0.5) * jitter * 0.4;
    const my = (p.y + q.y) / 2 + (rng() - 0.5) * jitter * 0.4;
    out.push(line(p.x, p.y, mx, my, COL.strong, 1.6), line(mx, my, q.x, q.y, COL.strong, 1.6));
    out.push(svg('circle', { cx: mx, cy: my, r: 4.2, fill: COL.oxygen }));
  }
  for (const p of pos) out.push(svg('circle', { cx: p.x, cy: p.y, r: 3.4, fill: COL.silicon }));
  return out;
}

export function orderStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, H);
  s.append(
    label(20, 18, 'Crystal: one pattern, repeated', { bold: true }),
    label(215, 18, 'Glass: the same bonds, jumbled', { bold: true }),
    ...network(22, 34, 170, 140, 0, 3),
    ...network(217, 34, 170, 140, 15, 11),
    svg('circle', { cx: 30, cy: 196, r: 3.4, fill: COL.silicon }), label(38, 200, 'silicon', { size: 'small' }),
    svg('circle', { cx: 100, cy: 196, r: 4.2, fill: COL.oxygen }), label(108, 200, 'oxygen', { size: 'small' }),
    label(380, 200, 'flat drawing; real bonds point in 3D', { size: 'small', anchor: 'end', soft: true }),
  );
  return { node };
}
