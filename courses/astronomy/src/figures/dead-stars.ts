// Lesson 15, Stars that shouldn't exist: a white dwarf that gets smaller as
// it gets heavier, until it collapses at Chandrasekhar's limit; and two to a
// rung, why squeezing electrons into less room makes them push back.

import { svg } from 'didactics/dom';
import { arrow, line, redraw } from 'didactics/draw';
import { bar, sky } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { edge, GOLD, INKS, LOOK, orb } from './look';

const W = 400;

/** Chandrasekhar's limit, Suns. */
export const LIMIT = 1.44;

/** A cold white dwarf's radius, in Earth radii, for `m` Suns (Nauenberg's fit); 0 at and above the limit. */
export function dwarfRadius(m: number): number {
  const x = m / LIMIT;
  if (x >= 1) return 0;
  return 1.22 * Math.sqrt(x ** (-2 / 3) - x ** (2 / 3));
}

/** Tonnes in a teaspoon (5 millilitres) of a white dwarf of `m` Suns. */
export function teaspoon(m: number): number {
  const r = dwarfRadius(m) * 6.371e6;
  const rho = (m * 1.989e30) / ((4 / 3) * Math.PI * r ** 3);
  return (rho * 5e-6) / 1000;
}

/**
 * How fast the most energetic electrons move, as a share of light's speed, at
 * the white dwarf's average density: their momentum grows as the cube root of
 * the density, and their speed creeps up towards light's.
 */
export function electronSpeed(m: number): number {
  const r = dwarfRadius(m) * 6.371e6;
  if (r === 0) return 1;
  const rho = (m * 1.989e30) / ((4 / 3) * Math.PI * r ** 3);
  const x = (rho / 1.95e9) ** (1 / 3);
  return x / Math.sqrt(1 + x * x);
}

// ---- Heavier is smaller (live) --------------------------------------------------------------

