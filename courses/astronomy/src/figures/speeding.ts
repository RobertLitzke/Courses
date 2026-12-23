// Lesson 24, The speeding universe: how faint distant exploding white dwarfs
// look for a given share of dark energy, against 1998-style measurements; and
// the universe's size through time, slowing and then speeding up.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import type { Pt } from '../../../../models/diagram-art/src/lines';
import { COL, figure, guessFirst, slider } from './kit';
import { INKS, LOOK } from './look';

const W = 400;

/** How fast the universe expanded when it was 1/(1+z) of its present size, relative to today, in a flat universe with dark-energy share `de`. */
const rate = (z: number, de: number) => Math.sqrt((1 - de) * (1 + z) ** 3 + de);

/** Distance, in units of light's speed over today's expansion rate, at which a source of redshift `z` looks as faint as it does. */
export function faintDistance(z: number, de: number): number {
  const n = 200;
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const x = (z * i) / n;
    s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) / rate(x, de);
  }
  return (1 + z) * ((z / n / 3) * s);
}
/** The same for an empty universe that neither slows nor speeds up. */
const coasting = (z: number) => z * (1 + z / 2);

/** How much fainter than in a coasting universe a source at `z` looks: the ratio of brightnesses, below 1 if fainter. */
export const brightnessVsCoasting = (z: number, de: number) => (coasting(z) / faintDistance(z, de)) ** 2;

const POINTS = (() => {
  const rnd = makeRng(1998);
  return Array.from({ length: 34 }, () => {
    const z = 0.03 + rnd() ** 0.7 * 0.95;
    return [z, Math.log10(brightnessVsCoasting(z, 0.7)) + (rnd() - 0.5) * 0.09] as [number, number];
  });
})();

