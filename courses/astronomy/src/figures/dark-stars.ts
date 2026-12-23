// Lesson 18, Dark stars: squeeze the Earth or the Sun, keeping its mass, until
// light can't get away; the Earth's orbit round a Sun-mass black hole; and
// light cones tipping over near a horizon.

import { svg } from 'didactics/dom';
import { arrow, line, redraw } from 'didactics/draw';
import { glowLine, pathOf, type Pt } from '../../../../models/diagram-art/src/lines';
import { bar, oneOf, sky } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { BRASS, edge, GOLD, INKS, LOOK, orb, sunHalo } from './look';

const W = 400;
const G = 6.674e-11;
const C = 299792458;

export const BODIES = [
  { name: 'the Earth', kg: 5.972e24, m: 6.371e6 },
  { name: 'the Sun', kg: 1.989e30, m: 6.957e8 },
] as const;

/** Escape speed from the surface of a body of `kg` and radius `m` metres, as a share of light's speed. */
export const escapeShare = (kg: number, m: number) => Math.sqrt((2 * G * kg) / m) / C;
/** The radius, metres, at which escape needs light's speed: Michell's and Schwarzschild's size. */
export const horizon = (kg: number) => (2 * G * kg) / (C * C);

const size = (m: number) =>
  m >= 1000 ? `${sig(m / 1000, 3)} km` : m >= 1 ? `${sig(m, 3)} m` : m >= 0.01 ? `${sig(m * 100, 2)} cm` : `${sig(m * 1000, 2)} mm`;

// ---- Squeeze it (live) ----------------------------------------------------------------------

