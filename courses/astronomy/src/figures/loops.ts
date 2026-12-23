// Lesson 2, Planets that loop backwards: Kepler's ellipse with its equal areas,
// and how thin the oval was that eight minutes of arc turned on. The backward
// loop itself is in retrograde.ts.

import { svg } from 'didactics/dom';
import { redraw, type P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { stir } from '../../../../models/diagram-art/src/stage';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { INKS, LOOK, orb, sunHalo } from './look';

const W = 400;
const TAU = Math.PI * 2;

// ---- Kepler's ellipse ----------------------------------------------------------------------

/** Kepler's equation, M = E − e sin E, solved for E. */
export function eccentricAnomaly(m: number, e: number): number {
  let x = e > 0.8 ? Math.PI : m;
  for (let k = 0; k < 50; k++) x -= (x - e * Math.sin(x) - m) / (1 - e * Math.cos(x));
  return x;
}

/** Speed nearest the Sun over speed farthest from it. */
export const speedRatio = (e: number) => (1 + e) / (1 - e);

// What it is for: working out what equal areas mean for speed: a short, wide
// slice near the Sun and a long, thin one far off take the same time, so the
// planet has to hurry near the Sun.
export const ellipseFigure = figure(['fast-near'], (ctx, t) => {
  const H = 326;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  const planet = svg('g', {}, orb(0, 0, 8, COL.planet, 90));
  let e = 0.3;
  let guessed = false;
  /** How far through its year the planet is, 0 to 1 from nearest the Sun. */
  let year = 0;
  const A = 128;
  const N = 12;
  const mid = () => 200;
  const pos = (m: number): P => {
    const ea = eccentricAnomaly(m, e);
    return [mid() + A * Math.cos(ea), 166 - A * Math.sqrt(1 - e * e) * Math.sin(ea)];
  };
  const place = () => { const [x, y] = pos(year * TAU); planet.setAttribute('transform', `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${((Math.atan2(166 - y, mid() + A * e - x) * -180) / Math.PI).toFixed(1)})`); };
  f.svg.append(g, planet);
  const paint = () => {
    const sun: P = [mid() + A * e, 166];
    const ring = Array.from({ length: 121 }, (_, i): P => [mid() + A * Math.cos((i / 120) * TAU), 166 - A * Math.sqrt(1 - e * e) * Math.sin((i / 120) * TAU)]);
    const slice = (k: number): P[] => [sun, ...Array.from({ length: 61 }, (_, i) => pos(((k + (i / 60) ** (k ? 1 : 2)) / N) * TAU))];
    // The two slices to compare: the first after nearest the Sun, and the first after farthest.
    const pick = (k: number) => k === 0 || k === N / 2;
    redraw(g,
      LOOK.ink(14, 24, guessed ? 'Twelve equal times, twelve equal areas' : 'A stretched orbit', { as: 'title' }),
      ...(guessed ? Array.from({ length: N }, (_, k) => svg('path', { d: pathOf(slice(k), true), fill: pick(k) ? COL.light : COL.orbit, 'fill-opacity': pick(k) ? 0.62 : k % 2 ? 0.26 : 0.1, stroke: INKS.soft, 'stroke-width': 0.6 })) : []),
      svg('path', { d: pathOf(ring, true), fill: 'none', stroke: INKS.ink, 'stroke-width': 1.3 }),
      ...(guessed ? Array.from({ length: N }, (_, k) => pos((k / N) * TAU)).map(([x, y]) => svg('circle', { cx: x, cy: y, r: 3.6, fill: COL.planet, stroke: '#ffffff', 'stroke-width': 1 })) : []),
      // The way it goes in one of those times, near and far.
      ...(guessed ? [0, N / 2].map((k) => svg('path', { d: pathOf(slice(k).slice(1)), fill: 'none', stroke: LOOK.deep(COL.planet), 'stroke-width': 4.4 })) : []),
      sunHalo(...sun, 8), svg('circle', { cx: sun[0], cy: sun[1], r: 8, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }),
      LOOK.ink(sun[0] - (e > 0.6 ? 14 : 0), sun[1] + (e > 0.6 ? 4 : 26), 'Sun', { anchor: e > 0.6 ? 'end' : 'middle', edge: LOOK.paper[0] }),
      ...(guessed ? [LOOK.soft(14, H - 12, 'Dots: the planet at each twelfth of its year.')] : []),
    );
    place();
    const r = speedRatio(e);
    const like = e < 0.03 ? ' (the Earth’s orbit is about 0.017: almost a circle)' : Math.abs(e - 0.093) < 0.02 ? ' (Mars, which gave Kepler his ellipse)' : Math.abs(e - 0.21) < 0.02 ? ' (Mercury)' : e > 0.6 ? ' (like a comet’s)' : '';
    f.readout.textContent = e < 0.01
      ? 'A circle: the planet moves at one steady speed, and the twelve slices are identical.'
      : `Eccentricity ${e.toFixed(2)}${like}. The planet covers each slice in the same time, so near the Sun, where the slices are short and wide, it moves ${sig(r, r < 2 ? 3 : 2)} times as fast as at the far end.`;
    if (e >= 0.5 && t.goal === 'fast-near') t.done();
  };
  // The planet goes round while the reader plays, a year every four seconds, then rests.
  const run = stir(f.svg, ctx, (dt) => {
    if (!guessed) return;
    year = (year + dt / 4) % 1;
    place();
  }, 8);
  const s = slider('How stretched (eccentricity)', 0, 0.9, 0.01, e, (v) => v.toFixed(2), (v) => { e = v; run.wake(); paint(); }, 'planet');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'A planet on a stretched orbit: where does it move fastest? Guess first.',
    options: ['Nearest the Sun', 'Farthest from the Sun', 'At the same speed all the way round'],
    answer: 0, reveal: 'done',
    sliders: [s],
    after: () => { guessed = true; run.wake(); paint(); },
  });
  return f.node;
});

