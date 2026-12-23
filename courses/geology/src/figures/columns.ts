// Lesson 4: a cooling lava flow cracks into columns. The cracks are worked out
// here; the painting is in columns-art.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { segmented } from 'didactics/ui';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { words } from '../../../../models/diagram-art/src/type';
import { cellsOf, type Pt } from './cells';
import { figure, frame, slider } from './kit';
import { CM, H, HEX, level, OTHER, paintColumns, W } from './columns-art';

/** The patch of the flow in view, in its own units. */
export const CW = 300;
export const CH = 165;
const MAX_STEPS = 12;

/** The columns at one depth. */
export interface Pattern {
  /** The point each column stands on, and its outline. */
  seeds: Pt[];
  cells: Pt[][];
  /** Sides of each column (0 where it touches the edge). */
  sides: number[];
}

/** Where the random cracks start, for each number of columns: chosen so the share of hexagons climbs steadily with depth, as it does in the field. */
const START: Record<number, number> = { 55: 25 * 97 + 66, 100: 97 + 111, 170: 4 * 97 + 181 };

/**
 * Cracks at each depth. At the cold surface they start wherever the rock first
 * gives, at random; deeper in, each crack follows the one above but is nudged
 * toward meeting its neighbors at even angles, so the pattern relaxes toward
 * hexagons. Drawn as points moving from random spots to a hexagonal grid.
 */
export function columns(n: number): Pattern[] {
  const rng = makeRng(START[n] ?? n);
  const a = Math.sqrt((2 * CW * CH) / (Math.sqrt(3) * n));
  const home: Pt[] = [];
  for (let r = 0, y = a / 2; y < CH + a; r++, y += (a * Math.sqrt(3)) / 2) {
    for (let x = (r % 2 ? a / 2 : 0) - a / 2; x < CW + a; x += a) home.push([x, y]);
  }
  const jitter = home.map((): Pt => [(rng() - 0.5) * a * 1.1, (rng() - 0.5) * a * 1.1]);
  return Array.from({ length: MAX_STEPS + 1 }, (_, step) => {
    const loose = 0.42 + 0.58 * (1 - step / MAX_STEPS);
    const seeds = home.map(([x, y], k): Pt => [x + jitter[k][0] * loose, y + jitter[k][1] * loose]);
    const cells = cellsOf(seeds, CW, CH, a * 3.4);
    const sides = cells.map((cell) => {
      if (cell.length < 3 || cell.some(([x, y]) => x < 0.01 || y < 0.01 || x > CW - 0.01 || y > CH - 0.01)) return 0;
      // Two columns are neighbors if they share a stretch of crack, not just a corner.
      return cell.filter((p, i) => { const q = cell[(i + 1) % cell.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 3; }).length;
    });
    return { seeds, cells, sides };
  });
}

// What it is for: seeing that no one had to shape the columns: cracks that
// start as a jumble settle toward six sides as they work down into the flow.
export const columnsFigure = figure(['hexagons'], (_ctx, t) => {
  let depth = 0;
  let speed = 1;
  const cache = new Map<number, Pattern[]>();
  const all = () => {
    const n = [55, 100, 170][speed];
    if (!cache.has(n)) cache.set(n, columns(n));
    return cache.get(n)!;
  };
  const art: Stage = stage(W, H, (c) => paintColumns(c, art, { at: all()[depth], all: all(), cm: depth * 10, speed }), 0.5);
  art.svg.setAttribute('aria-label', 'A block cut from a lava flow under an evening sky, seen from above and in front. Its top has been sliced off at the depth you choose, showing the columns as a pattern of cracks; the cracks run down the front face toward rock that is still hot.');
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const paint = () => {
    const inner = all()[depth].sides.filter((s) => s > 0);
    const hex = inner.filter((s) => s === 6).length / Math.max(1, inner.length);
    const mean = inner.reduce((a, b) => a + b, 0) / Math.max(1, inner.length);
    const pct = Math.round(hex * 100);
    const { front } = level(depth * 10);
    const box = (y: number, fill: string, text: string) => [svg('rect', { x: 262, y: y - 10, width: 13, height: 12, rx: 2, fill, stroke: '#fbeedb', 'stroke-width': 1 }), words(281, y, text)];
    redraw(g,
      words(14, 36, `${pct}%`, { as: 'figure' }), words(15, 54, 'of the columns have six sides'),
      ...box(24, HEX, 'six sides'), ...box(41, OTHER, 'more or fewer'),
      ...(depth ? [
        svg('path', { d: `M391,${level(0).front}H381M386,${level(0).front}V${front}M391,${front}H381`, stroke: '#fbeedb', 'stroke-width': 1.6, fill: 'none' }),
        words(378, Math.max(level(0).front + 12, (level(0).front + front) / 2 + 4), `${depth * 10} cm cut away`, { anchor: 'end' }),
      ] : [words(386, front + 17, 'the cold top of the flow', { anchor: 'end' })]),
      words(14, H - 10, `${Math.round((H - level(0).front) / CM / 10) * 10} cm down: still hot`),
    );
    art.paint();
    f.readout.textContent = depth === 0
      ? `At the cold surface, cracks start wherever the rock first gives, in a jumble of shapes. Only ${pct}% of the columns are hexagons (blue-gray). Go deeper.`
      : hex > 0.6
        ? `${depth * 10} cm in, the cracks have settled into a pattern: ${pct}% of the columns are hexagons, and the average is ${mean.toFixed(1)} sides. Cracks meeting at even angles release the stress most evenly.`
        : `${depth * 10} cm in, each new crack follows the one above it, nudged toward meeting its neighbors at even angles. ${pct}% are hexagons here.`;
    if (hex > 0.6 && t.goal === 'hexagons') t.done();
  };
  const ds = slider('Depth into the flow', 0, MAX_STEPS, 1, 0, (v) => `${v * 10} cm`, (v) => { depth = v; paint(); }, 'heat');
  const ss = segmented([{ value: 0, label: 'Slow cooling' }, { value: 1, label: 'Medium' }, { value: 2, label: 'Fast' }] as const, 1, (v) => { speed = v; paint(); });
  f.controls.append(ss, ds.node);
  paint();
  return f.node;
});
