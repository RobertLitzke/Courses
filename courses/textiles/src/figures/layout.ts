// Branch F1: how much of a length of cloth a garment uses. Pattern pieces
// laid on cloth 70 cm wide, in centimetres, for four kinds of garment: a
// draped peplos (one uncut rectangle), an early medieval tunic of rectangles
// and triangular gores cut so that nothing is left over, a fitted 14th
// century gown of shaped panels, and a 1930s dress cut on the bias (at 45
// degrees to the threads, so that it drapes and clings). The pieces are
// simplified, but the share of cloth wasted follows from their shapes.
// An everyday figure: the reader should be able to work out that a closer fit,
// or a cut across the threads, is paid for in cloth. All four are laid on the
// same scale, and the share each one uses stays on show.
// Goal 'all': every garment laid out.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, pills, tint } from './kit';
import { linen, LOOK, woven } from './look';

type Pt = [number, number];
const WIDTH = 70;

const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A panel narrow at the waist and flared at the hem, lying along the cloth; flipped panels nest head to toe. */
const panel = (x: number, flip: boolean): Pt[] => {
  const top = 30;
  const waist = 22;
  const hem = 34;
  const L = 130;
  const pts: Pt[] = [[0, 0], [40, 0], [L, 0], [L, hem], [40, waist], [0, top]];
  return pts.map(([u, v]) => [x + (flip ? L - u : u), flip ? WIDTH - v : v]);
};
const rotated = (cx: number, cy: number, w: number, h: number): Pt[] => {
  const c = Math.SQRT1_2;
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [cx + (u - v) * c, cy + (u + v) * c]);
};

export const GARMENTS: readonly { name: string; when: string; pieces: Pt[][]; say: string }[] = [
  { name: 'Peplos', when: 'Greece, 5th century BC', pieces: [rect(0, 0, 180, WIDTH)], say: 'One rectangle straight from the loom, folded, pinned at the shoulders and belted. Nothing is cut, and the cloth can be reused for anything.' },
  {
    name: 'Tunic with gores',
    when: 'Europe, about 1000',
    pieces: [rect(0, 0, 110, 45), rect(110, 0, 110, 45), ...[0, 55, 110, 165].flatMap((x): Pt[][] => [[[x, 45], [x + 55, 45], [x, WIDTH]], [[x + 55, 45], [x + 55, WIDTH], [x, WIDTH]]])],
    say: 'Rectangles for the body and sleeves, and the leftover strip cut diagonally into triangular gores that widen the skirt. Almost nothing is wasted, but the fit is loose.',
  },
  {
    name: 'Fitted gown',
    when: 'Europe, about 1370',
    pieces: [panel(0, false), panel(0, true), panel(130, false), panel(130, true)],
    say: 'Shaped panels follow the chest, waist and hips. Their curves cannot nest perfectly, so offcuts are left between them. Fit costs cloth.',
  },
  {
    name: 'Bias-cut dress',
    when: 'Paris, 1930s',
    pieces: [rotated(36, 35, 30, 64), rotated(100, 35, 30, 64), rotated(164, 35, 30, 64)],
    say: 'Cut at 45 degrees to the threads, the cloth stretches and drapes over the body. But turned pieces leave large triangles of cloth at every edge.',
  },
];

const area = (p: Pt[]) => Math.abs(p.reduce((s, [x, y], i) => { const [x2, y2] = p[(i + 1) % p.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
/** Share of the length of cloth that ends up in the garment. */
export const used = (g: (typeof GARMENTS)[number]) => {
  const len = Math.max(...g.pieces.flat().map(([x]) => x));
  return g.pieces.reduce((s, p) => s + area(p), 0) / (len * WIDTH);
};

const [W, H] = [400, 306];
/** Units to a centimeter, the same for all four, and the cloth's corner. */
const SC = 368 / 260;
const [X0, Y0] = [16, 62];
const FOOT = Y0 + WIDTH * SC;
const percent = (v: number) => `${Math.round(v * 100)}%`;

export const layoutFigure = figure(['all'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  const cloth = woven(COL.cloth, 3.4);
  f.svg.append(linen(W, H), cloth.defs, g);
  let k = 0;
  const seen = new Set<number>();

  const paint = () => {
    seen.add(k);
    const gm = GARMENTS[k];
    const len = Math.max(...gm.pieces.flat().map(([x]) => x));
    const u = used(gm);
    const waste = LOOK.deep(COL.bad);
    const at = (x: number, y: number) => `${(X0 + x * SC).toFixed(1)},${(Y0 + y * SC).toFixed(1)}`;
    const parts: SVGElement[] = [
      LOOK.ink(X0, 25, gm.name, { as: 'title' }), LOOK.soft(384, 25, gm.when, { anchor: 'end' }),
      LOOK.ink(X0, 50, `Uses ${percent(u)} of the cloth`), LOOK.ink(384, 50, u > 0.995 ? 'nothing cut away' : `${percent(1 - u)} cut away`, { anchor: 'end', color: u > 0.995 ? LOOK.color.ink : waste }),
      svg('rect', { x: X0, y: Y0, width: len * SC, height: WIDTH * SC, fill: tint(COL.bad, 0.26) }),
      svg('path', { d: `M${X0},${Y0} h${len * SC} M${X0},${FOOT} h${len * SC}`, stroke: waste, 'stroke-width': 1.3 }),
      ...gm.pieces.map((p) => svg('polygon', { points: p.map(([x, y]) => at(x, y)).join(' '), fill: cloth.url, stroke: '#ffffff', 'stroke-width': 1.8, 'stroke-linejoin': 'round' })),
      LOOK.soft(X0, FOOT + 17, `${WIDTH} cm wide, ${(len / 100).toFixed(1)} m long`),
      svg('rect', { x: 326, y: FOOT + 7, width: 11, height: 11, rx: 2, fill: tint(COL.bad, 0.4) }), LOOK.soft(384, FOOT + 17, 'offcuts', { anchor: 'end' }),
      LOOK.ink(X0, 208, 'Share of the cloth used'),
    ];
    GARMENTS.forEach((x, i) => {
      const y = 218 + i * 21;
      const on = i === k;
      parts.push((on ? LOOK.ink : LOOK.soft)(X0, y + 11, x.name), svg('rect', { x: 136, y, width: 200, height: 13.6, fill: '#ffffff', opacity: 0.5 }));
      if (!seen.has(i)) return;
      const v = used(x);
      parts.push(svg('rect', { x: 136 + 200 * v, y, width: 200 * (1 - v), height: 13.6, fill: tint(COL.bad, 0.26) }), svg('rect', { x: 136, y, width: 200 * v, height: 13.6, fill: cloth.url, opacity: on ? 1 : 0.6 }), (on ? LOOK.ink : LOOK.soft)(384, y + 11, percent(v), { anchor: 'end' }));
    });
    redraw(g, ...parts);
    f.readout.textContent = gm.say;
    if (seen.size === GARMENTS.length) t.done();
  };

  f.controls.append(pills('Garment', { options: GARMENTS.map((x) => x.name), value: 0, color: COL.cloth, onInput: (i) => { k = i; paint(); } }).node);
  paint();
  return f.node;
});
