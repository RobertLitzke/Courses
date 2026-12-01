// Lesson 2, A shore lifted overnight: a rocky shore lifted by an earthquake,
// then the years after. Bands lifted above their tops die; barnacles and
// mussels come back from drifting larvae; kelp comes back only by spreading
// from plants that survived on the same rock. A model.

import { svg } from 'didactics/dom';
import { line, redraw, small } from 'didactics/draw';
import { COL, figure, frame, guessFirst, player, slider } from './kit';

const W = 400;

/** How a band's young reach bare rock: from far off in the plankton, or only from survivors nearby. */
type Spread = 'drift' | 'near';

/** The bands of a wave-beaten shore, m above mean lower low water, roughly as on Ecology's Salish Sea rock. */
export const BANDS = [
  { name: 'black lichen', lo: 2.8, hi: 3.8, color: COL.lichen, spread: 'drift' as Spread, years: 5 },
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

export const liftFigure = figure(['both'], (ctx, t) => {
  const f = frame(W, 250, 3);
  const g = svg('g');
  f.svg.append(g);
  let uplift = 3;
  let years = 0;
  const seen = { small: false, large: false };
  const top = 7.5;
  const bottom = -1.4;
  const Y = (h: number) => 16 + ((top - h) / (top - bottom)) * 214;
  const x0 = 70;
  const w = 120;
  const paint = () => {
    const parts: SVGElement[] = [];
    parts.push(svg('rect', { x: 0, y: Y(0), width: W, height: 230 - Y(0), fill: COL.water, opacity: 0.16 }));
    parts.push(line(0, Y(0), W, Y(0), COL.sea, 1.2, { 'stroke-dasharray': '5 3' }), small(6, Y(0) - 4, 'lowest tides', { soft: true }));
    parts.push(line(0, Y(2.6), W, Y(2.6), COL.sea, 1, { 'stroke-dasharray': '1 3' }), small(6, Y(2.6) - 4, 'high tide', { soft: true }));
    parts.push(svg('rect', { x: x0, y: Y(top), width: w, height: Y(bottom) - Y(top), fill: COL.rock, rx: 4 }));
    // The dead: everything lifted above its own band's top, bleached, fading over the years as storms scour it.
    const fade = Math.max(0.15, 1 - years / 5);
    for (const b of BANDS) {
      const deadLo = Math.max(b.lo + uplift, b.hi);
      const deadHi = b.hi + uplift;
      if (uplift > 0 && deadHi > deadLo) parts.push(svg('rect', { x: x0, y: Y(deadHi), width: w, height: Y(deadLo) - Y(deadHi), fill: COL.dead, opacity: fade }));
    }
    // The living, at their proper heights: survivors, then the part filled again.
    for (const b of BANDS) {
      const s = bandAfter(b, uplift, years);
      const h = b.hi - b.lo;
      const filled = s.cover * h;
      // Survivors sit at the bottom of the band's place; arrivals fill it from there for kelp, everywhere at once for drifters.
      if (b.spread === 'near') {
        if (s.survivors) parts.push(svg('rect', { x: x0, y: Y(s.survivors[1]), width: w, height: Y(s.survivors[1] - filled) - Y(s.survivors[1]), fill: b.color }));
      } else {
        parts.push(svg('rect', { x: x0, y: Y(b.hi), width: w, height: Y(b.lo) - Y(b.hi), fill: b.color, opacity: 0.12 + 0.88 * s.cover }));
      }
      parts.push(small(x0 + w + 10, Y((b.lo + b.hi) / 2) + 4, `${b.name}: ${Math.round(s.cover * 100)}%`));
    }
    parts.push(small(x0 + w / 2, 244, years === 0 ? 'the day after' : `${years.toFixed(0)} year${years >= 1.5 ? 's' : ''} after`, { anchor: 'middle' }));
    parts.push(small(W - 8, 244, 'A model', { anchor: 'end', soft: true }));
    redraw(g, ...parts);
    if (!open()) return;
    const kelp = bandAfter(BANDS[4], uplift, years);
    const barn = bandAfter(BANDS[1], uplift, years);
    f.readout.textContent = `Lifted ${uplift.toFixed(1)} m, ${years.toFixed(0)} years on. ` +
      `Barnacles hold ${Math.round(barn.cover * 100)}% of their band, from larvae drifting in. ` +
      (kelp.survivors
        ? `Some kelp survived low on the rock and has spread back over ${Math.round(kelp.cover * 100)}% of its band.`
        : 'Every kelp plant was lifted above its band and died; with no parents within reach, none has come back.');
    if (years >= 5) {
      if (uplift < 1) seen.small = true;
      if (uplift >= 2) seen.large = true;
      if (seen.small && seen.large && t.goal === 'both') t.done();
    }
  };
  const lift = slider('Lift', 0, 6, 0.1, uplift, (v) => `${v.toFixed(1)} m`, (v) => { uplift = v; years = 0; time.input.value = '0'; time.input.dispatchEvent(new Event('input')); paint(); }, 'rose');
  const time = slider('Years after', 0, 6, 0.1, 0, (v) => `${v.toFixed(0)}`, (v) => { years = v; paint(); }, 'sea');
  const play = player(time, ctx, { seconds: 8 });
  f.controls.append(lift.node, time.node, play.node);
  const open = guessFirst(t, f, {
    ask: 'This shore is about to rise 3 m. Which band will be back at its proper height first?',
    options: ['Barnacles', 'Mussels', 'Kelp'],
    answer: 0,
    why: [
      'Right: barnacle larvae drift in from far along the coast, so the line re-forms in the first year.',
      'Mussel larvae drift in too, but mussels take a few years to grow into a bed.',
      'Kelp young settle within metres of a parent, and a 3 m lift kills every parent on this rock.',
    ],
    sliders: [lift, time],
    buttons: [play.node as HTMLButtonElement],
    after: () => paint(),
  });
  paint();
  return f.node;
});
