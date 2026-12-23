// Branch W1: how strip weaving builds a large pattern. A narrow loom weaves a
// long strip in which plain, warp-striped stretches alternate with blocks of
// patterned weft. Sewn edge to edge with alternate strips shifted by one
// block length, the blocks fall into a checkerboard across the whole cloth,
// the classic layout of Asante kente. Gold, red and black stand for kente's
// colors; the stripes run along the warp, the bars across it.
// An everyday figure: the reader should be able to work out that the pattern
// belongs to the sewing, because every strip is the same and only its place
// in the cloth changes.
// Goal 'checker': alternate strips shifted by one block (or three).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, slider } from './kit';
import { linen, LOOK } from './look';
import { weaveOver } from './pieces';

export const BLOCK = 36;
const [W, H] = [400, 304];
const STRIPS = 9;
const SW = 40.8;
const [X0, TOP, LEN] = [16, 40, 216];
let clips = 0;

/** Whether this shift (in block lengths) puts each weft block beside a striped stretch. */
export const checkered = (shift: number) => Math.abs(shift % 2) === 1;

/** One strip at the origin, longer than the cloth: striped stretches by turns with patterned blocks. */
function strip(): SVGElement {
  const g = svg('g');
  const [gold, red, black, green] = [COL.gold, COL.madder, '#23202a', '#2f6b45'];
  const box = (x: number, y: number, w: number, h: number, fill: string) => svg('rect', { x, y, width: w, height: h, fill });
  for (let b = -2; b < LEN / BLOCK + 2; b++) {
    const y = b * BLOCK;
    if (b % 2 === 0) {
      // Weft packed in bars across the strip, hiding the warp.
      g.append(box(0, y, SW, BLOCK, red), box(0, y + 1.5, SW, 3.5, black), box(0, y + BLOCK - 5, SW, 3.5, black), box(0, y + 9, SW, 18, black));
      for (let i = 0; i < 5; i++) g.append(svg('path', { d: `M${i * 8.16},${y + 18} l4.08,-7.5 l4.08,7.5 l-4.08,7.5 Z`, fill: gold }));
    } else {
      // The warp's own stripes, along the strip.
      g.append(box(0, y, SW, BLOCK, gold), box(5, y, 4, BLOCK, green), box(13, y, 3, BLOCK, red), box(18.9, y, 3, BLOCK, black), box(24.8, y, 3, BLOCK, red), box(31.8, y, 4, BLOCK, green));
    }
  }
  return g;
}

export const stripsFigure = figure(['checker'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const id = `strips-${++clips}`;
  const weave = weaveOver(2.6);
  const moving: SVGElement[] = [];
  const cloth = svg('g', { 'clip-path': `url(#${id})` });
  for (let s = 0; s < STRIPS; s++) {
    const inner = strip();
    if (s % 2) moving.push(inner);
    cloth.append(svg('g', { transform: `translate(${X0 + s * SW} ${TOP})` }, inner));
  }
  cloth.append(svg('rect', { x: X0, y: TOP, width: STRIPS * SW, height: LEN, fill: weave.url }));
  // The seams.
  for (let s = 1; s < STRIPS; s++) cloth.append(svg('path', { d: `M${X0 + s * SW},${TOP} v${LEN}`, stroke: '#1a1420', 'stroke-width': 1.6, opacity: 0.75 }), svg('path', { d: `M${X0 + s * SW},${TOP} v${LEN}`, stroke: '#f5f0e2', 'stroke-width': 1.1, 'stroke-dasharray': '3 5', opacity: 0.8 }));
  f.svg.append(linen(W, H), weave.defs, svg('clipPath', { id }, svg('rect', { x: X0, y: TOP, width: STRIPS * SW, height: LEN })), cloth, g);
  let shift = 0;

  const paint = () => {
    for (const m of moving) m.setAttribute('transform', `translate(0 ${(-shift * BLOCK).toFixed(2)})`);
    const ok = checkered(shift);
    const mine = LOOK.deep(COL.you);
    redraw(g,
      LOOK.ink(16, 26, ok ? 'A checkerboard' : shift % 2 === 0 ? 'Bands across the cloth' : 'Blocks overlap unevenly', { as: 'title' }),
      LOOK.soft(384, 26, `${STRIPS} strips, a hand wide each`, { anchor: 'end' }),
      // The strips that move, and by how much.
      ...Array.from({ length: Math.floor(STRIPS / 2) }, (_, i) => { const x = X0 + (2 * i + 1.5) * SW; return svg('path', { d: `M${x},${TOP + LEN + 6} l-6,9 h12 Z`, fill: COL.you }); }),
      LOOK.ink(200, TOP + LEN + 32, `every other strip shifted ${shift} block${shift === 1 ? '' : 's'}`, { anchor: 'middle', color: mine }));
    f.readout.textContent = ok
      ? 'Each patterned block now sits beside a plain striped stretch, and the blocks form a checkerboard across the whole cloth. No single strip holds the design.'
      : shift === 0
        ? 'Sewn level, the patterned blocks line up in bands across the cloth.'
        : shift === 2
          ? 'Shifted two blocks, each strip is back in step with its neighbors, and the blocks line up in bands again.'
          : 'Shifted part of a block, the blocks overlap their neighbors unevenly. Weavers plan the block lengths so that the strips fit.';
    if (ok) t.done();
  };

  const s = slider('Shift of every other strip', { min: 0, max: 2, step: 0.25, value: shift, show: (v) => `${v} block${v === 1 ? '' : 's'}`, onInput: (v) => { shift = v; paint(); }, color: 'you' });
  f.controls.append(s.node);
  paint();
  return f.node;
});
