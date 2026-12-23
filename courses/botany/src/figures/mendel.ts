// Lesson C1, Mendel's peas: cross tall and short peas and count the
// offspring, each plant getting one copy of the height gene from each parent
// at random.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { words } from '../../../../models/diagram-art/src/type';
import { big, button, COL, figure, guessFirst, pick, slider } from './kit';
import { INK, LOOK } from './look';
import { leaf, petals, soil, stem } from './plate';

const W = 400;

/** A pea's two copies of the height gene: T tall, t short. */
export type Pea = 'TT' | 'Tt' | 'tt';
export const PARENTS: { pea: Pea; name: string }[] = [
  { pea: 'TT', name: 'Pure tall' },
  { pea: 'Tt', name: 'Tall hybrid' },
  { pea: 'tt', name: 'Short' },
];
export const tall = (p: Pea) => p !== 'tt';

/** `n` offspring of a cross, each taking one copy at random from each parent. */
export function cross(a: Pea, b: Pea, n: number, seed: number): Pea[] {
  const rng = makeRng(seed);
  return Array.from({ length: n }, () => {
    const x = a[rng() < 0.5 ? 0 : 1];
    const y = b[rng() < 0.5 ? 0 : 1];
    return (x === 'T' || y === 'T' ? (x === y ? 'TT' : 'Tt') : 'tt') as Pea;
  });
}

