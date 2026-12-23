// Lesson 16, Little green men: Jocelyn Bell's chart with its bit of scruff,
// and a white dwarf and a neutron star spun up together until one flies apart.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { pathOf, type Pt } from '../../../../models/diagram-art/src/lines';
import { stir } from '../../../../models/diagram-art/src/stage';
import { sky } from './atlas';
import { COL, figure, guessFirst, sig, slider } from './kit';
import { edge, GOLD, INKS, LINES, LOOK, orb } from './look';

const W = 400;
const GM_SUN = 1.327e20;

/** The fastest a body of `suns` and radius `km` can spin, turns a second, before its equator flies off. */
export const breakup = (suns: number, km: number) => Math.sqrt((GM_SUN * suns) / (km * 1000) ** 3) / (2 * Math.PI);

/** A white dwarf like Sirius B, and a neutron star. */
export const DWARF = { suns: 1, km: 5900 };
export const NEUTRON = { suns: 1.4, km: 11 };
/** The Crab pulsar's flashes a second, and Bell's first pulsar's period, seconds. */
export const CRAB = 30;
export const CP1919 = 1.337;

// ---- Spin them up (live) --------------------------------------------------------------------

export const spinFigure = figure(['crab'], (ctx, t) => {
  const f = LOOK.frame(W, 308, 4, LOOK.dusk);
  const g = svg('g');
  let logRate = -1;
  let guessed = false;
  /** How far round both have turned, turns. */
  let turn = 0.12;
  const bodies = [
    { ...DWARF, name: 'white dwarf', size: 'the Earth’s size', x: 104, r: 44, fill: '#dfe8ff', shards: 21 },
    { ...NEUTRON, name: 'neutron star', size: '20 km across', x: 296, r: 14, fill: '#cfc0ff', shards: 22 },
  ];
  const cy = 112;
  // The spins on one line, a hundredth of a turn to ten thousand a second, each step ten times the last.
  const [x0, x1, sy] = [24, 376, 262];
  const at = (rate: number) => x0 + ((Math.log10(rate) + 2) / 6) * (x1 - x0);
  f.svg.append(
    sky(W, 308, 5, 24),
    LOOK.cream(14, 24, 'Two dead stars, spun at the same rate', { as: 'title' }),
    ...bodies.flatMap((b) => [LOOK.cream(b.x, 194, b.name, { anchor: 'middle', edge: LOOK.dusk[0] }), LOOK.pale(b.x, 209, b.size, { anchor: 'middle', edge: LOOK.dusk[0] })]),
    LOOK.pale(386, 41, 'not to scale', { anchor: 'end' }),
    edge(x0, x1, sy, (x1 - x0) / 6),
    ...([[0.01, '1/100'], [1, '1'], [100, '100'], [10000, '10,000']] as const).map(([v, name]) => LOOK.pale(at(v), sy + 20, name, { anchor: v < 0.1 ? 'start' : v > 1000 ? 'end' : 'middle' })),
    LOOK.pale(200, sy + 38, 'turns a second, by steps of ten', { anchor: 'middle' }),
    g,
  );
  const body = (b: (typeof bodies)[number], share: number): SVGElement[] => {
    if (share >= 1) {
      const rnd = makeRng(b.shards);
      return Array.from({ length: 26 }, () => {
        const [a, d, r] = [rnd() * Math.PI * 2, b.r * (0.5 + rnd() * 1.35), 2 + rnd() * 5.5];
        const p = Array.from({ length: 5 }, (_, i) => { const [w, q] = [a + (i / 5) * Math.PI * 2, r * (0.6 + rnd() * 0.5)]; return [b.x + d * Math.cos(a) + q * Math.cos(w), cy + d * Math.sin(a) * 0.5 + q * Math.sin(w)] as Pt; });
        return svg('path', { d: pathOf(p, true), fill: b.fill, opacity: 0.55 + rnd() * 0.45, stroke: INKS.ink, 'stroke-width': 0.6 });
      });
    }
    // Squashed a little by its spin; its beam is tipped from the axis, so it sweeps round and flashes when it points our way.
    const flat = 1 - 0.3 * share ** 2;
    const [rx, ry] = [b.r / Math.sqrt(flat), b.r * flat];
    const phase = turn * Math.PI * 2;
    const tip: Pt = [Math.sin(0.62) * Math.cos(phase), Math.cos(0.62)];
    const near = Math.max(0, Math.sin(phase)) ** 6;
    const beam = (k: 1 | -1) => {
      const [ux, uy] = [k * tip[0], -k * tip[1]];
      const [nx, ny] = [-uy, ux];
      const at = (d: number, w: number): Pt => [b.x + ux * d + nx * w, cy + uy * d + ny * w];
      return svg('path', { d: pathOf([at(b.r * 0.6, 1.5), at(b.r + 36, 8), at(b.r + 36, -8), at(b.r * 0.6, -1.5)], true), fill: GOLD, opacity: 0.6 + 0.4 * near });
    };
    const meridian = (k: number) => {
      const c = Math.cos(phase + (k * Math.PI) / 3);
      return Math.sin(phase + (k * Math.PI) / 3) < 0 ? [] : [svg('path', { d: `M0,${-ry}A${Math.abs(c) * rx},${ry} 0 0 ${c > 0 ? 1 : 0} 0,${ry}`, fill: 'none', stroke: INKS.ink, 'stroke-width': 0.9, opacity: 0.55 })];
    };
    return [
      beam(1), beam(-1),
      svg('circle', { cx: b.x, cy, r: b.r + 6, fill: b.fill, opacity: 0.16 }),
      svg('g', { transform: `translate(${b.x},${cy}) scale(${(rx / b.r).toFixed(3)},${(ry / b.r).toFixed(3)})` }, orb(0, 0, b.r, b.fill, -50)),
      svg('g', { transform: `translate(${b.x},${cy})` }, ...[0, 1, 2, 3, 4, 5].flatMap(meridian)),
      ...(near > 0.2 ? [svg('circle', { cx: b.x, cy, r: 8 + near * 14, fill: '#fff3cf', opacity: near * 0.65 })] : []),
    ];
  };
  const paint = () => {
    const rate = 10 ** logRate;
    const parts: SVGElement[] = [];
    for (const b of bodies) {
      const limit = breakup(b.suns, b.km);
      parts.push(...body(b, rate / limit));
      if (rate >= limit) parts.push(LOOK.cream(b.x, 54, 'flies apart', { anchor: 'middle', color: LOOK.lit(COL.cool), edge: LOOK.dusk[0] }));
      // Each star's own limit, once the guess is in.
      if (guessed) parts.push(svg('path', { d: `M${at(limit)},236V${sy - 1}`, fill: 'none', stroke: LOOK.lit(COL.cool), 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }), LOOK.cream(b.x + (b.x < 200 ? 0 : 14), 230, `limit: ${sig(limit, 2)} a second`, { anchor: 'middle', color: LOOK.lit(COL.cool), edge: LOOK.dusk[0] }));
    }
    const x = at(rate);
    parts.push(
      line(at(CRAB), sy - 6, at(CRAB), sy + 5, INKS.cream, 1.6), LOOK.cream(at(CRAB), sy + 20, 'Crab', { anchor: 'middle', edge: LOOK.dusk[1] }),
      svg('path', { d: `M${x},${sy + 1}l-6,-10h12Z`, fill: GOLD, stroke: LOOK.dusk[0], 'stroke-width': 1 }),
      LOOK.cream(Math.max(14, Math.min(386, x)), sy - 13, sig(rate, 2), { anchor: x < 40 ? 'start' : rate > 300 ? 'end' : 'middle', color: GOLD, edge: LOOK.dusk[0] }),
    );
    redraw(g, ...parts);
    if (!guessed) return;
    const wd = rate < breakup(DWARF.suns, DWARF.km);
    const crab = Math.abs(Math.log10(rate / CRAB)) < 0.04;
    f.readout.textContent = crab
      ? 'The Crab’s rate. A white dwarf would be torn apart many times over; a neutron star, small and hugely dense, is nowhere near its limit. Pulsars are spinning neutron stars.'
      : `${wd ? 'Both hold together.' : 'The white dwarf has flown apart; the neutron star holds.'} ${rate < 1 / CP1919 ? `Bell’s first pulsar turns ${sig(1 / CP1919, 2)} times a second.` : ''} ${rate > 1 ? 'Drawn slowed down. ' : ''}Take it to the Crab pulsar’s 30 times a second.`;
    if (crab && t.goal === 'crab') t.done();
  };
  const s = slider('Spin', -2, 3, 0.01, logRate, (v) => `${sig(10 ** v, 2)} a second`, (v) => { logRate = v; spinning.wake(); paint(); }, 'light');
  // True to the slider up to a turn a second; past that the eye can't follow, so it is slowed.
  const spinning = stir(f.node, ctx, (dt) => { turn += dt * Math.min(1, Math.max(0.05, 10 ** logRate)); paint(); }, 5);
  f.controls.append(s.node);
  paint();
  guessFirst(t, f, {
    ask: 'The Crab pulsar flashes 30 times a second. If each flash is one turn of a spinning star, could a white dwarf spin that fast? Guess first.',
    options: ['Yes, easily', 'No, it would fly apart', 'Only a very heavy one'],
    answer: 1,
    sliders: [s],
    after: (guess) => {
      guessed = true;
      paint();
      f.readout.textContent = `${guess === 1 ? 'Right. ' : ''}Spin both stars faster and faster. Take them to the Crab pulsar’s 30 times a second.`;
    },
  });
  return f.node;
});

