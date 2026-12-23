// Lesson 10, Why big fierce animals are rare: the energy pyramid, with a
// share passed up at each step, and the ocean's upside-down pyramid of mass.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { block, deep, path, rule } from './chart';
import { big, COL, figure, guessFirst, slider, toggles } from './kit';
import { LIT, LOOK } from './look';
import { shape } from './shapes';

const W = 400;

/** Energy the plants capture in a year, in units. */
export const PLANTS = 10_000;
/** The least energy a level needs to keep a breeding population going, in the same units. */
export const ENOUGH = 5;
const NAMES = ['Plants', 'Plant-eaters', 'Meat-eaters', 'Meat-eaters’ hunters', 'A fifth level'];
const COLORS = [COL.plant, COL.prey, COL.predator, COL.heat, COL.rose];

/** Energy reaching each of five levels when `share` passes up at each step. */
export const levels = (share: number) => NAMES.map((_, i) => PLANTS * share ** i);

/** How many levels get enough energy to live on. */
export const supported = (share: number) => levels(share).filter((e) => e >= ENOUGH).length;

const amount = (v: number) => (v >= 10 ? big(v) : v < 0.1 ? 'under 0.1' : v.toFixed(1));

/**
 * What the reader should be able to work out: why chains stop at four or five
 * levels. Each step's pale wedge is the share that leaves as heat, so the bar
 * above it is all that is left to live on. Until the guess is in, only the two
 * levels the question gives are drawn.
 */
export const pyramidFigure = figure(['five'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  let share = 0.1;
  const paint = () => {
    const { ink, soft } = LOOK;
    const e = levels(share);
    const n = supported(share);
    const known = open();
    const cx = 122;
    const wide = (v: number) => Math.max(2.4, (v / PLANTS) * 224);
    const high = 25;
    redraw(g,
      soft(392, 20, 'lost as heat each year', { anchor: 'end', color: deep(COL.heat) }),
      ...e.flatMap((v, i) => {
        const y = 204 - i * 45;
        const w = wide(v);
        const alive = v >= ENOUGH;
        const x = cx + w / 2 + 8;
        if (!known && i > 1) return [ink(x - w / 2 + 8, y + 17, `${NAMES[i]}: ?`, { color: LOOK.color.soft })];
        const next = e[i + 1];
        return [
          ...(next !== undefined && alive && (known || i === 0) ? [
            path(`M${cx - w / 2},${y} L${cx + w / 2},${y} L${cx + wide(next) / 2},${y - 20} L${cx - wide(next) / 2},${y - 20} Z`, COL.heat, { opacity: 0.16 }),
            soft(392, y - 5, big(v - next), { anchor: 'end', color: deep(COL.heat) }),
          ] : []),
          block(cx - w / 2, y, w, high, COLORS[i], { rx: 1.5, opacity: alive ? 0.92 : 0.3 }),
          ink(x, y + (i ? 10 : 5), NAMES[i], alive ? {} : { color: LOOK.color.soft }),
          soft(x, y + (i ? 24 : 19), alive ? `${amount(v)} units` : `${amount(v)}: too little to live on`),
        ];
      }),
      rule(10, 229.5, 392, 229.5, LOOK.color.ink, 1.2),
      soft(10, 250, `Widths to scale. A level needs ${ENOUGH} units to live on.`),
    );
    if (!open()) return;
    f.readout.textContent = `With ${Math.round(share * 100)}% passed up at each step, ${big(PLANTS)} units of plant become ${e.slice(1, 4).map((v) => (v >= 10 ? big(v) : v.toFixed(1))).join(', then ')}. ${n} level${n === 1 ? '' : 's'} can live on it; the rest leaves as heat.`;
    if (n >= 5) t.done();
  };
  const s = slider('Share passed up each step', 0.02, 0.25, 0.01, share, (v) => `${Math.round(v * 100)}%`, (v) => { share = v; paint(); }, 'heat');
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: `Plants capture ${big(PLANTS)} units of energy a year, and each step up passes on a tenth. How much reaches the fourth level, the hunters of meat-eaters?`,
    options: ['About 5,000', 'About 1,000', 'About 10'],
    answer: 2,
    sliders: [s],
    after: () => paint(),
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
      : `Algae that last ${days >= 365 ? 'a year, like grass' : `${Math.round(days)} days`} pile up, and the pyramid of mass stands the right way up.`;
    if (flipped && flows) t.done();
  };
  const s = slider('How long an alga lasts', 2, 365, 1, days, (v) => (v >= 365 ? 'a year' : `${v} days`), (v) => { days = v; paint(); }, 'plant');
  const sw = toggles(['Show what each level makes in a year'], [false], (on) => { flows = on[0]; paint(); });
  f.controls.append(s.node, sw.node);
  paint();
  return f.node;
});
