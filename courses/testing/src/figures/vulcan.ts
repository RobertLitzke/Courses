// Lesson 1, A planet found and a planet that wasn't: four ways to explain the
// extra turning of Mercury's orbit, each with what it predicts for Venus, the
// Earth and the Moon, and, for Vulcan, the mass and brightness it would need.

import { svg } from 'didactics/dom';
import { line, note, redraw, small } from 'didactics/draw';
import { segmented } from 'didactics/ui';
import { COL, figure, frame, sig, slider } from './kit';

const W = 400;
const ARCSEC = 180 * 3600 / Math.PI;

/** The bodies whose closest point turns, with orbits a century and distance from the Sun (AU). The Moon's is its perigee, turning round the Earth. */
export const BODIES = [
  { name: 'Mercury', orbits: 415.2, a: 0.387, seen: 43.0 },
  { name: 'Venus', orbits: 162.6, a: 0.723, seen: 8.6 },
  { name: 'Earth', orbits: 100.0, a: 1.0, seen: 3.8 },
  { name: 'Moon', orbits: 1325.6, a: 0, seen: 1.9 },
] as const;

/** Einstein's 1915 law: the extra turning, seconds of arc a century (the Moon's is de Sitter's geodetic turning). */
const EINSTEIN = [43.0, 8.6, 3.8, 1.9];

/** Extra turning a century, seconds of arc, if gravity fell off as distance to the power 2 + `delta` (Hall's exponent): pi * delta a turn, for every body alike. */
export const hallTurning = (delta: number) => BODIES.map((b) => Math.PI * delta * b.orbits * ARCSEC);

/** The exponent that gives Mercury its 43 seconds a century. */
export const HALL_DELTA = (43.0 / ARCSEC) / (Math.PI * BODIES[0].orbits);

/** A Vulcan circling at `r` AU, as a ring averaged over its orbit, pulls each planet outside it so that its orbit turns (3pi/2)(m/M)(r/a)^2 a turn. The mass (in Suns) that gives Mercury its 43 seconds. */
export const vulcanMass = (r: number) => (43.0 / ARCSEC / BODIES[0].orbits) / (1.5 * Math.PI * (r / BODIES[0].a) ** 2);

/** The extra turning Vulcan at `r` AU gives each body, seconds of arc a century. An inner mass barely touches the Moon's orbit round the Earth. */
export const vulcanTurning = (r: number) => {
  const m = vulcanMass(r);
  return BODIES.map((b) => (b.a ? 1.5 * Math.PI * m * (r / b.a) ** 2 * b.orbits * ARCSEC : 0));
};

const EARTH = 3.003e-6;
const MERCURY_MASS = 0.0553;

/** How bright Vulcan at `r` AU would look, as a magnitude: a rock like Mercury, scaled to the mass it needs, seen from about 1 AU half lit, taking Mercury at the same distance and phase as magnitude 0. */
export const vulcanMagnitude = (r: number) => {
  const size = (vulcanMass(r) / EARTH / MERCURY_MASS) ** (1 / 3);
  const flux = size * size * (BODIES[0].a / r) ** 2;
  return -2.5 * Math.log10(flux);
};

/** The faintest an object near the eclipsed Sun could be and still show on the Lick plates of 1901 to 1908. */
export const SEARCH_LIMIT = 8;

type Fix = 'vulcan' | 'hall' | 'dust' | 'einstein';
const FIXES: { value: Fix; label: string }[] = [
  { value: 'vulcan', label: 'Vulcan' },
  { value: 'hall', label: 'Hall' },
  { value: 'dust', label: 'Dust' },
  { value: 'einstein', label: 'Einstein' },
];

