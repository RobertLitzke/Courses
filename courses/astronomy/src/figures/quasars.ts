// Lesson 21, Brighter than a galaxy: a flickering source, smeared by the time
// light takes to cross it; and S2's orbit round the centre of our galaxy, timed
// for the central mass the reader chooses.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { pathOf, type Pt } from '../../../../models/diagram-art/src/lines';
import { sky } from './atlas';
import { figure, guessFirst, sig, slider } from './kit';
import { GOLD, INKS, LINES, LOOK } from './look';

const W = 400;

// ---- The flicker (live) ----------------------------------------------------------------------

/** Days shown, the step, and how far back the hidden flickering goes so a big source has a past to average. */
const SHOW = 120;
const STEP = 0.5;
const BACK = 1000;
/** The true size, light-days, of the source whose light curve is drawn as dots. */
export const QUASAR_SIZE = 4;

/** The flickering at the source itself: sharp bursts at random times, many patches adding up. */
const BURSTS = (() => {
  const rnd = makeRng(273);
  return Array.from({ length: 260 }, () => ({ at: -BACK + rnd() * (BACK + SHOW), size: rnd() ** 2, width: 0.5 + rnd() * 2 }));
})();
const N = Math.round((BACK + SHOW) / STEP);
const RAW = Float64Array.from({ length: N }, (_, i) => {
  const t = -BACK + i * STEP;
  let b = 1;
  for (const u of BURSTS) b += u.size * Math.exp(-(((t - u.at) / u.width) ** 2));
  return b;
});
const SUM = (() => {
  const s = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) s[i + 1] = s[i] + RAW[i];
  return s;
})();

/** What we see at day `t` from a source `days` light-days across: light from its far side left earlier, so it is an average over that time. */
export function seen(t: number, days: number): number {
  const i1 = Math.round((t + BACK) / STEP);
  const i0 = Math.max(0, i1 - Math.max(1, Math.round(days / STEP)));
  return (SUM[i1] - SUM[i0]) / (i1 - i0);
}

const count = (days: number) => `${sig(days, 2)} day${sig(days, 2) === '1' ? '' : 's'}`;

/** How much a source of `days` light-days changes over the days shown: the spread of what we see. */
export function flicker(days: number): number {
  const v: number[] = [];
  for (let t = 0; t <= SHOW; t += 1) v.push(seen(t, days));
  return Math.max(...v) / Math.min(...v) - 1;
}

