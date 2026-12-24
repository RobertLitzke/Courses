// Branch S1, The hill that drained a reservoir: water seeping from the
// reservoir behind the Masonry Dam through the glacial moraine beside it, by
// Darcy's law, as the reservoir rises and the gravel gets coarser.

import { svg } from 'didactics/dom';
import { arrow, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { height } from 'didactics/units';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, guessFirst, sig, slider, type FigureFactory } from './kit';
import { hachures, INK, LOOK, type Pt } from './look';
import { box, patch, rule, run } from './pieces';

const W = 400;

/** How easily water passes through each kind of ground, in metres a second (lesson 3's conductivity). */
export const GROUNDS: readonly { name: string; k: number }[] = [
  { name: 'clay', k: 1e-9 },
  { name: 'silt', k: 1e-7 },
  { name: 'fine sand', k: 1e-5 },
  { name: 'sand and gravel', k: 1e-4 },
  { name: 'clean gravel', k: 1e-3 },
];

/** The model moraine: the path from the reservoir to the springs on the far side, and how long a front of shore it runs along, in metres. */
export const MORAINE = { path: 1500, front: 3000 } as const;

/** Seattle's average draw from both its rivers, m³/s (about 120 million gallons a day). */
export const CITY_DRAW = 5;

/**
 * Water seeping through a bank of gravel from a reservoir standing `depth`
 * metres up its face (above the gravel's floor, where the springs come out on
 * the far side), in m³/s: Darcy's
 * law for water flowing with a free surface over a level floor (Dupuit's
 * form), q = K (h₁² − h₂²) / 2L for each metre of shore, with h₂ = 0 at the
 * springs. Both the push (the head) and the wet thickness the water flows
 * through grow with the depth, so the seepage goes as its square.
 */
export function seepage(depth: number, k: number, path: number = MORAINE.path, front: number = MORAINE.front): number {
  const h = Math.max(0, depth);
  return (k * h * h) / (2 * path) * front;
}

/** The height of the water table a fraction `s` (0 at the reservoir, 1 at the springs) of the way through the bank. */
export const waterTable = (depth: number, s: number) => Math.sqrt(Math.max(0, depth * depth * (1 - s)));

const flowWords = (q: number, units: 'metric' | 'imperial') =>
  units === 'metric' ? `${q < 0.001 ? 'under 0.001' : sig(q, 2)} m³ a second` : `${q * 35.31 < 0.05 ? 'under 0.05' : sig(q * 35.31, 2)} cubic feet a second`;