export const fixMercuryFigure = figure(['all-four'], (_ctx, t) => {
  const H = 250;
  const f = frame(W, H, 5);
  const g = svg('g');
  f.svg.append(g);
  let fix: Fix = 'vulcan';
  let r = 0.2;
  let delta = HALL_DELTA;
  const tried = new Set<Fix>([fix]);
  // Bars: seconds of arc a century, 0 to 50 across 110..370.
  const MAX = 50;
  const x0 = 110;
  const xs = (v: number) => x0 + (Math.min(v, MAX) / MAX) * 260;
  const predicted = (): number[] =>
    fix === 'vulcan' ? vulcanTurning(r) : fix === 'hall' ? hallTurning(delta) : fix === 'dust' ? [43.0, 8.6, 3.8, 0] : EINSTEIN;
  const colour = () => (fix === 'vulcan' || fix === 'dust' ? COL.unseen : fix === 'hall' ? COL.law : COL.einstein);
  const paint = () => {
    const p = predicted();
    const parts: SVGElement[] = [svg('rect', { width: W, height: H, fill: COL.paper })];
    parts.push(note(14, 20, 'Extra turning a century, beyond Newton with known masses', { bold: true }));
    for (const v of [0, 10, 20, 30, 40, 50]) parts.push(line(xs(v), 34, xs(v), 206, COL.grid, 1), small(xs(v), 220, `${v}″`, { anchor: 'middle', soft: true }));
    BODIES.forEach((b, i) => {
      const y = 44 + i * 42;
      parts.push(note(14, y + 16, b.name === 'Moon' ? 'Moon (perigee)' : b.name, { bold: true }));
      parts.push(svg('rect', { x: x0, y, width: Math.max(0, xs(p[i]) - x0), height: 14, fill: colour(), opacity: 0.85 }));
      if (fix === 'dust' && b.a) parts.push(small(x0 + 4, y + 11, 'set to fit', { fill: '#fff', bold: true }));
      if (p[i] > MAX) parts.push(small(xs(MAX) - 4, y + 11, `${Math.round(p[i])}″, off the scale`, { anchor: 'end', fill: '#fff', bold: true }));
      // What is observed: a black tick with the bar's own value beside it.
      parts.push(line(xs(b.seen), y - 4, xs(b.seen), y + 30, COL.seen, 2.5), small(xs(b.seen) + 3, y + 28, `seen ${b.seen}″`, { soft: true }));
      const miss = Math.abs(p[i] - b.seen);
      if (miss > 3) parts.push(small(xs(Math.min(p[i], MAX)) + (p[i] > MAX ? -4 : 4), y + 11, p[i] > MAX ? '' : '✗', { fill: COL.bad, bold: true, anchor: p[i] > MAX ? 'end' : undefined }));
    });
    parts.push(small(14, 238, 'Black ticks: what is observed today. Bars: what the fix predicts. ″: seconds of arc.', { soft: true }));
    redraw(g, ...parts);
    if (fix === 'vulcan') {
      const m = vulcanMass(r) / EARTH;
      const mag = vulcanMagnitude(r);
      f.readout.textContent = `A Vulcan ${sig(r, 2)} AU from the Sun needs ${sig(m, 2)} Earth masses (${sig(m / MERCURY_MASS, 2)} times Mercury) to turn Mercury’s orbit 43″ a century. It would shine at about magnitude ${sig(mag, 2)}, ${mag < SEARCH_LIMIT ? `far brighter than the magnitude ${SEARCH_LIMIT} the eclipse plates reached. It would have been found.` : 'faint enough to hide.'} Closer in, it must be heavier.`;
    } else if (fix === 'hall') {
      const ok = Math.abs(p[0] - 43) < 3;
      f.readout.textContent = `Gravity falling off as distance to the power 2 + ${sig(delta * 1e7, 3)} ten-millionths. ${ok ? 'Mercury fits, but every orbit now turns the same amount each time round, and the Moon goes round 1,326 times a century: its perigee would turn about ' + Math.round(p[3]) + '″ too fast. The Moon’s motion ruled it out.' : 'Find the exponent that gives Mercury its 43″.'}`;
    } else if (fix === 'dust') {
      f.readout.textContent = 'Seeliger’s dust: clouds round the Sun, as heavy as needed, wherever needed. He set their masses and tilts to match Mercury and the smaller misfits of other planets at once. It fits everything because it was built to, and it predicts nothing that could be checked.';
    } else {
      f.readout.textContent = 'Einstein’s 1915 law, with nothing adjusted. It gives Mercury 43″, Venus and the Earth their smaller amounts, and the Moon almost nothing. The numbers came out of the theory; none was put in to fit.';
    }
    if (tried.size === 4 && t.goal === 'all-four') t.done();
  };
  const sr = slider('Vulcan’s distance from the Sun', 0.05, 0.35, 0.01, r, (v) => `${sig(v, 2)} AU`, (v) => { r = v; paint(); }, 'unseen');
  const sd = slider('Hall’s exponent, 2 plus', 0, 3, 0.01, delta * 1e7, (v) => `${sig(v, 3)} × 10⁻⁷`, (v) => { delta = v * 1e-7; paint(); }, 'law');
  const show = () => {
    sr.node.style.display = fix === 'vulcan' ? '' : 'none';
    sd.node.style.display = fix === 'hall' ? '' : 'none';
  };
  f.controls.append(
    segmented(FIXES, fix, (v) => { fix = v; tried.add(v); show(); paint(); }),
    sr.node,
    sd.node,
  );
  show();
  paint();
  return f.node;
});