export const flickerFigure = figure(['size'], (_ctx, t) => {
  const f = LOOK.frame(W, 284, 4, LOOK.dusk);
  const g = svg('g');
  const a = axes(LOOK, { x: 14, y: 92, w: 372, h: 146, dusk: true, across: { from: 0, to: SHOW, marks: [0, 30, 60, 90, 120], name: 'days' }, up: { from: 0.45, to: 2.05, marks: [] } });
  f.svg.append(
    sky(W, 284, 21, 14), LOOK.cream(14, 24, 'Brightness of a quasar, over four months', { as: 'title' }),
    svg('circle', { cx: 19, cy: 43, r: 3.2, fill: INKS.cream }), LOOK.pale(28, 47, 'the quasar'), line(112, 43, 134, 43, GOLD, 2.4), LOOK.pale(140, 47, 'a source of your size'),
    ...a.ground, line(14, a.Y(1), 386, a.Y(1), INKS.pale, 0.8, { opacity: 0.6 }), LOOK.pale(382, a.Y(0.5), 'line: the average', { anchor: 'end' }), g,
  );
  let logDays = 2.5;
  let guessed = false;
  const paint = () => {
    const days = 10 ** logDays;
    // Scale both curves to their own mean, on a shared axis.
    const mean = (d: number) => {
      let s = 0;
      for (let x = 0; x <= SHOW; x += 2) s += seen(x, d);
      return s / (SHOW / 2 + 1);
    };
    const mq = mean(QUASAR_SIZE);
    const mm = mean(days);
    const clip = (v: number) => Math.max(0.47, Math.min(2.03, v));
    const curve: Pt[] = [];
    for (let d = 0; d <= SHOW; d += 0.5) curve.push([d, clip(seen(d, days) / mm)]);
    const parts: SVGElement[] = [a.curve(curve, GOLD, 2.2)];
    for (let d = 0; d <= SHOW; d += 3) parts.push(a.dot(d, clip(seen(d, QUASAR_SIZE) / mq), INKS.cream, 3.4));
    // How late light from the far side is, as a length on the same days: what smears every flicker.
    if (guessed) {
      const over = days > SHOW;
      const end = a.X(Math.min(days, SHOW));
      parts.push(
        svg('path', { d: `M14,68v12M14,74H${end.toFixed(1)}${over ? 'l-7,-5m7,5l-7,5' : 'm0,-6v12'}`, fill: 'none', stroke: GOLD, 'stroke-width': 2.4 }),
        LOOK.cream(over || end > 220 ? 200 : end + 8, over || end > 220 ? 67 : 78, `far side’s light: ${count(days)} late`, { color: GOLD, anchor: over || end > 220 ? 'middle' : 'start', edge: LOOK.dusk[0] }),
      );
    }
    redraw(g, ...parts);
    if (!guessed) return;
    const match = Math.abs(Math.log10(days / QUASAR_SIZE)) < 0.3;
    f.readout.textContent = match
      ? `About ${sig(days, 1)} light-days across, about ten times the width of Neptune’s orbit, and the curves match. Something smaller than that is outshining a whole galaxy.`
      : `${sig(days, 2)} light-day${sig(days, 2) === '1' ? '' : 's'} across: light from the far side left ${count(days)} before light from the near side, so every flicker is smeared over ${count(days)}. ${days > QUASAR_SIZE ? 'Too smooth: make it smaller.' : 'Sharper than the quasar: a little bigger.'}`;
    if (match && t.goal === 'size') t.done();
  };
  const s = slider('Size of the source', 0, 3, 0.01, logDays, (v) => `${sig(10 ** v, 2)} light-day${sig(10 ** v, 2) === '1' ? '' : 's'}`, (v) => { logDays = v; paint(); }, 'light');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'A source made of many glowing patches nearly doubles in brightness within a few days. How big can it be? Guess first.',
    options: ['No more than a few light-days across', 'Any size, if it is bright enough', 'At least a light-year across'],
    answer: 0,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 0 ? 'Right. ' : ''}Change the source’s size until its flickering matches the quasar’s.`;
    },
  });
  return f.node;
});

// ---- S2 round the galaxy's centre (live) ----------------------------------------------------

/** S2's orbit: size of its long half-axis in Earth–Sun distances, its stretch, its last closest pass, and the true central mass in millions of Suns. */
export const S2 = { a: 1031, e: 0.884, peri: 2018.38, mass: 4.3 };
/** S2's period, years, for a central mass of `millions` of Suns (Kepler's third law). */
export const period = (millions: number) => Math.sqrt(S2.a ** 3 / (millions * 1e6));

/** Where S2 is at `year` for a period of `p` years: [along, across] in units of the long half-axis, the centre at [0, 0]. */
function at(year: number, p: number): [number, number] {
  const m = (2 * Math.PI * (year - S2.peri)) / p;
  let e = m;
  for (let i = 0; i < 30; i++) e -= (e - S2.e * Math.sin(e) - m) / (1 - S2.e * Math.cos(e));
  return [Math.cos(e) - S2.e, Math.sqrt(1 - S2.e ** 2) * Math.sin(e)];
}

export const s2Figure = figure(['mass'], (_ctx, t) => {
  const f = LOOK.frame(W, 284, 4, LOOK.dusk);
  const g = svg('g');
  let millions = 1;
  let guessed = false;
  const years = Array.from({ length: 31 }, (_, i) => 1994 + i);
  // The ellipse on the page: long axis across, the centre of mass near the right end.
  const k = 184;
  const [ox, oy] = [364, 150];
  const px = ([a, b]: [number, number]): Pt => [ox + a * k, oy + b * k];
  const ring = Array.from({ length: 201 }, (_, i) => { const e = (i / 200) * Math.PI * 2; return px([Math.cos(e) - S2.e, Math.sqrt(1 - S2.e ** 2) * Math.sin(e)]); });
  const [near, away] = [px(at(2018.4, period(S2.mass))), px(at(2010.4, period(S2.mass)))];
  const nep = (30 / S2.a) * k;
  f.svg.append(
    sky(W, 284, 23, 18), LOOK.cream(14, 24, 'S2, year by year, 1994 to 2024', { as: 'title' }),
    svg('circle', { cx: 19, cy: 43, r: 2.8, fill: INKS.cream }), LOOK.pale(28, 47, 'measured'), svg('circle', { cx: 109, cy: 43, r: 5, fill: 'none', stroke: GOLD, 'stroke-width': 1.6 }), LOOK.pale(120, 47, 'with the mass you choose'),
    svg('path', { d: pathOf(ring), fill: 'none', stroke: LINES.night, 'stroke-width': 1 }),
    svg('circle', { cx: ox, cy: oy, r: 9, fill: GOLD, opacity: 0.22 }), svg('circle', { cx: ox, cy: oy, r: 4, fill: '#000000', stroke: GOLD, 'stroke-width': 1.6 }),
    LOOK.cream(ox - 14, oy + 5, 'Sagittarius A*', { anchor: 'end', color: GOLD, edge: LOOK.dusk[0] }),
    LOOK.pale(near[0] + 8, 246, 'closest, 2018', { anchor: 'end' }), svg('path', { d: `M${near[0]},233V${near[1] + 6}`, stroke: INKS.pale, 'stroke-width': 1 }),
    LOOK.pale(away[0] + 14, away[1] + 4, 'furthest, 2010'),
    svg('circle', { cx: 24, cy: 262, r: nep, fill: 'none', stroke: INKS.cream, 'stroke-width': 1.3 }), LOOK.pale(37, 266, 'Neptune’s orbit, to the same scale'),
    g,
  );
  const paint = () => {
    const p = period(millions);
    const parts: SVGElement[] = [];
    const hits: SVGElement[] = [];
    for (const y of years) {
      const [is, would] = [px(at(y, period(S2.mass))), px(at(y, p))];
      hits.push(svg('circle', { cx: would[0], cy: would[1], r: 5, fill: 'none', stroke: GOLD, 'stroke-width': 1.6 }), svg('circle', { cx: is[0], cy: is[1], r: 2.8, fill: INKS.cream }));
    }
    // One year picked out: where it was in 2010, and where your mass would have put it.
    const would = px(at(2010.4, p));
    if (Math.hypot(would[0] - away[0], would[1] - away[1]) > 12) parts.push(
      svg('path', { d: pathOf([away, would]), stroke: GOLD, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }),
      LOOK.cream(would[0] + (would[0] < 200 ? 14 : -10), would[1] + (would[1] > 150 ? -10 : 22), 'yours, 2010', { color: GOLD, anchor: would[0] < 200 ? 'start' : 'end', edge: LOOK.dusk[0] }),
      svg('circle', { cx: would[0], cy: would[1], r: 5, fill: GOLD }),
    );
    parts.push(...hits);
    redraw(g, ...parts);
    if (!guessed) return;
    const ok = Math.abs(millions / S2.mass - 1) < 0.08;
    f.readout.textContent = ok
      ? `${sig(millions, 2)} million Suns: one lap every ${sig(p, 3)} years, and the rings sit on the measured dots. Nothing in the middle shines. It is a black hole.`
      : `With ${sig(millions, 2)} million Suns in the middle, S2 would go round every ${sig(p, 3)} years. The measured lap is 16 years. ${p > 16.05 ? 'More mass.' : 'Less mass.'}`;
    if (ok && t.goal === 'mass') t.done();
  };
  const s = slider('Mass at the centre', 0.5, 10, 0.05, millions, (v) => `${sig(v, 2)} million Suns`, (v) => { millions = v; paint(); }, 'light');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'S2 goes round an empty-looking point every 16 years, on an orbit about thirty times as wide as Neptune’s. How heavy is the point? Guess first.',
    options: ['About as heavy as the Sun', 'A few million Suns', 'A few billion Suns'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Set the central mass until your predicted positions land on the measured ones.`;
    },
  });
  return f.node;
});
