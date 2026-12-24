// Lesson 20, Everything is running away: a patch of galaxies stretching, seen
// from any of them as home; and the expansion rate turned into an age, against
// the age of the Earth's rocks.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { bar, galaxy, oneOf, sky } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { edge, GOLD, INKS, LOOK } from './look';

const W = 400;

/** The age, years, of a universe that has always expanded at `rate` km/s per million light years (one over the rate). */
export const ageFromRate = (rate: number) => 9.461e18 / rate / 3.156e7;

/** Hubble's 1929 rate and today's, km/s per million light years. */
export const HUBBLE_1929 = 153;
export const TODAY = 21.5;

/** A patch of galaxies, scattered on a jittered grid. */
const rnd = makeRng(1929);
const GALAXIES = Array.from({ length: 30 }, (_, i) => {
  const gx = (i % 6) - 2.5;
  const gy = Math.floor(i / 6) - 2;
  return [gx * 30 + (rnd() - 0.5) * 14, gy * 30 + (rnd() - 0.5) * 14] as [number, number];
});
/** The three galaxies the reader may call home. */
const HOMES = [14, 0, 23];

export const expansionFigure = figure(['centre'], (_ctx, t) => {
  const f = LOOK.frame(W, 268, 4, LOOK.dusk);
  const g = svg('g');
  const id = 'patch-window';
  const [px0, py0, pw, ph] = [14, 38, 212, 216];
  const chart = axes(LOOK, { x: 256, y: 58, w: 132, h: 162, dusk: true, across: { from: 0, to: 150, marks: [], name: 'distance from home' }, up: { from: 0, to: 90, marks: [] } });
  f.svg.append(
    sky(W, 268, 20, 0), LOOK.cream(14, 24, 'A patch of the universe, stretching', { as: 'title' }),
    svg('clipPath', { id }, svg('rect', { x: px0, y: py0, width: pw, height: ph })),
    svg('rect', { x: px0, y: py0, width: pw, height: ph, fill: '#000000', opacity: 0.2, stroke: INKS.pale, 'stroke-width': 0.8 }),
    ...chart.ground, LOOK.cream(256, 50, 'speed away'), svg('path', { d: 'M256,58V220', stroke: INKS.cream, 'stroke-width': 1.3 }), g,
  );
  let stretch = 1.4;
  let home = 0;
  const seen = new Set<number>([0]);
  let guessed = false;
  const paint = () => {
    const [hx0, hy0] = GALAXIES[HOMES[home]];
    const [patch, plot]: [SVGElement[], SVGElement[]] = [[], []];
    // Left: places as seen from home, before (faint) and after stretching.
    const [cx, cy, k] = [px0 + pw / 2, py0 + ph / 2, 0.78];
    const far: [number, number][] = [];
    for (const [i, [x, y]] of GALAXIES.entries()) {
      const [bx, by] = [cx + (x - hx0) * k, cy + (y - hy0) * k];
      const [ax, ay] = [cx + (x - hx0) * k * stretch, cy + (y - hy0) * k * stretch];
      const at = HOMES.indexOf(i);
      if (at === home) continue;
      const go = Math.hypot(ax - bx, ay - by);
      patch.push(svg('circle', { cx: bx, cy: by, r: 2, fill: INKS.pale, opacity: 0.6 }));
      if (go > 15) patch.push(arrow(bx, by, ax - ((ax - bx) / go) * 9, ay - ((ay - by) / go) * 9, INKS.pale, 1.1));
      patch.push(galaxy(ax, ay, 8, '#c9d4ff', 0.55, (i * 47) % 180));
      // Its letter, on whichever side has room; none once it has gone out of the window.
      const right = ax + 22 < px0 + pw;
      if (at >= 0 && ax > px0 && ax < px0 + pw) patch.push(LOOK.cream(ax + (right ? 9 : -9), ay - 6, 'ABC'[at], { edge: LOOK.dusk[0], anchor: right ? 'start' : 'end' }));
      const d = Math.hypot(x - hx0, y - hy0);
      far.push([d, d * (stretch - 1)]);
    }
    patch.push(galaxy(cx, cy, 12, GOLD, 0.55, -20), LOOK.cream(cx, cy + 22, `home: ${'ABC'[home]}`, { anchor: 'middle', color: GOLD, edge: LOOK.dusk[0] }));
    // Right: each one's speed away from home against its distance from home.
    plot.push(chart.curve([[0, 0], [150, 150 * (stretch - 1)]], INKS.pale, 1.2, '4 3'), ...far.filter(([d, v]) => d < 150 && v < 90).map(([d, v]) => chart.dot(d, v, '#c9d4ff', 3.6)));
    const parts = [svg('g', { 'clip-path': `url(#${id})` }, ...patch), ...plot, chart.dot(0, 0, GOLD, 5)];
    redraw(g, ...parts);
    if (!guessed) return;
    if (stretch < 1.01) f.readout.textContent = 'Nothing has moved yet. Stretch the patch.';
    else f.readout.textContent = `From galaxy ${'ABC'[home]}, every other galaxy is moving away, and the further it is, the faster: a straight line. ${seen.size < 3 ? 'Try another home.' : 'Every home sees the same. There is no centre.'}`;
    if (seen.size === 3 && t.goal === 'centre') t.done();
  };
  const s = slider('How much the patch stretches', 1, 1.6, 0.01, stretch, (v) => `${Math.round((v - 1) * 100)}% wider`, (v) => { stretch = v; paint(); }, 'light');
  const homes = oneOf(['Home: galaxy A', 'Home: galaxy B', 'Home: galaxy C'], 0, (i) => { home = i; seen.add(home); paint(); });
  f.controls.append(s.node, homes.node);
  paint();
  guessFirst(t, f, {
    ask: 'Nearly every galaxy is moving away from us, and the further it is, the faster it goes. Does that put us at the centre? Guess first.',
    options: ['Yes, we must be at the centre', 'No: every galaxy would see the same', 'Only if the universe has an edge'],
    answer: 1,
    sliders: [s],
    buttons: homes.buttons,
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Stretch the patch, then pick a different galaxy to call home, and another.`;
    },
  });
  return f.node;
});

// ---- From rate to age (live) -----------------------------------------------------------------

export const ageFigure = figure(['age'], (_ctx, t) => {
  const f = LOOK.frame(W, 254, 5);
  const g = svg('g');
  const [x0, wide] = [14, 372];
  /** Billions of years ago, along the bars: 0 to 32, enough for the slowest rate. */
  const bx = (gyr: number) => (gyr / 32) * wide;
  const [EARTH, CRYSTALS] = [4.54, 4.4];
  f.svg.append(
    LOOK.ink(14, 24, 'Run the expansion back at this rate', { as: 'title' }),
    LOOK.soft(14, 41, 'How long ago was everything together?'),
    LOOK.ink(14, 116, `the Earth, ${EARTH} billion years`), bar(x0, 122, wide, 15, EARTH / 32, COL.earth),
    LOOK.ink(14, 161, `its oldest crystals, ${CRYSTALS} billion years`), bar(x0, 167, wide, 15, CRYSTALS / 32, INKS.soft),
    edge(x0, x0 + wide, 200, wide / 16),
    ...[0, 8, 16, 24, 32].map((v) => LOOK.soft(x0 + bx(v), 221, String(v), { anchor: v === 0 ? 'start' : v === 32 ? 'end' : 'middle' })),
    LOOK.soft(386, 238, 'billions of years', { anchor: 'end' }),
    g,
  );
  let rate = HUBBLE_1929;
  let guessed = false;
  const paint = () => {
    const age = ageFromRate(rate);
    const gyr = age / 1e9;
    const young = gyr < EARTH;
    const parts: SVGElement[] = [
      LOOK.ink(14, 68, `the universe, ${sig(gyr, 2)} billion years`, young ? { color: LOOK.deep(COL.bad) } : {}),
      bar(x0, 74, wide, 20, gyr / 32, young ? LOOK.deep(COL.bad) : COL.light),
      // The Earth's age, carried up to the universe's bar: the line it has to pass.
      svg('path', { d: `M${x0 + bx(EARTH)},72V98M${x0 + bx(EARTH)},120V141M${x0 + bx(EARTH)},165V200`, stroke: INKS.ink, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }),
      ...(young ? [LOOK.ink(x0 + bx(EARTH) + 10, 89, 'younger than the rocks in it', { color: LOOK.deep(COL.bad) })] : []),
    ];
    redraw(g, ...parts);
    if (!guessed) return;
    const ok = rate >= 20 && rate <= 23;
    f.readout.textContent = ok
      ? `Galaxies a million light years further away recede about ${sig(rate, 3)} km/s faster: a universe about ${sig(age / 1e9, 2)} billion years old (the careful figure, allowing for how the rate has changed, is 13.8). Plenty of time for the rocks.`
      : `At ${sig(rate, 3)} km/s per million light years, the universe is about ${sig(age / 1e9, 2)} billion years old. ${rate > 23 ? 'Bigger distances mean a slower rate. Bring it down to today’s measured value, between 20 and 23.' : 'Too slow: today’s measurements are between 20 and 23.'}`;
    if (ok && t.goal === 'age') t.done();
  };
  const s = slider('Expansion rate', 10, 160, 0.5, rate, (v) => `${sig(v, 3)} km/s per million ly`, (v) => { rate = v; paint(); }, 'light');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Hubble’s 1929 expansion rate made the universe about 2 billion years old, younger than the Earth’s rocks. What was wrong? Guess first.',
    options: ['The ages of the rocks', 'Hubble’s distances to the galaxies', 'The idea that the universe is expanding'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}His distances were too small, so his rate was too fast. Slow the rate to today’s value and watch the age.`;
    },
  });
  return f.node;
});