export const squashFigure = figure(['horizon'], (_ctx, t) => {
  const f = LOOK.frame(W, 296, 3, LOOK.dusk);
  const g = svg('g');
  let which = 0;
  let logR = Math.log10(BODIES[0].m);
  let guessed = false;
  const [cx, cy] = [104, 128];
  // The radius on a line that runs as the slider does, each step ten times the last.
  const [x0, x1, sy] = [14, 386, 246];
  const at = (m: number) => x0 + ((Math.log10(m) + 3) / 12) * (x1 - x0);
  const MARKS: [number, string][] = [[0.01, 'a marble'], [10, 'a house'], [1e4, 'a city'], [6.4e6, 'the Earth']];
  f.svg.append(
    sky(W, 296, 13, 20),
    LOOK.cream(14, 24, 'Same mass, smaller and smaller', { as: 'title' }),
    LOOK.cream(206, 72, 'Speed needed to escape'), LOOK.pale(386, 114, 'light’s speed', { anchor: 'end' }),
    LOOK.cream(284, 211, 'Radius,', { anchor: 'end' }), LOOK.pale(290, 211, 'by steps of ten'),
    edge(x0, x1, sy, (x1 - x0) / 12),
    ...MARKS.map(([m, name], i) => LOOK.pale(i === 3 ? 334 : at(m), sy + 38, name, { anchor: 'middle' })),
    svg('path', { d: MARKS.map(([m], i) => `M${at(m)},${sy + 7}${i === 3 ? `L334,${sy + 24}` : 'v17'}`).join(''), stroke: INKS.pale, 'stroke-width': 1 }),
    g,
  );
  const paint = () => {
    const b = BODIES[which];
    const r = 10 ** logR;
    const v = escapeShare(b.kg, r);
    const hole = v >= 1;
    const parts: SVGElement[] = [];
    // The body, drawn by steps of ten too, or it would be gone at the first squeeze.
    const px = Math.min(48, Math.max(4, 4 + (44 * (logR - Math.log10(b.m) + 9)) / 9));
    if (hole) {
      for (const [w, o] of [[14, 0.12], [8, 0.25], [3, 1]] as const) parts.push(svg('circle', { cx, cy, r: 25, fill: 'none', stroke: GOLD, 'stroke-width': w, opacity: o }));
      parts.push(svg('circle', { cx, cy, r: 23, fill: '#000000' }), LOOK.cream(cx, cy + 58, 'a black hole', { anchor: 'middle', color: GOLD, edge: LOOK.dusk[0] }));
    } else {
      if (which) parts.push(sunHalo(cx, cy, px * 0.6));
      // Light leaving the surface: the faster it must go to get away, the less of it gets out.
      const reach = 6 + 34 * Math.sqrt(1 - v);
      for (const a of [-60, -30, 0, 30, 60]) {
        const [ux, uy] = [Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)];
        const tip: Pt = [cx + ux * (px + 5 + reach), cy + uy * (px + 5 + reach)];
        parts.push(glowLine(pathOf([[cx + ux * (px + 4), cy + uy * (px + 4)], tip]), GOLD, 1.8, 0.35 + 0.65 * (1 - v)),
          svg('path', { d: `M-4,5L0,0L4,5`, transform: `translate(${tip[0].toFixed(1)},${tip[1].toFixed(1)}) rotate(${a})`, fill: 'none', stroke: GOLD, 'stroke-width': 1.8, opacity: 0.35 + 0.65 * (1 - v) }));
      }
      parts.push(orb(cx, cy, px, which ? COL.sun : COL.earth, -50), LOOK.cream(cx, cy + 68, b.name, { anchor: 'middle', edge: LOOK.dusk[0] }));
    }
    const kms = (v * C) / 1000;
    parts.push(
      bar(206, 82, 180, 16, v, hole ? LOOK.lit(COL.cool) : GOLD, true), line(386, 76, 386, 102, INKS.cream, 2),
      LOOK.cream(206, 134, hole ? 'more than light’s speed' : `${kms >= 1000 ? big(kms) : sig(kms, 3)} km a second`, { color: hole ? LOOK.lit(COL.cool) : GOLD }),
    );
    if (guessed) parts.push(
      LOOK.pale(206, 164, 'Light can’t get out inside'), LOOK.cream(206, 180, `${size(horizon(b.kg))}: its horizon`),
      svg('path', { d: `M${at(horizon(b.kg))},${sy - 14}V${sy + 6}`, stroke: LOOK.lit(COL.cool), 'stroke-width': 2, 'stroke-dasharray': '4 3' }),
      LOOK.cream(at(horizon(b.kg)), sy - 19, 'horizon', { anchor: 'middle', color: LOOK.lit(COL.cool), edge: LOOK.dusk[1] }),
    );
    const x = at(r);
    parts.push(
      svg('path', { d: `M${x},${sy + 1}l-6,-10h12Z`, fill: GOLD, stroke: LOOK.dusk[0], 'stroke-width': 1 }),
      ...(guessed && Math.abs(x - at(horizon(b.kg))) < 66 ? [] : [LOOK.cream(Math.max(150, Math.min(352, x)), sy - 13, size(r), { anchor: 'middle', color: GOLD, edge: LOOK.dusk[1] })]),
    );
    redraw(g, ...parts);
    if (!guessed) return;
    f.readout.textContent = hole
      ? `Inside ${size(horizon(b.kg))} not even light gets out: ${b.name} has become a black hole. ${which ? 'The Sun would fit inside a small town.' : 'The whole Earth, in a marble.'}`
      : `Squeezed to ${size(r)} in radius, ${b.name}’s pull at its surface needs ${sig(v * 100, 2)}% of light’s speed to escape. Keep squeezing.`;
    if (hole && t.goal === 'horizon') t.done();
  };
  const s = slider('Radius', -3, 9, 0.01, logR, (x) => size(10 ** x), (x) => { logR = x; paint(); }, 'light');
  const pick = oneOf(['Squeeze the Earth', 'Squeeze the Sun'], 0, (i) => {
    which = i;
    logR = Math.log10(BODIES[which].m);
    s.set(logR);
    paint();
  });
  f.controls.append(s.node, pick.node);
  paint();
  guessFirst(t, f, {
    ask: 'Keep the Earth’s mass but squeeze it smaller. How small before light itself can’t escape? Guess first.',
    options: ['The size of a city', 'The size of a marble', 'It never happens to a planet'],
    answer: 1,
    sliders: [s],
    buttons: pick.buttons,
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Squeeze it and watch the speed needed to escape. Try the Sun too.`;
    },
  });
  return f.node;
});

const big = (n: number) => Math.round(n).toLocaleString('en-US');

// ---- Same mass, same orbit (a still) ---------------------------------------------------------

export const sameOrbitStill = () => {
  const s = LOOK.still(W, 274, LOOK.dusk);
  s.svg.append(sky(W, 274, 15, 22), LOOK.cream(14, 24, 'The Earth’s orbit: one year, either way', { as: 'title' }));
  const [cy, r] = [124, 74];
  for (const [cx, hole] of [[104, false], [296, true]] as const) {
    const [ex, ey] = [cx + r * Math.SQRT1_2, cy - r * Math.SQRT1_2];
    s.svg.append(svg('circle', { cx, cy, r, fill: 'none', stroke: INKS.pale, 'stroke-width': 1.3 }));
    if (hole) s.svg.append(svg('circle', { cx, cy, r: 5, fill: 'none', stroke: GOLD, 'stroke-width': 5, opacity: 0.25 }), svg('circle', { cx, cy, r: 4, fill: '#000000', stroke: GOLD, 'stroke-width': 1.4 }));
    else s.svg.append(sunHalo(cx, cy, 14), orb(cx, cy, 17, COL.sun, -50));
    s.svg.append(
      // The pull on the Earth: the same length in both.
      arrow(ex - 7, ey + 7, ex - 25, ey + 25, INKS.cream, 2.2),
      orb(ex, ey, 7, COL.earth, -135),
      LOOK.cream(cx, cy + r + 22, hole ? 'a black hole' : 'the Sun', { anchor: 'middle' }),
      LOOK.pale(cx, cy + r + 37, hole ? 'the Sun’s mass, 6 km across' : '1.4 million km across', { anchor: 'middle' }),
    );
  }
  s.svg.append(LOOK.cream(200, 66, 'same', { anchor: 'middle' }), LOOK.cream(200, 81, 'pull', { anchor: 'middle' }), LOOK.pale(200, 264, 'Not to scale: from here, both would be specks.', { anchor: 'middle' }));
  return { node: s.node };
};

// ---- Light cones near a black hole (a still) ------------------------------------------------

export const tippingStill = () => {
  const s = LOOK.still(W, 268);
  const [hx, top, foot] = [128, 40, 222];
  const y = 178;
  s.svg.append(
    LOOK.ink(14, 24, 'Light cones, closer and closer in', { as: 'title' }),
    svg('rect', { x: 0, y: top, width: hx, height: foot - top, fill: INKS.ink, opacity: 0.13 }),
    line(hx, top, hx, foot, INKS.ink, 2, { 'stroke-dasharray': '6 4' }),
    line(0, foot, W, foot, INKS.ink, 1.3),
    LOOK.ink(hx - 9, top + 16, 'inside', { anchor: 'end' }), LOOK.ink(hx + 9, top + 16, 'outside'), LOOK.ink(hx + 5, foot + 16, 'the horizon', { anchor: 'middle' }),
    arrow(384, 122, 384, 62, INKS.soft, 1.5), LOOK.soft(378, 74, 'time', { anchor: 'end' }),
  );
  // Drawn as Eddington and Finkelstein did: light falling inward always runs at 45°; light aimed
  // outward leans over more and more, is upright (hovering) at the horizon, and inside points inward too.
  const cones: [number, number][] = [[340, 0], [270, 0.15], [204, 0.3], [hx, 0.5], [58, 0.7]];
  for (const [x, lean] of cones) {
    const h = 44;
    const a = ((45 - 90 * lean) * Math.PI) / 180;
    const out: Pt = [x + h * Math.SQRT2 * Math.sin(a), y - h * Math.SQRT2 * Math.cos(a)];
    const inn: Pt = [x - h, y - h];
    const rungs = [0.35, 0.6, 0.82].map((k) => `M${x + (inn[0] - x) * k},${y + (inn[1] - y) * k}L${x + (out[0] - x) * k},${y + (out[1] - y) * k}`).join('');
    s.svg.append(
      svg('path', { d: pathOf([[x, y], out, inn], true), fill: COL.light, opacity: 0.32 }), svg('path', { d: rungs, stroke: BRASS, 'stroke-width': 0.8, opacity: 0.55 }),
      svg('path', { d: pathOf([inn, [x, y], out]), fill: 'none', stroke: BRASS, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }), svg('circle', { cx: x, cy: y, r: 3.4, fill: INKS.ink }),
    );
  }
  s.svg.append(
    LOOK.soft(338, 198, 'far away: upright', { anchor: 'middle' }), LOOK.soft(hx + 9, 198, 'light aimed out'), LOOK.soft(hx + 9, 212, 'hovers'),
    LOOK.soft(8, 198, 'every future'), LOOK.soft(8, 212, 'leads further in'),
    arrow(66, foot + 34, 14, foot + 34, INKS.soft, 1.5), LOOK.soft(74, foot + 38, 'to the center'), LOOK.soft(386, foot + 38, 'place', { anchor: 'end' }),
  );
  return { node: s.node };
};
