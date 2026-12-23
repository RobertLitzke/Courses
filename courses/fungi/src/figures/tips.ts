// Lesson 3, Eating from the outside: a hyphal tip digesting bread, a leaf or
// wood with the enzymes the reader switches on. The lesson's other figure, a
// mycelium searching a tray, is in ./forage.
//
// For: work out that a tip grows only into food its enzymes can cut, and that
// wood takes two kinds, because lignin seals the cellulose in. The food is
// drawn as strands, so the reader sees which enzyme opens which.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { key } from './pieces';
import { COL, figure, pick, toggles } from './kit';
import { LOOK, stipple } from './look';

const W = 400;

export const FOODS = ['Bread', 'A dead leaf', 'Wood'] as const;
export const ENZYMES = ['Starch cutters', 'Cellulose cutters', 'Lignin breakers'] as const;

/**
 * How fast a tip can grow into `food` (0 to 1) with the enzymes switched on
 * (in ENZYMES order): the share of the food it can turn into sugars it can absorb.
 * Bread is mostly starch. A leaf is mostly cellulose with a little lignin and
 * some sugar. Wood is cellulose wrapped in lignin, which keeps cellulose cutters
 * out until something breaks the lignin open.
 */
export function digest(food: number, on: readonly boolean[]): number {
  const [starch, cellulose, lignin] = on;
  if (food === 0) return (starch ? 0.75 : 0) + 0.05;
  if (food === 1) return 0.1 + (cellulose ? (lignin ? 0.55 : 0.4) : 0);
  return 0.01 + (cellulose ? (lignin ? 0.6 : 0.04) : 0);
}

/** The strands of food, one above another, with the tip's own row left clear. */
const ROWS = [54, 74, 94, 134, 154, 174];
const TIP = 114;
/** Where the food begins, and how far round the tip its enzymes work. */
const EDGE = 112;
const REACH = 40;

/** One kind of enzyme, by its shape: a disc cuts starch, a wedge cellulose, a star lignin. */
function enzyme(kind: number, x: number, y: number, r = 4.6): SVGElement {
  const at = { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, fill: COL.enzyme };
  if (kind === 0) return svg('circle', { ...at, r: r * 0.85 });
  if (kind === 1) return svg('path', { ...at, d: `M0,${-r} L${r},${r * 0.8} H${-r} Z` });
  return svg('path', { ...at, d: Array.from({ length: 10 }, (_, i) => { const [a, q] = [(i * Math.PI) / 5, i % 2 ? r * 0.45 : r * 1.25]; return `${i ? 'L' : 'M'}${(q * Math.sin(a)).toFixed(1)},${(-q * Math.cos(a)).toFixed(1)}`; }).join('') + 'Z' });
}

