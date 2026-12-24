// Lesson 12, Clusters as clocks: a cluster of stars born together on the
// Hertzsprung–Russell diagram, aged with a slider until it matches the
// Pleiades or M67; and the life of a Sun-like star as a track on the diagram.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../models/diagram-art/src/axes';
import { smooth, type Pt } from '../../../../models/diagram-art/src/lines';
import { oneOf, sky } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { glowColour } from './light';
import { GOLD, INKS, LOOK, orb, starMark } from './look';

const W = 400;

/** The Hertzsprung–Russell diagram on the night sheet: light up, temperature across with hot on the left, both by steps of ten. */
const diagram = (y: number, h: number, temps = 'surface temperature, K (hot on the left)') => axes(LOOK, {
  x: 62, y, w: 326, h, dusk: true,
  across: { from: 40000, to: 2500, log: true, marks: [30000, 10000, 6000, 3500], name: temps },
  up: { from: 1e-4, to: 1e6, log: true, marks: [[1e-4, '1/10,000'], [1e-2, '1/100'], 1, 100, 1e4, [1e6, '1 million']], name: 'light, Suns' },
});

/** Main-sequence life of a star of `m` Suns, years: ten billion for the Sun, falling as mass to the 2.5. */
export const lifetime = (m: number) => 1e10 * m ** -2.5;
/** Light on the main sequence, Suns. */
const msL = (m: number) => (m < 0.43 ? 0.23 * m ** 2.3 : m ** 3.6);
/** Surface temperature on the main sequence, kelvin (a rough fit). */
const msT = (m: number) => 5772 * m ** (m < 1 ? 0.55 : 0.6);

/** Where a star of `m` Suns is at `age` years: temperature, light, and what it is. */
export function starAt(m: number, age: number): { t: number; l: number; stage: 'main' | 'giant' | 'dwarf' | 'gone' } {
  const life = lifetime(m);
  if (age < life) {
    // A star brightens a little through its life on the main sequence.
    const k = age / life;
    return { t: msT(m) * (1 - 0.06 * k), l: msL(m) * (1 + 0.8 * k), stage: 'main' };
  }
  const k = (age - life) / (0.12 * life);
  if (k < 1) {
    // Off the main sequence: across to the right, then up the giant branch.
    const across = Math.min(1, k * 2.5);
    const up = Math.max(0, k * 2.5 - 1) / 1.5;
    const tGiant = m > 8 ? 3600 : 4300;
    const t = 10 ** (Math.log10(msT(m)) + (Math.log10(tGiant) - Math.log10(msT(m))) * across);
    const l = msL(m) * 1.8 * (m > 8 ? 1.3 : 1 + up * (2000 / msL(m)) ** 0.8);
    return { t, l, stage: 'giant' };
  }
  if (m > 8) return { t: 0, l: 0, stage: 'gone' };
  // A white dwarf, fading as it cools.
  const cool = (age - 1.12 * life) / 1e9 + 0.01;
  return { t: Math.max(5000, 30000 * cool ** -0.3), l: 0.01 * cool ** -1.2, stage: 'dwarf' };
}

/** The mass, Suns, of the stars just leaving the main sequence at `age` years. */
const turnoff = (age: number) => (1e10 / age) ** 0.4;

/** The two clusters to match, with their ages, years. */
export const TARGETS = [
  { name: 'the Pleiades', whose: 'the Pleiades’', age: 1.1e8 },
  { name: 'M67', whose: 'M67’s', age: 4e9 },
].map((c) => ({ ...c, turnoff: turnoff(c.age) }));

/** A cluster's stars, as masses: many small, few big. */
function masses(n: number): [number, number][] {
  const rnd = makeRng(67);
  return Array.from({ length: n }, () => [0.35 * (1 - rnd()) ** -0.75, rnd() - 0.5] as [number, number]).filter(([m]) => m < 14);
}

