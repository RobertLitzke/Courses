// Lesson 15, Is a forest an organism?: Whittaker's species along a mountainside
// against Clements's tidy communities, and a strip of forest grown gap by gap.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { apart, block, chart, deep, rule, spot } from './chart';
import { COL, figure, guessFirst, pick, player, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape, type ShapeName } from './shapes';

const W = 400;

/** Trees of the Great Smoky Mountains along elevation on moist slopes, simplified after Whittaker (1956): peak height and spread, m. */
export const SLOPE = [
  { name: 'Tulip tree', peak: 700, spread: 230, color: '#c98a2e' },
  { name: 'Hemlock', peak: 950, spread: 300, color: '#2f7f9a' },
  { name: 'Sugar maple', peak: 1150, spread: 240, color: '#b4553a' },
  { name: 'Yellow birch', peak: 1380, spread: 260, color: '#a3b36a' },
  { name: 'Beech', peak: 1450, spread: 300, color: '#7a3b6e' },
  { name: 'Red spruce', peak: 1650, spread: 200, color: '#4f8a3c' },
  { name: 'Fraser fir', peak: 1880, spread: 110, color: '#1f2a28' },
] as const;

/** Clements's view: the same slope as three communities with sharp edges. */
const ZONES = [
  { name: 'Cove forest', from: 500, to: 1050, has: [0, 1] },
  { name: 'Northern hardwoods', from: 1050, to: 1550, has: [2, 3, 4] },
  { name: 'Spruce-fir forest', from: 1550, to: 2000, has: [5, 6] },
];

export const abundance = (i: number, m: number) => Math.exp(-0.5 * ((m - SLOPE[i].peak) / SLOPE[i].spread) ** 2);

/**
 * What the reader should be able to work out: if the forest were made of
 * communities, several trees would start and stop at the same height. In the
 * counts no two do, so each name stands over its own peak. The other view
 * draws what the communities idea predicts for the same trees and slope.
 */
