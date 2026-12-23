// Lesson 3, Eating from the outside: a hyphal tip digesting bread, a leaf or
// wood with the enzymes the reader switches on. The lesson's other figure, a
// mycelium searching a tray, is in ./forage.

import { svg } from 'didactics/dom';
import { label, line, redraw, small } from 'didactics/draw';
import { COL, figure, frame, pick, toggles } from './kit';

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

export const digestFigure = figure(['wood'], (_ctx, t) => {
  const f = frame(W, 190, 3);
  const g = svg('g');
  f.svg.append(g);
  let food = 2;
  let on = [false, true, false];
  const paint = () => {
    const rate = digest(food, on);
    const fx = 120;
    const reach = 18 + rate * 230;
    const tone = food === 0 ? '#e9c98f' : food === 1 ? '#b98f4a' : COL.wood;
    const bits: SVGElement[] = [];
    // The food's texture: crumbs, leaf veins or wood grain.
    for (let i = 0; i < 26; i++) {
      const x = fx + 8 + ((i * 53) % 260);
      const y = 40 + ((i * 29) % 110);
      bits.push(food === 2
        ? line(x - 14, y, x + 14, y + 2, COL.lignin, 1.2)
        : food === 1 ? line(x - 8, y - 5, x + 8, y + 5, '#8a6a34', 1) : svg('circle', { cx: x, cy: y, r: 2, fill: '#d4a960' }));
    }
    const tipX = fx + reach;
    const enz = on.some(Boolean)
      ? [[10, -14], [18, 4], [12, 16], [24, -6], [28, 12], [6, -24], [6, 24]].map(([dx, dy]) => svg('circle', { cx: tipX + dx, cy: 95 + dy, r: 2.2, fill: COL.enzyme }))
      : [];
    // Dissolved sugar flowing back into the hypha, in proportion to what it can digest.
    const sugar = Array.from({ length: Math.round(rate * 10) }, (_, k) => svg('circle', { cx: tipX - 12 - k * 16, cy: 95 + (k % 2 ? 2 : -2), r: 1.8, fill: COL.food }));
    redraw(g,
      svg('rect', { x: fx, y: 26, width: W - fx - 6, height: 138, rx: 6, fill: tone, opacity: 0.35 }),
      ...bits,
      // The hypha, coming in from the left.
      svg('rect', { x: 0, y: 88, width: tipX, height: 14, fill: '#f6eedb', stroke: COL.hypha, 'stroke-width': 2 }),
      svg('circle', { cx: tipX, cy: 95, r: 7, fill: '#f6eedb', stroke: COL.hypha, 'stroke-width': 2 }),
      svg('rect', { x: tipX - 9, y: 89, width: 4, height: 12, fill: '#f6eedb' }),
      ...enz,
      ...sugar,
      label(fx, 18, FOODS[food], { bold: true }),
      small(W - 6, 18, `growth: ${Math.round(rate * 100)}% of its best`, { anchor: 'end', soft: true }),
      small(6, 182, 'hypha', { fill: '#8a7650' }),
      small(80, 182, 'pink: enzymes going out', { fill: COL.enzyme }),
      small(230, 182, 'gold: sugars coming back', { fill: COL.food }),
    );
    const names = ENZYMES.filter((_, i) => on[i]).map((n) => n.toLowerCase());
    f.readout.textContent = food === 2 && on[1] && on[2]
      ? 'With lignin broken open, the cellulose cutters reach the wood’s cellulose, and the tip has sugar to grow on. Few fungi can do this; the ones that can are lesson 8’s white rots.'
      : food === 2 && on[1]
        ? 'Cellulose cutters alone barely touch wood: the cellulose fibres are sealed in lignin, which they cannot get through. The tip stalls.'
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
