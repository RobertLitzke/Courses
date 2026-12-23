// Lesson C2, Corn has no wild ancestor: teosinte turned into maize one trait
// at a time, each change set by one or a few genes.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, toggles } from './kit';
import { cell, INK, LOOK } from './look';
import { blade, shape, soil, stem } from './plate';

const W = 400;

export const TRAITS = [
  { id: 'stalk', name: 'One main stalk', gene: 'tb1', says: 'A more active teosinte branched1 keeps side branches short, so the plant puts its sugar into a few big ears on one stalk instead of many small ones on many branches.' },
  { id: 'naked', name: 'Naked kernels', gene: 'tga1', says: 'One changed letter in teosinte glume architecture1 leaves the stony case soft and small, so the kernel sits exposed on the cob and can be eaten or ground without cracking.' },
  { id: 'stays', name: 'Ear stays whole', gene: 'several', says: 'The ear no longer falls apart when ripe. Good for a farmer gathering it; fatal for a wild plant, so maize now depends on people to sow it.' },
  { id: 'rows', name: 'Many rows', gene: 'many', says: 'Teosinte has one row of kernels on each side; slow selection by farmers over thousands of years, through many genes of small effect, gave cobs of eight to twenty rows.' },
] as const;

const [HUSK, GOLD, STONE, TASSEL] = ['#b9c77a', '#f0bf3a', '#7d6a4a', '#c9a46a'];

/** The whole plant, bushy or on one stalk. */
function plant(stalk: boolean, rows: boolean): SVGElement[] {
  const [cx, base] = [96, 272];
  const out: SVGElement[] = [];
  const blades = (x: number, y: number, h: number, n: number, k: number) => {
    for (let i = 0; i < n; i++) {
      const d = i % 2 ? -1 : 1;
      const yy = y - (h * (i + 0.7)) / (n + 0.4);
      const L = (62 - i * 5) * k;
      out.push(...shape([[x, yy + 3], [x + d * L * 0.4, yy - 15 * k], [x + d * L * 0.8, yy - 8 * k], [x + d * L, yy + 14 * k], [x + d * L, yy + 14 * k], [x + d * L * 0.74, yy - 1 * k], [x + d * L * 0.36, yy - 6 * k], [x, yy + 8]], COL.leaf, 0.5, 1.2));
    }
  };
  const tassel = (x: number, y: number, k: number) => [-26, -12, 0, 12, 26].map((d) => out.push(...stem([[x, y], [x + d * 0.45 * k, y - 14 * k], [x + d * k, y - 24 * k]], 2.6 * k + 0.6, 1.6, TASSEL, 0.9, 0.8)));
  const smallEar = (x: number, y: number, deg: number) => out.push(...shape(blade(x, y, 20, 7, deg, 0.45), HUSK, 0.85, 1.1), svg('path', { d: `M${x + 20 * Math.cos((deg * Math.PI) / 180)},${y + 20 * Math.sin((deg * Math.PI) / 180)} q3,-5 1,-9`, stroke: '#a0553a', 'stroke-width': 1.2, fill: 'none' }));
  if (stalk) {
    out.push(...stem([[cx, base], [cx + 1, 160], [cx, 62]], 11, 6, COL.leaf, 0.55, 1.6));
    blades(cx, base - 6, 200, 7, 1);
    out.push(...shape(blade(cx + 4, 176, rows ? 58 : 38, rows ? 22 : 13, -72, 0.45), HUSK, 0.95, 1.6), ...[-3, 0, 3].map((d) => svg('path', { d: `M${cx + (rows ? 22 : 16)},${rows ? 122 : 141} q${d},-9 ${d * 2 + 4},-13`, stroke: '#a0553a', 'stroke-width': 1.3, fill: 'none' })));
    tassel(cx, 64, 1.15);
  } else {
    // Many stems from one base, each with its own ears and tassel.
    for (const [dx, top, k] of [[-58, 122, 0.6], [52, 112, 0.6], [-26, 86, 0.66], [22, 78, 0.7]] as const) {
      const mid: P[] = [[cx + dx * 0.08, base], [cx + dx * 0.6, base - 60], [cx + dx * 0.95, top + 50], [cx + dx, top]];
      out.push(...stem(mid, 5, 3, COL.leaf, 0.55, 1.2));
      blades(cx + dx * 0.9, base - 44, base - 44 - top, 4, k * 0.8);
      for (const [q, d] of [[0.3, 1], [0.55, -1]] as const) smallEar(cx + dx * 0.95, top + (base - top) * q, d > 0 ? -52 : -128);
      tassel(cx + dx, top, 0.6);
    }
  }
  out.push(...soil(8, base, 178, 8));
  return out;
}

