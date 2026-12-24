// Lesson 2, A shore lifted overnight: a rocky shore lifted by an earthquake,
// then the years after. Bands lifted above their tops die; barnacles and
// mussels come back from drifting larvae; kelp comes back only by spreading
// from plants that survived on the same rock. A model.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { PACE } from '../../../../models/diagram-art/src/traffic';
import { COL, figure, frame, player, slider } from './kit';
import { LOOK } from './look';
import { H, levelY, paintShore, ROCK, W } from './shore-art';

/** How a band's young reach bare rock: from far off in the plankton, or only from survivors nearby. */
type Spread = 'drift' | 'near';

/** Black lichen is the slowest: after the Sea Empress oil spill it took about nine years to cover bare rock again (Moore 2006, in MarLIN's review). */
/** The bands of a wave-beaten shore, m above mean lower low water, roughly as on Ecology's Salish Sea rock. */
export const BANDS = [
  { name: 'black lichen', lo: 2.8, hi: 3.8, color: COL.lichen, spread: 'drift' as Spread, years: 10 },
  { name: 'barnacles', lo: 2.0, hi: 2.8, color: COL.barnacle, spread: 'drift' as Spread, years: 1 },
  { name: 'mussels and rockweed', lo: 1.0, hi: 2.0, color: COL.mussel, spread: 'drift' as Spread, years: 3 },
  { name: 'coralline and red algae', lo: 0, hi: 1.0, color: COL.coralline, spread: 'drift' as Spread, years: 4 },
  { name: 'kelp', lo: -1.0, hi: 0, color: COL.kelp, spread: 'near' as Spread, years: 0 },
] as const;

/** How far kelp creeps down bare rock from surviving plants each year, m (a model's round number). */
export const KELP_CREEP = 0.4;

export interface BandState {
  /** Heights (new tide frame) still held by plants or animals that lived through the lift, or null. */
  survivors: [number, number] | null;
  /** How much of the band's proper place is held again, 0 to 1. */
  cover: number;
}

/** Band `b` of the shore `years` after a lift of `uplift` m. */
export function bandAfter(b: (typeof BANDS)[number], uplift: number, years: number): BandState {
  const thick = b.hi - b.lo;
  // An animal or plant at old height h now sits at h + uplift; it lives if that is still below its band's top.
  const survivors: [number, number] | null = uplift < thick ? [b.lo + uplift, b.hi] : null;
  const kept = survivors ? (survivors[1] - survivors[0]) / thick : 0;
  if (b.spread === 'drift') return { survivors, cover: Math.min(1, kept + (1 - kept) * Math.min(1, years / b.years)) };
  if (!survivors) return { survivors, cover: 0 };
  const crept = Math.min(uplift, KELP_CREEP * years);
  return { survivors, cover: Math.min(1, kept + crept / thick) };
}

/** What each band is called beside the rock. */
const SHORT = ['black lichen', 'barnacles', 'mussels', 'red algae', 'kelp'] as const;

