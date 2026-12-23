// Lesson O3, The heaviest living thing: an aspen clone spreading by root
// suckers, with deer and elk eating the young shoots or fenced out.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { H, paintGrove } from './grove-art';
import { figure, frame, player, slider, toggles } from './kit';
import { LOOK } from './look';

const W = 400;
export const COLS = 36;
export const ROWS = 18;

/** Age of the stem on each square of ground (0 for none), year by year. */
export type Grove = Int16Array;

/**
 * An aspen clone over `years`, from a mature grove in the middle of the
 * ground. Each year a square with no stem next to a living one may send up a
 * sucker from the shared roots; old stems die, more often past 100 years. If
 * `browsed`, deer and elk eat nearly every sucker before it grows out of reach.
 */
export function grove(years: number, browsed: boolean, seed = 5): Grove[] {
  const rng = makeRng(seed);
  let g: Grove = new Int16Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (Math.hypot(c - COLS / 2, (r - ROWS / 2) * 1.6) < 11) g[r * COLS + c] = 20 + Math.floor(rng() * 100);
  }
  const out = [g];
  for (let y = 1; y <= years; y++) {
    const n = new Int16Array(g.length);
    for (let i = 0; i < g.length; i++) {
      const age = g[i];
      if (age > 0) {
        const die = age > 100 ? 0.03 : 0.006;
        n[i] = rng() < die ? 0 : age + 1;
      } else {
        const r = Math.floor(i / COLS);
        const c = i % COLS;
        let near = 0;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && g[rr * COLS + cc] > 0) near++;
        }
        // Inside the clone the roots are already there; at its edge they spread a little each year.
        if (near && rng() < 0.12 * near && !(browsed && rng() < 0.99)) n[i] = 1;
      }
    }
    g = n;
    out.push(g);
  }
  return out;
}

export const stems = (g: Grove) => g.reduce((s, a) => s + (a > 0 ? 1 : 0), 0);
export const young = (g: Grove) => g.reduce((s, a) => s + (a > 0 && a < 30 ? 1 : 0), 0);

/** What the reader should work out: trunks die in about a century while the roots live on, so a clone lasts only if some of its suckers grow up, and browsing stops that. */
export const cloneFigure = figure(['fence'], (ctx, t) => {
  let year = 0;
  let browsed = true;
  let sawBrowsed = false;
  // The two histories never change, so they are worked out once.
  const runs = { browsed: grove(150, true), fenced: grove(150, false) };
  const counts = { browsed: runs.browsed.map(stems), fenced: runs.fenced.map(stems) };
  const seen = { browsed: 0, fenced: 0 };
  const which = () => (browsed ? 'browsed' : 'fenced');
  const art: Stage = stage(W, H, (c) => paintGrove(c, art, runs[which()][year], !browsed), 0.4);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const note = { as: 'note', edge: 'none' } as const;
  const tint = { browsed: '#f0bd3a', fenced: '#b7ec6a' };
  const a = axes(LOOK, { x: 44, y: 262, w: 276, h: 50, dusk: true, across: { from: 0, to: 150, marks: [0, 50, 100, [150, '150 years']] }, up: { from: 0, to: 600, marks: [0, 300, 600] } });
  const paint = () => {
    const now = runs[which()][year];
    seen[which()] = Math.max(seen[which()], year);
    redraw(g,
      words(12, 22, `Year ${year}`, { as: 'title', edge: 'none' }), words(388, 22, `${stems(now)} trunks, ${young(now)} under 30 years old`, { edge: 'none', anchor: 'end' }),
      words(200, 211, 'one root system joins them all', { anchor: 'middle', color: '#ffe3a0', edge: '#2a2018' }),
      ...([['#b7ec6a', 'young', 14], ['#7db357', 'grown', 76], ['#f0bd3a', 'over 110 years', 142]] as const).flatMap(([color, name, x]) => [svg('circle', { cx: x + 4, cy: 243, r: 4.6, fill: color }), words(x + 13, 247, name, note)]), words(388, 247, 'trunks alive', { ...note, anchor: 'end' }),
      ...a.ground,
      ...(['browsed', 'fenced'] as const).flatMap((k) => {
        const mine = k === which();
        const to = mine ? year : seen[k];
        if (!mine && !to) return [];
        const pts = counts[k].slice(0, to + 1).map((v, i) => [i, v] as const);
        return [...(to ? [a.curve(pts, tint[k], mine ? 3 : 1.8, mine ? '' : '4 4')] : []), ...(mine ? [a.dot(year, counts[k][year], tint[k], 5)] : []), ...(to > 20 ? [words(328, a.Y(counts[k][150]) + 4, k === 'browsed' ? 'eaten' : 'fenced', { color: tint[k], edge: 'none' })] : [])];
      }),
    );
    art.paint();
    if (browsed && year >= 100) sawBrowsed = true;
    f.readout.textContent = year === 0
      ? 'A grove of aspen trunks, all one plant joined underground. Play the years.'
      : browsed
        ? `Deer and elk eat almost every sucker the roots send up. Old trunks die and nothing replaces them: ${stems(now)} stems left. The roots live on for a while, but the grove is aging out.`
        : `Fenced, the roots' suckers grow up in every gap where a trunk falls, and the clone slowly spreads at its edges: ${stems(now)} stems.`;
    if (!browsed && sawBrowsed && year >= 100) t.done();
  };
  const ys = slider('Years', 0, 150, 1, 0, (v) => `${v}`, (v) => { year = v; paint(); }, 'leaf');
  const play = player(ys, ctx, { seconds: 10 });
  const sw = toggles(['Fence out deer and elk'], [false], (on) => { browsed = !on[0]; ys.set(0); });
  f.controls.append(play.node, ys.node, sw.node);
  paint();
  return f.node;
});