export const digestFigure = figure(['wood'], (_ctx, t) => {
  const f = LOOK.frame(W, 246, 4);
  const g = svg('g');
  f.svg.append(g);
  let food = 2;
  let on = [false, true, false];
  const paint = () => {
    const rate = digest(food, on);
    const tipX = EDGE + 16 + rate * 230;
    // Whether the sugar in this food can be cut: starch by its cutters, cellulose by its own, and in wood only past the lignin.
    const cut = food === 0 ? on[0] : on[1] && (food === 1 || on[2]);
    const open = food === 2 && on[2];
    const strand = (y: number): SVGElement[] => {
      const half = Math.sqrt(Math.max(0, REACH ** 2 - ((y - TIP) * 0.62) ** 2));
      const [a, b] = [cut && Math.abs(y - TIP) < 24 ? EDGE + 2 : Math.max(EDGE + 2, tipX - half), tipX + half];
      const run = (x1: number, x2: number, extra: Record<string, string | number>) => (x2 > x1 ? [svg('path', { d: food === 0 ? wave(x1, x2, y) : `M${x1.toFixed(1)},${y}H${x2.toFixed(1)}`, fill: 'none', ...extra })] : []);
      const sugar = food === 1 ? '#c98a2e' : '#dfa748';
      const sheath = (x1: number, x2: number, broken: boolean) => (food === 0 ? [] : run(x1, x2, { stroke: food === 2 ? COL.lignin : '#8a8a4a', 'stroke-width': food === 2 ? 13 : 7.5, 'stroke-opacity': food === 2 ? 1 : 0.45, ...(broken ? { 'stroke-dasharray': '5 9' } : { 'stroke-linecap': 'round' }) }));
      const core = (x1: number, x2: number, bits: boolean) => run(x1, x2, { stroke: sugar, 'stroke-width': food === 2 ? 5 : 4.5, ...(bits ? { 'stroke-dasharray': '0.1 9', 'stroke-linecap': 'round' } : food === 0 ? { 'stroke-dasharray': '0.1 5.4', 'stroke-linecap': 'round' } : {}) });
      return [
        ...sheath(b, 400, false), ...sheath(EDGE + 2, a, false), ...sheath(a, b, open),
        ...core(b, 400, false), ...core(EDGE + 2, a, false), ...core(a, b, cut),
        // In wood the lignin hides the cellulose except at the cut end and where it is broken open.
        ...(food === 2 ? [...run(EDGE + 6, a, { stroke: COL.lignin, 'stroke-width': 10 }), ...run(b, 400, { stroke: COL.lignin, 'stroke-width': 10 }), ...(open ? [] : run(Math.max(EDGE + 6, a), b, { stroke: COL.lignin, 'stroke-width': 10 }))] : []),
      ];
    };
    const kinds = [0, 1, 2].filter((k) => on[k]);
    const spray = kinds.length ? [[16, -14], [23, 7], [13, 19], [34, -8], [33, 15], [7, -27], [8, 31], [28, -26]] : [];
    const sugars = Math.round(rate * 12);
    redraw(g,
      svg('rect', { x: EDGE, y: 36, width: W - EDGE - 6, height: 156, rx: 5, fill: food === 0 ? '#f3dcae' : food === 1 ? '#ecdcae' : '#a98867' }),
      svg('svg', { x: EDGE, y: 36, width: W - EDGE - 6, height: 156, viewBox: `${EDGE} 36 ${W - EDGE - 6} 156` }, ...ROWS.flatMap(strand)),
      ...(food === 0 ? [] : [stipple([EDGE + 2, 38, W - EDGE - 10, 152], () => 0.18, COL.lignin, { seed: 8, gap: 4.5, size: 1.1, opacity: 0.4 })]),
      // The hypha, coming in from the left, its wall open to small molecules only.
      svg('path', { d: `M-4,${TIP - 12} H${tipX - 8} Q${tipX + 6},${TIP - 11} ${tipX + 6},${TIP} Q${tipX + 6},${TIP + 11} ${tipX - 8},${TIP + 12} H-4 Z`, fill: '#fdf4e2', stroke: COL.hypha, 'stroke-width': 3 }),
      ...Array.from({ length: sugars }, (_, k) => svg('circle', { cx: tipX - 16 - k * 21, cy: TIP + (k % 2 ? 2.5 : -2.5), r: 4, fill: COL.food })),
      ...(sugars ? [svg('path', { d: `M64,${TIP + 24} H30 m7,-5 l-7,5 l7,5`, stroke: LOOK.deep(COL.food), 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), LOOK.soft(12, TIP + 42, 'sugar', { edge: LOOK.paper[0], color: LOOK.deep(COL.food) }), LOOK.soft(12, TIP + 57, 'goes home', { color: LOOK.deep(COL.food) })] : [LOOK.soft(12, TIP + 32, 'no sugar', {}), LOOK.soft(12, TIP + 47, 'coming back', {})]),
      ...spray.map(([dx, dy], i) => enzyme(kinds[i % kinds.length], tipX + dx, TIP + dy)),
      LOOK.ink(12, TIP - 22, 'hypha', { color: LOOK.deep(COL.hypha) }),
      LOOK.ink(EDGE, 25, FOODS[food], { as: 'title' }),
      LOOK.ink(W - 8, 25, `growth: ${Math.round(rate * 100)}% of its best`, { anchor: 'end' }),
      ...key(EDGE, 211, food === 0 ? [{ text: 'starch', color: '#dfa748', as: 'patch' }] : [{ text: 'cellulose', color: '#dfa748', as: 'patch' }, { text: food === 2 ? 'lignin sealing it in' : 'a little lignin', color: food === 2 ? COL.lignin : '#b9b783', as: 'patch' }]),
      LOOK.soft(12, 236, 'cutters of:', { color: LOOK.deep(COL.enzyme) }),
      ...(['starch', 'cellulose', 'lignin'] as const).flatMap((n, k) => [enzyme(k, [94, 164, 252][k], 232), LOOK.soft([104, 174, 263][k], 236, n)]),
    );
    const names = ENZYMES.filter((_, i) => on[i]).map((n) => n.toLowerCase());
    f.readout.textContent = food === 2 && on[1] && on[2]
      ? 'With lignin broken open, the cellulose cutters reach the wood’s cellulose, and the tip has sugar to grow on. Few fungi can do this; the ones that can are lesson 8’s white rots.'
      : food === 2 && on[1]
        ? 'Cellulose cutters alone barely touch wood: the cellulose fibers are sealed in lignin, which they cannot get through. The tip stalls.'
        : rate < 0.1
          ? `${names.length ? `With ${names.join(' and ')}, the` : 'With no enzymes out, the'} tip finds almost nothing it can absorb in ${FOODS[food].toLowerCase()}. It can only take in molecules small enough to pass its wall.`
          : `${FOODS[food]}: the enzymes cut it into sugars small enough to pass through the wall, and the tip grows into its food as fast as it can digest it.`;
    if (food === 2 && on[1] && on[2]) t.done();
  };
  const foods = pick(FOODS, food, (i) => { food = i; paint(); });
  const enz = toggles(ENZYMES, on, (v) => { on = v; paint(); });
  f.controls.append(foods.node, enz.node);
  paint();
  return f.node;
});

/** A chain of starch: a loose coil, drawn as a wave. */
function wave(x1: number, x2: number, y: number): string {
  const pts: string[] = [];
  for (let x = x1; x < x2; x += 3) pts.push(`${x.toFixed(1)},${(y + 4 * Math.sin(x / 6.5 + y)).toFixed(1)}`);
  return pts.length ? `M${pts.join('L')}` : `M${x1},${y}`;
}
