// Lesson 2, A hand with skin between the fingers: a bat's wing beside a
// human hand, bone for bone (a still), and how a wing's shape (aspect ratio
// and wing loading) sets how slowly and tightly a bat can fly, what it costs,
// and so where it can hunt. The family trees and the clue board are live
// charts and charts from the lesson's JSON.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, slider, type FigureFactory } from './kit';
import { LOOK } from './look';
import { batAbove, chart, para } from './parts';

const W = 400;

// ---- A bat's wing and a human hand (still) --------------------------------------------------------

type P = [number, number];

/** A finger as a chain of bones from the wrist: smooth lines with pale joints. */
const finger = (pts: P[], width: number): SVGElement[] => [
  svg('path', { d: `M${pts.map((p) => p.join(',')).join('L')}`, fill: 'none', stroke: COL.bat, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  ...pts.slice(1, -1).map((p) => svg('circle', { cx: p[0], cy: p[1], r: width * 0.62, fill: LOOK.paper[0], stroke: COL.bat, 'stroke-width': 1.3 })),
];
/** The number at the tip of a finger, the same in both hands. */
const number = (x: number, y: number, i: number): SVGElement[] => [
  svg('circle', { cx: x, cy: y, r: 9, fill: COL.bat }),
  LOOK.ink(x, y + 4.4, String(i + 1), { anchor: 'middle', color: LOOK.color.cream }),
];

/**
 * What the reader should be able to work out: a wing is a hand. The same bones
 * in the same order, thumb first, with four fingers drawn out long to hold skin.
 */
export const handWingStill = () => {
  const s = LOOK.still(W, 292);
  // The human hand, palm up, wrist at the bottom.
  const hw: P = [72, 226];
  const human: P[][] = [
    [hw, [44, 204], [30, 182], [22, 164]],
    [hw, [58, 166], [54, 138], [52, 120], [51, 106]],
    [hw, [70, 162], [70, 130], [70, 110], [70, 96]],
    [hw, [82, 164], [86, 134], [88, 116], [89, 103]],
    [hw, [94, 170], [102, 148], [106, 134], [108, 123]],
  ];
  // The bat's wing, spread, seen from below: upper arm, forearm, wrist, then the fingers.
  const sh: P = [146, 226];
  const el: P = [190, 184];
  const wr: P = [252, 124];
  const bat: P[][] = [
    [wr, [246, 108], [238, 94]],
    [wr, [306, 84], [338, 68]],
    [wr, [310, 76], [352, 48], [378, 34]],
    [wr, [320, 128], [356, 142], [378, 156]],
    [wr, [298, 168], [318, 202], [330, 224]],
  ];
  const tips = bat.map((f) => f[f.length - 1]);
  const tag = (x: number, y: number, text: string, anchor?: 'end' | 'middle') => LOOK.soft(x, y, text, { anchor });
  s.svg.append(
    svg('path', { d: 'M46,244 C24,218 8,180 16,157 C28,150 38,170 45,184 L43,112 C43,96 58,96 59,110 L62,102 C62,84 78,84 79,100 L82,108 C82,92 97,92 97,112 L99,122 C102,112 118,114 115,132 L109,186 C107,216 100,236 97,244 Z', fill: COL.heat, 'fill-opacity': 0.13 }),
    ...human.flatMap((f) => finger(f, 4)),
    svg('path', { d: 'M72,228 V262 M61,231 V262', stroke: COL.bat, 'stroke-width': 4.4, 'stroke-linecap': 'round' }),
    ...human.flatMap((f, i) => number(f[f.length - 1][0] + (i === 0 ? -5 : i === 4 ? 3 : 0), f[f.length - 1][1] - 13, i)),
    LOOK.ink(68, 283, 'a human hand', { anchor: 'middle' }),
    // The membrane: from the body to the leg and out between the fingers, and the narrow web in front of the arm.
    svg('path', {
      d: `M${sh} L${el} L${wr} L${tips[1]} L${tips[2]} Q352,112 ${tips[3]} Q340,190 ${tips[4]} Q254,232 184,262 L146,246 Z`,
      fill: COL.wing, 'fill-opacity': 0.5,
    }),
    // Faint bands of fibers across the skin.
    svg('path', { d: 'M196,190 Q210,218 200,250 M218,170 Q240,206 234,240 M238,146 Q266,190 270,232 M330,76 Q318,100 330,130 M352,54 Q334,92 346,134 M314,152 Q322,176 322,204 M342,146 Q340,168 332,196', fill: 'none', stroke: COL.wing, 'stroke-width': 1.3, opacity: 0.6 }),
    svg('path', { d: `M${sh[0]},${sh[1] - 8} Q188,156 ${wr[0]},${wr[1] - 4} L${el} Z`, fill: COL.wing, 'fill-opacity': 0.34 }),
    svg('path', { d: 'M138,268 C122,262 122,226 130,212 C136,204 148,206 152,216 C158,236 152,262 138,268 Z', fill: COL.bat }),
    ...finger([sh, el, wr], 5),
    ...bat.flatMap((f) => finger(f, 3)),
    svg('path', { d: 'M238,94 q-7,-3 -5,-11', fill: 'none', stroke: COL.bat, 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
    ...bat.flatMap((f, i) => { const [x, y] = f[f.length - 1]; return number(x + [-14, 2, 9, 12, 5][i], y + [2, -14, -7, 4, 14][i], i); }),
    tag(196, 218, 'upper arm'),
    tag(206, 152, 'forearm', 'end'),
    tag(208, 80, 'thumb, free,', 'end'), tag(208, 94, 'with a claw', 'end'),
    tag(392, 266, 'skin with muscles,', 'end'), tag(392, 281, 'nerves and hairs', 'end'),
    LOOK.ink(262, 30, 'a bat’s wing', { anchor: 'middle' }),
  );
  return { node: s.node };
};

// ---- Wing shape ---------------------------------------------------------------------------------

const RHO = 1.2;
const G = 9.81;
/** The most lift a flapping bat's wing gives at slow speed, as a lift coefficient: a model's round number. */
const CL = 3;
/** The drag of the body and the wing's skin, as a coefficient, and the span efficiency. */
const CD0 = 0.04;
const E = 0.9;

/** The slowest a bat with this wing loading (newtons per square metre) can fly, in metres a second. */
export const slowest = (wl: number): number => Math.sqrt((2 * wl) / (RHO * CL));

/** The tightest turn, as the radius of the circle in metres: it depends only on wing loading. */
export const turnRadius = (wl: number): number => (2 * (wl / G)) / (RHO * CL);

/** The most lift for the least drag: a long, narrow wing does better. */
export const liftToDrag = (ar: number): number => 0.5 * Math.sqrt((Math.PI * E * ar) / CD0);

/** The speed that covers most ground for the energy, in metres a second. */
export const cruise = (ar: number, wl: number): number => Math.sqrt((2 * wl) / RHO) * Math.pow(1 / (Math.PI * E * ar * CD0), 0.25);

/** Energy to fly a kilometre, compared with a wing of aspect ratio 10 (1 = the same). */
export const costPerKm = (ar: number): number => liftToDrag(10) / liftToDrag(ar);

export type Niche = 'clutter' | 'edge' | 'open';

/** Where a wing lets a bat hunt: among branches, along edges and over water, or in open sky. */
export function niche(ar: number, wl: number): Niche {
  if (wl <= 8 && ar <= 6.6) return 'clutter';
  if (wl >= 12 && ar >= 7.5) return 'open';
  return 'edge';
}

/** Some of Washington's bats on the map: rough values from published wing measurements. */
export const BATS = [
  { name: "Townsend's big-eared", ar: 5.9, wl: 6.8 },
  { name: 'Long-eared myotis', ar: 6.1, wl: 6.4 },
  { name: 'Little brown', ar: 6.8, wl: 7.6 },
  { name: 'Big brown', ar: 6.9, wl: 10.5 },
  { name: 'Hoary', ar: 8.1, wl: 15.5 },
] as const;

const NICHE = {
  clutter: 'Hunts among branches and leaves, gleaning insects off them',
  edge: 'Hunts along tree lines and over water, catching insects in the air',
  open: 'Hunts high in open sky, fast and far',
};

/** A bat of 12 grams: its wing area and span for a wing loading and aspect ratio, in square metres and metres. */
export const wingSize = (ar: number, wl: number) => {
  const area = (0.012 * G) / wl;
  return { area, span: Math.sqrt(ar * area) };
};

// What the reader should be able to work out: a light, broad wing turns inside
// the gap between two trunks and a heavy one cannot; a long, narrow wing pays
// less for each kilometer. So wing shape sets where a bat hunts.
export const wingShapeFigure = figure(['clutter', 'open', 'both'], (_ctx, t) => {
  const f = LOOK.frame(W, 302, 5);
  const g = svg('g');
  f.svg.append(g);
  let ar = 7;
  let wl = 10;
  const seen = new Set<Niche>();
  const [plant, water] = [LOOK.deep(COL.plant), LOOK.deep(COL.water)];
  // The map: aspect ratio across, wing loading up.
  const ax = chart({
    x: 226, y: 40, w: 162, h: 174,
    across: { from: 5, to: 10, marks: [5, 6, 7, 8, 9, 10], name: 'aspect ratio: long, narrow →' },
    up: { from: 5, to: 18, marks: [5, 10, 15], name: 'wing loading, N/m²' },
  });

  const paint = () => {
    const n = niche(ar, wl);
    seen.add(n);
    const { span, area } = wingSize(ar, wl);
    // The bat from below, at 420 units a meter.
    const [cx, cy] = [96, 44];
    const half = (span / 2) * 420;
    const chord = (area / span) * 420;
    const wing = (sgn: number) => {
      const x = (k: number) => (cx + sgn * k).toFixed(1);
      const y = (k: number) => (cy + chord * k).toFixed(1);
      return [
        svg('path', { d: `M${x(4)},${cy - 5} L${x(half * 0.45)},${cy - 10} L${x(half)},${cy - 3} Q${x(half * 0.85)},${y(0.6)} ${x(half * 0.7)},${y(0.55)} Q${x(half * 0.55)},${y(1.1)} ${x(half * 0.35)},${y(1.05)} Q${x(half * 0.2)},${y(1.6)} ${x(4)},${y(1.5)} Z`, fill: '#93809f' }),
        svg('path', { d: `M${x(4)},${cy - 4} L${x(half * 0.45)},${cy - 10} L${x(half)},${cy - 3} M${x(half * 0.45)},${cy - 10} L${x(half * 0.7)},${y(0.55)} M${x(half * 0.45)},${cy - 10} L${x(half * 0.35)},${y(1.05)}`, fill: 'none', stroke: '#5d4d70', 'stroke-width': 1.3 }),
      ];
    };
    // Turning, from above: the tightest circle, between trunks a meter apart, at 60 units a meter.
    const r = turnRadius(wl);
    const [tx, ty, px] = [96, 190, 60];
    const fits = 2 * r <= 1;
    const bad = LOOK.deep(COL.bad);
    const trunk = (x: number) => [svg('circle', { cx: x, cy: ty, r: 13, fill: '#8b7560' }), svg('circle', { cx: x, cy: ty, r: 8.5, fill: 'none', stroke: '#c9b69c', 'stroke-width': 1.2 }), svg('circle', { cx: x, cy: ty, r: 4, fill: 'none', stroke: '#c9b69c', 'stroke-width': 1.2 })];
    redraw(g,
      LOOK.ink(12, 22, `span ${Math.round(span * 100)} cm`), LOOK.soft(180, 22, 'a 12 g bat', { anchor: 'end' }),
      ...wing(-1), ...wing(1),
      svg('ellipse', { cx, cy: cy + 4, rx: 5, ry: 12, fill: COL.bat }),
      LOOK.soft(tx, 122, 'trunks 1 m apart', { anchor: 'middle' }),
      svg('path', { d: `M${tx - px / 2},${ty - 62} V${ty - 20} M${tx + px / 2},${ty - 62} V${ty - 20} M${tx - px / 2},${ty - 56} H${tx + px / 2}`, stroke: LOOK.color.soft, 'stroke-width': 0.8 }),
      ...trunk(tx - px / 2 - 13), ...trunk(tx + px / 2 + 13),
      svg('circle', { cx: tx, cy: ty, r: r * px, fill: 'none', stroke: fits ? COL.bat : COL.bad, 'stroke-width': 2.4 }),
      batAbove(tx, ty + r * px, 0.62, 0, false),
      // The map and its zones.
      svg('rect', { x: ax.X(5), y: ax.Y(8), width: ax.X(6.6) - ax.X(5), height: ax.Y(5) - ax.Y(8), fill: COL.plant, opacity: 0.26 }),
      svg('rect', { x: ax.X(7.5), y: ax.Y(18), width: ax.X(10) - ax.X(7.5), height: ax.Y(12) - ax.Y(18), fill: COL.water, opacity: 0.2 }),
      ...ax.ground,
      LOOK.ink(ax.X(5) + 4, ax.Y(8) - 5, seen.has('clutter') ? 'clutter ✓' : 'clutter', { color: plant }),
      LOOK.ink(ax.X(10) - 4, ax.Y(18) + 15, seen.has('open') ? 'open sky ✓' : 'open sky', { color: water, anchor: 'end' }),
      LOOK.soft(ax.X(8.7), ax.Y(9), 'edges', { anchor: 'middle' }),
      ...BATS.map((b) => ax.dot(b.ar, b.wl, COL.data, 3.6)),
      LOOK.soft(ax.X(BATS[1].ar) + 7, ax.Y(BATS[1].wl) + 10, 'long-eared myotis'),
      LOOK.soft(ax.X(BATS[4].ar) - 7, ax.Y(BATS[4].wl) + 4, 'hoary', { anchor: 'end' }),
      LOOK.soft(ax.X(BATS[3].ar) - 8, ax.Y(BATS[3].wl) - 8, 'big brown', { anchor: 'middle' }),
      svg('circle', { cx: ax.X(ar), cy: ax.Y(wl), r: 7.5, fill: 'none', stroke: COL.call, 'stroke-width': 3 }),
      LOOK.ink(12, 276, `tightest turn: ${(2 * r).toFixed(1)} m across`, { color: fits ? LOOK.color.ink : bad }),
      LOOK.ink(12, 291, fits ? '✓ fits between the trunks' : '✕ too wide for the gap', { color: LOOK.deep(fits ? COL.good : COL.bad) }),
      ...para(226, 266, NICHE[n], 25, { strong: true, step: 14 }).slice(0, 3),
    );
    const c = costPerKm(ar);
    const next = !seen.has('clutter')
      ? 'Lower both sliders to move the ring into the green clutter box. '
      : !seen.has('open')
        ? `${n === 'clutter' ? 'That wing can hunt among branches. ' : ''}Now raise both to reach the blue open-sky box. `
        : n === 'open' ? 'That wing is built for open sky. ' : '';
    f.readout.textContent = `${next}Slowest flight ${slowest(wl).toFixed(1)} m/s, best cruising ${cruise(ar, wl).toFixed(1)} m/s. A kilometer costs ${c <= 1.005 ? 'the least energy of any wing here' : `${Math.round((c - 1) * 100)}% more energy than the longest, narrowest wing`}.`;
    if (t.goal === 'clutter' && n === 'clutter') t.done();
    if (t.goal === 'open' && n === 'open') t.done();
    if (t.goal === 'both' && seen.has('clutter') && seen.has('open')) t.done();
  };
  const a = slider('Aspect ratio', 5, 10, 0.1, ar, (v) => v.toFixed(1), (v) => { ar = v; paint(); }, 'wing');
  const w = slider('Wing loading', 5, 18, 0.5, wl, (v) => `${v.toFixed(1)} N/m²`, (v) => { wl = v; paint(); }, 'bat');
  f.controls.append(a.node, w.node);
  paint();
  return f.node;
});

export const FIGS: Record<string, FigureFactory> = {
  'hand-wing': handWingStill,
  'wing-shape': wingShapeFigure,
};