export const whittakerFigure = figure(['compare'], (_ctx, t) => {
  const f = LOOK.frame(W, 274, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let view = 0;
  const seen = new Set<number>();
  const a = chart({ x: 20, y: 84, w: 358, h: 140, across: { from: 500, to: 2000, marks: [500, 1000, 1500, 2000], name: 'height above sea level, m' }, up: { from: 0, to: 1.08, marks: [] } });
  const ms = Array.from({ length: 61 }, (_, i) => 500 + i * 25);
  const paint = () => {
    const counts = SLOPE.flatMap((s, i) => {
      const x = a.X(s.peak);
      const y = [70, 54, 70, 54, 38, 70, 54][i];
      const end = i === 1 || i === 3;
      return [
        ...a.ridge(ms.map((m) => [m, abundance(i, m)] as const), s.color, { fill: 0.28 }),
        rule(x, y + 4, x, a.Y(1) - 2, s.color, 1.3),
        spot(x, a.Y(1), 3, s.color),
        ink(x + (end ? 4 : 0), y, s.name, { anchor: end ? 'end' : 'middle', color: deep(s.color), edge: LOOK.paper[0] }),
      ];
    });
    const zones = ZONES.flatMap((z) => {
      const [x0, x1] = [a.X(z.from) + 1.5, a.X(z.to) - 1.5];
      const mid = (x0 + x1) / 2;
      return [
        ...z.has.map((k, j) => {
          const top = a.Y(1) + j * 9;
          return block(x0 + j * 3, top, x1 - x0 - j * 6, 224 - top, SLOPE[k].color, { opacity: 0.34 });
        }),
        ...z.has.map((k, j) => ink(mid, a.Y(1) + 62 + j * 17, SLOPE[k].name, { anchor: 'middle', color: deep(SLOPE[k].color), edge: LOOK.paper[0] })),
        rule(x0, a.Y(1), x0, 224, LOOK.color.ink, 1.3), rule(x1, a.Y(1), x1, 224, LOOK.color.ink, 1.3), rule(x0, a.Y(1), x1, a.Y(1), LOOK.color.ink, 1.3),
        ink(mid, z.from === 1050 ? 56 : 74, z.name, { anchor: 'middle' }),
      ];
    });
    redraw(g,
      soft(14, 18, view ? 'If each group belonged together' : 'How common each tree is, against its own peak'),
      ...a.ground, ...(view ? zones : counts),
    );
    seen.add(view);
    f.readout.textContent = view === 0
      ? 'Whittaker’s slope, simplified: each species rises and falls on its own, with its own peak and spread. The curves overlap, and no edge is shared by a whole group.'
      : 'Clements’s picture: the slope divided into three communities, each a set of species that belong together, with sharp edges where one community gives way to the next.';
    if (seen.size === 2) t.done();
  };
  const p = pick(['Whittaker’s counts', 'Clements’s communities'], 0, (i) => { view = i; paint(); });
  f.controls.append(p.node);
  paint();
  return f.node;
});

// ---- The gap model ---------------------------------------------------------------------

export const TREES = [
  { name: 'Birch', color: '#a3b36a', life: 90, tall: 0.7 },
  { name: 'Maple', color: '#b4553a', life: 220, tall: 0.9 },
  { name: 'Beech', color: '#7a3b6e', life: 320, tall: 1 },
] as const;

export interface Forest {
  /** Birch seed raining in, relative to the others. */
  seed: number;
  /** Every species equally able to grow in shade. */
  equal: boolean;
}

export const PLOTS = 40;
export const YEARS = 400;
/** Years a storm flattens a stretch of the strip: first plot and width. */
export const STORMS: readonly (readonly [number, number, number])[] = [[60, 4, 12], [210, 22, 14], [330, 10, 6]];

/** What stands in each plot, by year: species and age. A seeded random forest, so a run is the same each time for the same settings. */
export function grow(o: Forest): { sp: number; age: number }[][] {
  const rng = makeRng(1966);
  let plots = Array.from({ length: PLOTS }, (_, i) => ({ sp: [2, 1, 2, 2, 1, 0][i % 6], age: 20 + Math.floor(rng() * 200) }));
  const out = [plots.map((p) => ({ ...p }))];
  for (let y = 1; y <= YEARS; y++) {
    const dead = plots.map((p) => {
      const life = TREES[p.sp].life;
      const risk = 1 / (life * 2) + (p.age > life ? 0.08 : 0);
      return rng() < risk;
    });
    for (const [at, from, width] of STORMS) if (y === at) for (let k = from; k < from + width; k++) dead[k] = true;
    plots = plots.map((p, i) => {
      if (!dead[i]) return { ...p, age: p.age + 1 };
      // Light reaching the gap: the share of the plots within two either side also opened this year.
      let open = 0;
      for (let k = i - 2; k <= i + 2; k++) if (k >= 0 && k < PLOTS && dead[k]) open++;
      const bright = open >= 4;
      const w = o.equal
        ? [o.seed, 1, 1]
        : bright ? [6 * o.seed, 1, 0.15] : [0.03 * o.seed, 0.8, 1.6];
      const r = rng() * (w[0] + w[1] + w[2]);
      return { sp: r < w[0] ? 0 : r < w[0] + w[1] ? 1 : 2, age: 0 };
    });
    out.push(plots.map((p) => ({ ...p })));
  }
  return out;
}

export const counts = (row: { sp: number }[]) => TREES.map((_, s) => row.filter((p) => p.sp === s).length);

const CROWNS: readonly ShapeName[] = ['birch', 'broadleaf', 'broadleaf'];

/**
 * What the reader should be able to work out: which tree fills a gap depends
 * on the light in it, so wide storm gaps go to birch and single ones to the
 * trees that stand shade. The strip is the forest in the chosen year, one tree
 * to a plot; the storm's stretch stays bracketed while it fills.
 */
export const gapsFigure = figure(['storm'], (ctx, t) => {
  const f = LOOK.frame(W, 288, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  const o: Forest = { seed: 1, equal: false };
  let year = 0;
  let run = grow(o);
  const FLOOR = 92;
  const place = (i: number) => 12 + i * 9.65;
  // Crowded trees grow narrow: a crown is little wider than its plot.
  const tree = (x: number, p: { sp: number; age: number }) => {
    const tall = Math.max(7, Math.min(1, p.age / 60) * 78 * TREES[p.sp].tall);
    const wide = Math.min(tall, p.sp ? 15 + tall * 0.05 : 21);
    return shape(CROWNS[p.sp], x, FLOOR, wide, TREES[p.sp].color, { tall: tall / wide });
  };
  const paint = () => {
    const y = Math.round(year);
    const row = run[y];
    const a = chart({ x: 32, y: 152, w: 300, h: 96, across: { from: 0, to: YEARS, marks: [0, 100, 200, 300, 400], name: 'years' }, up: { from: 0, to: PLOTS, marks: [0, 20, 40], name: 'Plots each tree holds, of 40' } });
    const past = run.slice(0, y + 1).filter((_, k) => k % 4 === 0 || k === y);
    const c = counts(row);
    const ends = apart(c.map((v) => a.Y(v) + 4));
    const storm = STORMS.find(([at]) => y >= at && y < at + 60);
    redraw(g,
      ...row.map((p, i) => tree(place(i) + 4.8, p)),
      rule(4, FLOOR, 396, FLOOR, COL.soil, 2.4),
      ...(storm ? [block(place(storm[1]), FLOOR + 5, storm[2] * 9.65, 4, COL.heat, { rx: 2 }), ink(storm[1] > 15 ? 392 : place(storm[1]), FLOOR + 24, `flattened by the storm of year ${storm[0]}`, { anchor: storm[1] > 15 ? 'end' : 'start', color: deep(COL.heat) })] : [soft(12, FLOOR + 24, 'one tree to a plot')]),
      ...a.ground,
      ...STORMS.filter(([at]) => at <= y).map(([at]) => a.moment(at, COL.heat)),
      ...TREES.flatMap((tr, s) => a.ridge(past.map((r, k) => [Math.min(k * 4, y), counts(r)[s]] as const), tr.color, { fill: 0.22 })),
      ...TREES.flatMap((tr, s) => [a.dot(y, c[s], tr.color, 3.6), shape(CROWNS[s], 344, ends[s] + 1, 13, tr.color), ink(354, ends[s], tr.name.toLowerCase(), { color: deep(tr.color) })]),
    );
    if (!open()) return;
    const inStorm = storm ? row.slice(storm[1], storm[1] + storm[2]) : [];
    const birchInStorm = inStorm.filter((p) => p.sp === 0).length;
    f.readout.textContent = storm && year - storm[0] < 50
      ? `Year ${Math.round(year)}: in the ${storm[2]} plots the storm flattened, ${birchInStorm} are birch. ${o.equal ? 'With every species alike in shade, the gap fills by the luck of the seed.' : 'Full sun favors the pioneer; in the shade around it, single gaps go to beech and maple.'}`
      : `Year ${Math.round(year)}: ${c[0]} birch, ${c[1]} maple, ${c[2]} beech. ${o.equal ? 'No species has an edge in shade, so the mixture drifts at random.' : 'Single trees die and their gaps go mostly to shade-tolerant beech and maple waiting beneath.'}`;
    if (year >= 230) t.done();
  };
  const ys = slider('Year', 0, YEARS, 1, 0, (v) => String(v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 13 });
  const seed = slider('Birch seed raining in', 0.2, 3, 0.1, 1, (v) => `${v.toFixed(1)}×`, (v) => { o.seed = v; run = grow(o); paint(); }, 'plant');
  const sw = toggles(['All equally shade-tolerant'], [false], (on) => { o.equal = on[0]; run = grow(o); paint(); });
  f.controls.append(play.node, ys.node, seed.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'A storm flattens a wide patch of the forest. Which tree mostly fills the middle of it?',
    options: ['Birch, which needs full sun', 'Beech, which grows in shade', 'Whatever stood there before'],
    answer: 0,
    sliders: [ys, seed],
    buttons: [play.node, ...sw.buttons],
    after: () => paint(),
  });
  paint();
  return f.node;
});