// What it is for: working out what too faint means: distant supernovae sit below
// the line for a universe that slows, and even for one that coasts, so the
// expansion has sped up.
export const supernovaFigure = figure(['match'], (_ctx, t) => {
  const H = 296;
  const f = LOOK.frame(W, H, 6);
  const g = svg('g');
  const c = axes(LOOK, { x: 52, y: 62, w: 334, h: 184, across: { from: 0, to: 1, marks: [0, 0.25, 0.5, 0.75, 1], name: 'redshift: how much the light is stretched (farther →)' }, up: { from: -0.3, to: 0.3, marks: [[Math.log10(1.5), '1.5 ×'], [0, 'same'], [-Math.log10(1.5), '0.67 ×']] } });
  const coast = (d: number): Pt[] => Array.from({ length: 60 }, (_, i) => { const z = 0.01 + (i / 59) * 0.99; return [z, Math.log10(brightnessVsCoasting(z, d))]; });
  f.svg.append(
    LOOK.ink(14, 24, 'How bright they look', { as: 'title' }), LOOK.soft(14, 41, 'against a universe expanding at a steady rate'),
    ...c.ground, LOOK.soft(58, 77, '↑ brighter, nearer'), LOOK.soft(58, 239, '↓ fainter, farther'),
    svg('path', { d: `M52,${c.Y(0)}h334`, stroke: INKS.ink, 'stroke-width': 1.3, 'stroke-dasharray': '6 4' }), LOOK.ink(383, c.Y(0) - 14, 'neither slowing nor speeding', { anchor: 'end', edge: LOOK.paper[0] }),
    c.curve(coast(0), INKS.soft, 1.6), LOOK.soft(c.X(0.98), c.Y(Math.log10(brightnessVsCoasting(0.98, 0))) - 12, 'slowing, no dark energy', { anchor: 'end', edge: LOOK.paper[0] }), g,
  );
  let de = 0;
  let guessed = false;
  const paint = () => {
    redraw(g, ...POINTS.map(([z, lg]) => c.dot(z, lg, INKS.ink, 3.6)), c.curve(coast(de), LOOK.deep(COL.model), 3));
    if (!guessed) return;
    const ok = de >= 0.62 && de <= 0.78;
    f.readout.textContent = ok
      ? `With about ${Math.round(de * 100)}% of the universe’s mass and energy in dark energy, the line runs through the measurements. The distant supernovae are farther away than a slowing universe allows: the expansion is speeding up.`
      : de < 0.62
        ? `With ${Math.round(de * 100)}% dark energy, the expansion has slowed so much that distant supernovae should look brighter than they do. Add dark energy.`
        : `Too much: now they should look fainter than they do.`;
    if (ok && t.goal === 'match') t.done();
  };
  const s = slider('Dark energy’s share', 0, 0.9, 0.01, de, (v) => `${Math.round(v * 100)}%`, (v) => { de = v; paint(); }, 'model');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Distant exploding white dwarfs turned out fainter, so farther away, than a slowing expansion allows. What does that say? Guess first.',
    options: ['The expansion is slowing faster than expected', 'The expansion is speeding up', 'The expansion has stopped'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}The gray line is a universe of matter alone, slowing down. Add dark energy until the prediction runs through the measurements.`;
    },
  });
  return f.node;
});

// ---- The expansion history (a still) ---------------------------------------------------------

/** The universe's size against time, today's size 1, for dark-energy share `de` and an expansion rate of 20.8 km/s per million ly (the afterglow's value): [billions of years since the start, size]. */
export function history(de: number): [number, number][] {
  const hubbleTime = 9.461e18 / 20.8 / 3.156e7 / 1e9; // Gyr
  const out: [number, number][] = [];
  let tt = 0;
  let prev = 1e-4;
  for (let a = 1e-4; a <= 2.2; a *= 1.002) {
    // dt = da / (a·H(a)), with H(a) = H0·sqrt(matter/a³ + de)
    const h = Math.sqrt((1 - de) / a ** 3 + de);
    tt += ((a - prev) / (a * h)) * hubbleTime;
    prev = a;
    out.push([tt, a]);
  }
  return out;
}

// What it is for: seeing the two parts of the story, slowing and then speeding
// up, and why dark energy makes the universe older than matter alone would.
export const historyStill = () => {
  const H = 300;
  const s = LOOK.still(W, H);
  const real = history(0.69);
  const slow = history(0);
  const born = (h: readonly [number, number][]) => h.reduce((b, p) => (Math.abs(p[1] - 1) < Math.abs(b[1] - 1) ? p : b))[0];
  /** Counted from today, which both universes share: today's size, growing at today's rate. */
  const fromNow = (h: [number, number][]): Pt[] => { const now = born(h); return [[-now, 0] as Pt, ...h.map(([gyr, a]) => [gyr - now, a] as Pt)].filter(([x, a]) => x <= 10 && a <= 2); };
  const [solid, dashed] = [fromNow(real), fromNow(slow)];
  // Speeding up begins when matter has thinned to twice the density of dark energy.
  const turn = solid.reduce((b, p) => (Math.abs(p[1] - (0.31 / 1.38) ** (1 / 3)) < Math.abs(b[1] - (0.31 / 1.38) ** (1 / 3)) ? p : b));
  const c = axes(LOOK, { x: 32, y: 60, w: 354, h: 190, across: { from: -14, to: 10, marks: [[-10, '−10'], [-5, '−5'], [0, 'today'], [5, '+5'], [10, '+10']], name: 'billions of years from today' }, up: { from: 0, to: 2, marks: [0, 1, 2] } });
  const rose = LOOK.deep(COL.model);
  s.svg.append(
    LOOK.ink(14, 24, 'The size of the universe', { as: 'title' }), LOOK.soft(14, 42, 'today’s size is 1'), ...c.ground,
    svg('rect', { x: c.X(turn[0]), y: 60, width: 386 - c.X(turn[0]), height: 190, fill: COL.model, opacity: 0.1 }),
    line(c.X(turn[0]), 60, c.X(turn[0]), 250, rose, 1.2, { 'stroke-dasharray': '4 4' }),
    LOOK.ink(c.X(turn[0]) - 8, 78, 'slowing', { anchor: 'end' }), LOOK.ink(c.X(turn[0]) + 8, 78, 'speeding up', { color: rose }),
    c.curve(dashed, INKS.soft, 2, '6 4'), c.curve(solid, rose, 3),
    c.dot(...turn, rose, 4), c.dot(0, 1, INKS.ink, 5),
    LOOK.ink(c.X(0) - 9, c.Y(1) - 8, 'now', { anchor: 'end', edge: LOOK.paper[0] }),
    line(c.X(1.8), c.Y(1.13), c.X(3.4), c.Y(0.78), INKS.soft, 1.1), LOOK.soft(c.X(1.6), c.Y(0.68), 'matter only:', { edge: LOOK.paper[0] }), LOOK.soft(c.X(1.6), c.Y(0.68) + 15, 'always slowing', { edge: LOOK.paper[0] }),
    ...[`starts ${born(real).toFixed(1)}`, 'billion', 'years ago'].map((s, i) => LOOK.ink(38, c.Y(0.72) + i * 15, s, { color: rose, edge: LOOK.paper[0] })),
    line(c.X(-born(slow)) + 2, 246, c.X(-born(slow)) + 34, 226, INKS.soft, 1.1), LOOK.soft(c.X(-born(slow)) + 38, 226, `starts only ${born(slow).toFixed(1)}`, { edge: LOOK.paper[0] }), LOOK.soft(c.X(-born(slow)) + 38, 241, 'billion years ago', { edge: LOOK.paper[0] }),
  );
  return { node: s.node };
};