/** One ear, close up, with whichever changes are on. */
function ear(naked: boolean, stays: boolean, rows: boolean): SVGElement[] {
  const out: SVGElement[] = [];
  const x = 296;
  const kernel = (px: number, py: number, w: number, h: number, i: number, turn = 0) => {
    const at = (dx: number, dy: number): P => [px + dx * Math.cos(turn) - dy * Math.sin(turn), py + dx * Math.sin(turn) + dy * Math.cos(turn)];
    // A stony case is a sharp-cornered block; a bare kernel is round, in a small cup.
    if (!naked) return shape([at(-w / 2, -h * 0.4), at(-w / 2, -h * 0.4), at(w / 2, -h / 2), at(w / 2, -h / 2), at(w * 0.42, h / 2), at(w * 0.42, h / 2), at(-w * 0.44, h * 0.42), at(-w * 0.44, h * 0.42)], STONE, 0.8, 1.4);
    return shape(cell(px, py, w * 0.96, h * 0.98, i, 0.25, 0.03), GOLD, 0.85, 1.2);
  };
  if (rows) {
    const [top, h, n] = [56, 170, 14];
    out.push(...shape(blade(x, top + h + 8, h + 16, 78, -90, 0.42, true), '#e9d9a0', 0.9, 1.6));
    for (let r = 0; r < n; r++) {
      const y = top + h - 4 - (r * (h - 6)) / n;
      const half = 34 * Math.sin(Math.PI * (0.2 + (0.72 * r) / n)) ** 0.5;
      const loose = !stays && r < 3;
      for (let c = 0; c < 7; c++) {
        const u = -0.86 + (c * 1.72) / 6;
        const edge = Math.sqrt(1 - u * u * 0.72);
        if (loose && (c + r) % 2) continue;
        out.push(...kernel(x + half * Math.sin(u * 1.3) * 1.04, y, half * 0.3 * edge + 1.5, 11.5, r * 7 + c));
      }
    }
    if (!stays) for (const [dx, dy, q] of [[-50, 180, 0.5], [44, 188, -0.4], [58, 166, 0.9], [-62, 158, 1.2]]) out.push(...kernel(x + dx, 46 + dy, 10, 11, dy, q));
    return out;
  }
  for (let k = 0; k < 9; k++) {
    // An ear that shatters drops its ripest cases first, from the top.
    const loose = !stays && k > 5;
    const side = k % 2 ? 1 : -1;
    const y = 208 - k * 17;
    out.push(...(loose ? kernel(x + side * (30 + (k - 5) * 9), y - 4 + (k - 5) * 22, 19, 16, k, side * (0.4 + k * 0.2)) : kernel(x + side * 7, y, 21, 18, k, side * 0.18)));
  }
  if (!stays) out.push(svg('path', { d: `M${x},106 v8 M${x + 34},84 q12,6 14,18 m-4,-5 l4,6 l4,-6`, stroke: INK, 'stroke-width': 1.1, fill: 'none' }));
  return out;
}

/** What the reader should work out: a few changes, each to one part of the plant, are enough to make maize out of a grass nobody would take for it. */
export const cornFigure = figure(['maize'], (_ctx, t) => {
  const f = LOOK.frame(W, 300, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let on = [false, false, false, false];
  let last = -1;
  const paint = () => {
    const shown = open();
    const [stalk, naked, stays, rows] = shown ? on : [false, false, false, false];
    const n = [stalk, naked, stays, rows].filter(Boolean).length;
    redraw(g,
      ...plant(stalk, rows), ...ear(naked, stays, rows),
      words(12, 24, n === 4 ? 'Maize' : n ? 'Part way' : 'Teosinte', { as: 'title', color: INK, edge: 'none' }), ink(388, 22, 'One ear, close up', { anchor: 'end' }),
      svg('path', { d: 'M200,14 V286', stroke: INK, opacity: 0.2 }),
      ink(296, 262, `${naked ? 'bare kernels' : 'kernels in stony cases'}`, { anchor: 'middle' }), soft(296, 278, `${rows ? 'many rows' : 'one row a side'}${stays ? ', stays whole' : ', falls apart'}`, { anchor: 'middle' }),
      soft(388, 294, 'not to scale', { anchor: 'end' }),
    );
    if (!shown) return;
    f.readout.textContent = last < 0
      ? 'Teosinte: a bushy grass with many small ears, each a single row of five to twelve hard-cased kernels that fall apart when ripe. Turn on the changes one at a time.'
      : on[last] ? `${TRAITS[last].says}` : `Back to the teosinte form of this trait.`;
    if (on.every(Boolean)) t.done();
  };
  const sw = toggles(TRAITS.map((x) => x.name), on, (s) => { last = s.findIndex((v, i) => v !== on[i]); on = s; paint(); });
  f.controls.append(sw.node);
  const open = guessFirst(t, f, {
    ask: 'Teosinte looks nothing like maize. When George Beadle crossed the two and grew thousands of their grandchildren, how many genes did he estimate made most of the difference?',
    options: ['Four or five', 'Hundreds', 'Just one'],
    answer: 0,
    reveal: 'done',
    sliders: [],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