export const dwarfFigure = figure(['limit'], (_ctx, t) => {
  const f = LOOK.frame(W, 304, 4, LOOK.dusk);
  const g = svg('g');
  let m = 0.6;
  let guessed = false;
  /** The Earth's radius on the page; everything in the top half is to this scale. */
  const unit = 33;
  const [dx, ex, cy] = [130, 326, 122];
  const [b0, long] = [14, 372];
  f.svg.append(
    sky(W, 304, 8, 22),
    LOOK.cream(14, 24, 'A cold white dwarf, and the Earth', { as: 'title' }),
    svg('circle', { cx: ex, cy, r: unit + 3, fill: 'none', stroke: '#9fd0ff', 'stroke-width': 3, opacity: 0.25 }), orb(ex, cy, unit, COL.earth, -50),
    LOOK.cream(ex, cy + unit + 20, 'the Earth', { anchor: 'middle' }), LOOK.pale(ex, cy + unit + 35, 'to the same scale', { anchor: 'middle' }),
    LOOK.cream(14, 240, 'Its fastest electrons'),
    edge(b0, b0 + long, 264, long / 10),
    LOOK.pale(b0, 285, 'still'), LOOK.pale(b0 + long / 2, 285, 'half light’s speed', { anchor: 'middle' }), LOOK.pale(b0 + long, 285, 'light’s speed', { anchor: 'end' }),
    g,
  );
  const paint = () => {
    const r = dwarfRadius(m);
    const v = electronSpeed(m);
    const parts: SVGElement[] = [];
    // The size it began at, kept to compare.
    if (m > 0.62) parts.push(svg('circle', { cx: dx, cy, r: dwarfRadius(0.6) * unit, fill: 'none', stroke: INKS.pale, 'stroke-width': 1.1, 'stroke-dasharray': '4 3' }), LOOK.pale(dx, cy + dwarfRadius(0.6) * unit + 15, 'at 0.6 Suns', { anchor: 'middle' }));
    if (r > 0) {
      const R = r * unit;
      parts.push(svg('circle', { cx: dx, cy, r: R + 9, fill: '#dfe8ff', opacity: 0.1 }), svg('circle', { cx: dx, cy, r: R + 4, fill: '#dfe8ff', opacity: 0.2 }), orb(dx, cy, R, '#dfe8ff', -50));
      if (m < 0.58) parts.push(svg('circle', { cx: dx, cy, r: dwarfRadius(0.6) * unit, fill: 'none', stroke: INKS.soft, 'stroke-width': 1.1, 'stroke-dasharray': '4 3' }), LOOK.ink(dx, cy + dwarfRadius(0.6) * unit - 7, 'at 0.6 Suns', { anchor: 'middle', as: 'note' }));
    } else {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        parts.push(arrow(dx + 40 * Math.cos(a), cy + 40 * Math.sin(a), dx + 13 * Math.cos(a), cy + 13 * Math.sin(a), GOLD, 1.8));
      }
      parts.push(svg('circle', { cx: dx, cy, r: 9, fill: GOLD, opacity: 0.4 }), svg('circle', { cx: dx, cy, r: 3.4, fill: '#ffffff' }));
    }
    parts.push(
      LOOK.cream(dx, 216, r > 0 ? `white dwarf of ${sig(m, 3)} Suns` : 'collapsing', { anchor: 'middle', edge: LOOK.dusk[1], ...(r > 0 ? {} : { color: GOLD }) }),
      bar(b0, 247, long, 14, v, v > 0.9 ? LOOK.lit(COL.cool) : GOLD, true),
      LOOK.cream(b0 + long, 240, `${v >= 1 ? 100 : Math.round(v * 100)}% of light’s speed`, { anchor: 'end' }),
    );
    redraw(g, ...parts);
    if (!guessed) return;
    if (r === 0) {
      f.readout.textContent = `At ${sig(m, 3)} Suns no white dwarf can exist. The electrons are already as close to light’s speed as they can get, so squeezing harder can’t make them push harder, and gravity wins.`;
      if (t.goal === 'limit') t.done();
      return;
    }
    f.readout.textContent = `${sig(m, 2)} Suns packed into ${sig(r, 2)} times the Earth’s width: a teaspoon of it weighs about ${sig(teaspoon(m), 2)} tonnes. ${m > 1.3 ? 'The electrons are nearly at light’s speed.' : 'More mass squeezes it smaller, not bigger.'}`;
  };
  const s = slider('Mass', 0.2, 1.5, 0.01, m, (v) => `${sig(v, 3)} Suns`, (v) => { m = v; paint(); }, 'light');
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'Pile more mass onto a white dwarf. What happens to its size? Guess first.',
    options: ['It grows, like a heap of sand', 'It gets smaller', 'It stays the same size'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Add mass and watch its size and its electrons. Keep going until something gives.`;
    },
  });
  return f.node;
});

// ---- Two to a rung (a still) ----------------------------------------------------------------

export const twoPerRungStill = () => {
  const s = LOOK.still(W, 286);
  const floor = 222;
  const blue = LOOK.deep(COL.hot);
  s.svg.append(LOOK.ink(14, 24, 'Eight electrons, two to a rung', { as: 'title' }), arrow(20, floor, 20, 48, INKS.soft, 1.4), LOOK.soft(28, 56, 'energy'));
  // Rungs as in a box with hard walls: the energy goes as the rung's number squared over the width squared.
  const box = (x: number, w: number, name: string, sub: string) => {
    s.svg.append(
      svg('rect', { x, y: 62, width: w, height: floor - 62, fill: '#ffffff', opacity: 0.45 }),
      svg('path', { d: `M${x},62V${floor}H${x + w}V62`, fill: 'none', stroke: INKS.ink, 'stroke-width': 2.4 }),
      LOOK.ink(x + w / 2, floor + 19, name, { anchor: 'middle' }), LOOK.soft(x + w / 2, floor + 34, sub, { anchor: 'middle' }),
    );
    for (let n = 1; n <= 4; n++) {
      const y = floor - 9.2 * n * n * (90 / w) ** 2;
      s.svg.append(line(x + 4, y, x + w - 4, y, n === 4 ? INKS.ink : '#7f8fb0', n === 4 ? 1.8 : 1.2));
      for (const k of [-1, 1]) s.svg.append(svg('circle', { cx: x + w / 2 + k * 9, cy: y - 1, r: 4.2, fill: n === 4 ? COL.planet : blue, stroke: '#ffffff', 'stroke-width': 1 }));
    }
    return floor - 9.2 * 16 * (90 / w) ** 2;
  };
  const [a, b] = [box(56, 162, 'roomy', 'low rungs, slow'), box(272, 90, 'squeezed', 'rungs spread apart')];
  s.svg.append(
    svg('path', { d: `M220,${a}L270,${b}`, stroke: LOOK.deep(COL.planet), 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }),
    LOOK.ink(137, a - 14, 'top pair', { anchor: 'middle', color: LOOK.deep(COL.planet) }),
    LOOK.ink(317, b - 21, 'top pair: much faster', { anchor: 'middle', color: LOOK.deep(COL.planet) }),
    LOOK.soft(14, 278, 'No third electron fits on a rung, so squeezing pushes them up.'),
  );
  return { node: s.node };
};