/** Each star's mass, and a small scatter so the main sequence has some width, as real ones do. */
const MASSES = masses(260);

export const clustersFigure = figure(['both'], (_ctx, t) => {
  const [H, top, floor] = [286, 34, 238];
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const a = diagram(top, floor - top);
  const g = svg('g');
  f.svg.append(sky(W, H, 7, 12), ...a.ground, g);
  let logAge = 7;
  let target = 0;
  const matched = [false, false];
  /** A place on the main sequence, for a star of `m` Suns. */
  const spot = (m: number) => [a.X(msT(m)), a.Y(msL(m))] as const;
  const paint = () => {
    const age = 10 ** logAge;
    const near = Math.abs(Math.log10(age / TARGETS[target].age)) < 0.18;
    const parts: SVGElement[] = [];
    let gone = 0;
    let topMain = 0;
    for (const [m, wobble] of MASSES) {
      const s = starAt(m, age);
      if (s.stage === 'gone') { gone++; continue; }
      if (s.stage === 'main') topMain = Math.max(topMain, m);
      const x = a.X(s.t);
      const y = a.Y(Math.max(s.l, 1e-4)) + wobble * 5;
      if (x < 60 || x > 390 || y < top - 2 || y > floor + 2) continue;
      parts.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: s.stage === 'giant' ? 3 : 1.9, fill: glowColour(Math.max(2500, s.t)) }));
    }
    // Where this cluster's main sequence stops now, and the box where the real one's does.
    const m = Math.min(14, turnoff(age));
    const [mx, my] = spot(m);
    const [bx, by] = spot(TARGETS[target].turnoff);
    parts.push(
      svg('path', { d: `M${mx},${my - 7}v-13`, stroke: INKS.cream, 'stroke-width': 1.3 }),
      LOOK.cream(mx, my - 25, near ? 'a match' : 'turnoff now', { anchor: 'middle', edge: LOOK.dusk[0] }),
      svg('rect', { x: bx - 9, y: by - 9, width: 18, height: 18, fill: 'none', stroke: GOLD, 'stroke-width': 2, 'stroke-dasharray': '4 3' }),
      LOOK.cream(bx - 14, by + 15, TARGETS[target].whose, { anchor: 'end', color: GOLD, edge: LOOK.dusk[0] }),
      LOOK.cream(bx - 14, by + 29, 'turnoff', { anchor: 'end', color: GOLD, edge: LOOK.dusk[0] }),
    );
    redraw(g, ...parts);
    if (near) matched[target] = true;
    const say = age >= 1e9 ? `${sig(age / 1e9, 2)} billion years` : `${sig(age / 1e6, 2)} million years`;
    f.readout.textContent = `At ${say}, the heaviest star still burning hydrogen in its core is about ${sig(topMain, 2)} Suns.${gone ? ` ${gone} of the heaviest have already exploded.` : ''} ${near ? `That matches ${TARGETS[target].name}.` : `Match ${TARGETS[target].whose} turnoff.`}${matched.every(Boolean) ? ' Both matched.' : ''}`;
    if (matched.every(Boolean) && t.goal === 'both') t.done();
  };
  const s = slider('Cluster age', 6, 10.1, 0.01, logAge, (v) => (v >= 9 ? `${sig(10 ** (v - 9), 2)} billion yr` : `${sig(10 ** (v - 6), 2)} million yr`), (v) => { logAge = v; paint(); }, 'ink');
  const which = oneOf(['Match the Pleiades', 'Match M67'], 0, (i) => { target = i; paint(); });
  f.controls.append(s.node, which.node);
  paint();
  guessFirst(t, f, {
    ask: 'The Pleiades still have bright blue stars at the top of the main sequence. M67 has none, but it has red giants. Which cluster is older? Guess first.',
    options: ['The Pleiades', 'M67', 'You can’t tell from the diagram'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Age the cluster. Heavy stars leave first. Match the Pleiades, then switch to M67 and match it.`;
    },
  });
  return f.node;
});

// ---- The Sun's life (a still) --------------------------------------------------------------

export const sunLifeStill = () => {
  const s = LOOK.still(W, 324, LOOK.dusk);
  const a = diagram(58, 216);
  const at = (temp: number, l: number): Pt => [a.X(temp), a.Y(l)];
  s.svg.append(sky(W, 324, 9, 14), LOOK.cream(14, 24, 'The Sun’s life, roughly', { as: 'title' }), ...a.ground);
  // The main sequence, for reference.
  const ms: Pt[] = [];
  for (let m = 0.2; m <= 13; m *= 1.15) ms.push(at(msT(m), msL(m)));
  s.svg.append(svg('path', { d: smooth(ms), fill: 'none', stroke: '#7f95cf', 'stroke-width': 11, 'stroke-linecap': 'round', opacity: 0.26 }), LOOK.pale(...at(3700, 0.0024), 'main sequence', { anchor: 'end' }));
  // The track, from today to the white dwarf.
  const road: [number, number][] = [[5772, 1], [5900, 1.6], [5000, 2.5], [4600, 15], [4100, 300], [3300, 2700], [4800, 50], [3300, 4000], [20000, 3000], [32000, 400], [25000, 0.006]];
  const pts = road.map(([temp, l]) => at(temp, l));
  const leg = (from: number, to: number) => svg('path', { d: `M${pts.slice(from, to + 1).map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}`, fill: 'none', stroke: GOLD, 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'stroke-dasharray': '6 3.5' });
  const step = (n: number, [x, y]: Pt, name: string, lx: number, ly: number, anchor: 'start' | 'middle' | 'end' = 'start', sub = '') => [
    svg('circle', { cx: x, cy: y, r: 8, fill: LOOK.dusk[0], stroke: GOLD, 'stroke-width': 1.3 }),
    LOOK.cream(x, y + 4.4, String(n), { anchor: 'middle' }),
    LOOK.cream(lx, ly, name, { anchor, edge: LOOK.dusk[0] }),
    ...(sub ? [LOOK.pale(lx, ly + 15, sub, { anchor, edge: LOOK.dusk[0] })] : []),
  ];
  const [sun, giant, burn] = [at(5772, 1), at(3300, 2700), at(4800, 50)];
  s.svg.append(
    leg(0, 5), leg(5, 6), leg(6, 7), leg(7, 10),
    orb(sun[0], sun[1], 6, COL.sun, -50),
    ...step(1, [sun[0], sun[1] + 17], 'the Sun now', sun[0] - 14, sun[1] + 20, 'end'),
    orb(giant[0], giant[1] + 2, 13, glowColour(3300), -50),
    ...step(2, [giant[0] + 3, giant[1] + 24], 'red giant', 361, giant[1] + 46, 'middle'),
    ...['swallows', 'Mercury', 'and Venus'].map((w, i) => LOOK.pale(361, giant[1] + 61 + i * 14, w, { anchor: 'middle', edge: LOOK.dusk[0] })),
    orb(burn[0], burn[1], 6, glowColour(4800), -50),
    ...step(3, [burn[0] - 17, burn[1]], 'helium burning', burn[0] - 30, burn[1] + 4, 'end'),
    ...step(4, [giant[0] - 8, giant[1] - 28], 'swells again', giant[0] - 22, giant[1] - 28, 'end'),
    ...step(5, at(17000, 3050), 'sheds its outer layers', at(17000, 1)[0] + 14, at(5000, 3000)[1] + 19),
    starMark(...at(25000, 0.006), 5, { night: true }),
    ...step(6, [at(25000, 1)[0] + 20, at(5000, 0.006)[1]], 'white dwarf', at(25000, 1)[0] + 34, at(5000, 0.006)[1] + 4, 'start', 'cooling forever'),
  );
  return { node: s.node };
};
