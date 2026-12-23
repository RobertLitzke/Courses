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
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL, figure, guessFirst, slider } from './kit';
import { DUSK, cream, frame, ink, mix, pale, soft, still } from './art';

const W = 400;
const H = 300;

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
  const x0 = 12;
  const y0 = 54;
  const bw = 15.65;
  const bh = 16;

  const paint = () => {
    const cut = cutoff(price);
    let ore = 0;
    let metal = 0;
    const parts: SVGElement[] = [ink(12, 24, `Copper at $${price} a kilogram`, { as: 'title' }), ink(388, 24, `ore: ${cut.toFixed(2)}% or more`, { anchor: 'end', color: '#a3441a' })];
    parts.push(svg('rect', { x: x0, y: y0 - 9, width: COLS * bw, height: 9, fill: '#93a76d' }), svg('rect', { x: x0, y: y0, width: COLS * bw, height: ROWS * bh, fill: '#6d6157' }));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const gr = G[r][c];
      const isOre = gr >= cut;
      if (isOre) { ore++; metal += gr; }
      const k = Math.min(1, gr / 1.3);
      const fill = isOre ? mix('#ffd08a', '#b5421a', k) : mix('#d5ccbe', '#968b7e', k);
      parts.push(svg('rect', { x: x0 + c * bw, y: y0 + r * bh, width: bw - 1.2, height: bh - 1.2, fill }));
    }
    const avg = ore ? metal / ore : 0;
    // Every grade in the deposit on one scale, cut at the grade that just pays.
    const X = (v: number) => 12 + (v / 1.4) * 376;
    const foot = y0 + ROWS * bh;
    for (let v = 0; v < 1.4; v += 0.05) parts.push(svg('rect', { x: X(v), y: foot + 28, width: X(0.05) - X(0) + 0.4, height: 14, fill: v + 0.025 >= cut ? mix('#ffd08a', '#b5421a', Math.min(1, v / 1.3)) : mix('#d5ccbe', '#968b7e', Math.min(1, v / 1.3)) }));
    parts.push(svg('line', { x1: X(Math.min(1.4, cut)), x2: X(Math.min(1.4, cut)), y1: foot + 22, y2: foot + 47, stroke: COL.ink, 'stroke-width': 3.4, 'stroke-linecap': 'round' }));
    parts.push(cut > 0.45 ? ink(12, foot + 21, 'waste: costs more than it yields') : ink(12, foot + 21, 'waste'), ink(388, foot + 21, 'ore: pays to mine', { anchor: 'end', color: '#a3441a' }));
    parts.push(soft(12, foot + 57, '0%'), soft(388, foot + 57, '1.4% copper', { anchor: 'end' }), ink(200, foot + 77, `${ore} of ${ROWS * COLS} blocks are ore, averaging ${avg.toFixed(2)}% copper`, { anchor: 'middle' }));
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
  const { node, svg: s } = still(W, 276, DUSK);
  s.append(cream(12, 24, 'Oxygen in the air, and banded iron', { as: 'title' }));
  const X = (ga: number) => 88 + ((4 - ga) / 4) * 296; // billions of years ago, 4 to 0
  const Y = (logPal: number) => 212 - ((logPal + 6) / 6) * 150; // log10 of share of today's level, -6 to 0
  // Banded iron window, mostly 2.8 to 1.8 billion years ago, drawn as its own red and gray bands.
  const [b0, b1] = [X(2.8), X(1.8)];
  for (let i = 0; i < 15; i++) s.append(svg('rect', { x: b0, y: 62 + i * 10, width: b1 - b0, height: 10.4, fill: i % 2 ? '#7c5b63' : '#a8452f', opacity: 0.5 }));
  s.append(cream((b0 + b1) / 2, 54, 'most banded iron', { anchor: 'middle', color: '#ffb199' }));
  for (const [v, txt] of [[0, 'today'], [-2, '1% of it'], [-4, '0.01%'], [-6, 'almost none']] as const) s.append(line(88, Y(v), 384, Y(v), '#fbeedb', 0.8, { opacity: v === -6 ? '0.7' : '0.2' }), pale(82, Y(v) + 4, txt, { anchor: 'end' }));
  for (const ga of [4, 3, 2, 1, 0]) s.append(line(X(ga), 212, X(ga), 217, '#fbeedb', 1.2), pale(X(ga), 231, ga === 0 ? 'now' : String(ga), { anchor: 'middle' }));
  s.append(pale(236, 247, 'billions of years ago', { anchor: 'middle' }));
  // A schematic curve: almost none, a rise about 2.4 billion years ago, low for a long time, a second rise late.
  const pts: [number, number][] = [[4, -6], [2.5, -5.8], [2.4, -2.2], [2.0, -1.6], [1.0, -2], [0.8, -1.6], [0.55, -0.6], [0.4, -0.1], [0, 0]];
  const path = pts.map(([a, v]) => `${X(a).toFixed(1)},${Y(v).toFixed(1)}`).join(' L');
  s.append(svg('path', { d: `M${path} L${X(0)},212 L${X(4)},212 Z`, fill: '#6fc3e6', opacity: 0.28 }), svg('path', { d: `M${path}`, fill: 'none', stroke: '#8fdcfb', 'stroke-width': 3.4, 'stroke-linejoin': 'round' }), svg('circle', { cx: X(2.4), cy: Y(-2.2), r: 5, fill: '#ffffff' }));
  s.append(cream(X(2.4) + 12, Y(-3.4), 'the Great Oxidation', { edge: '#3b2c4a' }), pale(X(2.4) + 12, Y(-3.4) + 16, '2.4 billion years ago', { edge: '#3b2c4a', color: '#eadff0' }));
  s.append(pale(W / 2, 269, 'Schematic. Each line up is 100 times more oxygen.', { anchor: 'middle' }));
  return { node };
}
