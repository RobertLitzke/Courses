// Lesson 20, The caterpillar's menu: what a defence costs and what it saves,
// and a plant group that escapes its eaters with a new poison and spreads into
// many species until a specialist catches up.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { cell, INK, LOOK } from './look';
import { blade, leaf, plot, shape } from './plate';
import { many } from './tree';

const W = 400;

// ---- What a defence costs ---------------------------------------------------------------------------

/**
 * A plant's growth (share of what it would make undefended and uneaten) when
 * it puts `defence` (0 to 1) into poison. Each step of defence costs `cost` of
 * its growth, unless defence is `free`; caterpillars at `pressure` eat that
 * share of an undefended plant's leaves, less in proportion to the defence,
 * unless they are `tolerant` of the poison.
 */
export function growth(defence: number, pressure: number, o: { free?: boolean; tolerant?: boolean; cost?: number } = {}): number {
  const cost = o.free ? 0 : (o.cost ?? 0.4);
  const works = o.tolerant ? 0 : 1;
  return (1 - cost * defence) * (1 - pressure * (1 - works * defence));
}

/** The defence (0 to 1, to the nearest hundredth) that grows best. */
export function best(pressure: number, o: { free?: boolean; tolerant?: boolean } = {}): number {
  let at = 0;
  for (let d = 0; d <= 100; d++) if (growth(d / 100, pressure, o) > growth(at / 100, pressure, o) + 1e-12) at = d;
  return at / 100;
}

