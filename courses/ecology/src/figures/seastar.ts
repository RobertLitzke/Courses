// Lesson 7, The sea star experiment: a patch of shore as a grid of space,
// with mussels taking over when the sea stars go; and Connell's barnacles.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { block, chart, deep, para, path, rule } from './chart';
import { COL, figure, frame, player, slider, toggles } from './kit';
import { LOOK } from './look';
import { KINDS_LIT, MUSSEL_LIT, paintRock, ROCK, type RockScene } from './pool-art';

const W = 400;
const COLS = 24;
const ROWS = 12;

/** The kinds that take space on the rock: index 1 is the California mussel, the best competitor. */
export const KINDS = [
  { name: 'bare rock', color: '#d9d2c3' },
  { name: 'California mussel', color: '#2b3348' },
  { name: 'goose barnacle', color: '#8c7b63' },
  { name: 'acorn barnacle', color: '#e8e2d2' },
  { name: 'small acorn barnacle', color: '#c9c2ae' },
  { name: 'limpet', color: '#a58a5c' },
  { name: 'chiton', color: '#5e4b3c' },
  { name: 'anemone', color: '#3f8f5a' },
  { name: 'coralline alga', color: '#d58aa8' },
  { name: 'sea palm', color: '#7b6a2a' },
  { name: 'red alga', color: '#a8344a' },
  { name: 'sponge', color: '#d9a441' },
  { name: 'tube worm', color: '#9aa3c7' },
  { name: 'rockweed', color: '#8b7d2e' },
] as const;

export interface Shore {
  stars: boolean;
  /** Mussels overgrow other kinds when they meet them. */
  strongMussels: boolean;
}

/** Kinds that hold on among mussels, or live on them: goose barnacles, anemones, sponges, tube worms. */
const HARDY = new Set([2, 7, 11, 12]);

/** The rock's cells each year from 0 to `years`, from the same start. */
export function shore(s: Shore, years: number, seed = 1963): number[][] {
  const rng = makeRng(seed);
  // A mixed shore to start: some mussel clumps, the rest shared out.
  let grid = Array.from({ length: COLS * ROWS }, () => (rng() < 0.22 ? 1 : rng() < 0.12 ? 0 : 2 + Math.floor(rng() * (KINDS.length - 2))));
  const out = [grid.slice()];
  const near = (k: number) => {
    const x = k % COLS;
    const y = Math.floor(k / COLS);
    return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && a < COLS && b >= 0 && b < ROWS).map(([a, b]) => b * COLS + a);
  };
  for (let yr = 1; yr <= years; yr++) {
    const next = grid.slice();
    for (let k = 0; k < grid.length; k++) {
      const here = grid[k];
      const mussels = near(k).filter((j) => grid[j] === 1).length;
      if (here === 1) {
        // Sea stars eat mussels in patches; logs and storms tear a few out.
        if ((s.stars && rng() < 0.42) || rng() < 0.02) next[k] = 0;
      } else if (here === 0) {
        // Bare rock is settled by mussels spreading from next door, or by larvae of any kind.
        if (mussels && rng() < 0.35 * mussels) next[k] = 1;
        else if (rng() < 0.7) next[k] = 2 + Math.floor(rng() * (KINDS.length - 2));
      } else {
        // Others die back now and then; mussels next door grow over them.
        if (s.strongMussels && mussels && rng() < (HARDY.has(here) ? 0.025 : 0.22) * mussels) next[k] = 1;
        else if (rng() < 0.08) next[k] = 0;
      }
    }
    grid = next;
    out.push(grid.slice());
  }
  return out;
}

/** How many kinds are on the rock: those holding space, and the sea star itself. */
export const kindsOn = (cells: readonly number[], stars: boolean) => new Set(cells.filter((c) => c > 0)).size + (stars ? 1 : 0);

/**
 * A marquee and a playground. What the reader should be able to work out: the
 * sea star keeps many kinds on the rock by eating the one kind that would
 * cover it. So the rock itself is painted, the row under it shows which kinds
 * are left, and the chart sets the count of kinds against the mussels' share.
 */