/** What the reader should work out: a hybrid passes on either copy at random, so one offspring in four gets two short copies, and a big batch comes close to that share. */
export const crossFigure = figure(['ratio'], (_ctx, t) => {
  const f = LOOK.frame(W, 276, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let a = 1;
  let b = 1;
  let n = 100;
  let seed = 1;
  const [TALL, SHORT] = [COL.leaf, COL.autumn];
  /** One of the crowd: a stem with a pair of leaves at each joint, more joints when it is tall. */
  const pea = (x: number, y: number, up: boolean) => {
    const h = up ? 33 : 12;
    return [
      svg('path', { d: `M${x},${y} V${y - h}`, stroke: INK, 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
      ...(up ? [11, 21, 32] : [10]).flatMap((q) => [-1, 1].map((d) => svg('ellipse', { cx: x + d * 2.9, cy: y - q - 1.4, rx: 3, ry: 1.8, fill: up ? TALL : SHORT, stroke: INK, 'stroke-width': 0.6, transform: `rotate(${d * -28} ${x + d * 2.9} ${y - q - 1.4})` }))),
    ];
  };
  /** A parent, drawn large: `h` high, with its leaflets, a tendril and a flower. */
  const parent = (x: number, y: number, h: number) => [
    ...stem([[x, y], [x + 3, y - h * 0.35], [x - 3, y - h * 0.7], [x, y - h]], 4.4, 2.6, TALL, 0.6),
    ...[0.24, 0.48, 0.72].flatMap((q, i) => [-1, 1].flatMap((d) => leaf(x + (i % 2 ? -1 : 1), y - h * q, 27 - i * 3, 14 - i, d > 0 ? -24 : -156, { w: 1.2, veins: 3 }))),
    svg('path', { d: `M${x},${y - h} q3,-12 12,-10 q7,3 1,7 q-5,0 -3,-4`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }),
    ...petals(x - 7, y - h * 0.9, 3, 11, 9, '#8d78cf', { turn: -90, w: 1 }),
  ];
  const paint = () => {
    const shown = open();
    const [A, B] = [PARENTS[a].pea, PARENTS[b].pea];
    const kids = cross(A, B, n, seed);
    const shortN = kids.filter((k) => !tall(k)).length;
    const tallN = n - shortN;
    const copy = (x: number, y: number, c: string) => [svg('circle', { cx: x, cy: y, r: 10, fill: c === 'T' ? TALL : SHORT, 'fill-opacity': 0.3, stroke: INK, 'stroke-width': 1.1 }), ink(x, y + 4.5, c, { anchor: 'middle' })];
    const [sx, sy, sw] = [308, 154, 40];
    redraw(g,
      ink(12, 20, `${PARENTS[a].name} × ${PARENTS[b].name.toLowerCase()}`),
      soft(12, 36, n > 100 ? `the first 100 of ${big(n)} offspring` : `${n} offspring`),
      ...(shown ? kids.slice(0, 100).flatMap((k, i) => pea(18 + (i % 20) * 13, 88 + Math.floor(i / 20) * 43, tall(k))) : [
        ...parent(74, 206, 122), ...parent(196, 206, 122), ...soil(20, 206, 230, 7), words(135, 150, '×', { as: 'figure', color: INK, edge: 'none', anchor: 'middle' }), soft(135, 234, 'both tall, both hybrids', { anchor: 'middle' }),
      ]),
      ...(shown ? [
        words(290, 32, big(tallN), { as: 'title', color: deep(TALL), edge: 'none' }), soft(332, 32, 'tall', { color: deep(TALL) }),
        words(290, 53, big(shortN), { as: 'title', color: deep(SHORT), edge: 'none' }), soft(332, 53, 'short', { color: deep(SHORT) }),
        ink(290, 74, shortN ? (tallN ? `${(tallN / shortN).toFixed(2)} to 1` : 'all short') : 'none short'),
        // The four ways the copies can meet, each as likely as the others.
        soft(388, 104, 'one from each', { anchor: 'end' }),
        ...copy(sx + sw * 0.5, sy - 24, A[0]), ...copy(sx + sw * 1.5, sy - 24, A[1]), ...copy(sx - 16, sy + sw * 0.5, B[0]), ...copy(sx - 16, sy + sw * 1.5, B[1]),
        ...[0, 1, 2, 3].flatMap((i) => {
          const [x, y, k] = [sx + (i % 2) * sw, sy + Math.floor(i / 2) * sw, `${A[i % 2]}${B[Math.floor(i / 2)]}`.split('').sort().join('') as Pea];
          return [svg('rect', { x, y, width: sw, height: sw, fill: tall(k) ? TALL : SHORT, 'fill-opacity': tall(k) ? 0.3 : 0.6, stroke: INK, 'stroke-width': 1.2 }), ink(x + sw / 2, y + 17, k, { anchor: 'middle' }), soft(x + sw / 2, y + 32, tall(k) ? 'tall' : 'short', { anchor: 'middle', color: INK })];
        }),
        soft(388, 256, 'T tall, t short', { anchor: 'end' }),
      ] : [soft(388, 104, 'each: one tall copy,', { anchor: 'end' }), soft(388, 119, 'one short', { anchor: 'end' }), ...copy(336, 142, 'T'), ...copy(362, 142, 't')]),
    );
    if (!shown) return;
    const pa = PARENTS[a].pea;
    const pb = PARENTS[b].pea;
    f.readout.textContent = pa === 'Tt' && pb === 'Tt'
      ? `Each hybrid passes on its tall copy or its short copy at random, so a quarter of the offspring get two short copies and come up short: ${shortN} of ${n}, about 3 to 1. More plants bring the ratio closer.`
      : pa === 'tt' && pb === 'tt'
        ? 'Short × short gives only short: neither parent has a tall copy to pass on.'
        : (pa === 'TT' || pb === 'TT')
          ? 'Every offspring gets a tall copy from the pure-tall parent, so all come up tall, even those carrying a short copy hidden.'
          : `Half the offspring get the hybrid's short copy alongside the short parent's: ${shortN} of ${n} short, about 1 to 1.`;
    if (pa === 'Tt' && pb === 'Tt' && n >= 400) t.done();
  };
  const pa = pick(PARENTS.map((p) => p.name), a, (i) => { a = i; paint(); });
  const pb = pick(PARENTS.map((p) => `× ${p.name.toLowerCase()}`), b, (i) => { b = i; paint(); });
  const ns = slider('Offspring grown', 10, 1000, 10, n, (v) => `${v}`, (v) => { n = v; paint(); }, 'leaf');
  const again = button('Grow another batch', () => { seed += 1; paint(); });
  f.controls.append(pa.node, pb.node, ns.node, again);
  const open = guessFirst(t, f, {
    ask: 'A pure tall pea crossed with a short one gives all tall hybrids. Cross two of those hybrids. What share of their offspring come up short?',
    options: ['None: tall has won', 'About a quarter', 'About half'],
    answer: 1,
    reveal: 'done',
    sliders: [ns],
    buttons: [...pa.buttons, ...pb.buttons, again],
    after: () => paint(),
  });
  paint();
  return f.node;
});
