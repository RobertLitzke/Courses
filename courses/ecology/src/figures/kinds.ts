// Lesson 1, How many kinds are there?: Erwin's chain of guesses, and a
// meadow sampled square by square.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { words } from '../../../../models/diagram-art/src/type';
import { block, chart, deep, rule, spot } from './chart';
import { button, COL, count, figure, guessFirst, slider, toggles } from './kit';
import { LOOK } from './look';
import { shape } from './shapes';

const W = 400;

// ---- Erwin's chain of guesses -------------------------------------------------------

/** Erwin's numbers: beetle kinds in 19 crowns of Luehea seemannii, and tropical tree species. */
export const ERWIN = { beetles: 1200, trees: 50000, specialists: 0.135, beetleShare: 0.4, canopyShare: 2 / 3 };

/** Erwin's total for tropical arthropods from his three guesses. */
export const erwinTotal = (specialists: number, beetleShare: number, canopyShare: number) =>
  (ERWIN.beetles * specialists * ERWIN.trees) / beetleShare / canopyShare;

/** Kinds of living thing named so far, roughly. */
const NAMED = 2.1e6;

/**
 * What the reader should be able to work out: a chain of guesses is as sure as
 * its loosest link. The sum runs down the page with the number after each
 * step; under it, once the guess is in, three lines show how far each guess
 * alone could carry the total.
 */
