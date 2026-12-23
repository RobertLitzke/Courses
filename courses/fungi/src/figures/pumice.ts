// Branch N2, Gophers on the pumice: plots of bare pumice after the 1980
// eruption, with or without a day of gopher digging, and the plants that
// take hold in the years after.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, guessFirst, player, slider } from './kit';
import { INK, LOOK, stipple } from './look';

const W = 400;

/** Mounds a day of gopher digging leaves in a plot, at fixed spots (x, y in a 0..1 square). */
export const MOUNDS: readonly [number, number][] = [[0.22, 0.3], [0.62, 0.22], [0.4, 0.68], [0.78, 0.7]];

/** Fixed candidate spots for seedlings. */
const SPOTS: readonly [number, number][] = Array.from({ length: 140 }, (_, i) => [((i * 0.618034) % 1), ((i * 0.381966 * 1.7 + 0.13) % 1)] as [number, number]);

/**
 * Plants established in a plot after `years`. A seedling needs a root fungus
 * to survive the bare pumice, except the lupines, which fix their own
 * nitrogen. Fungal spores come up with soil in gopher mounds and spread a
 * little each year from plants that already have them.
 */
export function plants(years: number, gophers: boolean): { fungal: number; lupines: number; spots: { x: number; y: number; kind: 'fungal' | 'lupine' }[] } {
  const reach = gophers ? 0.08 + 0.035 * years : 0;
  const spots: { x: number; y: number; kind: 'fungal' | 'lupine' }[] = [];
  SPOTS.forEach(([x, y], i) => {
    const near = MOUNDS.some(([mx, my]) => Math.hypot(x - mx, y - my) < reach);
    if (near && i % 3 !== 0 && years >= 1) spots.push({ x, y, kind: 'fungal' });
    else if (i % 17 === 0 && years >= 2) spots.push({ x, y, kind: 'lupine' });
  });
  return { fungal: spots.filter((s) => s.kind === 'fungal').length, lupines: spots.filter((s) => s.kind === 'lupine').length, spots };
}

export const pumiceFigure = figure(['years'], (ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let years = 0;
  const SIZE = 182;
  const TOP = 34;
  const lupine = (x: number, y: number) => svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, svg('path', { d: 'M0,5V-3M0,4q-5,-1 -6,-4M0,4q5,-1 6,-4', stroke: '#4f7a3a', 'stroke-width': 1.5, fill: 'none', 'stroke-linecap': 'round' }), svg('path', { d: 'M-2.8,-2 L0,-11 L2.8,-2 Z', fill: '#6a5fc0' }));
  const plant = (x: number, y: number) => svg('path', { d: `M${x.toFixed(1)},${(y + 4).toFixed(1)}v-4 q-5,0 -6,-5 q5,0 6,5 q1,-5 6,-5 q-1,5 -6,5`, fill: COL.leaf, stroke: COL.leaf, 'stroke-width': 1, 'stroke-linejoin': 'round' });
  // Bare pumice is the same in both plots.
  const ground = (x0: number) => svg('g', {}, svg('rect', { x: x0, y: TOP, width: SIZE, height: SIZE, rx: 5, fill: '#dfdad6' }), stipple([x0 + 2, TOP + 2, SIZE - 4, SIZE - 4], () => 0.4, '#8d8588', { size: 2, gap: 6, seed: 5, opacity: 0.4 }));
  const plots = [ground(12), ground(206)];
  const plot = (x0: number, gophers: boolean): SVGElement[] => {
    const p = plants(years, gophers);
    const at = (x: number, y: number): [number, number] => [x0 + 8 + x * (SIZE - 16), TOP + 12 + y * (SIZE - 20)];
    const reach = 0.08 + 0.035 * years;
    const grown = [
      ...(gophers ? MOUNDS.flatMap(([mx, my]) => {
        const [x, y] = at(mx, my);
        return [
          // How far the root fungi have spread from each mound.
          ...(years > 0 && open() ? [svg('ellipse', { cx: x, cy: y, rx: reach * (SIZE - 16), ry: reach * (SIZE - 20), fill: COL.hypha, 'fill-opacity': 0.24, stroke: COL.hypha, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' })] : []),
          svg('ellipse', { cx: x, cy: y, rx: 13, ry: 9, fill: '#7d6248' }), stipple([x - 12, y - 8, 24, 16], (px, py) => (((px - x) / 12) ** 2 + ((py - y) / 8) ** 2 < 1 ? 0.6 : 0), '#33202b', { size: 1.3, gap: 3, opacity: 0.6 }),
        ];
      }) : []),
      ...p.spots.map((s) => (s.kind === 'lupine' ? lupine(...at((s.x + s.y * 2.7) % 1, s.y)) : plant(...at(s.x, s.y)))),
    ];
    return [
      svg('svg', { x: x0, y: TOP, width: SIZE, height: SIZE, viewBox: `${x0} ${TOP} ${SIZE} ${SIZE}` }, ...grown),
      LOOK.ink(x0 + SIZE / 2, 23, gophers ? 'one day of gophers, 1982' : 'no gophers', { anchor: 'middle' }),
      LOOK.ink(x0 + SIZE / 2, 233, `${p.fungal + p.lupines} plants`, { anchor: 'middle' }),
    ];
  };
  const paint = () => {
    redraw(g, ...plots,
      ...plot(12, true), ...plot(206, false),
      svg('ellipse', { cx: 20, cy: 250, rx: 7, ry: 5, fill: '#7d6248' }), LOOK.soft(32, 254, 'mound'),
      ...(open() ? [
        svg('circle', { cx: 86, cy: 250, r: 5.5, fill: COL.hypha, 'fill-opacity': 0.35, stroke: INK.soft, 'stroke-width': 1, 'stroke-dasharray': '2 2' }), LOOK.soft(96, 254, 'root fungi'),
        plant(172, 251), LOOK.soft(183, 254, 'needs them'), lupine(270, 252), LOOK.soft(280, 254, 'lupine: does not'),
      ] : []),
    );
    if (!open()) return;
    f.readout.textContent = years === 0
      ? 'Two plots of bare pumice, two years after the eruption. In one, gophers were let dig for a single day; their mounds (brown) bring up old soil.'
      : years < 3
        ? 'Seeds blow onto both plots alike. Only near the mounds do seedlings find root fungi, and only those survive, along with a few lupines (purple), which need none.'
        : `Year ${years}: the plants around the mounds spread their fungi outward, and more seedlings take hold. The plot without gophers still has only scattered lupines.`;
    if (years >= 6) t.done();
  };
  const ys = slider('Years after the gophers', 0, 10, 1, years, (v) => `${v}`, (v) => { years = v; paint(); }, 'leaf');
  const play = player(ys, ctx, { seconds: 6 });
  f.controls.append(play.node, ys.node);
  const open = guessFirst(t, f, {
    ask: 'Seeds blow onto bare volcanic pumice. What stops most seedlings from surviving?',
    options: ['No root fungi in the pumice', 'Too much sunlight', 'Animals eat them all'],
    answer: 0,
    sliders: [ys],
    after: () => paint(),
  });
  paint();
  return f.node;
});
