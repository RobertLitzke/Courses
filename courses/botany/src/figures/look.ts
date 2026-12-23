// Botany's look: a hand-colored botanical plate.
//
// 1. The light ground is a herbarium sheet with a green cast: charts, keys, whole plants, anything flat.
// 2. The dark ground is the shade under trees: cut tissue, night, and anything with light coming through it.
// 3. The material is a pen line and a wash. `pen` swells in the middle of a stroke and thins at its ends;
//    `wash` is see-through color laid a little off its line, so tissues that overlap make a deeper green.
// 4. Line weights: 1.2 for cells and small parts, 2 for a plant's outline, 3 for a curve on a chart. Axes are thin and even.
// 5. Colors are COL's: green for tissue, blue for water, gray for carbon dioxide, amber for sugar, yellow for light, rose for hormones.
// 6. A yellow, or any pale line on the sheet, gets a thin ink edge (`curve` does it).
// 7. A marquee is one piece of plant cut open and lit from behind, pale lines on dark, with room round it for its words.
// 8. On a chart the plant stands beside its numbers, drawn small, and washes fill only what they measure.
// 9. Avoid: scenery, gradients on everyday drawings, brown paper, black outlines, leaves used as decoration.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { look } from '../../../../models/diagram-art/src/look';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { fade } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';

/** The ink on the sheet, and the quieter words on the dark ground. */
export const INK = '#22301f';
export const PALE = '#b9cdb0';

export const LOOK = look({
  paper: ['#f1f4e3', '#dfe8d0'],
  dusk: ['#1d3d2d', '#10261d'],
  ink: INK,
  soft: '#55644c',
  cream: '#f3f6dc',
  pale: PALE,
  grain: 0.45,
});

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

/** A cell or a leaf's outline: a rounded box `w` by `h` about (x, y), a little uneven. `box` 0 is an oval, 1 nearly square. Runs clockwise. */
export function cell(x: number, y: number, w: number, h: number, seed: number, box = 0.6, rough = 0.06): P[] {
  const rng = makeRng(seed);
  const [p, q] = [rng() * 6, rng() * 6];
  const e = 2 / (2 + box * 5);
  return Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const k = 1 + rough * (Math.sin(a * 2 + p) + 0.7 * Math.sin(a * 3 + q));
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [x + (Math.sign(c) * Math.abs(c) ** e * k * w) / 2, y + (Math.sign(s) * Math.abs(s) ** e * k * h) / 2];
  });
}

/** Color laid by hand inside a line: see-through, darker where it dried at the edge, and a little off its line. */
export function wash(d: string, color: string, alpha = 0.45, off: P = [1.2, 0.8]): SVGElement {
  return svg('path', { d, fill: color, 'fill-opacity': alpha, stroke: color, 'stroke-opacity': alpha * 0.7, 'stroke-width': 1, transform: `translate(${off.join(' ')})` });
}
/** The pen's line in a drawing. */
export const inked = (pts: readonly P[], color: string = INK, w = 1.4, closed = false): SVGElement => svg('path', { d: pen(pts, w, closed), fill: color, 'fill-rule': 'evenodd' });

/** The same two in a painted scene. */
export function washOn(c: Ctx, pts: readonly P[], fill: string | CanvasGradient, edge: string, off: P = [1.2, 0.8]): void {
  const p = new Path2D(through(pts, true));
  c.save();
  c.translate(off[0], off[1]);
  c.fillStyle = fill;
  c.fill(p);
  c.strokeStyle = edge;
  c.lineWidth = 1;
  c.stroke(p);
  c.restore();
}
export function inkOn(c: Ctx, pts: readonly P[], color: string, w = 1.4, closed = true): void {
  c.fillStyle = color;
  c.fill(new Path2D(pen(pts, w, closed)), 'evenodd');
}

/** A curve on a chart: its color, with a thin ink edge so a pale one holds on the sheet. */
export const curve = (pts: readonly P[], color: string, w = 3): SVGElement[] => {
  const d = `M${pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(' L')}`;
  const line = { d, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  return [svg('path', { ...line, stroke: INK, 'stroke-width': w + 1.5, opacity: 0.75 }), svg('path', { ...line, stroke: color, 'stroke-width': w })];
};

/** Green bodies along the inside of a cell's wall. */
export function bodies(pts: readonly P[], n: number, inset = 0.76): { at: P; turn: number }[] {
  const [cx, cy] = [0, 1].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  return Array.from({ length: n }, (_, i) => {
    const j = Math.floor((i / n) * pts.length);
    const [a, b] = [pts[j], pts[(j + 1) % pts.length]];
    return { at: [cx + (a[0] - cx) * inset, cy + (a[1] - cy) * inset] as P, turn: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  });
}

/** Water and carbon dioxide on the dark ground: a pale blue drop, and a gray middle with an oxygen each side. */
export const DROP = '#a9ddf4';
export const GAS = '#e2e4e4';
export function co2On(c: Ctx, x: number, y: number, turn: number, r = 3, alpha = 1): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.globalAlpha = alpha;
  c.strokeStyle = fade('#0c1a14', 0.7);
  c.lineWidth = 1;
  for (const [dx, k, fill] of [[-1.45, 0.95, GAS], [1.45, 0.95, GAS], [0, 1, COL.co2]] as const) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(dx * r, 0, r * k, 0, 7);
    c.fill();
    c.stroke();
  }
  c.restore();
}
