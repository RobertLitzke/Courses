// Lesson 5, Twenty thousand sexes: how the number of mating types at one or
// two genes sets the chance a stranger, or a sibling, is a possible mate; and
// a still of a mushroom's life cycle with its two-nucleus stage.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { notes, spore } from './pieces';
import { COL, figure, pick, slider } from './kit';
import { INK, LOOK, mushroom, stipple } from './look';

const W = 400;

/**
 * Chances that two mycelia can mate, with `n` equally common versions of each
 * mating-type gene. With one gene (bipolar) they must differ at it; with two
 * genes (tetrapolar) they must differ at both. Siblings come from one
 * mushroom, whose two parents carried different versions: half of siblings
 * differ at a given gene.
 */
export function mateChance(n: number, genes: 1 | 2): { stranger: number; sibling: number; types: number } {
  const differ = 1 - 1 / n;
  return genes === 1
    ? { stranger: differ, sibling: 0.5, types: n }
    : { stranger: differ * differ, sibling: 0.25, types: n * n };
}

export const matingFigure = figure(['many'], (_ctx, t) => {
  const f = LOOK.frame(W, 240, 3);
  const g = svg('g');
  f.svg.append(g);
  let n = 2;
  let genes: 1 | 2 = 1;
  let sawMany = false;
  const orange = LOOK.deep(COL.matA);
  const paint = () => {
    const c = mateChance(n, genes);
    // A hundred strangers, ten to a row: each one that can mate with ours is filled.
    const yes = Math.round(c.stranger * 100);
    const dots = Array.from({ length: 100 }, (_, i) => {
      const [x, y] = [20 + (i % 10) * 17, 50 + Math.floor(i / 10) * 17];
      return i < yes
        ? spore(x, y, 5, 6.4, 20, COL.matA)
        : svg('ellipse', { rx: 4.4, ry: 5.8, transform: `translate(${x} ${y}) rotate(20)`, fill: 'none', stroke: INK.soft, 'stroke-width': 1.1, opacity: 0.7 });
    });
    const bar = (y: number, name: string, v: number, col: string) => [
      LOOK.ink(212, y, name),
      svg('rect', { x: 212, y: y + 7, width: 176, height: 13, fill: '#ffffff', opacity: 0.55, rx: 3 }),
      svg('rect', { x: 212, y: y + 7, width: 176 * v, height: 13, fill: col, rx: 3 }),
      // Where the bar stood with two versions of one gene.
      svg('path', { d: `M${212 + 88},${y + 4}v19`, stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '3 2' }),
      LOOK.ink(388, y, `${Math.round(v * 100)}%`, { anchor: 'end', color: LOOK.deep(col) }),
    ];
    redraw(g,
      LOOK.ink(12, 27, '100 strangers in the soil', { as: 'name' }),
      ...dots,
      LOOK.soft(12, 230, `filled: can mate with ours (${yes})`, { color: orange }),
      LOOK.ink(212, 32, c.types.toLocaleString('en-US'), { as: 'figure' }),
      LOOK.ink(212, 52, 'mating types'),
      ...notes(212, 69, genes === 1 ? [`one gene, ${n} versions`] : ['two genes,', `${n} versions of each`]),
      ...bar(116, 'a stranger can mate', c.stranger, COL.matA),
      ...bar(162, 'a sibling can mate', c.sibling, COL.matB),
      LOOK.soft(212, 206, 'dashed: half'),
    );
    if (n >= 100) sawMany = true;
    f.readout.textContent = n <= 2
      ? genes === 1
        ? 'Two types, like two sexes: half of all strangers, and half of siblings, are possible mates.'
        : 'Two genes with two versions each: only a quarter of strangers will do, no better than siblings.'
      : c.stranger > 0.95
        ? `With ${c.types.toLocaleString('en-US')} types, almost any stranger is a mate (${Math.round(c.stranger * 100)}%), but still only ${Math.round(c.sibling * 100)}% of siblings: many types make outcrossing easy and inbreeding rare.`
        : `More versions make a random stranger more likely to differ: ${Math.round(c.stranger * 100)}% can mate. Siblings stay at ${Math.round(c.sibling * 100)}%, however many versions there are.`;
    if (sawMany && genes === 2) t.done();
  };
  const ns = slider('Versions of each gene', 2, 400, 1, n, (v) => `${v}`, (v) => { n = v; paint(); }, 'matA');
  const gs = pick(['One gene', 'Two genes'], 0, (i) => { genes = (i + 1) as 1 | 2; paint(); });
  f.controls.append(gs.node, ns.node);
  paint();
  return f.node;
});

