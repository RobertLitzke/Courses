// Lesson 14, A river that cuts through a mountain: a ridge rising across a
// river's path, and whether the river can cut down as fast as the ridge rises.
// The painting is in race-art.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { span, words } from '../../../../models/diagram-art/src/type';
import { figure, frame, player, slider } from './kit';
import { half, H, paintRace, W, XR, Z } from './race-art';

// ---- Uplift against incision ----------------------------------------------------------

/** How deep the river's valley is below the plain when the ridge starts to rise, meters, unless the reader changes it: its lead. */
export const LEAD = 200;

export interface Race {
  /** Height the ridge has risen above the plain, meters. */
  ridge: number;
  /** Height of the river's bed where it crosses the ridge, meters above the valley floor upstream. */
  bed: number;
  /** Depth of the cut through the ridge, from its crest down to the bed in the gap, meters. */
  canyon: number;
  /** The river gave up its gap and went round, this many years ago (or null). */
  diverted: number | null;
}

/**
 * After `years` with the ridge rising `uplift` mm a year and the river able to cut `cut` mm a year,
 * the river starting in a valley `lead` meters below the plain. A lake behind the ridge fills that
 * valley; once it reaches the plain it spills round the ridge's end.
 */
export function race(uplift: number, cut: number, years: number, lead = LEAD): Race {
  const ridge = (uplift / 1000) * years;
  const climb = Math.max(0, uplift - cut) / 1000; // m a year the river's bed rises in the gap
  const tSpill = climb > 0 ? lead / climb : Infinity;
  const r = years < tSpill
    ? { bed: climb * years, diverted: null }
    // Abandoned: the gap rises with the ridge from then on, a dry notch.
    : { bed: lead + (uplift / 1000) * (years - tSpill), diverted: years - tSpill };
  return { ridge, ...r, canyon: lead + ridge - r.bed };
}

/** The steps of the race, in order: which the river is headed for depends only on the two rates. */
export function raceSteps(uplift: number, cut: number): string[] {
  return uplift <= cut
    ? ['Ridge rises', 'River keeps pace', 'Deep canyon']
    : ['Ridge rises', 'Lake fills', 'Spills round', 'Wind gap'];
}

/** How far along those steps the race is (−1 before it starts). */
export function raceStep(uplift: number, cut: number, years: number, lead = LEAD): number {
  if (years <= 0) return -1;
  const r = race(uplift, cut, years, lead);
  if (uplift <= cut) return r.canyon >= 700 ? 2 : r.ridge >= 100 ? 1 : 0;
  if (r.diverted !== null) return r.bed - lead >= 40 ? 3 : 2;
  return r.bed >= 15 ? 1 : 0;
}