export const poolFigure = figure(['fewer'], (ctx, t) => {
  const s: Shore = { stars: true, strongMussels: true };
  let year = 0;
  const YEARS = 15;
  const kept = shore(s, YEARS);
  let runs = kept;
  const scene: RockScene = { cells: runs[0], stars: true, key: '' };
  const art = stage(W, ROCK.high, (c) => paintRock(c, art, scene), 0.45);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { pale } = LOOK;
  const cover = (cells: readonly number[]) => cells.filter((c) => c === 1).length / cells.length;
  const TOP = 16;
  const a = chart({ x: 40, y: 280, w: 300, h: 58, dusk: true, across: { from: 0, to: YEARS, marks: [0, 5, 10, 15] }, up: { from: 0, to: TOP, marks: [0, 8, 16] } });
  const paint = () => {
    const cells = runs[year];
    const n = kindsOn(cells, s.stars);
    const mussels = Math.round(cover(cells) * 100);
    Object.assign(scene, { cells, stars: s.stars, key: `${year} ${s.stars} ${s.strongMussels}` });
    art.paint();
    const line = (r: readonly number[][], stars: boolean) => r.map((c, i) => [i, kindsOn(c, stars)] as const);
    const dark = { edge: 'none', color: COL.ink };
    const changed = !s.stars || !s.strongMussels;
    redraw(g,
      words(12, 33, String(n), { as: 'figure', ...dark }),
      words(n > 9 ? 52 : 36, 32, `kinds on the rock, year ${year}`, dark),
      words(W - 12, 33, `${mussels}%`, { as: 'figure', anchor: 'end', ...dark }),
      words(W - (mussels > 9 ? 86 : 64), 32, 'under mussels', { anchor: 'end', ...dark }),
      ...a.ground,
      pale(40, 272, 'kinds'),
      pale(a.X(YEARS), 372, 'years', { anchor: 'end' }),
      ...['mussels', '100%'].map((w, i) => pale(346, a.Y(TOP) + 4 + i * 14, w, { color: MUSSEL_LIT })),
      pale(346, a.Y(0) + 4, '0%', { color: MUSSEL_LIT }),
      ...(changed ? [a.curve(line(kept, true), LOOK.color.cream, 1.2, '3 3'), pale(a.X(YEARS) - 3, a.Y(TOP) - 3, 'dashes: with sea stars', { anchor: 'end' })] : []),
      ...a.ridge(line(runs.slice(0, year + 1), s.stars), KINDS_LIT, { fill: 0.4 }),
      a.curve(runs.slice(0, year + 1).map((c, i) => [i, cover(c) * TOP] as const), MUSSEL_LIT, 2, '6 3'),
      a.dot(year, n, KINDS_LIT),
    );
    f.readout.textContent = year === 0
      ? `A stretch of rock with ${n} kinds on it${s.stars ? ', sea stars included' : ''}. The row under it shows each kind; a faint one is gone. Press Play.`
      : !s.stars && n <= 9 && s.strongMussels
        ? `Year ${year}: mussels have spread over ${mussels}% of the rock, smothering barnacles and seaweeds. Without the sea stars, ${n} kinds are left.`
        : !s.stars && !s.strongMussels
          ? `Year ${year}: with mussels that can’t overgrow their neighbors, losing the sea stars changes little: ${n} kinds.`
          : `Year ${year}: ${n} kinds. ${s.stars ? 'The sea stars keep opening gaps in the mussel beds, and other kinds settle in them.' : 'The mussels are spreading.'}`;
    if (!s.stars && s.strongMussels && year >= 8 && n <= 9) t.done();
  };
  const years = slider('Year', 0, YEARS, 1, 0, (v) => `${v}`, (v) => { year = v; paint(); }, 'sea');
  const play = player(years, ctx, { seconds: 9 });
  const sw = toggles(['Throw out the sea stars', 'Mussels can’t overgrow others'], [false, false], (on) => {
    s.stars = !on[0];
    s.strongMussels = !on[1];
    runs = shore(s, YEARS);
    years.set(0);
    paint();
  });
  f.controls.append(sw.node, play.node, years.node);
  paint();
  return f.node;
});

