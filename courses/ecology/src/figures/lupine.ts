// Branch M2, Lupine on the pumice: patches of prairie lupine spreading across
// bare pumice from a few founders, with caterpillars hitting the edges, and
// other plants following on the soil the lupine enriches.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { apart, block, chart } from './chart';
import { COL, figure, frame, player, slider } from './kit';
import { LIT, LOOK } from './look';
import { H, paintPlain, TINT, W } from './plain-art';

export const COLS = 40;
export const ROWS = 18;
export const YEARS = 30;

/** 0 bare pumice, 1 lupine, 2 lupine eaten back (enriched ground), 3 other plants on enriched ground. */
export type Ground = 0 | 1 | 2 | 3;

/**
 * The plain year by year, from three lupine plants in 1981. Lupine spreads
 * to bare neighbours; caterpillars kill lupine at a patch's edge, where it
 * meets bare ground, with chance `eaten`; dead lupine leaves nitrogen behind,
 * where other plants can settle. Seeded. A model.
 */
export function plain(eaten: number): Ground[][] {
  const rng = makeRng(1981);
  let g: Ground[] = Array.from({ length: COLS * ROWS }, () => 0 as Ground);
  for (const [r, c] of [[9, 8], [4, 22], [13, 31]]) g[r * COLS + c] = 1;
  const out = [g.slice()];
  const near = (k: number) => {
    const r = Math.floor(k / COLS);
    const c = k % COLS;
    return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && a < ROWS && b >= 0 && b < COLS).map(([a, b]) => a * COLS + b);
  };
  for (let y = 1; y <= YEARS; y++) {
    const next = g.slice();
    for (let k = 0; k < g.length; k++) {
      const ns = near(k).map((j) => g[j]);
      if (g[k] === 0) {
        const lupines = ns.filter((v) => v === 1).length;
        if (rng() < 0.3 * lupines || rng() < 0.0015) next[k] = 1;
      } else if (g[k] === 1) {
        const edge = ns.some((v) => v === 0);
        if (rng() < (edge ? eaten : eaten * 0.15) || rng() < 0.03) next[k] = 2;
      } else if (g[k] === 2) {
        if (rng() < 0.12) next[k] = 3;
        else if (rng() < 0.2 * ns.filter((v) => v === 1).length) next[k] = 1;
      }
    }
    g = next;
    out.push(g.slice());
  }
  return out;
}

/** Lupine's violet, raised for the dark ground. */
const LUPINE = '#b3a6f2';

/**
 * A marquee and a playground. What the reader should be able to work out:
 * caterpillars at the edges hold the lupine's advance back, and the lupine
 * they kill opens the ground to other plants. Every square of the plain is
 * painted as what grows there; the chart keeps the shares, with a dashed run
 * for lupine that nothing eats.
 */
export const lupineFigure = figure(['edge'], (ctx, t) => {
  let eaten = 0.4;
  let year = 0;
  let run = plain(eaten);
  const free = plain(0);
  const tried = new Set<string>();
  const art = stage(W, H, (c) => paintPlain(c, art, run[Math.round(year)], COLS, `${eaten} ${Math.round(year)}`), 0.45);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const a = chart({ x: 40, y: 272, w: 262, h: 68, dusk: true, across: { from: 0, to: YEARS, marks: [0, 10, 20, 30].map((y) => [y, String(1981 + y)] as const) }, up: { from: 0, to: 100, marks: [0, 50, 100] } });
  const share = (now: Ground[], v: Ground) => (100 * now.filter((x) => x === v).length) / now.length;
  const paint = () => {
    const y = Math.round(year);
    const now = run[y];
    const count = (v: Ground) => share(now, v) / 100;
    art.paint();
    const line = (r: Ground[][], v: Ground, to = y) => r.slice(0, to + 1).map((q, i) => [i, share(q, v)] as const);
    const dark = { edge: 'none', color: COL.ink };
    const ends = apart([share(now, 1), share(now, 3), share(now, 0)].map((v) => a.Y(v) + 4), 15);
    // Never down among the years.
    const sunk = Math.max(0, Math.max(...ends) - a.Y(0));
    redraw(g,
      words(12, 32, String(1981 + y), { as: 'figure', ...dark }),
      words(12, 50, 'the Pumice Plain', dark),
      words(388, 20, 'Mount St. Helens', { anchor: 'end', ...dark }),
      cream(12, 262, 'Share of the plain, %'),
      ...(eaten ? [pale(302, 262, 'dashes: lupine, uneaten', { anchor: 'end' })] : []),
      ...a.ground,
      ...(eaten ? [a.curve(line(free, 1, YEARS), LUPINE, 1.2, '3 3')] : []),
      a.curve(line(run, 0), LOOK.color.pale, 1.3, '6 3'),
      ...a.ridge(line(run, 1), LUPINE, { fill: 0.4 }),
      a.curve(line(run, 3), LIT.plant),
      ...(['lupine', 'other plants', 'bare pumice'] as const).map((w, i) => cream(310, ends[i] - sunk * Math.min(1, Math.max(0, (ends[i] - 290) / 30)), w, { color: [LUPINE, LIT.plant, LOOK.color.pale][i] })),
      ...(['bare', 'lupine', 'eaten back', 'other plants'] as const).flatMap((w, i) => { const x = [12, 76, 152, 254][i]; return [block(x, 368, 13, 11, TINT[i], { rx: 2 }), pale(x + 19, 378, w)]; }),
    );
    f.readout.textContent = `${1981 + y}: lupine on ${Math.round(count(1) * 100)}% of the plain, other plants on ${Math.round(count(3) * 100)}%, bare pumice ${Math.round(count(0) * 100)}%. ${eaten > 0.3 ? 'Caterpillars at the edges hold the patches back.' : eaten < 0.05 ? 'With nothing eating them, the patches race outward.' : ''}`;
    if (y >= 15) tried.add(eaten < 0.05 ? 'none' : eaten > 0.3 ? 'many' : 'some');
    if (tried.has('none') && tried.has('many')) t.done();
  };
  const ys = slider('Year', 0, YEARS, 1, 0, (v) => String(1981 + v), (v) => { year = v; paint(); }, 'model');
  const play = player(ys, ctx, { seconds: 9 });
  const es = slider('Caterpillars at the patch edges', 0, 0.8, 0.05, eaten, (v) => `${Math.round(v * 100)}%`, (v) => { eaten = v; run = plain(v); paint(); }, 'heat');
  f.controls.append(play.node, ys.node, es.node);
  paint();
  return f.node;
});
