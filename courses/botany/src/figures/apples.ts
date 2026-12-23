// Lesson C4, Every Red Delicious is one tree: lining up the cambium of a graft
// (cross-section), and a hundred trees grown from one apple's seeds against a
// hundred grafted ones.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { words } from '../../../../models/diagram-art/src/type';
import { button, COL, figure, guessFirst, slider, toggles } from './kit';
import { cell, INK, inked, LOOK, through } from './look';
import { blade, leaf, shape, stem } from './plate';

const W = 400;

// ---- Lining up a graft -------------------------------------------------------------------------------

export const ROOT_R = 26;
export const SCION_R = 13;

/** Share of the scion's cambium that lies against the rootstock's, with the scion's centre `off` (mm) from the rootstock's. */
export function contact(off: number, tol = 1.2): number {
  let n = 0;
  for (let k = 0; k < 360; k++) {
    const a = (k * Math.PI) / 180;
    const x = off + Math.cos(a) * SCION_R;
    const y = Math.sin(a) * SCION_R;
    if (Math.abs(Math.hypot(x, y) - ROOT_R) <= tol) n++;
  }
  return n / 360;
}

export const takes = (off: number) => contact(off) >= 0.05;

/** What the reader should work out: only the thin cambium can join, so the twig has to sit where its ring crosses the stock's, at the edge. */
export const graftFigure = figure(['take'], (_ctx, t) => {
  const f = LOOK.frame(W, 274, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let off = 0;
  const [cx, cy, k] = [104, 116, 3.05];
  const paint = () => {
    const shown = open();
    const ok = takes(off);
    const ring = (x: number, r: number, alpha: number) => {
      const d = (q: number) => through(cell(x, cy, q * 2 * k, q * 2 * k, 1, 0, 0), true);
      return [
        svg('path', { d: d(r + 3), fill: COL.bark, 'fill-opacity': alpha * 0.8 }), inked(cell(x, cy, (r + 3) * 2 * k, (r + 3) * 2 * k, 1, 0, 0), INK, 2, true),
        svg('path', { d: d(r + 0.9), fill: COL.leaf }), svg('path', { d: d(r - 0.9), fill: '#f0dfb2' }),
        ...[0.78, 0.56, 0.34].map((q) => svg('circle', { cx: x, cy, r: r * q * k, fill: 'none', stroke: '#9a6a3c', 'stroke-width': 1, opacity: 0.7 })), svg('circle', { cx: x, cy, r: 2.4, fill: INK }),
      ];
    };
    // Where the two cambiums lie against each other.
    const arc: string[] = [];
    for (let a = -180; a < 180; a += 2) {
      const r = (a * Math.PI) / 180;
      const [x, y] = [off + Math.cos(r) * SCION_R, Math.sin(r) * SCION_R];
      if (Math.abs(Math.hypot(x, y) - ROOT_R) <= 1.2) arc.push(`${(cx + x * k).toFixed(1)},${(cy + y * k).toFixed(1)}`);
    }
    const touching = arc.length > 1 ? [[9, INK], [6.4, COL.light]].map(([w, stroke]) => svg('path', { d: `M${arc.join(' L')}`, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round' })) : [];
    // The same joint from the side.
    const [sx, sy, q] = [318, 188, 1.5];
    const tx = sx + off * q;
    redraw(g,
      ...ring(cx, ROOT_R, 1), svg('g', { opacity: 0.93 }, ...ring(cx + off * k, SCION_R, 1)),
      ...(shown ? touching : []),
      ink(12, 18, 'The cut, from above'), soft(cx, 222, 'about 6 cm across', { anchor: 'middle' }),
      svg('path', { d: 'M12,244 h20', stroke: COL.leaf, 'stroke-width': 5 }), ink(38, 248, 'cambium', { color: deep(COL.leaf) }), ...(shown ? [soft(98, 248, 'the only layer still growing'), ink(12, 267, `cambium touching: ${Math.round(contact(off) * 100)}%`)] : []),
      ink(388, 18, 'From the side', { anchor: 'end' }),
      ...stem([[sx, sy], [sx, sy + 26], [sx, sy + 52]], ROOT_R * 2 * q, ROOT_R * 2.1 * q, COL.wood, 0.5, 2),
      ...stem([[tx, sy], [tx, sy - 50], [tx + 2, sy - 104]], SCION_R * 2 * q * 0.92, SCION_R * 1.7 * q, COL.wood, 0.36, 1.7),
      ...([[-1, 34], [1, 58], [-1, 84]] as const).flatMap(([d, up]) => (ok && shown
        ? leaf(tx + d * 16, sy - up, 40, 18, d > 0 ? -34 : -146, { w: 1.3, veins: 3 })
        : shape(blade(tx + d * (17 - up * 0.02), sy - up, 11, 8, d > 0 ? -50 : -130, 0.4), COL.wood, 0.7, 1.1))),
      ink(Math.min(tx + 28, 340), sy - 110, 'scion', { anchor: 'middle' }), soft(sx, sy + 70, 'rootstock', { anchor: 'middle' }),
    );
    if (!shown) return;
    f.readout.textContent = ok
      ? 'The scion’s cambium meets the rootstock’s along one side. Cambium is the only layer still dividing (lesson 16), so there the two grow new cells into each other, join up their xylem and phloem, and the graft takes.'
      : 'The scion’s cambium is sitting on the rootstock’s dead wood or bark, where nothing grows. The cut will callus over but never join, and the scion will die.';
    if (ok) t.done();
  };
  const os = slider('Move the scion', 0, 16, 0.5, off, (v) => `${v} mm from center`, (v) => { off = v; paint(); }, 'leaf');
  f.controls.append(os.node);
  const open = guessFirst(t, f, {
    ask: 'A grafter joins a thin twig, the scion, onto a thicker rootstock. Where on the cut should the scion go?',
    options: ['In the middle, wood on wood', 'At one side, bark edge to bark edge', 'Anywhere, if tied tight'],
    answer: 1,
    reveal: 'done',
    sliders: [os],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Seeds or grafts ---------------------------------------------------------------------------------

/** The parent apple's score for size and taste, out of 10. */
export const PARENT = 8;

/** Scores of `n` trees grown from one apple's seeds: each a new mix of two parents' genes, most of them worse. */
export function seedlings(n: number, seed: number): number[] {
  const rng = makeRng(seed);
  const normal = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  return Array.from({ length: n }, () => Math.min(10, Math.max(0, 4.5 + 1.6 * normal())));
}

/** What the reader should work out: every seed is a new mix of genes and hardly ever as good as its parent, while a graft is the parent again. */
export const seedFigure = figure(['graft'], (_ctx, t) => {
  const f = LOOK.frame(W, 290, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let seed = 1;
  let grafted = false;
  const [X, FLOOR] = [(v: number) => 34 + v * 33.4, 236];
  const apple = (x: number, y: number, good: boolean) => svg('g', {}, svg('circle', { cx: x, cy: y, r: 4.3, fill: good ? COL.red : '#a9b84a', stroke: INK, 'stroke-width': 0.9 }), svg('path', { d: `M${x},${y - 4} q0,-2.4 1.8,-3`, stroke: INK, 'stroke-width': 0.9, fill: 'none' }));
  const paint = () => {
    const shown = open();
    const trees = !shown ? [] : grafted ? new Array<number>(100).fill(PARENT) : seedlings(100, seed);
    const bins = new Array<number>(11).fill(0);
    for (const s of trees) bins[Math.round(s)]++;
    const good = trees.filter((s) => s >= PARENT - 0.5).length;
    redraw(g,
      ink(12, 20, grafted && shown ? '100 grafted trees' : '100 trees from seed'),
      ...(shown ? [words(12, 52, `${good}`, { as: 'figure', color: deep(COL.red), edge: 'none' }), soft(16 + String(good).length * 19, 45, 'as good as'), soft(16 + String(good).length * 19, 59, 'the parent')] : []),
      svg('rect', { x: X(PARENT - 0.5), y: 40, width: X(10.5) - X(PARENT - 0.5), height: FLOOR - 40, fill: COL.red, opacity: 0.1 }),
      ink(X(9), 20, 'as good', { anchor: 'middle' }), ink(X(9), 34, 'or better', { anchor: 'middle' }),
      // One apple a tree, two abreast, or more when they would not fit.
      ...bins.flatMap((n, i) => {
        const wide = Math.max(3, Math.ceil(n / 17));
        const tall = Math.ceil(n / wide);
        return [
          ...Array.from({ length: n }, (_, j) => apple(X(i) + ((j % wide) - (wide - 1) / 2) * 9.6, FLOOR - 6 - Math.floor(j / wide) * 10, i >= PARENT)),
          ...(n ? [ink(X(i), FLOOR - 13 - tall * 10, `${n}`, { anchor: 'middle', edge: '#edf1de' })] : []),
        ];
      }),
      ...(shown ? [] : [soft(X(4), 150, 'Where will a hundred new apples fall?', { anchor: 'middle' })]),
      svg('path', { d: `M18,${FLOOR} H386`, stroke: INK, 'stroke-width': 1.4 }),
      ...[0, 2, 4, 6, 8, 10].map((i) => soft(X(i), FLOOR + 17, `${i}`, { anchor: 'middle' })),
      svg('path', { d: `M${X(PARENT)},${FLOOR + 22} l-5,8 h10 Z`, fill: COL.red }), ink(X(PARENT) + 9, FLOOR + 33, 'the parent', { color: deep(COL.red) }),
      soft(18, FLOOR + 36, 'size and taste, out of 10'),
    );
    if (!shown) return;
    f.readout.textContent = grafted
      ? 'Grafted, every tree carries the parent’s own genes, so every tree gives the same apple. All the Red Delicious trees in the world are copies of one tree like this.'
      : `${good} of 100 trees from seed give an apple as good as the parent; most give small, sour fruit fit for cider. Each seed is a new mix of the parent’s genes and an unknown pollen parent’s.`;
    if (grafted) t.done();
  };
  const sw = toggles(['Graft instead'], [false], (on) => { grafted = on[0]; paint(); });
  const again = button('Another 100 seeds', () => { seed += 1; paint(); });
  f.controls.append(sw.node, again);
  const open = guessFirst(t, f, {
    ask: 'You plant a hundred seeds from a good apple and wait ten years for them to fruit. How many trees give an apple as good as the one you started with?',
    options: ['Most of them', 'About half', 'Hardly any'],
    answer: 2,
    reveal: 'done',
    sliders: [],
    buttons: [...sw.buttons, again],
    after: () => paint(),
  });
  paint();
  return f.node;
});
