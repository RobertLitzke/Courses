// Lesson 2, Clay made from feldspar: kaolinite and smectite edge on (a still),
// and a soil profile under more or less rain along a Washington transect,
// with the depth of its lime and its pH (a model after Jenny's Great Plains
// survey), guessed first.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { smooth } from '../../../../models/diagram-art/src/lines';
import { figure, guessFirst, slider } from './kit';
import { grit, LOOK, pathOf, torn } from './look';

const W = 400;

// ---- Kaolinite and smectite (still) -----------------------------------------------------------------

const TET = '#dcc48e';
const OCT = '#9db6d0';
const PLUM = '#a583dd';
const BLUE = '#6fb3e0';

/** One layer edge on: a band of tetrahedra (T) or octahedra (O). */
const band = (x: number, y: number, w: number, kind: 'T' | 'O') => svg('g', {},
  svg('rect', { x, y, width: w, height: 11, fill: kind === 'T' ? TET : OCT }),
  svg('path', { fill: kind === 'T' ? '#9a7c3f' : '#58728f', d: Array.from({ length: Math.floor(w / 13) }, (_, i) => (kind === 'T' ? `M${x + 2 + i * 13},${y + 10}l5,-8.4l5,8.4Z` : `M${x + 2 + i * 13},${y + 5.5}l5,-4.4l5,4.4l-5,4.4Z`)).join('') }));

const ion = (x: number, y: number, r = 6) => svg('g', {}, svg('circle', { cx: x, cy: y, r, fill: PLUM }), svg('path', { d: `M${x - 3},${y}h6M${x},${y - 3}v6`, stroke: '#ffffff', 'stroke-width': 1.7 }));

export const sheetsStill = () => {
  const s = LOOK.still(W, 300, LOOK.dusk);
  const [kx, sx, w] = [22, 226, 144];
  const drop = (x: number, y: number) => svg('circle', { cx: x, cy: y, r: 3.2, fill: BLUE });
  s.svg.append(LOOK.cream(kx, 24, 'Kaolinite', { as: 'title' }), LOOK.pale(kx + w, 24, '1:1', { anchor: 'end' }), LOOK.cream(sx, 24, 'Smectite', { as: 'title' }), LOOK.pale(sx + w, 24, '2:1', { anchor: 'end' }));
  // Kaolinite: pairs stacked tight, its little charge at the broken edges.
  for (let i = 0; i < 5; i++) {
    const y = 38 + i * 27;
    s.svg.append(band(kx, y, w, 'T'), band(kx, y + 11, w, 'O'));
    if (i < 4) s.svg.append(svg('path', { d: `M${kx + 6},${y + 24.5}H${kx + w - 4}`, stroke: LOOK.color.cream, 'stroke-width': 1.4, 'stroke-dasharray': '2 4' }));
  }
  s.svg.append(ion(kx + w + 9, 76), ion(kx + w + 9, 130));
  // Smectite: sandwiches short of positive charge, with water and ions between.
  for (let i = 0; i < 3; i++) {
    const y = 38 + i * 50;
    s.svg.append(band(sx, y, w, 'T'), band(sx, y + 11, w, 'O'), band(sx, y + 22, w, 'T'), LOOK.cream(sx - 6, y + 21, '−', { anchor: 'end', as: 'title', color: '#ffb59a' }));
    if (i < 2) s.svg.append(...[12, 36, 60, 84, 108, 132].map((x, k) => drop(sx + x, y + 41 + (k % 2 ? 2 : -2))), ...[24, 72, 120].map((x) => ion(sx + x, y + 41.5)));
  }
  const text = (x: number, lines: readonly string[]) => lines.map((t, i) => LOOK.pale(x, 196 + i * 15, t));
  s.svg.append(
    ...text(kx, ['Held tight by hydrogen', 'bonds. A little charge,', 'mostly at broken edges.']),
    ...text(sx, ['Swapped atoms leave each', 'layer negative. Ions and', 'water get in between, so', 'it swells and holds them.']),
    svg('path', { d: 'M22,254H378', stroke: LOOK.color.cream, 'stroke-width': 0.8, opacity: 0.3 }),
    band(22, 263, 28, 'T'), LOOK.pale(56, 273, 'silicon, in tetrahedra'), band(206, 263, 28, 'O'), LOOK.pale(240, 273, 'aluminum, in octahedra'),
    ion(30, 287, 5), LOOK.pale(56, 291, 'a nutrient ion'), drop(220, 287), LOOK.pale(240, 291, 'water'));
  return { node: s.node };
};

// ---- Rain and lime along a Washington transect ------------------------------------------------------