export const erwinFigure = figure(['low'], (_ctx, t) => {
  const f = LOOK.frame(W, 306, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let s = ERWIN.specialists;
  let b = ERWIN.beetleShare;
  let c = ERWIN.canopyShare;
  // A scale of tens, from a million to a thousand million kinds.
  const lx = (v: number) => 14 + (Math.log10(Math.max(1e6, v) / 1e6) / 3) * 372;
  const paint = () => {
    const perTree = ERWIN.beetles * s;
    const canopyBeetles = perTree * ERWIN.trees;
    const canopyAll = canopyBeetles / b;
    const total = canopyAll / c;
    const step = (i: number, op: string, text: string, value: string, color: string = LOOK.color.ink) => {
      const y = 22 + i * 21;
      return [ink(12, y, op, { color }), soft(28, y, text, { color }), ink(388, y, value, { anchor: 'end', color }), rule(12, y + 6, 388, y + 6, 'rgba(31,42,40,.16)', 0.8)];
    };
    const [one, two, three] = [COL.prey, COL.rival, COL.predator].map(deep);
    const range = (y: number, low: number, high: number, name: string, color: string) => [
      rule(lx(low), y - 4, lx(high), y - 4, color, 5),
      spot(lx(total), y - 4, 4.4, '#ffffff', { stroke: color, 'stroke-width': 2 }),
      soft(lx(high) + 9, y, name, { color }),
    ];
    redraw(g,
      ...step(0, '', 'kinds of beetle in 19 trees of one species', big(ERWIN.beetles)),
      shape('beetle', 17, 18, 13, LOOK.color.ink),
      ...step(1, '×', `share found on that tree only (${pct(s)})`, big(perTree), one),
      ...step(2, '×', 'kinds of tropical tree (about 50,000)', count(canopyBeetles)),
      ...step(3, '÷', `beetles’ share of all arthropods (${pct(b)})`, count(canopyAll), two),
      ...step(4, '÷', `the canopy’s share of arthropods (${pct(c)})`, count(total), three),
      ink(12, 144, 'Kinds of tropical arthropod'),
      words(388, 146, count(total), { as: 'title', anchor: 'end', edge: 'none', color: deep(COL.heat) }),
      block(14, 154, 372, 16, '#ffffff', { opacity: 0.5, rx: 2 }),
      block(14, 154, Math.max(2, lx(Math.min(1e9, total)) - 14), 16, COL.heat, { rx: 2, opacity: 0.88 }),
      ...[1e6, 1e7, 1e8, 1e9].flatMap((v, i) => [rule(lx(v), 170, lx(v), 175, LOOK.color.ink, 1.2), soft(lx(v), 188, v < 1e9 ? `${v / 1e6} million` : '1 billion', { anchor: i === 0 ? 'start' : i === 3 ? 'end' : 'middle' })]),
      rule(lx(NAMED), 150, lx(NAMED), 175, LOOK.color.ink, 2.4), rule(lx(NAMED), 193, lx(NAMED), 205, LOOK.color.ink, 2.4),
      soft(lx(NAMED) + 7, 204, 'every kind of living thing named so far', { color: LOOK.color.ink }),
      ...(open() ? [
        ink(12, 230, 'The total, if only this guess moved'),
        ...range(251, erwinTotal(0.01, b, c), erwinTotal(0.25, b, c), 'one tree only', one),
        ...range(272, erwinTotal(s, 0.5, c), erwinTotal(s, 0.2, c), 'beetles', two),
        ...range(293, erwinTotal(s, b, 0.8), erwinTotal(s, b, 0.4), 'canopy', three),
      ] : [soft(12, 230, 'How far each guess can move the total: after your guess.')]),
    );
    if (open()) {
      f.readout.textContent = total < 5e6
        ? `${count(total)}: the same 1,200 beetles, a different guess. Later counts in New Guinea and Panama found far fewer beetles tied to one kind of tree, and estimates fell to a few million.`
        : `${count(total)} kinds of tropical arthropod. Move each guess across its range: which one swings the total most?`;
      if (total < 5e6) t.done();
    }
  };
  const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
  const big = (n: number) => Math.round(n).toLocaleString('en-US');
  const s1 = slider('Found on one tree species only', 1, 25, 0.5, s * 100, (v) => `${v}%`, (v) => { s = v / 100; paint(); }, 'prey');
  const s2 = slider('Beetles’ share of arthropods', 20, 50, 1, b * 100, (v) => `${v}%`, (v) => { b = v / 100; paint(); }, 'rival');
  const s3 = slider('Canopy’s share of arthropods', 40, 80, 1, Math.round(c * 100), (v) => `${v}%`, (v) => { c = v / 100; paint(); }, 'predator');
  f.controls.append(s1.node, s2.node, s3.node);
  const open = guessFirst(t, f, {
    ask: 'Each of Erwin’s three guesses could be wrong. Which one, moved across what the evidence allows, can swing the total most?',
    options: ['Beetles found on one tree species only', 'Beetles’ share of all arthropods', 'The canopy’s share of all arthropods'],
    answer: 0,
    reveal: 'done',
    sliders: [s1, s2, s3],
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Sampling a meadow ---------------------------------------------------------------

const COLS = 8;
const ROWS = 5;
const KINDS = 90;
const PER_SQUARE = 24;

/** Each square's plants, as kinds numbered from the commonest (0) down. `steep` makes the rare ones rarer. */
export function meadow(steep: boolean, seed = 11): number[][] {
  const rng = makeRng(seed);
  const q = steep ? 0.9 : 0.95;
  const weights = Array.from({ length: KINDS }, (_, i) => q ** i);
  const total = weights.reduce((a, w) => a + w, 0);
  const draw = () => {
    let r = rng() * total;
    for (let i = 0; i < KINDS; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return KINDS - 1;
  };
  return Array.from({ length: COLS * ROWS }, () => Array.from({ length: PER_SQUARE }, draw));
}

/** Kinds found after searching each number of squares, in the order given. */
export function accumulation(squares: number[][], order: number[]): number[] {
  const seen = new Set<number>();
  return [0, ...order.map((k) => {
    for (const p of squares[k]) seen.add(p);
    return seen.size;
  })];
}

const hue = (k: number) => `hsl(${(k * 137.5) % 360} 55% ${k < 8 ? 42 : 52}%)`;

/**
 * What the reader should be able to work out: common kinds turn up at once and
 * rare ones slowly, so the curve bends but keeps climbing, and a count is
 * always short of what lives there.
 */
export const samplerFigure = figure(['curve'], (_ctx, t) => {
  const f = LOOK.frame(W, 336, 3);
  const { ink, soft } = LOOK;
  const g = svg('g');
  f.svg.append(g);
  let steep = false;
  let squares = meadow(steep);
  // Squares are searched in a scattered order, as a field worker would pick them.
  const order = Array.from({ length: COLS * ROWS }, (_, i) => i).sort((a, b) => ((a * 17) % 40) - ((b * 17) % 40));
  let searched: number[] = [];
  const sx = 14;
  const sy = 12;
  const cw = 46.8;
  const ch = 26;
  const searchNext = (n: number) => {
    for (let i = 0; i < n; i++) {
      const next = order.find((k) => !searched.includes(k));
      if (next === undefined) break;
      searched.push(next);
    }
    paint();
  };
  const paint = () => {
    const curve = accumulation(squares, searched);
    const found = curve[curve.length - 1];
    const ax = chart({ x: 34, y: 184, w: 352, h: 110, across: { from: 0, to: COLS * ROWS, marks: [0, 10, 20, 30, 40], name: 'squares searched' }, up: { from: 0, to: 100, marks: [0, 30, 60, 90], name: 'Kinds found' } });
    const cells: SVGElement[] = [];
    for (let k = 0; k < COLS * ROWS; k++) {
      const x = sx + (k % COLS) * cw;
      const y = sy + Math.floor(k / COLS) * ch;
      const done = searched.includes(k);
      const rect = svg('rect', { x, y, width: cw - 2, height: ch - 2, rx: 2, fill: done ? '#fbfcf2' : '#9cb67c', stroke: done ? COL.plant : 'none', 'stroke-width': 1, role: 'button', 'aria-label': `square ${k + 1}`, tabindex: 0 });
      rect.addEventListener('click', () => {
        if (!searched.includes(k)) {
          searched.push(k);
          paint();
        }
      });
      cells.push(rect);
      if (done) {
        const rng = makeRng(k + 1);
        for (const p of squares[k]) cells.push(svg('circle', { cx: x + 3 + rng() * (cw - 8), cy: y + 3 + rng() * (ch - 8), r: 2.2, fill: hue(p) }));
      }
    }
    const pts = curve.map((v, i) => [i, v] as const);
    redraw(g,
      ...cells,
      soft(14, 156, 'Tap a square to search it. A dot is a plant, its color its kind.'),
      ...ax.ground,
      ax.level(KINDS, LOOK.color.ink, '4 3'),
      ...ax.ridge(pts, COL.plant),
      ax.dot(curve.length - 1, found, COL.plant, 5),
      ...(found ? [ink(ax.X(curve.length - 1) + (curve.length > 34 ? -8 : 8), ax.Y(found) + 17, String(found), { anchor: curve.length > 34 ? 'end' : 'start', edge: LOOK.paper[0] })] : []),
      soft(383, ax.Y(KINDS) - 5, `${KINDS} kinds live here`, { anchor: 'end' }),
    );
    const n = searched.length;
    const counts = new Map<number, number>();
    for (const k of searched) for (const p of squares[k]) counts.set(p, (counts.get(p) ?? 0) + 1);
    const once = [...counts.values()].filter((v) => v === 1).length;
    const lastFive = n >= 5 ? found - curve[n - 5] : found;
    if (!n) f.readout.textContent = 'A meadow with 90 kinds of plant in it, most of them rare. Search squares and watch how many kinds you have found.';
    else f.readout.textContent = `${n} square${n === 1 ? '' : 's'} searched, ${found} kinds found. ${n >= 5 ? `The last five squares added ${lastFive}.` : ''} ${once} kinds have been seen only once: a sign that more are still hidden.`;
    if (n >= 20) t.done();
  };
  const one = button('Search one square', () => searchNext(1));
  const five = button('Search five', () => searchNext(5));
  const again = button('Start again', () => { searched = []; paint(); });
  const rare = toggles(['Rare kinds rarer'], [false], (on) => {
    steep = on[0];
    squares = meadow(steep);
    searched = [];
    paint();
  });
  const row = document.createElement('div');
  row.className = 'chips';
  row.append(one, five, again);
  f.controls.append(row, rare.node);
  paint();
  return f.node;
});