// What it is for: feel that a deeper reservoir leaks far more than its depth
// suggests, because two things grow at once: the wet face of the gravel gets
// taller and the water in it slopes down more steeply. Both are drawn before
// the guess, and the square of boxes after it puts them together.
export const seepFigure = figure(['double'], (ctx, t) => {
  const units = ctx.save.units;
  // To the nearest 5 feet, so that twice as high also reads as twice as high.
  const up = (m: number, u: typeof units) => (u === 'metric' ? height(m, u) : `${Math.round((m * 3.281) / 5) * 5} ft`);
  const f = LOOK.frame(W, 304, 5);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft, deep } = LOOK;
  const [blue, green, orange] = [COL.water, COL.ground, COL.flow].map(deep);
  let depth = 20;
  let kind = 4;
  let low = true;
  let high = false;
  // The section, one scale up and down: the reservoir, the moraine, the springs.
  const [base, perM, x0, x1] = [186, 1.72, 112, 318];
  const Y = (m: number) => base - m * perM;
  const crest = (u: number) => (u < 0.3 ? 80 - 14 * ((0.3 - u) / 0.3) ** 2 : 80 * (1 - ((u - 0.3) / 0.7) ** 2));
  const hillAt = (x: number) => Y(crest(Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))));
  const hill: Pt[] = [[x0 - 14, base]];
  for (let i = 0; i <= 40; i++) hill.push([x0 + (i / 40) * (x1 - x0), Y(crest(i / 40))]);
  const rng = makeRng(5);
  const grains = Array.from({ length: 126 }, (_, i) => ({ u: 0.02 + 0.95 * ((((i % 14) + (Math.floor(i / 14) % 2) / 2 + rng() * 0.7) / 14) % 1), v: ((Math.floor(i / 14) + rng() * 0.8) / 9) * 0.98, r: 0.7 + rng() * 0.6 }));
  const chart = axes(LOOK, { x: 206, y: 230, w: 168, h: 50, across: { from: 0, to: 60, marks: [0, 20, 40, 60].map((m) => [m, m ? up(m, units) : '0'] as const) }, up: { from: 0, to: 9.4, marks: [[1, '1×'], [4, '4×'], [9, '9×']] } });
  const times = (m: number) => (m / 20) ** 2;
  const paint = () => {
    const k = GROUNDS[kind].k;
    const q = seepage(depth, k);
    const table: Pt[] = [];
    for (let i = 0; i <= 40; i++) table.push([x0 + (i / 40) * (x1 - x0), Y(Math.min(waterTable(depth, i / 40), crest(i / 40)))]);
    const width = q <= 0 ? 0 : Math.min(9, 1 + 2.4 * Math.log10(1 + q * 400));
    const face = x0 - 14 + (depth / 66) * 14;
    const seen: Pt[] = [];
    // Before the guess: where 40 m of water would stand, and how it would slope down to the springs.
    const ghost: Pt[] = [[0, Y(40)], [x0 - 14 + (40 / 66) * 14, Y(40)]];
    for (let i = 0; i <= 40; i++) ghost.push([x0 + (i / 40) * (x1 - x0), Y(waterTable(40, i / 40))]);
    // A square of boxes, each what seeps through at 20 m: wider for the wetter gravel, taller for the steeper slope.
    const [bx, bb, side] = [30, 285, 18];
    const n = depth / 20;
    const cells = open() ? [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [i, j] as const)) : [[0, 0] as const];
    for (let m = 0; m <= 60; m += 2) seen.push([m, times(m)]);
    redraw(g,
      // The reservoir, a step darker every 20 m down from its surface.
      box(0, Y(depth), face, depth * perM, COL.water, { opacity: 0.34 }), ...[20, 40].filter((m) => depth > m).map((m) => box(0, Y(depth - m), face, (depth - m) * perM, COL.water, { opacity: 0.2 })),
      patch(hill, '#e5d6b4'), patch([...hill.slice(0, 2), [x0, base]], '#e5d6b4'),
      ...(depth ? [patch([[x0 - 14, base], [face, Y(depth)], ...table, [x1, base]], COL.ground, 0.42)] : []),
      ...grains.map((p) => svg('circle', { cx: (x0 + p.u * (x1 - x0)).toFixed(1), cy: Y(2 + p.v * (crest(p.u) - 5)).toFixed(1), r: (p.r * [0.7, 1, 1.4, 2.1, 3][kind]).toFixed(1), fill: '#c79b5e', stroke: '#8a6a34', 'stroke-width': kind >= 3 ? 0.6 : 0 })),
      hachures(hillAt, x0 + 6, x1 - 24, { every: 7, long: 8 }), run(hill, INK.ink, 1.3),
      rule(0, Y(depth), face, Y(depth), blue, 2.4),
      ...(depth ? [run(table, green, 2.2, { 'stroke-dasharray': '6 3' })] : []),
      ...(width > 0 && depth > 6 ? [0.17, 0.46, 0.74].map((s) => { const y = Y(waterTable(depth, s) * 0.42); return arrow(x0 + s * (x1 - x0) - 24, y, x0 + s * (x1 - x0) + 22, y + 2, orange, Math.max(1.4, width * 0.6)); }) : []),
      box(0, base, W, 8, '#aebbad'), rule(0, base, W, base, INK.ink, 1.3),
      ...(q > 0.002 ? [svg('path', { d: `M${x1 - 4},${base - 2}q14,3 30,1t52,1`, fill: 'none', stroke: blue, 'stroke-width': Math.max(1.6, width * 0.8), 'stroke-linecap': 'round' })] : []),
      ink(8, 21, 'Reservoir', { as: 'title' }), soft(8, 37, 'behind the dam'),
      ink(392, 21, 'Moraine of sand and gravel', { anchor: 'end' }), soft(392, 37, 'left by the ice', { anchor: 'end' }),
      ...(depth ? [ink(8, Math.max(54, Y(depth) - 7), up(depth, units), { color: blue })] : []),
      ink(392, base - 40, 'springs on', { anchor: 'end', color: blue }), ink(392, base - 25, 'the far side', { anchor: 'end', color: blue }),
      ...(depth ? [ink(x0 + 96, Y(waterTable(depth, 0.46)) - 7, 'water table', { anchor: 'middle', color: green, edge: '#e5d6b4' })] : []),
      ...(open() ? [] : [run(ghost, blue, 2, { 'stroke-dasharray': '5 3' }), ink(8, Y(40) - 7, `${up(40, units)}?`, { color: blue })]),
      ink(12, 221, 'What seeps through'),
      ...cells.map(([i, j]) => box(bx + i * side, bb - (j + 1) * side, side, side, '#ffffff', { opacity: 0.5, stroke: INK.ink, 'stroke-width': 0.6 })),
      box(bx, bb - n * side, n * side, n * side, COL.flow, { opacity: 0.75 }),
      ...cells.map(([i, j]) => box(bx + i * side, bb - (j + 1) * side, side, side, 'none', { stroke: INK.ink, 'stroke-width': 0.6, opacity: 0.6 })),
      ...(open() ? [
        soft(bx + 1.5 * side, 298, 'more wet gravel', { anchor: 'middle' }), soft(bx + 3 * side + 7, 252, 'a steeper'), soft(bx + 3 * side + 7, 267, 'slope'),
      ] : [soft(bx + side + 9, 280, `one box: what seeps through at ${up(20, units)}`)]),
      ...(open() ? chart.ground : []),
      ...(open() ? [chart.curve(seen, orange), rule(chart.X(depth), chart.Y(0), chart.X(depth), chart.Y(times(depth)), INK.ink, 1), chart.dot(depth, times(depth), orange, 5), ink(chart.X(depth) + (depth > 34 ? -9 : 7), depth > 52 ? chart.Y(times(depth)) + 17 : Math.max(243, chart.Y(times(depth)) - 6), `${sig(times(depth), 2)}×`, { anchor: depth > 34 ? 'end' : 'start', color: orange, edge: LOOK.paper[0] })] : []),
    );
    if (!open()) return;
    if (depth <= 20) low = true;
    if (depth >= 40 && low) high = true;
    const share = (q / CITY_DRAW) * 100;
    const compare = share < 1 ? 'a trickle beside what Seattle draws.' : share < 100 ? `about ${Math.round(share)}% of what all Seattle draws on an average day.` : `more than all Seattle draws on an average day.`;
    f.readout.textContent = `Seepage through the model moraine: ${flowWords(q, units)}, ${compare} ${depth >= 40 ? `That is ${sig(times(depth), 2)} times what ${up(20, units)} gives: a taller wet face, and a steeper slope to drive the water through it.` : 'Raise the reservoir, or make the gravel coarser.'}`;
    if (high && t.goal === 'double') t.done();
  };
  const ds = slider('Reservoir up the moraine', 0, 60, 1, depth, (v) => up(v, units), (v) => { depth = v; paint(); }, 'water');
  const ks = slider('The moraine is', { steps: GROUNDS.map((_, i) => i), value: kind, show: (i) => GROUNDS[i].name, onInput: (i) => { kind = i; paint(); }, color: 'sediment' });
  f.controls.append(ds.node, ks.node);
  const open = guessFirst(t, f, {
    ask: `Now the reservoir is raised to the dashed line, twice as high. Follow the water from there to the springs, and compare the two paths. What happens to the seepage?`,
    // In the order an earlier save knows them: about the same, twice, four times.
    options: ['It stays about the same', 'It about doubles', 'It far more than doubles'],
    answer: 2,
    reveal: 'done',
    sliders: [ds, ks],
    after: () => paint(),
  });
  paint();
  return f.node;
});

export const figures: Record<string, FigureFactory> = {
  'cedar-seep': seepFigure,
};
