// Lesson 11, soil in pots: a pot after watering and draining, with the
// saturated layer that perches at the bottom of its mix, for three mixes, any
// height of pot, and with or without a layer of gravel underneath.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { guessFirst, startRng } from 'didactics/figure';
import { between } from 'didactics/rng';
import { glide } from '../../../../../models/diagram-art/src/sheet';
import { stage, type Stage } from '../../../../../models/diagram-art/src/stage';
import { drained, MIX_IDS, MIXES } from '../../core/pots';
import { choices, figure, frame, slider } from './kit';
import { LOOK } from './look';
import { f1 } from './pieces';
import { BASE, CM, MID, paintPot, POT_H, POT_W, topWidth, type PotState } from './pot-art';

/** The blue of water's words on the dark ground. */
const BLUE = '#8cc4ea';

/**
 * For: working out why a short pot of fine mix drowns roots, and why gravel at
 * the bottom does not help. A marquee: a pot cut open (painted in pot-art.ts),
 * watered at every change and left to drain down to the layer that stays.
 */
export const potFigure = figure(['air'], (_ctx, t) => {
  // A flash card starts on a mix and a pot of its own.
  const rnd = t.card ? startRng(t) : null;
  let mixAt = rnd ? between(rnd, 0, MIX_IDS.length - 1, 1) : 0;
  let height = rnd ? between(rnd, 25, 40, 5) : 15;
  let gravel = 0;
  let run = 1;
  const state = (): PotState => ({ mix: MIX_IDS[mixAt], height, gravel, drained: run });
  const art: Stage = stage(POT_W, POT_H, (c) => paintPot(c, art, state()), 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const over = svg('g');
  art.svg.append(over);
  const drain = glide((k) => { run = k; art.paint(); }, 1.5);

  const paint = (water = true) => {
    const id = MIX_IDS[mixAt];
    const mix = MIXES[id];
    const d = drained(id, height, gravel);
    const deep = Math.min(mix.perched, d.depth);
    const wetTop = BASE - (gravel + deep) * CM;
    const edge = MID + (topWidth(height) / 2) * ((gravel + deep) / height) + 46 * (1 - (gravel + deep) / height);
    const lx = 262;
    const at = Math.min(wetTop + 4, BASE - 30);
    const shapes: SVGElement[] = [];
    for (let v = 0; v <= 40; v += 10) shapes.push(svg('path', { d: `M0,${BASE - v * CM}h8`, stroke: LOOK.color.pale, 'stroke-width': 1.3 }), LOOK.pale(12, BASE - v * CM + 4, v ? `${v} cm` : '0'));
    shapes.push(
      LOOK.cream(lx, 28, `${height} cm pot`, { as: 'title' }),
      LOOK.cream(lx, 64, `${Math.round(d.air * 100)}%`, { as: 'figure' }), LOOK.cream(lx, 82, 'of the mix is air'),
      svg('path', { d: `M${f1(edge + 4)},${f1(wetTop)}L${f1(edge + 14)},${f1(wetTop)}L${lx - 6},${f1(at - 4)}`, stroke: BLUE, 'stroke-width': 1.3, fill: 'none' }),
      LOOK.cream(lx, at, 'soaked to here', { color: BLUE }), LOOK.pale(lx, at + 15, `${f1(deep)} cm of mix`, { color: BLUE }),
    );
    if (gravel) shapes.push(LOOK.pale(lx, BASE + 2, `${gravel} cm of gravel`));
    redraw(over, ...shapes);
    f.readout.textContent = d.soaked >= 1
      ? `${mix.name} holds water ${mix.perched} cm up from the bottom, so after watering all ${d.depth} cm of mix in this pot stays saturated and the roots have no air at all.`
      : `${mix.name} stays saturated ${mix.perched} cm deep, ${Math.round(d.soaked * 100)}% of this pot’s ${d.depth} cm of mix. ${gravel ? 'Gravel does not drain it any better: the wet layer simply forms on top of the gravel.' : `Averaged over the pot, air fills ${Math.round(d.air * 100)}% of the mix.`}`;
    if (t.goal === 'air' && d.air >= 0.15) t.done();
    if (water) drain();
    else art.paint();
  };

  const mixes = choices(MIX_IDS.map((m) => MIXES[m].name), (i) => { mixAt = i; paint(); });
  const layer = choices(['No gravel', '5 cm of gravel under it'], (i) => { gravel = i ? 5 : 0; paint(); });
  mixes.node.prepend(el('span.chip-label', {}, 'Mix:'));
  const tall = slider('Pot height', 10, 40, 5, height, (v) => `${v} cm`, (v) => { height = v; run = 1; paint(false); }, 'clay');
  f.controls.append(mixes.node, tall.node, layer.node);
  mixes.pick(mixAt);
  layer.pick(0);
  if (t.card) {
    // Gravel: less air for the roots, as the wet layer perches on top of it.
    const id = MIX_IDS[mixAt];
    const less = drained(id, height, 5).air < drained(id, height, 0).air - 0.01;
    guessFirst(t, f, {
      ask: `${MIXES[id].name} in a ${height} cm pot, drained after watering. Put 5 cm of gravel under the mix, in the same pot, “for drainage”. Do the roots get more air, less, or the same? Guess first.`,
      options: ['More air', 'Less air', 'The same'],
      answer: less ? 1 : 2,
      sliders: [tall],
      hidden: [mixes.node, layer.node],
      after: () => layer.pick(1),
    });
  }
  return f.node;
}, {
  card: {
    front: 'A pot of mix, drained after watering. Put a layer of gravel under the mix “for drainage”: do the roots get more air, less, or the same? Guess, then add the gravel.',
    back: 'Less: water perches in the bottom of the mix whatever is under it, so the gravel only lifts the wet layer up the pot and leaves less mix above it for air.',
  },
});