// ---- A mushroom's life (still) ---------------------------------------------------------------------

export const cycleStill = () => {
  const s = LOOK.still(W, 356);
  const nucleus = (x: number, y: number, c: string, r = 4) => svg('circle', { cx: x, cy: y, r, fill: c, stroke: '#fff', 'stroke-width': 1 });
  const tube = (d: string) => svg('g', { fill: 'none', 'stroke-linecap': 'round' }, svg('path', { d, stroke: COL.hypha, 'stroke-width': 15 }), svg('path', { d, stroke: '#fdf4e2', 'stroke-width': 11 }));
  const pair = (x: number, y: number) => [nucleus(x, y, COL.matA), nucleus(x + 10, y, COL.matB)];
  const go = (x1: number, y1: number, x2: number, y2: number) => arrow(x1, y1, x2, y2, INK.ink, 1.8);
  const bx = 104;
  s.svg.append(
    // 1. Two spores of different mating types.
    LOOK.ink(12, 24, '1. Spores'), ...notes(12, 98, ['one nucleus', 'each']),
    spore(30, 60, 11, 15, 12, COL.matA), spore(62, 60, 11, 15, -12, COL.matB),
    go(88, 60, 112, 60),
    // 2. Each grows a mycelium; the two meet and fuse.
    LOOK.ink(122, 24, '2. Two mycelia meet'), ...notes(122, 98, ['and fuse, if their', 'mating types differ']),
    tube('M124,46 Q150,48 166,60 M218,74 Q190,72 166,60'),
    nucleus(136, 47, COL.matA), nucleus(206, 74, COL.matB),
    go(230, 60, 252, 60),
    // 3. The two-nucleus mycelium, with cross walls and clamps.
    LOOK.ink(262, 24, '3. Two nuclei'), LOOK.ink(262, 39, 'in every cell'), ...notes(262, 98, ['it can live like', 'this for years']),
    tube('M270,64 H384'),
    ...[306, 348].flatMap((x) => [svg('path', { d: `M${x},57.5 v13`, stroke: COL.hypha, 'stroke-width': 2 }), svg('path', { d: `M${x - 7},57 q7,-9 14,0`, stroke: COL.hypha, 'stroke-width': 2.6, fill: 'none' })]),
    ...pair(280, 64), ...pair(322, 64), ...pair(364, 64),
    go(324, 124, 324, 152),
    // 4. The mushroom they build.
    mushroom(324, 292, 128),
    LOOK.ink(324, 318, '4. A mushroom, built', { anchor: 'middle' }), LOOK.ink(324, 333, 'of two-nucleus threads', { anchor: 'middle' }),
    go(256, 232, 168, 232),
    LOOK.soft(212, 222, 'on its gills', { anchor: 'middle' }),
    // 5. The one cell where the two fuse, and the four spores that come of it.
    svg('path', { d: `M${bx - 26},292 V226 Q${bx - 24},202 ${bx},200 Q${bx + 24},202 ${bx + 26},226 V292 Z`, fill: '#fdf4e2', stroke: COL.hypha, 'stroke-width': 2 }),
    stipple([bx - 24, 208, 48, 82], (x) => 0.4 * Math.max(0, (x - bx) / 24), COL.cap, { size: 1, gap: 2.8 }),
    ...[-18, -6, 6, 18].flatMap((dx, i) => [svg('path', { d: `M${bx + dx * 0.8},202 L${bx + dx * 1.35},186`, stroke: COL.hypha, 'stroke-width': 2.4 }), spore(bx + dx * 1.7, 173, 6.6, 10, dx * 0.8, i % 2 ? COL.matB : COL.matA)]),
    svg('circle', { cx: bx, cy: 252, r: 11, fill: COL.spore, stroke: '#fff', 'stroke-width': 1.4 }),
    LOOK.ink(12, 318, '5. The two nuclei fuse, then'), LOOK.ink(12, 333, 'divide into four spores'),
    LOOK.soft(38, 244, 'fused', { anchor: 'middle', color: LOOK.deep(COL.spore) }), svg('path', { d: `M58,246 L${bx - 14},251`, stroke: LOOK.deep(COL.spore), 'stroke-width': 1.3 }),
    go(56, 164, 40, 128),
    LOOK.soft(66, 148, 'spores shed'),
  );
  return { node: s.node };
};
