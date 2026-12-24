// The ice age floods, F3: forty flood beds in a side valley, and what lies
// between them if years passed from one flood to the next.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { figure, guessFirst, player, slider } from './kit';
import { bed, INK, LOOK } from './look';
import { along, said, shape } from './pieces';

const W = 400;

/** Floods that left beds at Burlingame Canyon in Waitt's count, roughly. */
export const BEDS_SEEN = 40;
/** The flood after which Mount St Helens ash fell, in this sketch (the set S ashes lie high in the pile). */
const ASH_AFTER = 28;

const SAND = '#e0c78f';
const SILT = '#a58b6b';
const ASH = '#ffffff';
/** The pile, and the close-up beside it. */
const PILE = { x: 14, w: 168, foot: 268, bed: 5.6 };
const NEAR = { x: 226, y: 46, w: 160, h: 222 };

/** One bed close up, from sand at its foot to silt at its top, with coarse grains low down. */
function graded(y: number, h: number, seed: number): SVGElement[] {
  const top = along((x) => y + 1.5 * Math.sin(x / 19 + seed), NEAR.x, NEAR.x + NEAR.w, 8);
  const at = (u: number): P[] => top.map(([x, v]) => [x, v + h * u]);
  return [
    bed(top, at(1.03), SILT, seed, 0.7), shape([...at(0.3), ...at(1.03).reverse()], '#bba077'), shape([...at(0.6), ...at(1.03).reverse()], SAND),
    ...Array.from({ length: 34 }, (_, i) => svg('circle', { cx: NEAR.x + 5 + ((i * 47 + seed * 13) % (NEAR.w - 10)), cy: (y + h * (0.99 - 0.36 * ((i * 0.618) % 1) ** 1.4) - 1).toFixed(1), r: (1.7 - 1.1 * ((i * 0.618) % 1)).toFixed(1), fill: '#9a7a48' })),
  ];
}

/** A burrow dug down from the top of a bed and filled with the sand of the next. */
const burrow = (x: number, y: number, lean: number): SVGElement => svg('g', {},
  svg('path', { d: `M${x},${y - 4}c${lean},14 ${lean * 1.6},22 ${lean * 0.4},36c${-lean * 0.5},8 ${lean},12 ${lean * 1.8},12`, fill: 'none', stroke: '#6d5439', 'stroke-width': 12, 'stroke-linecap': 'round' }),
  svg('path', { d: `M${x},${y - 5}c${lean},15 ${lean * 1.6},23 ${lean * 0.4},37c${-lean * 0.5},8 ${lean},12 ${lean * 1.8},12`, fill: 'none', stroke: SAND, 'stroke-width': 9, 'stroke-linecap': 'round' }));