export const liftFigure = figure(['both'], (ctx, t) => {
  let uplift = 3;
  let years = 0;
  let run = 0;
  const seen = { small: false, large: false };
  const art: Stage = stage(W, H, (c) => paintShore(c, art, { uplift, years, run, bands: BANDS.map((b) => ({ ...b, ...bandAfter(b, uplift, years) })) }));
  const f = frame({ drawing: art.node, lines: 4 });
  const flow = stir(art.node, ctx, (dt) => { run += dt * PACE; art.flow(); }, 1.6);
  const [blue, gold] = ['#a9dcf5', '#ffd79a'];
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    art.paint();
    const states = BANDS.map((b) => bandAfter(b, uplift, years));
    const lifted = uplift > 0.05;
    redraw(g,
      LOOK.cream(12, 30, years < 0.5 ? 'The day after' : `Year ${years.toFixed(0)}`, { as: years < 0.5 ? 'title' : 'figure' }),
      LOOK.cream(388, 24, `lifted ${uplift.toFixed(1)} m`, { anchor: 'end', as: 'title', color: gold }), LOOK.pale(388, 41, 'a model', { anchor: 'end' }),
      // Where the tides reach now, and where the old high tide line has gone.
      svg('path', { d: `M0,${levelY(2.6)}H${ROCK[1] + 12}`, stroke: blue, 'stroke-width': 1.3, 'stroke-dasharray': '6 4' }), LOOK.cream(6, levelY(2.6) + 15, 'high tide', { color: blue }),
      LOOK.cream(6, levelY(0) - 6, 'low tide', { color: blue }),
      ...(lifted ? [
        svg('path', { d: `M${ROCK[0] - 10},${levelY(2.6)}V${levelY(2.6 + uplift) + 6}M${ROCK[0] - 15},${levelY(2.6 + uplift) + 9}l5,-9l5,9`, stroke: gold, 'stroke-width': 2.2, fill: 'none' }),
        LOOK.cream(ROCK[0] - 18, Math.min(levelY(2.6 + uplift) + 26, levelY(2.6) - 7) - 14, 'old high', { anchor: 'end', color: gold }), LOOK.cream(ROCK[0] - 18, Math.min(levelY(2.6 + uplift) + 26, levelY(2.6) - 7), 'tide line', { anchor: 'end', color: gold })] : []),
      // How much of each band's proper place is held again.
      ...BANDS.flatMap((b, i) => {
        const y = levelY((b.lo + b.hi) / 2);
        const cover = states[i].cover;
        return [
          svg('path', { d: `M${ROCK[1] - 4},${y}H258`, stroke: LOOK.color.cream, 'stroke-width': 1.2, opacity: 0.8 }), svg('circle', { cx: ROCK[1] - 4, cy: y, r: 2.4, fill: LOOK.color.cream }),
          LOOK.cream(263, y - 1, SHORT[i], {}), LOOK.cream(388, y - 1, `${Math.round(cover * 100)}%`, { anchor: 'end', color: cover > 0.995 ? '#c3e59a' : cover < 0.005 ? '#ffab97' : LOOK.color.cream }),
          svg('rect', { x: 263, y: y + 4, width: 125, height: 4, rx: 2, fill: '#000', opacity: 0.4 }), svg('rect', { x: 263, y: y + 4, width: 125 * cover, height: 4, rx: 2, fill: cover > 0.995 ? '#c3e59a' : LOOK.color.cream })];
      }));
    const kelp = states[4];
    const now = years < 0.5;
    f.readout.textContent = `Lifted ${uplift.toFixed(1)} m, ${now ? 'the day after' : `${years.toFixed(0)} years on`}. Barnacles hold ${Math.round(states[1].cover * 100)}% of their band${now ? '' : ', from larvae drifting in'}. ` +
      (kelp.survivors
        ? now ? `Low on the rock some kelp is still under water, over ${Math.round(kelp.cover * 100)}% of its band.` : `Some kelp survived low on the rock and has spread back over ${Math.round(kelp.cover * 100)}% of its band.`
        : 'Every kelp plant was lifted out of its band and died; with no parents near, none has come back.');
    if (years >= 5) {
      if (uplift < 1) seen.small = true;
      if (uplift >= 2) seen.large = true;
      if (seen.small && seen.large && t.goal === 'both') t.done();
    }
  };
  const lift = slider('Lift', 0, 6, 0.1, uplift, (v) => `${v.toFixed(1)} m`, (v) => { uplift = v; years = 0; time.input.value = '0'; time.input.dispatchEvent(new Event('input')); }, 'rose');
  const time = slider('Years after', 0, 6, 0.1, 0, (v) => `${v.toFixed(0)}`, (v) => { years = v; paint(); if (v > 0) flow.wake(); }, 'sea');
  f.controls.append(lift.node, player(time, ctx, { seconds: 6 }).node, time.node);
  paint();
  return f.node;
});
