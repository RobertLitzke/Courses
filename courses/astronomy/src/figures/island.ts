// Lesson 19, Island universes: Shapley's lopsided globular clusters; and a
// Cepheid whose period gives its true brightness, moved away until it looks as
// faint as Hubble's star in Andromeda.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { galaxy, sky } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { GOLD, INKS, LOOK, plate, sunHalo } from './look';

const W = 400;

/** A Cepheid's true brightness, Suns, from its period in days (the modern rule, for yellow light). */
export function cepheidSuns(days: number): number {
  const mag = -2.43 * (Math.log10(days) - 1) - 4.05;
  return 10 ** (-0.4 * (mag - 4.83));
}

/** Hubble's star V1 in Andromeda: its period, days, and its distance, light years (modern). */
export const V1 = { days: 31.4, ly: 2.5e6 };

/** How bright a star of `suns` looks at `ly` light years, relative to V1 as Hubble saw it. */
export const looks = (suns: number, ly: number) => (suns / ly ** 2) / (cepheidSuns(V1.days) / V1.ly ** 2);

/** A Cepheid's brightness through its cycle, 0..1: a quick rise and a slow fade. */
const wave = (phase: number) => {
  const p = phase - Math.floor(phase);
  return p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
};

const sayLy = (ly: number) => (ly >= 1e6 ? `${sig(ly / 1e6, 2)} million light years` : `${big(ly)} light years`);
const big = (n: number) => Number(n.toPrecision(2)).toLocaleString('en-US');

// ---- A standard candle (live) ----------------------------------------------------------------

export const cepheidFigure = figure(['distance'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  const a = axes(LOOK, { x: 14, y: 50, w: 372, h: 84, across: { from: 0, to: 90, marks: [0, 30, 60, 90], name: 'days' }, up: { from: 0, to: 1.15, marks: [] } });
  f.svg.append(
    LOOK.ink(14, 24, 'Brightness through the cycle', { as: 'title' }),
    svg('circle', { cx: 240, cy: 38, r: 3.4, fill: INKS.ink }), LOOK.soft(248, 42, 'Hubble’s star, V1'),
    line(120, 38, 142, 38, LOOK.deep(COL.planet), 2.4), LOOK.soft(148, 42, 'your star'),
    ...a.ground, plate(14, 184, 372, 94, 62, 14, 19), g,
    LOOK.ink(14, 177, 'How bright they look'),
  );
  let days = 5;
  let logLy = 4;
  let guessed = false;
  // Hubble's measurements of V1 over 90 days, scattered a little.
  const rnd = makeRng(1923);
  const marks = Array.from({ length: 22 }, () => {
    const d = rnd() * 90;
    return [d, wave(d / V1.days + 0.3) + (rnd() - 0.5) * 0.12] as [number, number];
  });
  const paint = () => {
    const ly = 10 ** logLy;
    const curve: Pt[] = [];
    for (let d = 0; d <= 90; d += 0.25) curve.push([d, wave(d / days + 0.3)]);
    const parts: SVGElement[] = [a.curve(curve, LOOK.deep(COL.planet)), ...marks.map(([d, b]) => a.dot(d, b, INKS.ink, 3.6))];
    // How bright it looks, against V1 on Hubble's plate: two stars side by side.
    const rel = looks(cepheidSuns(days), ly);
    const dot = (x: number, b: number, name: string, sub: string) => {
      const r = Math.max(0.7, Math.min(14, 2.8 * Math.sqrt(b)));
      parts.push(...[2.6, 1.8, 1.3].map((k) => svg('circle', { cx: x, cy: 220, r: r * k, fill: '#fff3cf', opacity: 0.14 })), svg('circle', { cx: x, cy: 220, r, fill: '#fff8e6' }),
        LOOK.cream(x, 257, name, { anchor: 'middle', edge: LOOK.dusk[1] }), LOOK.pale(x, 271, sub, { anchor: 'middle', edge: LOOK.dusk[1] }));
    };
    dot(107, 1, 'V1', 'on Hubble’s plate');
    dot(293, rel, 'your star', `${sayLy(ly)} away`);
    redraw(g, ...parts);
    if (!guessed) return;
    const periodOk = Math.abs(days / V1.days - 1) < 0.06;
    const near = Math.abs(Math.log10(rel)) < 0.12;
    const suns = cepheidSuns(days);
    f.readout.textContent = !periodOk
      ? `A Cepheid that repeats every ${sig(days, 2)} days shines with about ${big(suns)} Suns. Match V1’s rhythm first.`
      : near
        ? `Same rhythm, same faintness: V1 is about ${sayLy(ly)} away. That is far outside our galaxy, which is about 100,000 light years across. Andromeda is another galaxy.`
        : `Matched: V1 truly shines like about ${big(suns)} Suns. Now move your star until it looks as faint as V1. ${rel > 1 ? 'Too bright: further.' : 'Too faint: nearer.'}`;
    if (periodOk && near && t.goal === 'distance') t.done();
  };
  const sp = slider('Period', 1, 60, 0.1, days, (v) => `${sig(v, 3)} days`, (v) => { days = v; paint(); }, 'planet');
  const sd = slider('Distance', 3, 7, 0.01, logLy, (v) => sayLy(10 ** v), (v) => { logLy = v; paint(); }, 'ink');
  f.controls.append(sp.node, sd.node);
  paint();
  guessFirst(t, f, {
    ask: 'Move a star twice as far away. How much dimmer does it look? Guess first.',
    options: ['Half as bright', 'A quarter as bright', 'An eighth as bright'],
    answer: 1,
    sliders: [sp, sd],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right: the inverse square. ' : 'A quarter: its light spreads over four times the area. '}First set the period so your star keeps time with V1. Then move it until it looks as faint.`;
    },
  });
  return f.node;
});

