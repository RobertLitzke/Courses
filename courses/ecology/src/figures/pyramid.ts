// Lesson 10, Why big fierce animals are rare: the energy pyramid, with a
// share passed up at each step, and the ocean's upside-down pyramid of mass.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { block, deep, path, rule } from './chart';
import { big, COL, figure, guessFirst, slider, toggles } from './kit';
import { LIT, LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** Energy the plants capture in a year, in units. */
export const PLANTS = 10_000;
/** The least energy a level needs to keep a breeding population going, in the same units. */
export const ENOUGH = 5;
const NAMES = ['Plants', 'Plant-eaters: mice', 'Meat-eaters: snakes', 'Their hunters: hawks', 'A fifth level'];
const COLORS = [COL.plant, COL.prey, COL.predator, COL.heat, COL.rose];

/** Energy reaching each of five levels when `share` passes up at each step. */
export const levels = (share: number) => NAMES.map((_, i) => PLANTS * share ** i);

/** How many levels get enough energy to live on. */
export const supported = (share: number) => levels(share).filter((e) => e >= ENOUGH).length;

const amount = (v: number) => (v >= 10 ? big(v) : v < 0.1 ? 'under 0.1' : v.toFixed(1));

/** The meadow that grows a kilo of each animal in a year, as the side of a square: mice, snakes, hawks, a fifth level. */
export const patches = (share: number) => [1, 2, 3, 4].map((i) => MOUSE * share ** (-(i - 1) / 2));
const MOUSE = 13;
const MEADOW = { x: 8, y: 28, w: 384, h: 158 };
/** The squares offered for the hawk: twice the snakes' ground, four times, and ten. */
const OFFERED = [2, 4, 10].map((k) => MOUSE * Math.sqrt(10 * k));
const TUFTS = Array.from({ length: 90 }, (_, i) => [MEADOW.x + 6 + ((i * 0.7549) % 1) * (MEADOW.w - 12), MEADOW.y + 8 + ((i * 0.5698 + 0.3) % 1) * (MEADOW.h - 14)] as const);
let made = 0;

/**
 * What the reader should feel: each step up the chain needs a far bigger piece
 * of ground, so a hunter of hunters needs so much that chains stop at four or
 * five levels. On top, the meadow that grows a kilo of each animal; the guess
 * is which square a hawk needs, judged from the jump between the first two.
 * Under it, the same thing as energy: each step's pale wedge is the share that
 * leaves as heat, so the bar above it is all that is left to live on.
 */
export const pyramidFigure = figure(['five'], (_ctx, t) => {
  const f = LOOK.frame(W, 410, 3);
  const g = svg('g');
  const clip = `meadow-${++made}`;
  f.svg.append(svg('clipPath', { id: clip }, svg('rect', { x: MEADOW.x, y: MEADOW.y, width: MEADOW.w, height: MEADOW.h, rx: 4 })), g);
  let share = 0.1;
  /** How far the hawk's square and the fifth have grown out, 0 to 1. */
  let grown = 0;
  const meadow = (known: boolean): SVGElement[] => {
    const { ink, soft } = LOOK;
    const [x, floor] = [MEADOW.x + 5, MEADOW.y + MEADOW.h - 5];
    const square = (s: number, color: string, extra: Record<string, string | number>) => svg('rect', { x, y: floor - s, width: s, height: s, stroke: color, 'stroke-width': 2.2, ...extra });
    const sides = patches(share);
    const edge = { edge: '#dfe9c8' };
    const drawn = sides.map((s, i) => (i < 2 ? s : sides[1] + (s - sides[1]) * grown)).slice(0, known ? 4 : 2);
    const off = sides[3] > MEADOW.h - 6;
    return [
      ink(8, 19, 'Meadow that grows a kilo of each, from above'),
      block(MEADOW.x, MEADOW.y, MEADOW.w, MEADOW.h, '#dfe9c8', { rx: 4 }),
      svg('path', { d: TUFTS.map(([a, b]) => `M${a.toFixed(1)} ${b.toFixed(1)}l-2 -5m2 5l0 -6m0 6l2 -5`).join(''), stroke: COL.plant, 'stroke-width': 0.8, fill: 'none', opacity: 0.45 }),
      svg('g', { 'clip-path': `url(#${clip})` }, ...drawn.map((s, i) => square(s, deep(COLORS[i + 1]), { fill: COLORS[i + 1], 'fill-opacity': i === 3 ? 0.08 : 0.24 })).reverse()),
      ...(known ? [] : OFFERED.flatMap((s, i) => [square(s, LOOK.color.ink, { fill: 'none', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }), ink(x + s + 5, floor - s + 11, 'ABC'[i], edge)])),
      ink(x + sides[0] + 5, floor - 2, 'mouse', edge),
      ink(x + sides[1] + 5, floor - sides[1] + 11, 'snake', edge),
      ...(known && grown === 1 ? [
        ...(sides[2] < 330 ? [ink(x + sides[2] + 5, floor - Math.min(MEADOW.h - 8, sides[2]) + 11, 'hawk', edge)] : [ink(MEADOW.x + MEADOW.w - 8, floor - 22, 'hawk: far past the edge', { anchor: 'end', ...edge })]),
        off ? soft(MEADOW.x + MEADOW.w - 8, floor - 4, 'a fifth level: past the edge', { anchor: 'end', ...edge }) : ink(x + sides[3] + 5, floor - sides[3] + 11, 'a fifth level', edge),
      ] : []),
    ];
  };
  const paint = () => {
    const { ink, soft } = LOOK;
    const e = levels(share);
    const n = supported(share);
    const known = open();
    const cx = 122;
    const wide = (v: number) => Math.max(2.4, (v / PLANTS) * 224);
    const high = 21;
    redraw(g,
      ...meadow(known),
      ink(8, 208, 'Energy, year by year'),
      soft(392, 208, 'ends as heat each year', { anchor: 'end', color: deep(COL.heat) }),
      ...e.flatMap((v, i) => {
        const y = 361 - i * 35.5;
        const w = wide(v);
        const alive = v >= ENOUGH;
        const x = cx + w / 2 + 8;
        if (!known && i > 1) return [ink(x - w / 2 + 8, y + 17, `${NAMES[i]} ?`, { color: LOOK.color.soft })];
        const next = e[i + 1];
        return [
          ...(next !== undefined && alive && (known || i === 0) ? [
            path(`M${cx - w / 2},${y} L${cx + w / 2},${y} L${cx + wide(next) / 2},${y - 14.5} L${cx - wide(next) / 2},${y - 14.5} Z`, COL.heat, { opacity: 0.16 }),
            soft(392, y - 5, big(v - next), { anchor: 'end', color: deep(COL.heat) }),
          ] : []),
          block(cx - w / 2, y, w, high, COLORS[i], { rx: 1.5, opacity: alive ? 0.92 : 0.3 }),
          ink(x, y + (i ? 8 : 5), NAMES[i], alive ? {} : { color: LOOK.color.soft }),
          soft(x, y + (i ? 21 : 19), alive ? `${amount(v)} units` : `${amount(v)}: too little to live on`),
        ];
      }),
      rule(10, 382.5, 392, 382.5, LOOK.color.ink, 1.2),
      soft(10, 402, `Widths to scale. A level needs ${ENOUGH} units to live on.`),
    );
    if (!open()) return;
    f.readout.textContent = `With ${Math.round(share * 100)}% passed up at each step, a kilo of hawk takes ${big(Math.round(share ** -2))} times the meadow of a kilo of mouse. ${n} level${n === 1 ? '' : 's'} can live on it; the rest ends as heat.`;
    if (n >= 5) t.done();
  };
  const s = slider('Share passed up each step', 0.02, 0.25, 0.01, share, (v) => `${Math.round(v * 100)}%`, (v) => { share = v; paint(); }, 'heat');
  f.controls.append(s.node);
  const grow = glide((k) => { grown = k; paint(); }, 0.9);
  const open = guessFirst(t, f, {
    ask: 'The smallest square of meadow grows a kilo of mouse in a year. Snakes eat mice, so a kilo of snake takes the next square. A hawk eats snakes, and as much is lost on the way. Which outline grows a kilo of hawk?',
    options: ['Outline A', 'Outline B', 'Outline C'],
    answer: 2,
    version: 2,
    why: [
      'A is only a little wider than the snake’s square. The snake’s is three times as wide as the mouse’s, and the same loss calls for the same jump.',
      'B is twice as wide as the snake’s square. The snake’s is three times as wide as the mouse’s, and the same loss calls for the same jump.',
      'From mouse to snake the square grew three times as wide. The same loss again calls for the same jump again.',
    ],
    sliders: [s],
    after: () => grow(),
  });
  paint();
  return f.node;
});

// ---- Upside-down pyramids ---------------------------------------------------------------------

/** Yearly production of each level, and how long its average member lives, in years. */
const SEA = [
  { name: 'Algae', made: 1000, color: COL.plant },
  { name: 'Small animals', made: 100, life: 0.5, color: COL.prey },
  { name: 'Fish', made: 10, life: 2, color: COL.rival },
];

/** The mass standing in the water at any moment: what each level makes in a year times how long it lasts. */
export const standing = (algaeDays: number) => SEA.map((l, i) => l.made * (i === 0 ? algaeDays / 365 : l.life!));

/**
 * What the reader should be able to work out: a level that is eaten as fast as
 * it grows can weigh less than its eaters at any moment, and still feed them,
 * because what is made in a year always shrinks upward.
 */
export const standingFigure = figure(['flip'], (_ctx, t) => {
  const f = LOOK.frame(W, 236, 4, LOOK.dusk);
  const g = svg('g');
  f.svg.append(g);
  const { cream, pale } = LOOK;
  const COLORS_LIT = [LIT.plant, LIT.prey, LIT.water];
  let days = 365;
  let flows = false;
  const paint = () => {
    const mass = standing(days);
    const side = (cx: number, values: number[], title: string) => {
      const top = Math.max(...values);
      return [
        cream(cx, 24, title, { anchor: 'middle' }),
        ...values.flatMap((v, i) => {
          const y = 168 - i * 58;
          const w = Math.max(2.4, (v / top) * 178);
          const words = `${SEA[i].name}: ${v >= 10 ? big(v) : v.toFixed(1)} t`;
          return [
            block(cx - w / 2, y, w, 26, COLORS_LIT[i], { rx: 1.5 }),
            pale(cx, y + 41, words, { anchor: 'middle', color: LOOK.color.cream }),
          ];
        }),
      ];
    };
    redraw(g,
      ...side(flows ? 100 : 200, mass, 'In the water at any moment'),
      ...(flows ? [rule(200, 34, 200, 212, LOOK.color.pale, 0.8), ...side(300, SEA.map((l) => l.made), 'Made in a year')] : [
        ...Array.from({ length: 9 }, (_, i) => block(46 + (i % 3) * 9 - 2.6, 178 + Math.floor(i / 3) * 8 - 6, 5.2, 5.2, LIT.plant, { rx: 2.6 })),
        shape('flea', 56, 122, 19, LIT.prey), shape('fish', 56, 65, 30, LIT.water),
      ]),
      pale(200, 228, 'Tonnes in one patch of sea. The widest bar fills the width.', { anchor: 'middle' }),
    );
    const flipped = mass[0] < mass[1];
    f.readout.textContent = flipped
      ? `Algae that live ${Math.round(days)} days are eaten almost as fast as they grow: at any moment there is less of them (${mass[0].toFixed(1)}) than of the animals eating them (${big(mass[1])}). The pyramid of mass stands on its point; the pyramid of what's made each year doesn't.`
      : `Algae that last ${days >= 365 ? 'a year, like grass,' : `${Math.round(days)} days`} pile up, and the pyramid of mass stands the right way up.`;
    if (flipped && flows) t.done();
  };
  const s = slider('How long an alga lasts', 2, 365, 1, days, (v) => (v >= 365 ? 'a year' : `${v} days`), (v) => { days = v; paint(); }, 'plant');
  const sw = toggles(['Show what each level makes in a year'], [false], (on) => { flows = on[0]; paint(); });
  f.controls.append(s.node, sw.node);
  paint();
  return f.node;
});