/** What the reader should work out: each bit of poison costs growth and saves some leaf, so the best plant stops where the next bit would cost more than it saves. */
export const costFigure = figure(['free'], (_ctx, t) => {
  const f = LOOK.frame(W, 312, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let defence = 0.3;
  let pressure = 0.5;
  let free = false;
  let tolerant = false;
  const a = axes(LOOK, { x: 46, y: 40, w: 226, h: 142, across: { from: 0, to: 1, marks: [[0, 'none'], [0.5, 'some'], [1, 'all-out']], name: 'poison made' }, up: { from: 0, to: 1, marks: [[0, '0%'], [0.5, '50%'], [1, '100%']] } });
  const paint = () => {
    const shown = open();
    const o = { free, tolerant };
    const pts = Array.from({ length: 51 }, (_, i) => [i / 50, growth(i / 50, pressure, o)] as const);
    const b = best(pressure, o);
    const now = growth(defence, pressure, o);
    // The plant's whole growth, split: spent on poison, eaten, and left.
    const spent = free ? 0 : 0.4 * defence;
    const eaten = 1 - spent - now;
    const share = eaten / Math.max(0.001, 1 - spent);
    const parts = [['grown', now, COL.leaf], ['eaten', eaten, COL.autumn], ['spent on poison', spent, COL.hormone]] as const;
    let x = 12;
    redraw(g,
      ink(12, 21, 'Growth, of the most it could make'),
      ...a.ground,
      ...(shown ? [
        ...plot(a, pts, COL.leaf),
        svg('circle', { cx: a.X(b), cy: a.Y(growth(b, pressure, o)), r: 9, fill: 'none', stroke: deep(COL.sugar), 'stroke-width': 2.4 }),
        ink(a.X(b), a.Y(growth(b, pressure, o)) - 14, 'best', { anchor: b < 0.1 ? 'start' : b > 0.9 ? 'end' : 'middle', color: deep(COL.sugar) }),
      ] : [soft(159, 80, 'guess first', { anchor: 'middle' })]),
      a.dot(defence, now, COL.hormone, 5.6),
      // One of its leaves: as bitten as the model says, and pinker with more poison.
      ...leaf(336, 184, 142, 78, -90, { veins: 6, alpha: 0.55, w: 1.7 }), ...(defence ? shape(blade(336, 184, 142, 78, -90, 0.45), COL.hormone, 0.4 * defence, 0.1) : []),
      ...many(Array.from({ length: Math.round(share * 20) }, (_, i): P[] => { const [r, side] = [0.12 + ((i * 0.618) % 1) * 0.72, i % 2 ? 1 : -1]; const half = 39 * Math.sin(Math.PI * r ** 0.87); return cell(336 + side * half * (0.35 + ((i * 0.37) % 1) * 0.6), 184 - r * 142, 14, 12, i, 0.1, 0.08); }), '#e9efda', 1, 1.2),
      soft(336, 34, tolerant ? 'caterpillars don’t mind it' : `${Math.round(share * 100)}% of leaf eaten`, { anchor: 'middle' }),
      ink(12, 240, 'Where this plant’s growth goes'),
      ...parts.map(([, v, color]) => { const w = v * 376; x += w; return svg('rect', { x: (x - w).toFixed(1), y: 248, width: w.toFixed(1), height: 20, fill: color, 'fill-opacity': 0.78 }); }),
      svg('path', { d: 'M12,244 V272', stroke: INK, 'stroke-width': 1.3 }),
      ...parts.flatMap(([name, v, color], i) => [svg('rect', { x: [12, 128, 238][i], y: 283, width: 11, height: 11, fill: color, 'fill-opacity': 0.78, stroke: INK, 'stroke-width': 0.8 }), ink([28, 144, 254][i], 293, `${Math.round(v * 100)}% ${name}`, { color: deep(color) })]),
    );
    if (!shown) return;
    f.readout.textContent = tolerant
      ? 'Caterpillars that tolerate the poison eat as much of a defended plant as an undefended one, so every bit of poison is cost with no saving. The best a plant can do is drop it, or find a new one.'
      : free
        ? 'If poison cost nothing, more would always be better and every plant would be as poisonous as it could be. That real plants aren’t is the sign that defence costs growth.'
        : b === 0
          ? 'With few caterpillars, poison costs more growth than it saves in leaves: the best plant makes none.'
          : b >= 1
            ? 'With caterpillars everywhere, the leaf saved is worth more than the cost, all the way up.'
            : `The best plant makes some poison but not all it could: past that point, each extra bit costs more growth than the leaf it saves.`;
    if (free) t.done();
  };
  const ds = slider('Poison made', 0, 1, 0.05, defence, (v) => `${Math.round(v * 100)}%`, (v) => { defence = v; paint(); }, 'hormone');
  const ps = slider('Caterpillars', 0, 0.8, 0.05, pressure, (v) => `eat ${Math.round(v * 100)}% of an undefended plant`, (v) => { pressure = v; paint(); }, 'leaf');
  const sw = toggles(['Defence is free', 'Caterpillars tolerate it'], [false, false], (on) => { free = on[0]; tolerant = on[1]; paint(); });
  f.controls.append(ds.node, ps.node, sw.node);
  const open = guessFirst(t, f, {
    ask: 'A plant can put more and more of its sugar into a poison that caterpillars avoid. Does the most poisonous plant always grow best?',
    options: ['Yes: the more poison the better', 'No: too much costs more than it saves', 'No: poison never pays'],
    answer: 1,
    reveal: 'done',
    sliders: [ds, ps],
    buttons: sw.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

// ---- Escape and radiate ------------------------------------------------------------------------------

const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

type Branch = { t0: number; t1: number; y: number; kids: Branch[] };

/**
 * A family tree grown over `T` million years: each lineage splits at `fast`
 * per million years until `until`, then at `slow`. Each lineage draws its own
 * random numbers, so what happens before `until` doesn't change with it.
 * Returns the root and the number of species alive at the end.
 */
export function radiate(seed: string, fast: number, slow: number, until: number, T = 60, cap = 60): { root: Branch; tips: number } {
  let tips = 1;
  const grow = (path: string, t0: number): Branch => {
    const rng = makeRng(hash(seed + path));
    let t = t0;
    for (;;) {
      t += -Math.log(1 - rng()) / fast;
      if (t >= T) return { t0, t1: T, y: 0, kids: [] };
      const rate = t < until ? fast : slow;
      if (rng() < rate / fast && tips < cap) {
        tips++;
        return { t0, t1: t, y: 0, kids: [grow(path + '0', t), grow(path + '1', t)] };
      }
    }
  };
  const root = grow('', 0);
  return { root, tips };
}

/** Lay a tree's tips out evenly from `top`, `gap` apart; returns the next free y. */
function place(b: Branch, top: number, gap: number): number {
  if (!b.kids.length) {
    b.y = top;
    return top + gap;
  }
  let y = top;
  for (const k of b.kids) y = place(k, y, gap);
  b.y = (b.kids[0].y + b.kids[1].y) / 2;
  return y;
}

function drawTree(b: Branch, X: (t: number) => number, color: string, out: SVGElement[]): void {
  out.push(line(X(b.t0), b.y, X(b.t1), b.y, color, 2));
  if (b.kids.length) {
    out.push(line(X(b.t1), b.kids[0].y, X(b.t1), b.kids[1].y, color, 2));
    for (const k of b.kids) drawTree(k, X, color, out);
  }
}

export const SLOW = 0.02;
export const FAST = 0.06;

/** What the reader should work out: a new poison buys time without eaters, and how many species it leaves depends on how long that time lasts. */
export const escapeFigure = figure(['radiate'], (_ctx, t) => {
  const f = LOOK.frame(W, 338, 3);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  let when = 30;
  let sawEarly = false;
  let sawLate = false;
  const T = 60;
  const [x0, x1, top, low] = [34, 306, 46, 282];
  const X = (m: number) => x0 + (m / T) * (x1 - x0);
  const paint = () => {
    const plain = radiate('plain', SLOW, SLOW, 0, T);
    const poison = radiate('mustard', FAST, SLOW, when, T);
    const n = plain.tips + poison.tips;
    const gap = Math.min(18, (low - top - 34) / n);
    const first = top + 10 + Math.max(0, (low - top - 34 - n * gap) / 2);
    const mid = place(plain.root, first, gap);
    place(poison.root, mid + 20, gap);
    const [yP, yQ] = [plain.root.y, poison.root.y];
    const parts: SVGElement[] = [];
    drawTree(plain.root, X, COL.co2, parts);
    drawTree(poison.root, X, COL.leaf, parts);
    const orange = deep(COL.autumn);
    // The specialist: a white butterfly over the time it arrives.
    const butterfly = (x: number, y: number) => [...many([blade(x, y, 14, 12, -52, 0.65, true), blade(x, y, 14, 12, -128, 0.65, true), blade(x, y, 10, 9, 35, 0.6, true), blade(x, y, 10, 9, 145, 0.6, true)], '#fbf6e2', 1, 1.1), svg('path', { d: `M${x},${y - 5} v11`, stroke: INK, 'stroke-width': 2.2, 'stroke-linecap': 'round' })];
    redraw(g,
      ...(when < T ? [svg('rect', { x: X(when), y: top, width: X(T) - X(when), height: low - top, fill: COL.autumn, opacity: 0.16 }), svg('path', { d: `M${X(when)},${top} V${low}`, stroke: orange, 'stroke-width': 2, 'stroke-dasharray': '5 4' }), ...butterfly(X(when), top - 6), ink(when > 30 ? X(when) - 17 : X(when) + 17, 21, 'a caterpillar beats the poison', { color: orange, anchor: when > 30 ? 'end' : 'start' })] : [ink(X(T), 21, 'no caterpillar ever beats the poison', { color: orange, anchor: 'end' })]),
      svg('path', { d: `M${x0},${yP} H20 V${yQ} H${x0}`, fill: 'none', stroke: INK, 'stroke-width': 2 }),
      ...parts,
      words(314, yP, `${plain.tips}`, { as: 'title', color: deep(COL.co2), edge: 'none' }), soft(314, yP + 15, 'species, no'), soft(314, yP + 29, 'new poison'),
      words(314, yQ, `${poison.tips}`, { as: 'title', color: deep(COL.leaf), edge: 'none' }), ink(314, yQ + 15, 'species with', { color: deep(COL.leaf) }), ink(314, yQ + 29, 'a new poison', { color: deep(COL.leaf) }),
      svg('path', { d: `M${x0},${low} H${x1}`, stroke: INK, 'stroke-width': 1.3 }), ...[0, 20, 40, 60].flatMap((m) => [svg('path', { d: `M${X(m)},${low} v5`, stroke: INK, 'stroke-width': 1.2 }), soft(X(m), low + 19, `${m}`, { anchor: 'middle' })]),
      soft(X(T), low + 36, 'million years', { anchor: 'end' }), soft(12, low + 36, 'each fork is one species'), soft(12, low + 50, 'becoming two'),
    );
    if (when <= 15) sawEarly = true;
    if (when >= 45) sawLate = true;
    f.readout.textContent = `Two sister groups of plants, one of which happens to make a new poison. Until a caterpillar evolves to eat it, that group loses fewer leaves, spreads into more places and splits into new species faster: ${poison.tips} species after 60 million years against ${plain.tips}. After the specialist arrives it splits no faster than its sister. A model.`;
    if (sawEarly && sawLate) t.done();
  };
  const ws = slider('A specialist evolves after', 5, 60, 5, when, (v) => (v >= 60 ? 'never' : `${v} million years`), (v) => { when = v; paint(); }, 'autumn');
  f.controls.append(ws.node);
  paint();
  return f.node;
});