// ---- Bell's chart (a still) ------------------------------------------------------------------

export const bellChartStill = () => {
  const s = LOOK.still(W, 290);
  const [x0, x1] = [14, 386];
  const second = 18.6;
  const pen = LOOK.deep(COL.hot);
  const squares = (y: number, h: number) => [
    svg('rect', { x: x0, y, width: x1 - x0, height: h, fill: '#ffffff', opacity: 0.5 }),
    svg('path', { d: [...Array.from({ length: 21 }, (_, i) => `M${x0 + i * second},${y}v${h}`), ...Array.from({ length: Math.floor(h / second) + 1 }, (_, i) => `M${x0},${y + i * second}h${x1 - x0}`)].join(''), stroke: LINES.paper, 'stroke-width': 0.6, opacity: 0.4 }),
  ];
  const rnd = makeRng(1967);
  // Above: the survey trace, where the source was a quarter inch of scruff among the noise.
  const top: Pt[] = [];
  for (let x = x0; x <= x1; x += 1.5) top.push([x, 104 + (rnd() - 0.5) * 9 + (x > 210 && x < 238 ? (rnd() - 0.5) * 44 : 0)]);
  // Below: the fast recording of 28 November 1967.
  const low: Pt[] = [];
  for (let x = x0; x <= x1; x += 1) {
    const phase = (((x - x0) / second) % CP1919) / CP1919;
    low.push([x, 222 + (rnd() - 0.5) * 6 - (phase < 0.045 ? 40 * (0.55 + rnd() * 0.45) : 0)]);
  }
  const p = CP1919 * second;
  const gap = x0 + p * 7;
  s.svg.append(
    LOOK.ink(x0, 24, 'Bell’s chart, Cambridge, 1967 (redrawn)', { as: 'title' }),
    LOOK.ink(x0, 48, 'The sky survey, slow'), ...squares(60, second * 4),
    svg('path', { d: pathOf(top), fill: 'none', stroke: pen, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }),
    svg('path', { d: 'M208,72v-5h32v5', fill: 'none', stroke: INKS.ink, 'stroke-width': 1.3 }), LOOK.ink(224, 48, 'the “bit of scruff”', { anchor: 'middle' }),
    LOOK.ink(x0, 160, 'Run fast, 28 November'), ...squares(170, second * 3.5),
    svg('path', { d: pathOf(low), fill: 'none', stroke: pen, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }),
    // The time between two pulses, measured.
    svg('path', { d: `M${gap},176v-11M${gap + p},176v-11M${gap},168h${p}`, fill: 'none', stroke: LOOK.deep(COL.light), 'stroke-width': 1.6 }),
    LOOK.ink(gap + p + 8, 162, '1.337 seconds, every time', { color: LOOK.deep(COL.light) }),
    edge(x0, x1, 238, second), LOOK.soft(x0, 262, 'one square, one length of the edge: a second'),
    LOOK.soft(x0, 278, 'As regular as a clock.'),
  );
  return { node: s.node };
};
