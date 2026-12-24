// Branch M5: how far a cloth stretches and how much of the stretch it keeps
// once let go. Round, illustrative numbers. A plain woven cotton gives only a
// few percent along its threads before they take the load. A cotton jersey
// stretches easily as its loops change shape, but cotton has little elastic
// recovery, so part of a big stretch stays (a baggy knee). A knit with a
// little elastane springs back almost fully; worn elastane, broken down by
// heat, chlorine and age, behaves like plain cotton again.
// An everyday figure: the reader should be able to work out that stretching and
// springing back are two different things. The same strip is drawn pulled and
// let go, and a chart keeps what each cloth tried so far has kept.
// Goal 'compare': jersey and the elastane knit each stretched 30 percent or more.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { knitTile, weaveTile } from './cloth-art';
import { COL, figure, pills, slider } from './kit';
import { linen, LOOK, stitch } from './look';

export const CLOTHS: readonly { name: string; max: number; keep: (s: number) => number }[] = [
  { name: 'Woven cotton', max: 3, keep: () => 0 },
  { name: 'Cotton jersey', max: 60, keep: (s) => Math.max(0, s - 8) * 0.3 },
  { name: 'Jersey with 5% elastane', max: 60, keep: (s) => s * 0.03 },
  { name: 'Worn elastane', max: 60, keep: (s) => Math.max(0, s - 8) * 0.25 },
];

const [W, H] = [400, 344];
/** The strip's left end, its length at rest and its height. */
const [X0, L, TALL] = [16, 202, 44];
const DYES = ['#5d93c9', COL.yarn, '#4f9a8b', '#8d7aa8'] as const;

export const stretchFigure = figure(['compare'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  let k = 1;
  let pull = 20;
  const seen = new Set<number>();
  /** The furthest each cloth has been pulled: its line is drawn only that far. */
  const far = CLOTHS.map(() => 0);
  const a = axes(LOOK, { x: 34, y: 218, w: 250, h: 78, across: { from: 0, to: 60, marks: [0, 20, 40, 60], name: 'pulled, % longer' }, up: { from: 0, to: 16, marks: [0, 5, 10, 15] } });
  f.svg.append(linen(W, H), LOOK.ink(16, 206, 'What it keeps once let go, % longer'), ...a.ground, g);

  /** The strip at `more` percent longer: loops open sideways and the strip narrows; a weave hardly changes. */
  const strip = (y: number, more: number): SVGElement[] => {
    const wide = L * (1 + more / 100);
    const tall = k === 0 ? TALL : TALL * (1 - 0.3 * (more / 60));
    const top = y + (TALL - tall) / 2;
    const face = k === 0 ? weaveTile({ pitch: 7.4 * (1 + more / 100), wide: 6.4, warp: DYES[0], weft: '#ead9b4', x: X0, y: top }) : knitTile(wide / 24, tall / 5, DYES[k], X0, top);
    return [face.defs, svg('rect', { x: X0, y: top, width: wide, height: tall, rx: 1.5, fill: face.url })];
  };

  const paint = () => {
    const c = CLOTHS[k];
    const s = Math.min(pull, c.max);
    const kept = c.keep(s);
    far[k] = Math.max(far[k], s);
    const end = X0 + L;
    const over = (y: number, more: number, dye: string, words: string) => [
      ...(more >= 1 ? [svg('path', { d: `M${end},${y - 4} v8 M${end},${y} H${X0 + L * (1 + more / 100)} m0,-4 v8`, fill: 'none', stroke: dye, 'stroke-width': 2.4 })] : []),
      LOOK.ink(X0 + L * (1 + more / 100) + 8, y + 4, words, { color: dye })];
    const back = LOOK.deep(COL.you);
    const parts: SVGElement[] = [
      LOOK.ink(16, 25, c.name, { as: 'title' }), LOOK.soft(384, 25, 'stitched line: length at rest', { anchor: 'end' }),
      LOOK.ink(16, 46, 'Pulled'), ...strip(52, s), ...over(42, s, LOOK.color.ink, `+${s}%`),
      LOOK.ink(16, 121, 'Let go'), ...strip(127, kept), ...over(117, kept, back, kept < 1 ? 'springs back' : `keeps ${kept.toFixed(0)}%`),
      stitch([[end, 34], [end, 178]], LOOK.color.ink),
    ];
    CLOTHS.forEach((x, i) => {
      if (!far[i]) return;
      const on = i === k;
      const dye = LOOK.deep(DYES[i]);
      const n = Math.max(1, Math.round(far[i]));
      parts.push(a.curve(Array.from({ length: n + 1 }, (_, j) => { const v = (far[i] * j) / n; return [v, x.keep(v)] as const; }), dye, on ? 2.8 : 1.7));
      const fromEnd = [0, -4, 0, 9][i];
      if (far[i] > 24) parts.push((on ? LOOK.ink : LOOK.soft)(a.X(far[i]) + 7, a.Y(x.keep(far[i])) + 4 + fromEnd, ['woven', 'cotton jersey', '5% elastane', 'worn elastane'][i], { color: dye }));
    });
    parts.push(a.dot(s, kept, COL.you, 5.4));
    redraw(g, ...parts);
    f.readout.textContent = pull > c.max
      ? `The woven threads lie straight along the pull, so they take the load directly. The cloth gives about ${c.max}% and then resists: a cotton fiber breaks when it is only 6 to 10% longer.`
      : kept < 1
        ? `Stretched ${s}%, it springs back to within ${kept.toFixed(1)}% of its length. ${k === 2 ? 'The elastane fibers pull the loops back into shape.' : 'The threads straighten slightly and then recover.'}`
        : `Stretched ${s}%, it keeps ${kept.toFixed(0)}% of extra length. ${k === 2 ? 'The elastane fibers pull the loops almost all the way back.' : `The loops have been pulled out of shape, and ${k === 3 ? 'the damaged elastane no longer pulls them back.' : 'cotton has little elastic recovery to pull them back.'}`}`;
    if (s >= 30) seen.add(k);
    if (seen.has(1) && seen.has(2)) t.done();
  };

  const sl = slider('Pull', { min: 0, max: 60, step: 1, value: pull, show: (v) => `${v}% longer`, onInput: (v) => { pull = v; paint(); }, color: 'you' });
  const c = pills('Cloth', { options: CLOTHS.map((x) => x.name), value: k, color: COL.yarn, onInput: (i) => { k = i; paint(); } });
  c.node.style.order = '-1';
  f.controls.append(sl.node, c.node);
  paint();
  return f.node;
});
