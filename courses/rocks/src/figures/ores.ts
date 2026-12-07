// Branch O (ores and metals).
//
// cutoffFigure (601): when rock becomes ore. A cross-section through a
// low-grade copper deposit, cut into blocks, each with its own grade, richest
// in the middle and fading outward. Mining and processing a tonne costs the
// same whatever the grade; a block is ore if the copper in it, at the price
// the reader sets, pays for that. The cut-off grade is the grade at which a
// block just pays. Raising the price lowers the cut-off and turns waste into
// ore without changing the rock. Values are illustrative but of the right
// size: about $20 a tonne to mine and process, 85 percent of the copper
// recovered, copper at $2 to $14 a kilogram.
//
// oxygenStill (604): oxygen in the air through Earth's history, as a share
// of today's, on a schematic log scale, with the age of most banded iron
// formations shaded.

import { svg } from 'didactics/dom';
import { label, line, redraw, still } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, figure, frame, guessFirst, slider } from './kit';

const W = 400;
const H = 250;

/** Dollars to mine and process one tonne of rock. */
export const COST = 20;
/** Share of the copper in the rock that the mill recovers. */
export const RECOVERY = 0.85;
/** The grade, in percent copper, at which a tonne just pays for itself at `price` dollars a kilogram. */
export const cutoff = (price: number): number => COST / (10 * price * RECOVERY);

const COLS = 24;
const ROWS = 10;
/** Block grades, percent copper, richest in the middle of the deposit. */
export function grades(seed = 601): number[][] {
  const rng = makeRng(seed);
  const out: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    out.push([]);
    for (let c = 0; c < COLS; c++) {
      const dx = (c - (COLS - 1) / 2) / 7;
      const dy = (r - 5.5) / 4.5;
      out[r].push(Math.max(0, 1.3 * Math.exp(-(dx * dx + dy * dy)) + (rng() - 0.5) * 0.12));
    }
  }
  return out;
}
/** How many blocks are ore at `price`. */
export const oreBlocks = (price: number, g = grades()): number => g.flat().filter((x) => x >= cutoff(price)).length;

export const cutoffFigure = figure(['price'], (_ctx, t) => {
  const f = frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  const G = grades();
  const start = 3;
  let price = start;
  let guessed = false;
  const x0 = 16;
  const y0 = 56;
  const bw = 15;
  const bh = 15;

  const paint = () => {
    const cut = cutoff(price);
    let ore = 0;
    let metal = 0;
    const parts: SVGElement[] = [label(16, 18, `Copper at $${price} a kilogram`, { bold: true })];
    parts.push(label(16, 34, `cut-off grade ${cut.toFixed(2)} percent copper`, { size: 'small' }));
    parts.push(svg('rect', { x: x0, y: y0 - 6, width: COLS * bw, height: 6, fill: '#a8b88a' }));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const gr = G[r][c];
      const isOre = gr >= cut;
      if (isOre) { ore++; metal += gr; }
      const k = Math.min(1, gr / 1.3);
      const fill = isOre ? mix('#f2c58a', '#b4531e', k) : mix('#d9d6cf', '#9a958c', k);
      parts.push(svg('rect', { x: x0 + c * bw, y: y0 + r * bh, width: bw - 1, height: bh - 1, fill }));
    }
    parts.push(svg('rect', { x: x0, y: y0, width: COLS * bw, height: ROWS * bh, fill: 'none', stroke: COL.ink, 'stroke-width': 0.6 }));
    const avg = ore ? metal / ore : 0;
    parts.push(svg('rect', { x: x0, y: 214, width: 12, height: 10, fill: '#cf7a3a' }), label(x0 + 18, 223, 'ore: pays to mine', { size: 'small' }));
    parts.push(svg('rect', { x: 150, y: 214, width: 12, height: 10, fill: '#bdb9b1' }), label(168, 223, 'waste: costs more than it yields', { size: 'small' }));
    parts.push(label(16, 244, `${ore} of ${ROWS * COLS} blocks are ore, averaging ${avg.toFixed(2)} percent copper`, { size: 'small', soft: true }));
    redraw(g, ...parts);
    f.readout.textContent = `Mining and milling a tonne costs about $${COST}. At $${price} a kilogram, a tonne of rock must hold at least ${(cut * 10).toFixed(1)} kg of copper, ${cut.toFixed(2)} percent, to pay for itself. ${price > start ? 'The rock has not changed; the price has turned waste into ore.' : 'Darker blocks are richer.'}`;
    if (guessed && price >= 2 * start) t.done();
  };

  const p = slider('Price of copper', { min: 2, max: 14, step: 1, value: price, show: (v) => `$${v} a kilogram`, onInput: (v) => { price = v; paint(); }, color: 'hot' });
  f.controls.append(p.node);
  paint();
  guessFirst(t, f, {
    ask: 'The price of copper doubles. What happens to the ore in this deposit?',
    options: ['More of the same rock becomes ore', 'Nothing: the rock is the same', 'The ore becomes richer'],
    answer: 0,
    why: [
      'Leaner rock now pays for its mining, so the cut-off grade falls and blocks that were waste become ore.',
      'The rock is the same, but whether it is ore depends on what its copper sells for.',
      'Each block holds just as much copper as before; what changes is which blocks are worth mining.',
    ],
    sliders: [p],
    hidden: [p.node],
    after: () => { guessed = true; paint(); },
  });
  return f.node;
});