// What it is for: working out that the two rates decide whether the river keeps
// its course, and that a deeper valley to start with only buys it time.
export const raceFigure = figure(['gorge'], (ctx, t) => {
  let uplift = 0.6;
  let cut = 0.3;
  let lead = LEAD;
  let myr = 0;
  let run = 0;
  const now = () => race(uplift, cut, myr * 1e6, lead);
  const art: Stage = stage(W, H, (c) => { const r = now(); paintRace(c, art, { lead, ridge: r.ridge, bed: r.bed, diverted: r.diverted !== null, run }); }, 0.5);
  art.svg.setAttribute('aria-label', 'Looking down a river valley at a ridge rising across it. Either the river keeps a gap cut through the ridge, or a lake fills the valley behind it and spills round the ridge’s end, leaving a dry gap.');
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const WATER = '#aee0f2';
  const paint = () => {
    const r = now();
    const crest = lead + r.ridge;
    const dry = r.diverted !== null;
    const [big, small] = myr === 0 ? [`${lead} m`, 'from the plain down to the river: its lead'] : dry ? [`${Math.round(r.bed - lead)} m`, 'from the plain up to the dry gap'] : [`${Math.round(r.canyon)} m`, 'from the crest down to the river'];
    const parts: (SVGElement | null)[] = [words(14, 36, big, { as: 'figure' }), words(15, 54, small)];
    if (r.ridge >= 60) parts.push(words(14, Math.max(76, Z(crest) - 8), 'the rising ridge'));
    // The river's lead: how far below the plain it runs.
    const lx = XR - half(lead) - 12;
    parts.push(span(lx, Z(0), lx, Z(lead)), words(lx - 9, (Z(0) + Z(lead)) / 2 + 4, `lead ${lead} m`, { anchor: 'end' }), words(392, Z(lead) + 17, 'the plain', { anchor: 'end' }));
    if (dry) {
      parts.push(words(XR, Z(lead / 2) + 4, 'lake', { anchor: 'middle' }), words(392, Z(lead) - 11, 'spills round the end', { anchor: 'end', color: WATER }));
      if (r.bed - lead > 20) parts.push(words(XR + 24, Z(r.bed) - 5, 'wind gap'));
    } else {
      parts.push(r.bed > 90 ? words(XR, Z(r.bed / 2) + 4, 'lake', { anchor: 'middle' }) : r.bed > 35 ? words(XR + half(r.bed) + 12, Z(0) - 4, 'lake', { color: WATER }) : words(XR + (r.ridge >= 60 ? half(r.ridge) * 0.2 + 42 : half(14) + 12), Z(0) - 4, 'the river', { color: WATER }));
      if (r.ridge >= 60) {
        const mx = XR + half(r.ridge) * 0.2 + 34;
        parts.push(span(mx, Z(crest), mx, Z(r.bed)), words(mx + 8, Math.min(Z(crest) + 18, (Z(crest) + Z(lead)) / 2 + 4), `canyon ${Math.round(r.canyon)} m`));
      }
    }
    // The steps along the foot, the one it has reached lit.
    const steps = raceSteps(uplift, cut);
    const at = raceStep(uplift, cut, myr * 1e6, lead);
    const w = (W - 8) / steps.length;
    steps.forEach((name, i) => {
      const x = 4 + i * w;
      const [done, here] = [i < at, i === at];
      parts.push(
        svg('rect', { x: x + 2, y: H - 26, width: w - 4, height: 20, rx: 10, fill: here ? '#fbeedb' : 'none', stroke: '#fbeedb', 'stroke-width': 1, opacity: i > at ? 0.55 : 1, 'stroke-dasharray': i > at ? '3 3' : 'none' }),
        words(x + w / 2, H - 12, `${done ? '✓ ' : ''}${name}`, { anchor: 'middle', edge: 'none', as: here ? 'name' : 'note', color: here ? '#2b2118' : '#fbeedb' }),
      );
    });
    redraw(g, ...parts);
    art.paint();
    const left = lead - r.bed;
    f.readout.textContent = myr === 0
      ? `You look down the valley from upstream. The river runs ${lead} m below the plain: its lead. A ridge is about to rise across its path. Press Play.`
      : r.diverted !== null
        ? `The lake filled the valley and spilled round the ridge’s end ${(r.diverted / 1e6).toFixed(2)} million years ago. The old gap rises with the ridge: a wind gap ${Math.round(r.bed - lead)} m above the plain.`
        : uplift <= cut
          ? `The river cuts as fast as the ridge rises, so its bed stays put while the ridge grows around it: a canyon ${Math.round(r.canyon)} m deep, through a ridge younger than the river.`
          : myr >= 1
            ? `Still holding after a million years, but the lake is ${Math.round(r.bed)} m deep and rising. A lead only buys time: about ${(left / (uplift - cut) / 1000).toFixed(1)} million years more at these rates.`
            : `The ridge is winning: the river’s bed in the gap has been lifted ${Math.round(r.bed)} m and a lake fills the valley behind it. ${Math.round(left)} m more and it reaches the plain and spills.`;
    if (r.diverted === null && uplift <= cut && r.canyon >= 700 && t.goal === 'gorge') t.done();
  };
  const motion = stir(art.node, ctx, (dt) => { run += dt; art.flow(); }, 2.5);
  const us = slider('Ridge rises', 0.1, 1.2, 0.05, uplift, (v) => `${v.toFixed(2)} mm a year`, (v) => { uplift = v; motion.wake(); paint(); }, 'pressure');
  const cs = slider('River can cut down', 0.1, 1.2, 0.05, cut, (v) => `${v.toFixed(2)} mm a year`, (v) => { cut = v; motion.wake(); paint(); }, 'water');
  const ls = slider('River’s lead', 50, 600, 25, lead, (v) => `a valley ${v} m deep`, (v) => { lead = v; motion.wake(); paint(); }, 'mud');
  const ts = slider('Time', 0, 1, 0.01, 0, (v) => `${v.toFixed(2)} million years`, (v) => { myr = v; motion.wake(); paint(); }, 'old');
  f.controls.append(us.node, cs.node, ls.node, player(ts, ctx).node, ts.node);
  paint();
  return f.node;
});
