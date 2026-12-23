// Branch F5: how a 19th century corset is built, as a still. Shaped panels
// of strong cotton coutil are sewn edge to edge, with narrow channels holding
// strips of whalebone (baleen) or, later, steel; a steel busk at the front
// opens with studs and loops; metal eyelets at the back take the lacing.
// The front view and the back view are shown side by side.

import { svg } from 'didactics/dom';
import { linen, LIT, LOOK, strand } from './look';
import { lit, weaveOver } from './pieces';
// The reader should be able to see what does which job: panels make the shape,
// bones spread the pull, the busk opens it and the lacing draws it in.

const [W, H] = [400, 344];
const [TOP, TALL] = [40, 190];
const COUTIL = '#dcc9a2';

/** How wide half a corset is at `v` down it, 0 the top and 1 the foot: full at the chest, in at the waist, out at the hip. */
const side = (v: number) => 55 + 22 * Math.cos(v * 2 * Math.PI * 0.94 + 0.12) + 4 * v;
/** The top and bottom edges, by how far out from the middle: a dip at the front, a long point below. */
const top = (u: number) => TOP + 16 * (1 - Math.sin(u * Math.PI * 0.8));
const foot = (u: number) => TOP + TALL - 26 * u ** 1.5;
/** A line down the corset at `u` of the way from its middle to its side. */
const down = (cx: number, dir: 1 | -1, u: number, from = 0, to = 1): string[] => Array.from({ length: 21 }, (_, i) => { const v = from + ((to - from) * i) / 20; return `${(cx + dir * u * side(v)).toFixed(1)},${(top(u) + (foot(u) - top(u)) * v).toFixed(1)}`; });

function half(cx: number, dir: 1 | -1, weave: string, channel: string): SVGElement[] {
  const edge = (at: (u: number) => number, v: number) => Array.from({ length: 11 }, (_, i) => `${(cx + dir * (i / 10) * side(v)).toFixed(1)},${at(i / 10).toFixed(1)}`);
  const outline = `M${[...edge(top, 0), ...down(cx, dir, 1), ...edge(foot, 1).reverse()].join('L')}Z`;
  const shade = [0, 0.34, 0.67].map((u, i) => svg('path', { d: `M${[...down(cx, dir, u), ...down(cx, dir, u + 0.335).reverse()].join('L')}Z`, fill: ['#ffffff', '#ffffff', '#3a2c22'][i], opacity: [0.22, 0.05, 0.13][i] }));
  return [
    svg('path', { d: outline, fill: COUTIL }), ...shade, svg('path', { d: outline, fill: weave }),
    svg('path', { d: outline, fill: 'none', stroke: '#8d7447', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    // The seams between the panels, and the bones in their channels.
    ...[0.34, 0.67].map((u) => svg('path', { d: `M${down(cx, dir, u).join('L')}`, fill: 'none', stroke: '#8d7447', 'stroke-width': 1.3, 'stroke-dasharray': '3 2.6' })),
    ...[0.22, 0.5, 0.83].flatMap((u) => [svg('path', { d: `M${down(cx, dir, u, 0.05, 0.95).join('L')}`, fill: 'none', stroke: '#75603c', 'stroke-width': 6, 'stroke-linecap': 'round' }), svg('path', { d: `M${down(cx, dir, u, 0.05, 0.95).join('L')}`, fill: 'none', stroke: channel, 'stroke-width': 3.8, 'stroke-linecap': 'round' })]),
  ];
}

export function corsetStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H);
  const weave = weaveOver(2.2);
  const steel = lit('#9aa6bb', { up: true });
  const [fx, bx, gap] = [104, 296, 9];
  s.append(linen(W, H), weave.defs, steel.defs, LOOK.ink(fx, 24, 'Front', { as: 'title', anchor: 'middle' }), LOOK.ink(bx, 24, 'Back', { as: 'title', anchor: 'middle' }),
    ...half(fx, -1, weave.url, '#f2e6c8'), ...half(fx, 1, weave.url, '#f2e6c8'), ...half(bx - gap, -1, weave.url, '#f2e6c8'), ...half(bx + gap, 1, weave.url, '#f2e6c8'));
  // The busk: two steels edge to edge, with loops on one hooking over studs on the other.
  s.append(svg('rect', { x: fx - 6.5, y: TOP + 20, width: 6, height: TALL - 28, rx: 2, fill: steel.url }), svg('rect', { x: fx + 0.5, y: TOP + 20, width: 6, height: TALL - 28, rx: 2, fill: steel.url }));
  for (let k = 0; k < 5; k++) { const y = TOP + 38 + k * 32; s.append(svg('rect', { x: fx - 5, y: y - 4, width: 13, height: 8, rx: 4, fill: 'none', stroke: '#48546e', 'stroke-width': 2 }), svg('circle', { cx: fx + 4, cy: y, r: 2.6, fill: '#f3f6fb' })); }
  // The lacing, crossing from eyelet to eyelet.
  const eyes = Array.from({ length: 11 }, (_, k) => TOP + 24 + k * 15);
  const x = gap + 6;
  for (const way of [1, -1] as const) s.append(strand(`M${eyes.map((y, k) => `${bx + (k % 2 ? way : -way) * x},${y}`).join('L')}`, 3.6, LIT.yarn));
  for (const y of eyes) for (const w of [-1, 1]) s.append(svg('circle', { cx: bx + w * x, cy: y, r: 3.4, fill: 'none', stroke: '#5b667e', 'stroke-width': 2 }));
  const [out, low] = [(cx: number, u: number, v: number): [number, number] => [cx + u * side(v), top(u) + (foot(u) - top(u)) * v], 262];
  const lead = (a: readonly [number, number], b: readonly [number, number]) => LOOK.tag(a, b, '').slice(0, 3);
  s.append(...lead([fx, TOP + TALL - 14], [67, low - 10]), LOOK.ink(16, low, 'Steel busk'), LOOK.soft(16, low + 15, 'studs and loops:'), LOOK.soft(16, low + 29, 'opens at the front'),
    ...lead([bx, TOP + TALL - 16], [263, low - 10]), LOOK.ink(212, low, 'Metal eyelets, lacing'), LOOK.soft(212, low + 15, 'tightened at the back'),
    ...lead(out(fx, 0.5, 0.88), [135, low + 47]), LOOK.ink(16, low + 52, 'Bones in channels'), LOOK.soft(16, low + 67, 'baleen, later steel'),
    ...lead(out(bx + gap, 0.68, 0.84), [352, low + 36]), LOOK.ink(212, low + 45, 'Shaped panels of'), LOOK.soft(212, low + 60, 'strong cotton (coutil)'));
  return { node };
}