// ---- Shapley's clusters (a still) ------------------------------------------------------------

export const shapleyStill = () => {
  const s = LOOK.still(W, 306, LOOK.dusk);
  const [cx, cy] = [228, 152];
  const sx = cx - 96;
  const rnd = makeRng(1918);
  const swarm = Array.from({ length: 70 }, () => {
    const [a, r] = [rnd() * Math.PI * 2, 56 * Math.sqrt(-Math.log(1 - rnd() * 0.97))];
    return [cx + r * Math.cos(a), cy + r * Math.sin(a) * 0.8] as Pt;
  });
  s.svg.append(
    sky(W, 306, 19, 0), LOOK.cream(14, 24, 'Our galaxy from above, and its swarm', { as: 'title' }),
    svg('g', { opacity: 0.5 }, galaxy(cx, cy, 158, '#7f95cf', 0.6, 0, 0.055)),
    ...swarm.map(([x, y]) => svg('g', {}, svg('circle', { cx: x, cy: y, r: 5, fill: GOLD, opacity: 0.16 }), svg('circle', { cx: x, cy: y, r: 2.5, fill: GOLD }))),
    // The sky split in two at the Sun: which way the clusters lie.
    svg('path', { d: `M${sx},52V252`, stroke: INKS.cream, 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: 0.8 }),
    svg('path', { d: `M${sx + 8},242h44l-7,-4m7,4l-7,4M${sx - 8},242h-44l7,-4m-7,4l7,4`, fill: 'none', stroke: INKS.cream, 'stroke-width': 1.4 }),
    LOOK.cream(sx + 58, 246, 'nearly all of them', { edge: LOOK.dusk[1] }), LOOK.cream(sx - 58, 246, 'hardly any', { anchor: 'end', edge: LOOK.dusk[1] }),
    line(sx, cy, cx, cy, INKS.cream, 1.3), svg('path', { d: `M${cx},${cy - 6}v12`, stroke: INKS.cream, 'stroke-width': 2 }),
    LOOK.cream(sx + 9, cy - 9, '26,000 light years', { edge: LOOK.dusk[0] }),
    LOOK.cream(cx, cy + 21, 'the center', { anchor: 'middle', edge: LOOK.dusk[0] }),
    sunHalo(sx, cy, 5), svg('circle', { cx: sx, cy, r: 5, fill: COL.sun, stroke: LOOK.dusk[0], 'stroke-width': 1.2 }), LOOK.cream(sx - 12, cy + 4, 'the Sun', { anchor: 'end', edge: LOOK.dusk[0] }),
    svg('circle', { cx: 20, cy: 278, r: 3, fill: GOLD }), LOOK.cream(30, 282, 'a globular cluster'),
    LOOK.pale(14, 298, 'Seen from the Sun, most lie toward Sagittarius.'),
  );
  return { node: s.node };
};