// ---- Kepler's eight minutes: squeezing the circle --------------------------------------------

/** Mars's eccentricity: how far the Sun sits from the middle of the orbit, as a fraction of its radius. */
const MARS_E = 0.093;

/**
 * Mars's direction from the Sun, radians from perihelion, at each of `n`
 * equal steps through its year, for an orbit squeezed to `b` of its width
 * (1: Kepler's circle) with the Sun MARS_E off center and the planet obeying
 * the area rule about the Sun.
 */
function marsLongitudes(b: number, n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const m = (i / n) * TAU;
    // The area swept from perihelion is b/2 (E - e sin E), out of pi b: Kepler's equation.
    let ea = m;
    for (let k = 0; k < 30; k++) ea -= (ea - MARS_E * Math.sin(ea) - m) / (1 - MARS_E * Math.cos(ea));
    out.push(Math.atan2(b * Math.sin(ea), Math.cos(ea) - MARS_E));
  }
  return out;
}
const STEPS = 240;
const TRUE_MARS = marsLongitudes(Math.sqrt(1 - MARS_E * MARS_E), STEPS);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** How far the model's Mars is from the true one through the year, arcminutes (positive: model ahead). */
export const marsMiss = (squeeze: number) => marsLongitudes(1 - squeeze / 100, STEPS).map((l, i) => (wrap(l - TRUE_MARS[i]) * 180 * 60) / Math.PI);