/** Places along the transect, with their yearly rainfall in mm (rounded). */
export const PLACES = [
  { name: 'Yakima', rain: 210 },
  { name: 'Ritzville', rain: 300 },
  { name: 'Pullman', rain: 560 },
  { name: 'Seattle', rain: 950 },
  { name: 'Olympics, west side', rain: 3000 },
] as const;

/** Depth to the lime layer in cm for a yearly rainfall in mm, or null when there is none in the top 150 cm (a model after Jenny, 1934, tuned to a cool climate). */
export function limeDepth(rain: number): number | null {
  const d = 0.33 * rain - 45;
  return d > 150 ? null : Math.max(8, d);
}

/** The pH of the topsoil for a yearly rainfall in mm (a model). */
export function topsoilPH(rain: number): number {
  return Math.max(4.5, Math.min(8.2, 8.0 - 3.0 * Math.log10(rain / 200)));
}

/** The rainfall, in mm, above which the model has no lime in the top 150 cm. */
export const NO_LIME = (150 + 45) / 0.33;

export const leachingFigure = figure(['transect'], (_ctx, t) => {
  const f = LOOK.frame(W, 316, 4, LOOK.dusk);
  let rain = 210;
  const seen = new Set<string>();
  const [X, Y, wide, px] = [48, 34, 206, 1.24];
  const DEPTH = 150; // cm drawn
  const floor = Y + DEPTH * px;
  const [cream, blue, plum] = [LOOK.color.cream, '#8cc6ee', '#c3a5f0'];
  // The face of silt the reader waters: torn at its edges, its grain pressed in once.
  const face = torn([[X, Y], [X + wide, Y], [X + wide, floor], [X, floor]], 3, 2.6);
  const top = svg('path', { fill: '#140d07' });
  const g = svg('g');
  const PH = (v: number) => Y + 18 + ((8.5 - v) / 4.5) * 158;
  const R = (mm: number) => 16 + (Math.log(mm / 150) / Math.log(3500 / 150)) * 368;
  f.svg.append(
    svg('path', { d: pathOf(face.map(([x, y]) => [x + 2, y + 4])), fill: '#0f0905' }), svg('path', { d: pathOf(face), fill: '#8a7853' }),
    grit(X + 4, Y + 6, wide - 8, DEPTH * px - 10, { sand: 6, silt: 60, clay: 12 }, 7), top, g,
    ...[0, 50, 100, 150].map((d) => LOOK.pale(X - 8, Y + d * px + 4, `${d}`, { anchor: 'end' })), LOOK.pale(X - 8, floor + 18, 'cm', { anchor: 'end' }),
    svg('rect', { x: 310, y: PH(8.5), width: 12, height: PH(4) - PH(8.5), rx: 6, fill: '#000', opacity: 0.4 }),
    ...[4, 5, 6, 7, 8].flatMap((v) => [svg('path', { d: `M324,${PH(v)}h5`, stroke: cream, 'stroke-width': 1.2 }), LOOK.pale(334, PH(v) + 4, `${v}`)]), LOOK.pale(350, PH(8) + 4, 'alkaline'), LOOK.pale(350, PH(4) + 4, 'acid'), LOOK.pale(350, PH(7) + 4, 'neutral'),
    // The transect: five places on one scale of rain.
    svg('path', { d: 'M16,282H384', stroke: cream, 'stroke-width': 1.3 }),
    ...PLACES.flatMap((p, i) => [svg('path', { d: `M${R(p.rain)},278v8`, stroke: cream, 'stroke-width': 1.3 }), LOOK.pale(Math.min(384, R(p.rain) + (i === 4 ? 26 : 0)), i % 2 ? 310 : 299, p.name.replace(', west side', ''), { anchor: i === 4 ? 'end' : 'middle' })]));
  const spots = makeRng(6);
  const ions = Array.from({ length: 24 }, () => [X + 14 + spots() * (wide - 28), Y + 34 + spots() * (DEPTH * px - 60)] as const);
  const nodules = Array.from({ length: 34 }, () => [X + 9 + spots() * (wide - 18), spots() * 24, 2 + spots() * 2.6] as const);
  const paint = () => {
    const lime = limeDepth(rain);
    const ph = topsoilPH(rain);
    const near = PLACES.reduce((a, b) => (Math.abs(Math.log(b.rain / rain)) < Math.abs(Math.log(a.rain / rain)) ? b : a));
    top.setAttribute('d', pathOf(torn([[X, Y], [X + wide, Y], [X + wide, Y + 27], [X, Y + 27]], 3, 2.6)));
    top.setAttribute('opacity', Math.max(0.3, Math.min(0.75, rain / 1200)).toFixed(2));
    const parts: SVGElement[] = [LOOK.cream(X, 22, `${Math.round(rain).toLocaleString('en-US')} mm of rain a year`, { as: 'title', color: blue })];
    // The rain soaking in: it stops where the lime lies, or runs out at the bottom.
    const stop = lime === null ? DEPTH * px + 22 : Math.max(16, lime * px - 4);
    const n = Math.max(2, Math.min(9, Math.round(rain / 130)));
    for (let i = 0; i < n; i++) {
      const x = X + (wide * (i + 0.5)) / n;
      parts.push(svg('path', { d: smooth([0, 1, 2, 3, 4, 5, 6].map((k) => [x + Math.sin(k * 1.7 + i * 2) * 3, Y + 3 + (k / 6) * (stop - 8)] as const)), fill: 'none', stroke: blue, 'stroke-width': 2.4, opacity: 0.8, 'stroke-linecap': 'round' }), svg('path', { d: `M${x - 5},${Y + stop - 9}h10l-5,9Z`, fill: blue }));
    }
    // Calcium and magnesium held on the clay: fewer as leaching grows.
    const bases = Math.round(24 * Math.max(0.1, Math.min(1, (ph - 4.3) / 3.7)));
    ions.slice(0, bases).forEach(([x, y]) => parts.push(svg('circle', { cx: x, cy: y, r: 4, fill: plum, stroke: '#2a1c3f', 'stroke-width': 1.2 })));
    if (lime !== null) {
      const ly = Y + lime * px;
      nodules.forEach(([x, dy, r]) => { if (ly + dy < floor - 3) parts.push(svg('circle', { cx: x, cy: ly + dy, r, fill: '#fffaf0', stroke: '#6d5c3a', 'stroke-width': 0.7 })); });
      parts.push(svg('path', { d: `M${X + wide + 2},${ly}h8`, stroke: cream, 'stroke-width': 1.4 }), LOOK.cream(X + wide + 14, ly + 1, 'lime'), LOOK.cream(X + wide + 14, ly + 16, `${Math.round(lime)} cm`));
    } else parts.push(svg('rect', { x: X + 22, y: floor - 44, width: wide - 44, height: 22, rx: 3, fill: '#1e150d', opacity: 0.88 }), LOOK.cream(X + wide / 2, floor - 29, 'no lime in the top 150 cm', { anchor: 'middle' }));
    const py = PH(ph);
    parts.push(LOOK.cream(388, 22, `Topsoil pH ${ph.toFixed(1)}`, { anchor: 'end', as: 'title' }),
      LOOK.pale(X + wide / 2, floor + 36, lime === null ? 'water drains out, with the calcium' : 'the water stops part way down', { anchor: 'middle' }),
      svg('rect', { x: 312, y: py, width: 8, height: PH(4) - py - 2, rx: 4, fill: plum }), svg('circle', { cx: 316, cy: py, r: 7, fill: cream, stroke: '#1e150d', 'stroke-width': 2 }),
      svg('circle', { cx: R(rain), cy: 282, r: 6, fill: blue, stroke: '#1e150d', 'stroke-width': 1.8 }));
    redraw(g, ...parts);
    if (!open()) return;
    seen.add(near.name);
    f.readout.textContent = lime !== null
      ? `Near ${near.name}: ${Math.round(rain)} mm soaks only part way down before roots and the summer draw it back. Calcium stays, held on the clay and as lime at about ${Math.round(lime)} cm. Topsoil pH about ${ph.toFixed(1)}.`
      : `Near ${near.name.replace(/^Olympics.*/, 'the Olympics')}: ${Math.round(rain).toLocaleString('en-US')} mm drains right through, carrying calcium and magnesium away. Hydrogen and aluminum take their place, and the pH falls to about ${ph.toFixed(1)}.`;
    if (seen.has('Yakima') && seen.has('Olympics, west side')) t.done();
  };
  const rs = slider('Rain each year', { min: 150, max: 3500, value: rain, scale: 'log', show: (v) => `${Math.round(v)} mm`, onInput: (v) => { rain = v; paint(); }, color: 'water' });
  f.controls.append(rs.node);
  const open = guessFirst(t, f, {
    ask: 'Soils formed in the same silt, from dry Yakima west to the Olympic rainforest. Above roughly what yearly rainfall is there no lime left in the top meter and a half?',
    options: ['About 300 mm', 'About 600 mm', 'About 1,500 mm'],
    answer: 1,
    why: [
      'At 300 mm the water still stops within the top meter, and the lime layer is there to dig into, as around Ritzville.',
      'Around 600 mm, a little more than Pullman gets on the eastern Palouse, the lime has been leached below 150 cm or out of the soil altogether. Jenny found a similar limit on the Great Plains.',
      'Seattle gets about 950 mm, and its soils have no lime and are acid, so the limit lies well below 1,500 mm.',
    ],
    sliders: [rs],
    after: () => paint(),
  });
  paint();
  return f.node;
});