// What it is for: working out that burrows and clean ash between beds need
// years of dry ground, so each bed is its own flood. The pile shows how many;
// the close-up shows what lies between any two.
export const bedsFigure = figure(['counted'], (ctx, t) => {
  const f = LOOK.frame(W, 284, 5);
  const g = svg('g');
  f.svg.append(g);
  f.svg.setAttribute('aria-label', 'A cut through a valley floor built up by flood beds, with two beds enlarged beside it. Each flood leaves a bed that grades from sand at the bottom to silt at the top. With years between floods, burrows dug down from the top of a bed are filled by the next bed, and a thin layer of volcanic ash lies between two beds.');
  let gap = 0;
  let n = 0;
  let isOpen: () => boolean = () => false;
  const paint = () => {
    const open = isOpen();
    const dry = !open || gap >= 1;
    const { x, w, foot } = PILE;
    const top = (k: number) => foot - k * PILE.bed;
    const parts: (SVGElement | null)[] = [bed([[x, foot], [x + w, foot]], [[x, 278], [x + w, 278]], '#7f6b5a', 3)];
    for (let k = 0; k < n; k++) {
      const y = top(k + 1);
      parts.push(svg('rect', { x, y, width: w, height: PILE.bed, fill: k % 2 ? '#dcc48f' : '#e6d2a2' }), svg('rect', { x, y, width: w, height: 1.7, fill: SILT }));
      if (dry && k < n - 1) for (let b = 0; b < 3; b++) parts.push(svg('path', { d: `M${(x + 12 + ((k * 0.618 + b * 0.36 + (k % 3) * 0.11) % 1) * (w - 26)).toFixed(1)},${y.toFixed(1)}q2,5 -1,${PILE.bed + 3}`, fill: 'none', stroke: '#6d5439', 'stroke-width': 1.8 }));
    }
    const ash = open && n > ASH_AFTER + 1;
    const ay = top(ASH_AFTER + 1);
    if (ash && dry) parts.push(line(x, ay, x + w, ay, INK, 4), line(x, ay, x + w, ay, ASH, 2.2));
    if (n) parts.push(line(x, top(n), x + w, top(n), INK, 1.6));
    parts.push(LOOK.ink(x, Math.min(top(n) - 9, 250), n ? `${n} ${n === 1 ? 'bed' : 'beds'}` : 'the valley floor', { as: 'title' }));
    // The close-up: the join of two beds, taken from the pile where the ash lies once it is there.
    const near = !open || n >= 2;
    parts.push(LOOK.ink(NEAR.x, 26, !open ? 'what Waitt found' : gap === 0 ? 'all in one flood' : `${gap} ${gap === 1 ? 'year' : 'years'} between`, { as: 'title' }));
    if (near) {
      const [h, a, b] = [74, NEAR.y, NEAR.y + 74];
      parts.push(...graded(b + h, h - 3, 5), ...graded(b, h, 3), ...graded(a, h, 1));
      if (dry) parts.push(burrow(262, b, 6), burrow(334, b, -7), burrow(298, b + h, 6));
      if (ash && dry) for (const [p, q] of [[NEAR.x, 254], [270, 326], [342, NEAR.x + NEAR.w]]) parts.push(svg('rect', { x: p, y: b - 3, width: q - p, height: 6, fill: ASH, stroke: '#8b8378', 'stroke-width': 0.8 }));
      if (ash && !dry) for (let i = 0; i < 40; i++) parts.push(svg('circle', { cx: NEAR.x + 5 + ((i * 37) % (NEAR.w - 10)), cy: b + 4 + ((i * 29) % (h - 8)), r: 1.5, fill: ASH, stroke: '#8b8378', 'stroke-width': 0.5 }));
      const name = (y: number, text: string) => LOOK.ink(NEAR.x + NEAR.w / 2, y, text, { anchor: 'middle', edge: '#e9d9b0' });
      parts.push(
        name(a + 18, 'silt on top'), name(a + h - 12, ash && dry ? 'ash, clean and thin' : 'sand below'),
        dry ? name(b + 61, 'burrows, full of sand') : ash ? name(b + 42, 'ash, stirred in') : name(b + 42, 'no burrows'),
        svg('rect', { ...{ x: NEAR.x, y: NEAR.y, width: NEAR.w, height: NEAR.h }, fill: 'none', stroke: INK, 'stroke-width': 1.6 }),
      );
      if (open) {
        const y = ash ? ay : top(Math.max(1, n - 1));
        parts.push(svg('rect', { x: x + w - 26, y: y - 7, width: 26, height: 14, fill: 'none', stroke: INK, 'stroke-width': 1.6 }),
          svg('polyline', { points: said([[NEAR.x, NEAR.y], [x + w, y - 7]]), fill: 'none', stroke: INK, 'stroke-width': 1 }), svg('polyline', { points: said([[NEAR.x, NEAR.y + NEAR.h], [x + w, y + 7]]), fill: 'none', stroke: INK, 'stroke-width': 1 }));
      }
    }
    redraw(g, ...parts);
    if (!open) return;
    f.readout.textContent = n === 0
      ? 'An empty side valley off the flood route. Play the floods.'
      : gap === 0
        ? `${n} beds, laid one on another within days. Nothing lived on any of them, so no burrows cross from one bed to the next, and ash falling during the flood would be stirred into the water.`
        : `${n} beds with ${gap} years between floods. Each bed dried out and ground squirrels dug into it before the next flood buried their burrows with its own sand.${ash ? ' Mount St Helens ash settled on one dry bed as a thin, clean layer.' : ''}`;
    if (gap >= 30 && n >= BEDS_SEEN && t.goal === 'counted') t.done();
  };
  const gs = slider('Years between floods', 0, 80, 1, gap, (v) => (v === 0 ? 'none' : `${v}`), (v) => { gap = v; paint(); }, 'old');
  const ns = slider('Floods', 0, BEDS_SEEN, 1, 0, (v) => `${v}`, (v) => { n = v; paint(); }, 'water');
  isOpen = guessFirst(t, f, {
    ask: 'Waitt found animal burrows dug down from the top of one flood bed and filled with the sand of the next. What does that say about the two floods? Guess first.',
    options: ['They were separate floods, with time between them for animals to live on the dry bed', 'They were two surges of the same flood, minutes apart', 'Nothing: burrows can form underwater'],
    answer: 0,
    sliders: [gs, ns],
    after: () => paint(),
  });
  f.controls.append(gs.node, player(ns, ctx, { seconds: 12 }).node, ns.node);
  paint();
  return f.node;
});
