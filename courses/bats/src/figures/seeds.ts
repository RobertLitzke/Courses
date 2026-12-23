// Lesson 9, Blood, nectar and fruit: fruit bats' seeds regrowing a cleared
// patch (the vampires of the lesson are in diets.ts).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { COL, figure, frame, player, slider, toggles } from './kit';
import { LOOK, NIGHT } from './look';
import { CHART, COLS, H as SEED_H, PATCH_FOOT, paintPatch, ROWS, X as PX } from './seed-rain-art';

const W = 400;

// ---- Seeds dropped in flight ----------------------------------------------------------------------

/** The patch: 300 m of cleared pasture beyond the forest edge. */
export const PATCH = 300;

/**
 * Pioneer plants a year taking root at `d` metres from the forest edge, in
 * a cell of the patch (an illustrative model). Birds drop seeds mostly near
 * the edge or under a perch, because they fly from tree to tree and rarely
 * cross open ground; fruit bats drop seeds in flight, thinly but far out.
 */
export function seedRate(d: number, o: { bats: boolean; birds: boolean; tree: boolean }): { bats: number; birds: number } {
  const bats = o.bats ? 0.12 * Math.exp(-d / 250) : 0;
  let birds = o.birds ? 0.5 * Math.exp(-d / 30) : 0;
  if (o.birds && o.tree) birds += 0.4 * Math.exp(-Math.abs(d - 210) / 18);
  return { bats, birds };
}

/** The share of ground covered by pioneers at `d` metres after `years`. */
export const cover = (d: number, years: number, o: Parameters<typeof seedRate>[1]): number => {
  const r = seedRate(d, o);
  return 1 - Math.exp(-(r.bats + r.birds) * years);
};

// What the reader should be able to work out: birds seed only the ground near
// trees, so a clearing's far side fills only if something flies out over it
// dropping seeds, and that is the fruit bats. A marquee: no guess.
export const seedFigure = figure(['far'], (ctx, t) => {
  let years = 0;
  let on = { bats: true, birds: true, tree: false };
  let sawWith = false;
  let sawWithout = false;
  let flown = 0.35;
  // Each cell's own threshold, so a cell, once green, stays green as years pass.
  const rng = makeRng(42);
  const u = Array.from({ length: COLS * ROWS }, () => rng());
  const art: Stage = stage(W, SEED_H, (c) => paintPatch(c, art, {
    years, on, flown, u,
    rate: (d) => { const r = seedRate(d, on); return r.bats + r.birds; },
    bands: (d) => { const r = seedRate(d, on); const all = cover(d, years, on); const sum = r.bats + r.birds; return { all, birds: sum ? (all * r.birds) / sum : 0 }; },
  }));
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    const near = cover(30, years, on);
    const mid = cover(150, years, on);
    const far = cover(285, years, on);
    const r = seedRate(250, on);
    const cream = LOOK.color.cream;
    const pale = LOOK.color.pale;
    redraw(g,
      words(12, 22, `Year ${years}`, { as: 'title' }),
      words(388, 22, 'cleared pasture, from above', { as: 'note', anchor: 'end' }),
      words(29, PATCH_FOOT + 17, 'forest', { anchor: 'middle', color: cream }),
      ...[0, 100, 200, 300].map((m) => words(PX(m), PATCH_FOOT + 17, m ? `${m} m` : 'edge', { as: 'note', anchor: m === 300 ? 'end' : 'middle', color: pale, edge: 'none' })),
      ...[0, 0.5, 1].map((v) => words(CHART.x - 6, CHART.y + CHART.h * (1 - v) + 4, `${v * 100}%`, { as: 'note', anchor: 'end', color: pale, edge: 'none' })),
      words(CHART.x, CHART.y - 8, 'ground covered', { edge: 'none', color: cream }),
      words(228, CHART.y - 8, 'from bats', { edge: 'none', color: NIGHT.call }),
      words(318, CHART.y - 8, 'from birds', { edge: 'none', color: LOOK.lit(COL.bird) }),
      words(388, SEED_H - 9, `Seeds landing 250 m out: ${r.bats + r.birds > 0 ? Math.round((r.bats / (r.bats + r.birds)) * 100) : 0}% from bats`, { as: 'note', anchor: 'end', color: cream, edge: 'none' }),
    );
    art.paint();
    f.readout.textContent = years === 0
      ? `A strip of forest cleared for pasture and then left alone. Press Play to watch twenty years${on.bats ? ' with the bats' : ' without the bats'}.`
      : `Year ${years}: ${Math.round(near * 100)}% of the ground covered 30 m from the edge, ${Math.round(mid * 100)}% at 150 m, ${Math.round(far * 100)}% at the far side.${!on.bats && years >= 15 ? ' Without bats the far side stays almost bare: birds seldom cross open ground.' : on.bats && years >= 15 ? ` The far side fills from seeds bats dropped in flight.${sawWithout ? '' : ' Now tap Fruit bats off and play again.'}` : ''}`;
    if (years >= 15 && on.bats) sawWith = true;
    if (years >= 15 && !on.bats) sawWithout = true;
    if (sawWith && sawWithout) t.done();
  };
  const wing = stir(art.node, ctx, (dt) => { flown += dt * 0.17; art.flow(); });
  const ys = slider('Years since clearing', 0, 20, 1, years, (v) => `${v}`, (v) => { years = v; paint(); wing.wake(); }, 'plant');
  const play = player(ys, ctx, { seconds: 8 });
  const who = toggles(['Fruit bats', 'Birds', 'A lone tree left'], [true, true, false], (s) => { on = { bats: s[0], birds: s[1], tree: s[2] }; paint(); wing.wake(); });
  f.controls.append(who.node, play.node, ys.node);
  paint();
  return f.node;
});
