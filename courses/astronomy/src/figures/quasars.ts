// Lesson 21, Brighter than a galaxy: a flickering source, smeared by the time
// light takes to cross it; and S2 going once round the center of our galaxy,
// raced by a star round the mass the reader chooses.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { pathOf, type Pt } from '../../../../models/diagram-art/src/lines';
import { sky } from './atlas';
import { stir } from '../../../../models/diagram-art/src/stage';
import { big, figure, guessFirst, onStop, sig, slider } from './kit';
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

// What it is for: feeling that the mass in the middle sets the pace, and how
// much of it this takes. S2 goes once round; a star round the reader's mass
// sets off with it. Add mass until the two come home together: four million
// Suns, at a point where nothing shines.
export const s2Figure = figure(['mass'], (ctx, t) => {
  const f = LOOK.frame(W, 284, 5, LOOK.dusk);
  const g = svg('g');
  let millions = 0.2;
  const lap = period(S2.mass);
  // The ellipse on the page: long axis across, the center of mass near the right end.
  const k = 184;
  const [ox, oy] = [364, 150];
  const px = ([a, b]: [number, number]): Pt => [ox + a * k, oy + b * k];
  /** Where a star is `years` after its closest pass, on a lap of `p` years. */
  const spot = (years: number, p: number) => px(at(S2.peri + years, p));
  const ring = Array.from({ length: 201 }, (_, i) => { const e = (i / 200) * Math.PI * 2; return px([Math.cos(e) - S2.e, Math.sqrt(1 - S2.e ** 2) * Math.sin(e)]); });
  const [near, away] = [spot(0, lap), spot(lap / 2, lap)];
  const nep = (30 / S2.a) * k;
  f.svg.append(
    sky(W, 284, 23, 18), LOOK.cream(14, 24, 'S2, once round: 2002 to 2018', { as: 'title' }),
    svg('circle', { cx: 19, cy: 43, r: 2.8, fill: INKS.cream }), LOOK.pale(28, 47, 'S2, year by year'), svg('circle', { cx: 139, cy: 43, r: 5, fill: GOLD }), LOOK.pale(150, 47, 'a star round your mass'),
    svg('path', { d: pathOf(ring), fill: 'none', stroke: LINES.night, 'stroke-width': 1 }),
    svg('circle', { cx: ox, cy: oy, r: 9, fill: GOLD, opacity: 0.22 }), svg('circle', { cx: ox, cy: oy, r: 4, fill: '#000000', stroke: GOLD, 'stroke-width': 1.6 }),
    LOOK.cream(ox - 14, oy + 5, 'Sagittarius A*', { anchor: 'end', color: GOLD, edge: LOOK.dusk[0] }),
    LOOK.pale(near[0] + 8, 246, 'closest', { anchor: 'end' }), svg('path', { d: `M${near[0]},233V${near[1] + 10}`, stroke: INKS.pale, 'stroke-width': 1 }),
    LOOK.pale(away[0] + 16, away[1] + 4, 'farthest, 2010'),
    svg('circle', { cx: 24, cy: 262, r: nep, fill: 'none', stroke: INKS.cream, 'stroke-width': 1.3 }), LOOK.pale(37, 266, 'Neptune’s orbit, to the same scale'),
    g,
  );
  /** How far through S2's own lap the two have run, 0 to 1. At rest S2 is home. */
  let ran = 1;
  const ok = () => Math.abs(millions / S2.mass - 1) < 0.15;
  const amount = (v: number) => (v < 1 ? `${big(Number((v * 1e6).toPrecision(2)))} Suns` : `${sig(v, 2)} million Suns`);
  const paint = () => {
    const p = period(millions);
    const years = ran * lap;
    const laps = years / p;
    const [is, yours] = [spot(years, lap), spot(years, p)];
    // The way yours has come: the whole ring once it has been round.
    // Points close together near the closest pass, where the star is fastest.
    const share = Math.min(1, laps);
    const way = [...Array.from({ length: 121 }, (_, i) => i / 120 - Math.sin((i / 60) * Math.PI) / (2 * Math.PI)).filter((q) => q < share), share].map((q) => spot(q * p, p));
    redraw(g,
      svg('path', { d: pathOf(way), fill: 'none', stroke: GOLD, 'stroke-width': 4, opacity: 0.45 }),
      ...Array.from({ length: Math.floor(years) + 1 }, (_, y) => { const [x, y1] = spot(y, lap); return svg('circle', { cx: x, cy: y1, r: 2.8, fill: INKS.cream }); }),
      svg('circle', { cx: is[0], cy: is[1], r: 9.5, fill: 'none', stroke: INKS.cream, 'stroke-width': 1.8 }), svg('circle', { cx: is[0], cy: is[1], r: 3.4, fill: INKS.cream }),
      svg('circle', { cx: yours[0], cy: yours[1], r: 13, fill: GOLD, opacity: 0.25 }), svg('circle', { cx: yours[0], cy: yours[1], r: 6, fill: GOLD }),
      ...(ran === 1 ? [
        LOOK.cream(near[0] + 4, near[1] - 18, 'S2 is home', { anchor: 'end', edge: LOOK.dusk[0] }),
        LOOK.cream(200, 196, ok() ? 'and so is yours' : laps > 1 ? `yours is on lap ${Math.floor(laps) + 1}` : laps < 0.4 ? 'yours is still on its way out' : laps < 0.6 ? 'yours is about halfway round' : 'yours is on its way back', { anchor: 'middle', color: GOLD, edge: LOOK.dusk[0] }),
      ] : []),
    );
    f.readout.textContent = ok()
      ? `The two come home together. It takes about ${sig(millions, 2)} million Suns to swing a star round that fast, and nothing shines at the point where all that mass must be. It is a black hole.`
      : laps < 1
        ? `${amount(millions)} pull too weakly. In the 16 years S2 takes to come home, a star round that much mass is ${laps < 0.4 ? 'still on its way out' : laps < 0.6 ? 'only about halfway round' : 'still on its way back'}. Its lap would take ${sig(p, 2)} years. Add mass.`
        : `${amount(millions)} pull too hard. In the 16 years S2 takes to come home, a star round that much mass is already on lap ${Math.floor(laps) + 1}. Its lap would take ${sig(p, 2)} years. Take mass away.`;
  };
  const s = slider('Mass at the center', { min: 0.1, max: 100, scale: 'log', value: millions, show: amount, onInput: (v) => { millions = v; ran = 1; paint(); }, color: 'light' });
  // When the reader lets go, both set off from the closest pass and run S2's lap.
  const run = stir(f.svg, ctx, (dt) => {
    if (ran >= 1) return;
    ran = Math.min(1, ran + dt / 2.4);
    run.wake();
    paint();
  });
  onStop(s, () => {
    ran = 0;
    if (!run.wake()) ran = 1;
    paint();
    if (ok() && t.goal === 'mass') t.done();
  });
  f.controls.append(s.node);
  paint();
  return f.node;
});
