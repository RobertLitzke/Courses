// Lesson 8, Why is the world green?: a food chain of one to four levels at
// its balance, and Estes's two Aleutian islands.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { block, rule } from './chart';
import { COL, figure, frame, pick, slider } from './kit';
import { LOOK } from './look';
import { paintSea, SEA } from './sea-art';

const W = 400;

export const LEVELS = [
  { name: 'Kelp', color: COL.plant, max: 400 },
  { name: 'Sea urchins', color: COL.prey, max: 50 },
  { name: 'Sea otters', color: COL.predator, max: 80 },
  { name: 'Orcas', color: COL.heat, max: 10 },
] as const;

/** Each level's death rate with nothing hunting it; the orca, a big, long-lived animal, dies slowest. */
const DEATH = [0, 0.3, 0.3, 0.1];
const EAT = 0.05;
const KEEP = 0.5;
const KELP_ROOM = 400;

/**
 * The balance of a chain of `n` levels (kelp growing up to a ceiling, each level
 * eating the one below in proportion to how often they meet), with `top` the
 * hunting rate of the highest level. Solved exactly, level by level.
 * A top level that can't make a living drops out; the result is then shorter.
 */
export function chain(n: number, top = EAT): number[] {
  if (n <= 1) return [KELP_ROOM];
  const a = Array.from({ length: n - 1 }, (_, i) => (i === n - 2 ? top : EAT));
  // Unknowns x0..x(n-1). Rows: kelp: x0/K + a0 x1 = 1; middle i: e a(i-1) x(i-1) - a(i) x(i+1) = m(i); top: e a(n-2) x(n-2) = m(n-1).
  const m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  m[0][0] = 1 / KELP_ROOM;
  m[0][1] = a[0];
  m[0][n] = 1;
  for (let i = 1; i < n; i++) {
    m[i][i - 1] = KEEP * a[i - 1];
    if (i < n - 1) m[i][i + 1] = -a[i];
    m[i][n] = DEATH[i];
  }
  // Gaussian elimination with partial pivoting.
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = m[r][c] / m[c][c];
      for (let j = c; j <= n; j++) m[r][j] -= k * m[c][j];
    }
  }
  const x = m.map((row, i) => row[n] / row[i]);
  return x.every((v) => v > 0) ? x : chain(n - 1);
}

/** The four levels' colors on the dark ground, low to high. */
const GLOW = ['#a9cf8a', '#f0b352', '#cf93c4', '#f08c72'];
const share = (kelp: number) => Math.round((kelp / KELP_ROOM) * 100);

/**
 * A marquee and a playground. What the reader should be able to work out: a
 * new level at the top flips every level below it, so the kelp thrives under
 * an odd number of levels and vanishes under an even one. The bars weigh each
 * level against what it was before the last change, and the columns keep the
 * kelp at each length of chain the reader has tried.
 */