export function oxygenStill(): { node: HTMLElement } {
  const { node, svg: s } = still(W, 240);
  s.append(label(16, 18, 'Oxygen in the air, and when banded iron formed', { bold: true }));
  const X = (ga: number) => 84 + ((4 - ga) / 4) * 296; // billions of years ago, 4 to 0
  const Y = (logPal: number) => 190 - ((logPal + 6) / 6) * 140; // log10 of share of today's level, -6 to 0
  // Banded iron window, mostly 2.8 to 1.8 Ga.
  s.append(svg('rect', { x: X(2.8), y: 44, width: X(1.8) - X(2.8), height: 146, fill: '#b4531e', opacity: 0.15 }));
  s.append(label((X(2.8) + X(1.8)) / 2, 58, 'most banded iron', { size: 'small', bold: true, anchor: 'middle', fill: '#8a3a14' }));
  // Axes.
  s.append(line(84, 190, 380, 190, COL.soft, 1), line(84, 44, 84, 190, COL.soft, 1));
  for (const ga of [4, 3, 2, 1, 0]) s.append(label(X(ga), 204, `${ga}`, { size: 'small', anchor: 'middle', soft: true }));
  s.append(label(232, 220, 'billions of years ago', { size: 'small', anchor: 'middle', soft: true }));
  for (const [v, txt] of [[0, 'today'], [-2, '1% of today'], [-4, '0.01%'], [-6, 'almost none']] as const) s.append(label(80, Y(v) + 4, txt, { size: 'small', anchor: 'end', soft: true }));
  // A schematic curve: almost none, a rise about 2.4 Ga, low for a long time, a second rise late.
  const pts: [number, number][] = [[4, -6], [2.5, -5.8], [2.4, -2.2], [2.0, -1.6], [1.0, -2], [0.8, -1.6], [0.55, -0.6], [0.4, -0.1], [0, 0]];
  s.append(svg('path', { d: 'M' + pts.map(([a, v]) => `${X(a).toFixed(1)},${Y(v).toFixed(1)}`).join(' L'), fill: 'none', stroke: COL.water, 'stroke-width': 2.4 }));
  s.append(label(X(2.4) + 6, Y(-3.2), 'the Great Oxidation', { size: 'small', bold: true }), label(X(2.4) + 6, Y(-3.2) + 12, 'about 2.4 billion years ago', { size: 'small', soft: true }));
  s.append(label(16, 236, 'Schematic: oxygen as a share of today\'s level, on a squeezed scale.', { size: 'small', soft: true }));
  return { node };
}

/** Mix two hex colours, `k` of the way from a to b. */
function mix(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
}
