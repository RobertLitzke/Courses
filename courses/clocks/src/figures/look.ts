// The look of this bridge's figures. A bridge has none of its own: a figure
// about wood and what a tree records takes Botany's (its herbarium sheet, `pen`
// and `wash`), and one about the ice and the ground takes Geology's (its dusk,
// `dryBrush`). The values are copied from those two courses' look.ts, so a
// change there is made here too.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import { fade, sweep } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

/** The ink on the sheet. */
export const INK = '#22301f';

export const LOOK = look({
  paper: ['#f1f4e3', '#dfe8d0'], ink: INK, soft: '#55644c',
  dusk: ['#232a45', '#74392e'], cream: '#fdeed4', pale: '#dfcbb8', grain: 0.45,
});

type Points = readonly (readonly [number, number])[];

const f1 = (v: number) => v.toFixed(1);

/** A smooth path through points, round again to the first when `closed`. */
export function through(pts: readonly P[], closed = false): string {
  const mid = (a: P, b: P) => `${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2)}`;
  const n = pts.length;
  if (closed) return `M${mid(pts[n - 1], pts[0])} ${pts.map((p, i) => `Q${f1(p[0])},${f1(p[1])} ${mid(p, pts[(i + 1) % n])}`).join(' ')} Z`;
  return `M${f1(pts[0][0])},${f1(pts[0][1])} ${pts.slice(1, -1).map((p, i) => `Q${f1(p[0])},${f1(p[1])} ${mid(p, pts[i + 2])}`).join(' ')} L${f1(pts[n - 1][0])},${f1(pts[n - 1][1])}`;
}

/** A pen stroke along points, as the outline of its ink: up to `w` wide, thin where the pen lands and lifts, or (closed) on the side away from the shade. */
export function pen(pts: readonly P[], w = 1.4, closed = false): string {
  const n = pts.length;
  const side = (s: number): P[] => pts.map((p, i) => {
    const a = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)];
    const b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    // A closed shape is heaviest at its lower right, where an engraver puts the shade.
    const k = closed ? 0.62 - 0.38 * (nx * 0.5 + ny * 0.86) : 0.3 + 0.7 * Math.max(0, Math.sin((Math.PI * i) / (n - 1))) ** 0.6;
    return [p[0] + (nx * s * w * k) / 2, p[1] + (ny * s * w * k) / 2];
  });
  if (closed) return `${through(side(1), true)} ${through(side(-1).reverse(), true)}`;
  return `${through(side(1))} ${through(side(-1).reverse()).replace('M', 'L')} Z`;
}

/** Color laid by hand inside a line: see-through, darker where it dried at the edge, and a little off its line. */
export function wash(d: string, color: string, alpha = 0.45, off: P = [1.2, 0.8]): SVGElement {
  return svg('path', { d, fill: color, 'fill-opacity': alpha, stroke: color, 'stroke-opacity': alpha * 0.7, 'stroke-width': 1, transform: `translate(${off.join(' ')})` });
}
/** The pen's line in a drawing. */
export const inked = (pts: readonly P[], color: string = INK, w = 1.4, closed = false): SVGElement => svg('path', { d: pen(pts, w, closed), fill: color, 'fill-rule': 'evenodd' });


/** The hairs of one stroke of a dry brush along a bed's edge: how far in, how thick, how strong, where the paint skips. */
function hairs(seed: number): { off: number; width: number; alpha: number; dash: number[]; start: number }[] {
  const rng = makeRng(seed * 31 + 7);
  return [0.5, 1.9, 3.4].map((off, i) => ({
    off, width: 1.3 - i * 0.3, alpha: 0.6 - i * 0.16, start: rng() * 90,
    dash: Array.from({ length: 6 }, (_, k) => (k % 2 ? 2 + rng() * (5 + i * 9) : (46 - i * 13) * (0.35 + rng()))),
  }));
}

/** The same brush on a canvas, along a line that is a bed's upper edge. `light` is the #rrggbb of the paint. */
export function dryBrush(c: Ctx, top: Points, light: string, seed = 1, brush = 1): void {
  c.save();
  c.strokeStyle = light;
  for (const h of hairs(seed)) {
    sweep(c, top.map(([x, y]) => [x, y + h.off] as const));
    c.setLineDash(h.dash);
    c.lineDashOffset = h.start;
    c.lineWidth = h.width;
    c.strokeStyle = fade(light, h.alpha * brush);
    c.stroke();
  }
  c.restore();
}