// ---- Connell's barnacles ---------------------------------------------------------------------

/**
 * What the reader should be able to work out: the top edge of each barnacle's
 * band is set by drying out, and the bottom edge of the small one's by the big
 * one. So each edge carries its cause, and the dashes show the band the small
 * one had room for.
 */
export const barnacleStill = () => {
  const s = LOOK.still(W, 292);
  const { ink, soft } = LOOK;
  // The rock face runs down to the right; the bands lie along it.
  const [x0, y0, x1, y1] = [26, 36, 214, 284];
  const len = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(y1 - y0) / len, -(x1 - x0) / len];
  const turn = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  const at = (k: number, out = 0): [number, number] => [x0 + (x1 - x0) * k + nx * out, y0 + (y1 - y0) * k + ny * out];
  const shell = (k: number, size: number, fill: string, edge: string) => {
    const [x, y] = at(k);
    return svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${size})` },
      path('M-7,1 L-3.6,-8 L3.6,-8 L7,1 Z', fill, { stroke: edge, 'stroke-width': 0.9 / size, 'stroke-linejoin': 'round' }),
      path('M-3.4,1 L-1.6,-8 M3.4,1 L1.6,-8', 'none', { stroke: edge, 'stroke-width': 0.7 / size }));
  };
  const [SMALL, BIG] = ['#6b4f16', '#3c4a68'];
  const [high, mid, foot] = [0.13, 0.45, 0.82];
  const share = (y: number) => y0 + (y1 - y0) * y;
  s.svg.append(
    block(0, share(0.7), 236, 292 - share(0.7), COL.water, { opacity: 0.16 }),
    path(`M0,${y0 - 6} L${x0 - 6},${y0 - 5} L${x0},${y0} L${x1},${y1} L${x1 + 5},292 L0,292 Z`, COL.rock, { opacity: 0.85 }),
    ...[[0.08, 'high tide'], [0.7, 'low tide']].flatMap(([k, words]) => [rule(0, share(k as number), 236, share(k as number), deep(COL.water), 1.2, '5 4'), soft(232, share(k as number) - 6, words as string, { anchor: 'end', color: deep(COL.water) })]),
    ...Array.from({ length: 11 }, (_, i) => shell(high + 0.012 + i * 0.0285, 0.66, '#f5eccf', SMALL)),
    ...Array.from({ length: 8 }, (_, i) => shell(mid + 0.022 + i * 0.046, 1.12, '#9aa7c2', BIG)),
    // The room the small one had once the big one was scraped off.
    path(`M${at(mid, 15).join(',')} L${at(0.72, 15).join(',')}`, 'none', { stroke: SMALL, 'stroke-width': 2.4, 'stroke-dasharray': '5 4' }),
    path(`M${at(high, 15).join(',')} L${at(mid, 15).join(',')}`, 'none', { stroke: SMALL, 'stroke-width': 2.4 }),
    path(`M${at(mid, 22).join(',')} L${at(foot, 22).join(',')}`, 'none', { stroke: BIG, 'stroke-width': 2.4 }),
    ...LOOK.tag(at(high, 15), [246, 26], 'Too dry above here'),
    ...LOOK.tag(at(mid, 22), [246, 132], 'Too dry for Balanus'),
    ink(246, 52, 'Chthamalus', { color: SMALL }),
    ...para(246, 68, 'Small. It can stand hours out of water. Balanus crowds it out lower down.', 23),
    ink(246, 158, 'Balanus', { color: BIG }),
    ...para(246, 174, 'Bigger and faster growing. It dries out higher up.', 23),
    rule(246, 232, 268, 232, SMALL, 2.4, '5 4'),
    ...para(246, 250, 'Where Chthamalus lived with Balanus scraped away', 23, { color: SMALL }),
  );
  return { node: s.node };
};
