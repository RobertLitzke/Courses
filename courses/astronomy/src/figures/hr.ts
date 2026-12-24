// Lesson 10, Giants and dwarfs: the nearby stars on Hertzsprung and Russell's
// diagram of brightness against temperature, with a test star whose size and
// temperature the reader sets; and two stars of one color and two sizes.

import { svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import data from '../data/stars.json';
import { oneOf } from 'didactics/rng';
import { sky, tip } from './atlas';
import { big, figure, guessFirst, sig, slider, startRng } from './kit';
import { glowColour, SUN_T } from './light';
import { GOLD, INKS, LINES, LOOK } from './look';

const W = 400;

/** Light given off, compared with the Sun, by a star of `r` Sun radii at `t` kelvin. */
export const luminosity = (r: number, t: number) => r * r * (t / SUN_T) ** 4;

/** Stars within 20 parsecs: [log T × 1000, log L × 100]. */
const NEAR = data.stars as unknown as [number, number][];

/** Bright stars beyond 20 parsecs, for their labels: temperature, kelvin, and luminosity, Suns (from the literature). */
export const FAMOUS: { name: string; t: number; l: number }[] = [
  { name: 'Betelgeuse', t: 3600, l: 100000 },
  { name: 'Rigel', t: 12100, l: 120000 },
  { name: 'Deneb', t: 8500, l: 200000 },
  { name: 'Antares', t: 3500, l: 75000 },
  { name: 'Aldebaran', t: 3900, l: 440 },
  { name: 'Arcturus', t: 4300, l: 170 },
  { name: 'Sirius B', t: 25000, l: 0.056 },
  { name: 'Sun', t: SUN_T, l: 1 },
];

const LT0 = Math.log10(40000);
const LT1 = Math.log10(2500);
const LL0 = -5;
const LL1 = 6;
const X0 = 40;
const X1 = 388;
const Y0 = 42;
const Y1 = 270;
/** Hot on the left, as Hertzsprung and Russell drew it. */
const tx = (lt: number) => X0 + ((LT0 - lt) / (LT0 - LT1)) * (X1 - X0);
const ly = (ll: number) => Y1 - ((ll - LL0) / (LL1 - LL0)) * (Y1 - Y0);

/** Every nearby star as a dot in its own color, drawn a color at a time: 1,500 of them in a few dozen shapes. */
function nearby(): SVGElement[] {
  const shades = new Map<number, string>();
  for (const [lt, ll] of NEAR) {
    const shade = Math.round(lt / 25) * 25;
    shades.set(shade, `${shades.get(shade) ?? ''}M${(tx(lt / 1000) - 1.6).toFixed(1)},${ly(ll / 100).toFixed(1)}a1.6,1.6 0 1 0 3.2,0a1.6,1.6 0 1 0 -3.2,0`);
  }
  return [...shades].map(([lt, d]) => svg('path', { d, fill: glowColour(10 ** (lt / 1000)), opacity: 0.9 }));
}

/** Everything under the reader's star: the axes, the lines of equal size, every nearby star and the famous ones. */
function chart(): SVGElement[] {
  const at = (t: number, l: number) => [tx(Math.log10(t)), ly(Math.log10(l))] as const;
  // Each line of equal size, and where its name stands: a temperature, or the top edge.
  const sizes: [number, string, number | null][] = [[0.01, '0.01', 33000], [0.1, '0.1', 33000], [1, '1 Sun wide', 33000], [10, '10', 33000], [100, '100', null], [1000, '1,000', null]];
  return [
    svg('clipPath', { id: 'hr-clip' }, svg('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0 })),
    svg('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: '#000000', opacity: 0.25 }),
    ...[-4, -2, 0, 2, 4, 6].flatMap((l) => [line(X0, ly(l), X1, ly(l), LINES.night, 0.6, { opacity: 0.35 }), LOOK.pale(X0 - 5, ly(l) + 4, l === 0 ? '1' : `10${l < 0 ? '⁻' : ''}${'⁰¹²³⁴⁵⁶'[Math.abs(l)]}`, { anchor: 'end' })]),
    ...[30000, 10000, 6000, 3500].flatMap((t) => [line(tx(Math.log10(t)), Y1, tx(Math.log10(t)), Y1 + 5, INKS.cream, 1.2), LOOK.pale(tx(Math.log10(t)), Y1 + 18, big(t), { anchor: 'middle' })]),
    line(X0, Y1, X1, Y1, INKS.cream, 1.3),
    LOOK.cream(14, 24, 'Light given out, in Suns', { as: 'title' }), LOOK.pale(X1, Y1 + 34, 'surface temperature, K: hotter to the left', { anchor: 'end' }),
    ...sizes.flatMap(([r, name, t]) => {
      const edge = SUN_T * (10 ** LL1 / r ** 2) ** 0.25;
      const [x, y] = t ? at(t, luminosity(r, t)) : r > 500 ? [X1 - 40, ly(4.35)] : [tx(Math.log10(edge)), Y0 + 8];
      return [
        line(tx(LT0), ly(Math.log10(luminosity(r, 40000))), tx(LT1), ly(Math.log10(luminosity(r, 2500))), INKS.pale, 1, { 'stroke-dasharray': '4 4', opacity: 0.55, 'clip-path': 'url(#hr-clip)' }),
        LOOK.pale(x + 5, y - 5 + (t ? 0 : 9), name, { edge: LOOK.dusk[0] }),
      ];
    }),
    svg('g', { 'clip-path': 'url(#hr-clip)' }, ...nearby()),
    LOOK.cream(186, 150, 'main sequence:', { anchor: 'end', edge: LOOK.dusk[0] }), LOOK.cream(186, 165, 'most stars', { anchor: 'end', edge: LOOK.dusk[0] }), line(190, 145, 226, 133, INKS.cream, 1.1),
    ...FAMOUS.flatMap((s) => {
      const [x, y] = at(s.t, s.l);
      const below = ['Antares', 'Sun', 'Arcturus'].includes(s.name);
      const left = ['Betelgeuse', 'Antares', 'Sun', 'Arcturus', 'Aldebaran'].includes(s.name);
      return [
        ...[9, 6].map((r) => svg('circle', { cx: x, cy: y, r, fill: glowColour(s.t), opacity: 0.18 })), svg('circle', { cx: x, cy: y, r: 3.4, fill: glowColour(s.t), stroke: INKS.cream, 'stroke-width': 0.8 }),
        LOOK.cream(left ? x - 8 : s.name === 'Deneb' ? x - 12 : x + 8, y + (s.name === 'Deneb' ? 19 : s.name === 'Betelgeuse' ? 1 : below ? 14 : 4), s.name === 'Sun' ? 'the Sun' : s.name, { anchor: left ? 'end' : 'start', edge: LOOK.dusk[0] }),
      ];
    }),
  ];
}

/** Stars a flash card asks about, from tiny to vast: temperature, kelvin, and light, Suns. */
const CARD_STARS: { name: string; t: number; l: number }[] = [
  ...FAMOUS.filter((s) => s.name !== 'Sun'),
  { name: 'Alpha Centauri A', t: 5790, l: 1.5 },
];
/** Sizes to guess between, by radius in Suns. */
const SIZES = ['Smaller than the Sun', 'About the Sun’s size', 'Tens of times wider than the Sun', 'Hundreds of times wider than the Sun'];
const sizeOf = (r: number) => (r < 0.5 ? 0 : r < 3 ? 1 : r < 100 ? 2 : 3);

export const hrFigure = figure(['betelgeuse'], (_ctx, t) => {
  // The star to find: Betelgeuse in the lesson, any of CARD_STARS on a flash card.
  const target = t.card ? oneOf(startRng(t), CARD_STARS) : FAMOUS[0];
  const targetR = Math.sqrt(target.l) / (target.t / SUN_T) ** 2;
  const f = LOOK.frame(W, 312, 5, LOOK.dusk);
  const ring = svg('g', {}, svg('circle', { r: 11, fill: GOLD, opacity: 0.16 }), svg('circle', { r: 8, fill: 'none', stroke: GOLD, 'stroke-width': 2.6 }), svg('path', { d: 'M-14,0h5M9,0h5M0,-14v5M0,9v5', stroke: GOLD, 'stroke-width': 2 }));
  const g = svg('g');
  f.svg.append(sky(W, 312, 10, 0), ...chart(), svg('g', { 'clip-path': 'url(#hr-clip)' }, ring), g);
  let logT = Math.log10(SUN_T);
  let logR = 0;
  const paint = () => {
    const T = 10 ** logT;
    const R = 10 ** logR;
    const L = luminosity(R, T);
    const [x, y] = [tx(logT), ly(Math.log10(L))];
    ring.setAttribute('transform', `translate(${x.toFixed(2)},${y.toFixed(2)})`);
    // Off the chart, a pointer at the edge says which way it went.
    redraw(g, y < Y0 ? tip(x, Y0 + 1, -90, GOLD, 9) : y > Y1 && tip(x, Y1 - 1, 90, GOLD, 9));
    const bet = Math.abs(T - target.t) < Math.max(250, target.t * 0.04) && L > target.l / 2 && L < target.l * 2;
    const where = L > 1000 && T < 5000 ? 'among the red giants and supergiants, top right' : R < 0.05 ? 'down with the white dwarfs, bottom left' : Math.abs(Math.log10(L) - 7.2 * (logT - Math.log10(SUN_T))) < 0.8 ? 'on the main sequence, like most stars' : 'off the main band';
    f.readout.textContent = `Your star: ${big(T)} K and ${R < 1 ? sig(R, 2) : big(R)} times the Sun’s radius, so ${L < 1 ? sig(L, 2) : big(L)} times as bright as the Sun, ${where}.${bet ? (target.name === 'Betelgeuse' ? ' That is Betelgeuse: a red supergiant that would reach past Mars’s orbit if it sat where the Sun is.' : ` That is ${target.name}: ${sig(targetR, 2)} times the Sun’s radius.`) : ''}`;
    if (bet && t.goal === 'betelgeuse') t.done();
  };
  const st = slider('Surface temperature', Math.log10(2500), Math.log10(40000), 0.004, logT, (v) => `${big(10 ** v)} K`, (v) => { logT = v; paint(); }, 'heat');
  const sr = slider('Radius', -2, 3.2, 0.01, logR, (v) => `${10 ** v < 1 ? sig(10 ** v, 2) : big(10 ** v)} × the Sun’s`, (v) => { logR = v; paint(); }, 'light');
  f.controls.append(st.node, sr.node);
  paint();
  const light = (l: number) => (l < 1 ? `only ${sig(l, 2)} of the Sun’s light` : l < 3 ? 'about as much light as the Sun' : `about ${big(l)} times as much light as the Sun`);
  guessFirst(t, f, t.card ? {
    ask: `${target.name} is about ${big(target.t)} K, ${target.t < SUN_T - 300 ? 'cooler than' : target.t > SUN_T + 300 ? 'hotter than' : 'as hot as'} the Sun, and gives out ${light(target.l)}. How big must it be? Guess first.`,
    options: SIZES,
    answer: sizeOf(targetR),
    sliders: [st, sr],
    after: () => {
      logT = Math.log10(target.t);
      st.set(logT);
      paint();
      f.readout.textContent = `${f.readout.textContent} Now size it until it is as bright as ${target.name}.`;
    },
  } : {
    ask: 'Betelgeuse is about 3,600 K, cooler than the Sun, yet gives out about 100,000 times as much light. How big must it be? Guess first.',
    options: ['Smaller than the Sun', 'About the Sun’s size', 'Hundreds of times wider than the Sun'],
    answer: 2, reveal: 'done',
    sliders: [st, sr],
    after: () => {
      logT = Math.log10(3600);
      st.set(logT);
      paint();
      f.readout.textContent = `${f.readout.textContent} Now grow it until it is as bright as Betelgeuse.`;
    },
  });
  return f.node;
}, {
  card: {
    front: 'A star’s temperature and how much light it gives out are given. How big must it be? Guess, then size it on the diagram.',
    back: 'Light grows with the square of the radius and the fourth power of the temperature, so a cool star that is very bright must be vast, and a hot star that is faint must be tiny.',
  },
});

// What it is for: seeing what a difference in light means when the color is the
// same: only the size is left to explain it.
export const sameColourStill = () => {
  const H = 296;
  const s = LOOK.still(W, H, LOOK.dusk);
  const c = glowColour(4300);
  const [gx, gy, R] = [268, 146, 100];
  const patch = (x: number, y: number) => svg('rect', { x: x - 6, y: y - 6, width: 12, height: 12, fill: c, stroke: INKS.cream, 'stroke-width': 1.4 });
  s.svg.append(
    sky(W, H, 5, 20), LOOK.cream(14, 24, 'Both 4,300 K, and to scale', { as: 'title' }),
    ...[1.22, 1.12, 1.05].map((k) => svg('circle', { cx: gx, cy: gy, r: R * k, fill: c, opacity: 0.1 })), svg('circle', { cx: gx, cy: gy, r: R, fill: c }),
    ...[10, 6].map((r) => svg('circle', { cx: 70, cy: 100, r, fill: c, opacity: 0.2 })), svg('circle', { cx: 70, cy: 100, r: (R * 0.7) / 25, fill: c }),
    LOOK.cream(70, 130, 'orange dwarf', { anchor: 'middle' }), LOOK.pale(70, 146, '0.7 Suns wide', { anchor: 'middle' }), LOOK.pale(70, 161, '0.15 Suns of light', { anchor: 'middle' }),
    LOOK.ink(gx, gy - 10, 'orange giant', { anchor: 'middle' }), LOOK.ink(gx, gy + 6, 'Arcturus', { as: 'note', anchor: 'middle' }), LOOK.ink(gx, gy + 22, '25 Suns wide', { as: 'note', anchor: 'middle' }), LOOK.ink(gx, gy + 37, '170 Suns of light', { as: 'note', anchor: 'middle' }),
    patch(24, 275), LOOK.cream(38, 272, 'A square meter of either shines the same.'), LOOK.pale(38, 287, 'The giant has over a thousand times as many.'),
  );
  return { node: s.node };
};

/** The diagram by itself, with nothing to move: the field guide's plate (plates.ts). */
export const hrStill = () => {
  const s = LOOK.still(W, 312, LOOK.dusk);
  s.svg.append(sky(W, 312, 10, 0), ...chart());
  return { node: s.node };
};
