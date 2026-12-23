// Lesson K1, Counting stamens: eight drawn flowers sorted by Linnaeus's count
// of stamens, and then by family, and the two sortings disagree.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { words } from '../../../../models/diagram-art/src/type';
import { figure, guessFirst, pick } from './kit';
import { INK, LOOK } from './look';
import { petals, shape } from './plate';

const W = 400;

export type Bloom = { name: string; stamens: number; cls: string; family: string; petals: number; color: string };

/** Each flower's stamens, Linnaeus's class for it, and its family today. */
export const BLOOMS: Bloom[] = [
  { name: 'Sage', stamens: 2, cls: 'Two stamens', family: 'Mint family', petals: 0, color: '#8e6cc0' },
  { name: 'Lilac', stamens: 2, cls: 'Two stamens', family: 'Olive family', petals: 4, color: '#b79ad8' },
  { name: 'Rosemary', stamens: 2, cls: 'Two stamens', family: 'Mint family', petals: 0, color: '#7f9ad0' },
  { name: 'Lady’s mantle', stamens: 4, cls: 'Four stamens', family: 'Rose family', petals: 4, color: '#c9d46a' },
  { name: 'Lily', stamens: 6, cls: 'Six stamens', family: 'Lily family', petals: 6, color: '#f0a060' },
  { name: 'Barberry', stamens: 6, cls: 'Six stamens', family: 'Barberry family', petals: 6, color: '#f2c94c' },
  { name: 'Apple', stamens: 20, cls: 'Twenty or more', family: 'Rose family', petals: 5, color: '#f4d4dc' },
  { name: 'Strawberry', stamens: 20, cls: 'Twenty or more', family: 'Rose family', petals: 5, color: '#f7f2ea' },
];

/** The flowers grouped by `key`, groups in order of first appearance. */
export function sortBy(key: 'cls' | 'family'): [string, Bloom[]][] {
  const m = new Map<string, Bloom[]>();
  for (const b of BLOOMS) m.set(b[key], [...(m.get(b[key]) ?? []), b]);
  return [...m];
}

/** A flower about (0, 0), 42 or so across, with its stamens to count. */
function bloom(b: Bloom): SVGElement[] {
  if (b.petals === 0) {
    // A mint's flower from the side: a hood, a lip, and two stamens reaching out from under the hood.
    return [
      ...shape([[-20, 6], [-14, -3], [-6, -17], [7, -18], [9, -11], [-1, -7], [2, 1], [12, 8], [5, 15], [-7, 9], [-17, 12]], b.color, 0.6, 1.4),
      ...[[13, -11], [16, -3]].flatMap(([x, y]) => [svg('path', { d: `M-3,-3 Q6,${y - 4} ${x},${y}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }), svg('ellipse', { cx: x, cy: y, rx: 3, ry: 2.2, fill: '#f0c330', stroke: INK, 'stroke-width': 0.9 })]),
    ];
  }
  const [len, wide] = b.petals === 4 ? [17, 14] : b.petals === 5 ? [19, 19] : [20, 11];
  const many = b.stamens >= 20;
  return [
    ...petals(0, 0, b.petals, len, wide, b.color, { from: 2, alpha: 0.7, w: 1.2, full: b.petals === 6 ? 0.5 : 0.62 }),
    ...Array.from({ length: b.stamens }, (_, k) => {
      const a = many ? k * 2.4 : (k / b.stamens) * Math.PI * 2 - Math.PI / 2 + Math.PI / b.petals;
      const r = many ? 4.5 + (k / 20) * 6.5 : 9;
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      return [svg('path', { d: `M0,0 L${x.toFixed(1)},${y.toFixed(1)}`, stroke: INK, 'stroke-width': many ? 0.6 : 1.1 }), svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: many ? 1.7 : 2.7, fill: '#e2a81c', stroke: INK, 'stroke-width': many ? 0.6 : 0.9 })];
    }).flat(),
    svg('circle', { cx: 0, cy: 0, r: 2.4, fill: '#7fae5c', stroke: INK, 'stroke-width': 0.9 }),
  ];
}

/** What the reader should work out: counting one feature puts strangers together and splits a family, because relatives share many features and not always the count. */
export const sortFigure = figure(['both'], (_ctx, t) => {
  const f = LOOK.frame(W, 356, 3);
  const { ink, soft } = LOOK;
  const [rows, blooms] = [svg('g'), svg('g')];
  f.svg.append(rows, blooms);
  let by: 'cls' | 'family' = 'cls';
  let sawFamily = false;
  /** Where each flower stands in a sorting. */
  const spots = (key: 'cls' | 'family') => {
    const groups = sortBy(key);
    const h = 324 / groups.length;
    return { h, groups, at: new Map(groups.flatMap(([, list], i) => list.map((b, j) => [b.name, [164 + j * 88, 30 + i * h + h / 2 - 9] as const] as const))) };
  };
  const drawn = new Map(BLOOMS.map((b) => {
    const node = svg('g', {}, ...bloom(b), soft(0, 33, b.name, { anchor: 'middle' }));
    blooms.append(node);
    return [b.name, node] as const;
  }));
  let from = spots('cls').at;
  const move = glide((k) => {
    const to = spots(by).at;
    for (const [name, node] of drawn) {
      const [a, b] = [from.get(name)!, to.get(name)!];
      node.setAttribute('transform', `translate(${(a[0] + (b[0] - a[0]) * k).toFixed(2)} ${(a[1] + (b[1] - a[1]) * k).toFixed(2)})`);
    }
    if (k === 1) from = to;
  }, 0.7);
  const paint = () => {
    const shown = open();
    const { h, groups } = spots(by);
    redraw(rows,
      words(12, 21, by === 'cls' ? 'Linnaeus’s classes, by stamens' : 'Families', { as: 'title', color: INK, edge: 'none' }),
      ...groups.flatMap(([name], i) => [
        svg('rect', { x: 6, y: 30 + i * h + 2, width: 388, height: h - 4, rx: 7, fill: '#ffffff', opacity: 0.42 }),
        ...name.split(' ').reduce<string[]>((out, w) => { if (out.length && `${out[out.length - 1]} ${w}`.length <= 13) out[out.length - 1] += ` ${w}`; else out.push(w); return out; }, []).map((w, k) => ink(14, 30 + i * h + h / 2 + k * 15 - 1, w)),
      ]),
    );
    move();
    if (!shown) return;
    if (by === 'family') sawFamily = true;
    f.readout.textContent = by === 'cls'
      ? 'Counting stamens is quick and anyone can do it. But it puts lilac with sage, and the lily, a monocot, with the barberry, a eudicot.'
      : 'By family, sage and rosemary stay together, but lilac goes to the olives, and lady’s mantle, with only four stamens, joins the apple and the strawberry in the rose family.';
    if (sawFamily) t.done();
  };
  const which = pick(['By stamens', 'By family'], 0, (i) => { by = i ? 'family' : 'cls'; paint(); });
  f.controls.append(which.node);
  const open = guessFirst(t, f, {
    ask: 'Lady’s mantle has four stamens; apples and strawberries have twenty or more. Which family is lady’s mantle in?',
    options: ['The rose family, with apples', 'A family of its own', 'The mint family'],
    answer: 0,
    reveal: 'done',
    sliders: [],
    buttons: which.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