export const chainFigure = figure(['flip'], (_ctx, t) => {
  let n = 1;
  let top = EAT;
  let before: number[] | null = null;
  let seen3 = false;
  const tried = new Map<number, number>();
  const art = stage(W, 386, (c) => {
    const now = chain(n, top);
    paintSea(c, art, [{ x: 0, w: W, kelp: now[0] / KELP_ROOM, urchins: Math.round(now[1] ?? 0), otters: Math.ceil((now[2] ?? 0) / 10), orcas: Math.ceil((now[3] ?? 0) / 2) }], now.map((v) => v.toFixed(1)).join(' '), 386);
  }, 0.45);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const paint = () => {
    art.paint();
    const now = chain(n, top);
    tried.set(now.length, share(now[0]));
    const rows = LEVELS.flatMap((lv, i) => {
      const y = 340 - i * 30;
      const v = now[i];
      const was = before?.[i];
      const w = (x: number) => Math.min(1, x / lv.max) * 126;
      const moved = v !== undefined && was !== undefined && Math.abs(w(was) - w(v)) > 2;
      return [
        cream(8, y + 14, lv.name, { color: v !== undefined ? GLOW[i] : LOOK.color.pale }),
        block(92, y + 1, 126, 17, '#ffffff', { opacity: 0.08, rx: 2 }),
        ...(v !== undefined ? [block(92, y + 1, Math.max(2, w(v)), 17, GLOW[i], { rx: 2 })] : [pale(98, y + 14, i < n ? 'can’t make a living' : 'absent')]),
        ...(was !== undefined && moved ? [rule(92 + w(was), y - 3, 92 + w(was), y + 22, LOOK.color.cream, 1.4, '4 3')] : []),
        ...(moved ? [cream(224, y + 14, v > was ? '▲' : '▼')] : []),
      ];
    });
    redraw(g,
      words(12, 24, `${share(now[0])}% of the kelp’s room filled`, { edge: 'none', color: COL.ink }),
      ...rows,
      cream(254, 252, 'Kelp by the number'), pale(254, 267, 'of levels in the chain'),
      ...[1, 2, 3, 4].flatMap((k) => {
        const x = 256 + (k - 1) * 34;
        const v = tried.get(k);
        return [
          rule(x, 352, x + 26, 352, LOOK.color.pale, 1.2),
          ...(v === undefined ? [pale(x + 13, 344, '?', { anchor: 'middle' })] : [block(x, 352 - v * 0.56, 26, v * 0.56, GLOW[0], { opacity: k === now.length ? 1 : 0.5 }), pale(x + 13, 346 - v * 0.56, `${v}%`, { anchor: 'middle' })]),
          (k === now.length ? cream : pale)(x + 13, 368, String(k), { anchor: 'middle' }),
        ];
      }),
      pale(8, 378, before ? 'dashes: before the last change' : 'each level eats the one under it'),
    );
    const kelp = share(now[0]);
    f.readout.textContent = now.length === 1
      ? 'Kelp alone grows until it fills all the room it has. Add a level.'
      : now.length === 2
        ? `Urchins graze the kelp down to ${kelp}% of the room it has: a barren.${n > 2 ? ' Otters that hunt this poorly can’t make a living.' : ''}`
        : now.length === 3
          ? `Otters hold the urchins down, so the kelp grows back to ${kelp}% of its room: a forest.`
          : `Orcas eat otters; with fewer otters the urchins come back, and the kelp falls to ${kelp}% of its room. Adding a level flips every level below it.`;
    if (now.length === 3) seen3 = true;
    if (seen3 && now.length === 4) t.done();
  };
  const levels = pick(['Kelp alone', '+ urchins', '+ otters', '+ orcas'], n - 1, (i) => { before = chain(n, top); n = i + 1; paint(); });
  const hunt = slider('Top level’s hunting', 0.02, 0.1, 0.005, top, (v) => `${Math.round((v / EAT) * 100)}%`, (v) => { before = chain(n, top); top = v; tried.clear(); paint(); }, 'predator');
  f.controls.append(levels.node, hunt.node);
  paint();
  return f.node;
});

// ---- Amchitka and Shemya --------------------------------------------------------------------

/**
 * What the reader should be able to work out: the same sea floor holds a
 * forest or an urchin barren depending on an animal that eats neither rock nor
 * kelp. Two islands, one drawing, one difference.
 */
export const islandsStill = () => {
  const half = W / 2 - 2;
  const art = stage(W, SEA.foot + 62, (c) => paintSea(c, art, [
    { x: 0, w: half, kelp: 0.9, urchins: 3, otters: 3, orcas: 0, small: true },
    { x: W - half, w: half, kelp: 0.07, urchins: 34, otters: 0, orcas: 0 },
  ], 'two', SEA.foot + 62), 0.45);
  const dark = { edge: 'none', color: COL.ink };
  const { cream, pale } = LOOK;
  ([[0, 'Amchitka Island', 'sea otters plentiful', 'Kelp forest', 'Urchins few and small,', 'hiding in cracks'], [W - half, 'Shemya Island', 'no sea otters', 'Urchin barren', 'Big urchins crowd', 'bare rock']] as const).forEach(([x, name, who, what, a, b]) => {
    art.svg.append(
      words(x + 12, 20, name, { as: 'title', ...dark }), words(x + 12, 36, who, dark),
      cream(x + 12, SEA.foot + 20, what), pale(x + 12, SEA.foot + 36, a), pale(x + 12, SEA.foot + 51, b),
    );
  });
  return { node: art.node };
};
