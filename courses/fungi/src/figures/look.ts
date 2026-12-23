// The look of Fungi: a spore print and the threads that made it.
//
// - Light ground (paper): a mushroom's gills, buff leaning pink. Charts, keys, cut-open drawings.
// - Dark ground (dusk): plum-brown soil. Anything alive below ground, and anything that glows.
// - Material, shade: tone is laid as spores, fine dots thicker where it is darker (`stipple`), over flat color.
//   Never dots under words, and never dots alone to tell two things apart.
// - Material, line: the fungus is thread (`thread`): 0.7 to 1 wide while it searches, 2.5 to 5 with a pale core
//   once it carries food. Chart lines are 2.5, plain and round-ended; axes and rules 1; limits dashed.
// - Colors keep COL's meanings: hypha buff for the fungus, cap brown for mushrooms, spore violet for spores,
//   gold for food and sugar on the move, blue for water. Weather that is neither (warmth, frost) is ink.
// - Light comes only from feeding: gold where food is taken in, and foxfire green in the glow lesson.
// - A marquee is one patch of the dark, seen close, with something alive in it that the reader feeds, tilts or waters.
// - Avoid: toadstool red with white spots, fairy-tale scenery, outlines round everything, threads as wallpaper.

import { svg } from 'didactics/dom';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import { COL } from './kit';

/** The four inks as colors, for lines and marks; LOOK.ink and the rest write words in them. */
export const INK = { ink: '#33202b', soft: '#6b505c', cream: '#fbefe2', pale: '#dcc6ca' } as const;
export const LOOK = look({ ...INK, paper: ['#f7e9df', '#ecd6cc'], dusk: ['#2c1922', '#452b36'], grain: 0.5 });

/** Fungal thread on the dark ground: searching, and the light core of a cord. */
export const PALE_THREAD = '#efdcc0';
/** Food on the dark ground: COL.food, lit. */
export const LIT_FOOD = '#ffc45e';

/** Even-looking random points in a box, each kept with the chance `tone` (0 to 1) gives there: spore-print shading. */
export function spores(box: readonly [number, number, number, number], tone: (x: number, y: number) => number, gap = 3, seed = 4): [number, number][] {
  const rng = makeRng(seed);
  const [x0, y0, w, h] = box;
  const out: [number, number][] = [];
  for (let y = y0; y < y0 + h; y += gap) {
    for (let x = x0; x < x0 + w; x += gap) {
      const [px, py, keep] = [x + rng() * gap, y + rng() * gap, rng()];
      if (px < x0 + w && py < y0 + h && keep < tone(px, py)) out.push([px, py]);
    }
  }
  return out;
}

/** The same shading in an SVG drawing, all in one path. */
export function stipple(box: readonly [number, number, number, number], tone: (x: number, y: number) => number, color: string, o: { size?: number; gap?: number; seed?: number; opacity?: number } = {}): SVGElement {
  const d = spores(box, tone, o.gap, o.seed).map(([x, y]) => `M${x.toFixed(1)},${y.toFixed(1)}h0`).join('');
  return svg('path', { d, stroke: color, 'stroke-width': o.size ?? 1.1, 'stroke-linecap': 'round', fill: 'none', opacity: o.opacity ?? 0.6 });
}

/** Fungal thread along an SVG path: buff, with a pale core once it is wide enough to be a cord. */
export function thread(d: string, width = 1, color: string = COL.hypha): SVGElement {
  const line = (stroke: string, w: number) => svg('path', { d, stroke, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  return width < 2 ? line(color, width) : svg('g', {}, line(color, width), line(PALE_THREAD, width * 0.35));
}

/** A mushroom standing on (x, y), `h` tall: a cap shaded with spores, a gill line, a pale stem. */
export function mushroom(x: number, y: number, h: number, o: { cap?: string; lean?: number; seed?: number } = {}): SVGElement {
  const cap = o.cap ?? COL.cap;
  const [r, top] = [h * 0.42, -h];
  const [rim, s] = [top + h * 0.46, h * 0.085];
  return svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${o.lean ?? 0})` },
    svg('path', { d: `M${-s},${rim} L${-s * 1.5},0 Q0,${h * 0.05} ${s * 1.5},0 L${s},${rim} Z`, fill: '#fff4e6', stroke: COL.hypha, 'stroke-width': 0.8 }),
    svg('path', { d: `M${-r},${rim} Q0,${rim + h * 0.13} ${r},${rim} Q0,${rim - h * 0.12} ${-r},${rim} Z`, fill: '#e6c4a6' }),
    svg('path', { d: `M${-r},${rim} C${-r * 0.95},${top + h * 0.1} ${-r * 0.45},${top} 0,${top} C${r * 0.45},${top} ${r * 0.95},${top + h * 0.1} ${r},${rim} Q0,${rim - h * 0.07} ${-r},${rim} Z`, fill: cap }),
    ...(h > 12 ? [stipple([-r, top, 2 * r, h * 0.44], (px, py) => (((px / r) ** 2 + ((rim - py) / (h * 0.46)) ** 2) < 0.86 ? 0.12 + 0.6 * Math.max(0, px / r) : 0), '#4a2418', { size: 0.9, gap: 1.9, seed: o.seed ?? 3, opacity: 0.7 })] : []));
}