// What it is for: working out how small a change of shape Kepler was after:
// under half a percent off a circle, seen only because Tycho was so good.
export const squeezeFigure = figure(['ellipse'], (_ctx, t) => {
  const H = 270;
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  /** The gap between circle and orbit, drawn this many times wider than it is. */
  const BLOW = 25;
  const [cx, cy, R] = [92, 142, 78];
  const rose = LOOK.deep(COL.model);
  const c = axes(LOOK, { x: 222, y: 62, w: 150, h: 146, across: { from: 0, to: 1, marks: [[0, 'nearest'], [0.5, 'farthest'], [1, 'nearest']], name: 'one Mars year' }, up: { from: -10, to: 10, marks: [[-10, '−10′'], [0, '0'], [10, '+10′']] } });
  f.svg.append(
    LOOK.ink(14, 24, 'Mars’s orbit', { as: 'title' }), LOOK.ink(196, 24, 'How far the model misses', { as: 'title' }), LOOK.soft(196, 41, 'minutes of arc, ahead or behind'),
    ...c.ground, c.between([[0, 2], [1, 2]], [[0, -2], [1, -2]], COL.good, 0.3), svg('rect', { x: 290, y: H - 21, width: 14, height: 10, fill: COL.good, opacity: 0.4 }), LOOK.ink(309, H - 12, 'Tycho’s ±2′', { color: LOOK.deep(COL.good) }),
    svg('path', { d: `M222,${c.Y(0)}h150`, stroke: INKS.ink, 'stroke-width': 1 }),
    svg('circle', { cx, cy, r: R, fill: 'none', stroke: INKS.soft, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }), g,
    sunHalo(cx + R * MARS_E, cy, 6), svg('circle', { cx: cx + R * MARS_E, cy, r: 6, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }), LOOK.ink(cx + R * MARS_E, cy + 23, 'Sun', { anchor: 'middle' }),
    svg('path', { d: `M${cx - 5},${cy}h10M${cx},${cy - 5}v10`, stroke: INKS.soft, 'stroke-width': 1.2 }),
    LOOK.soft(14, H - 12, `squeeze drawn ${BLOW} times larger`),
  );
  let squeeze = 0;
  const paint = () => {
    const miss = marsMiss(squeeze);
    const worst = Math.max(...miss.map(Math.abs));
    redraw(g,
      svg('ellipse', { cx, cy, rx: R, ry: R * (1 - (BLOW * squeeze) / 100), fill: COL.planet, 'fill-opacity': 0.1, stroke: LOOK.deep(COL.planet), 'stroke-width': 2.4 }),
      c.curve(miss.map((m, i) => [i / (STEPS - 1), Math.max(-10, Math.min(10, m))]), rose, 2.6),
      LOOK.ink(14, 42, squeeze < 0.01 ? 'a circle' : `${squeeze.toFixed(2)}% narrower`, { color: LOOK.deep(COL.planet) }),
    );
    const fits = worst < 1;
    f.readout.textContent = squeeze < 0.01
      ? `Kepler's circle, with the Sun off center and the area rule: it runs ahead of Mars and then behind, missing by up to ${worst.toFixed(1)} minutes of arc between the nearest and farthest points. Tycho was good to about 2.`
      : fits
        ? `Squeezed ${squeeze.toFixed(2)}%, the model stays within ${worst.toFixed(1)}′ of Mars all year: this is an ellipse with the Sun at a focus. The sliver between it and the circle is so thin Kepler called it a lunula, a little moon.`
        : `Squeezed ${squeeze.toFixed(2)}%, the worst miss is ${worst.toFixed(1)} minutes of arc. ${worst > 2 ? 'Still outside Tycho’s error.' : 'Inside Tycho’s error, but it can be closer still.'}${squeeze > 0.6 ? ' Too far: now the model errs the other way.' : ''}`;
    if (fits && t.goal === 'ellipse') t.done();
  };
  const s = slider('Squeeze the circle', 0, 1, 0.01, 0, (v) => `${v.toFixed(2)}%`, (v) => { squeeze = v; paint(); }, 'planet');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Kepler’s circle missed Tycho’s Mars by up to 8 minutes of arc. Squeeze the circle into an oval to fix it. How much narrower must it be? Guess first.',
    options: ['Less than 1 percent', 'About 10 percent', 'About a third'],
    answer: 0, reveal: 'done',
    sliders: [s],
    after: (guess) => {
      paint();
      f.readout.textContent = `You guessed ${['less than 1 percent', 'about 10 percent', 'about a third'][guess]}. Squeeze the orbit until the rose line stays inside Tycho’s band.`;
    },
  });
  return f.node;
});
