// Peas and wheat, whole, as several lessons draw them: at any height, and for
// wheat standing or flattened. All in the course's pen and wash.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { COL } from './kit';
import { INK } from './look';
import { blade, ribbon, stem } from './plate';
import { many } from './tree';

/** A pea plant `h` high standing at (x, y): pairs of round leaflets up a thin stem, and, when `grown`, tendrils, a pod and a flower. */
export function pea(x: number, y: number, h: number, o: { green?: string; nodes?: number; grown?: boolean; size?: number } = {}): SVGElement[] {
  const { green = COL.leaf, grown = true, nodes = grown ? 6 : 2, size = grown ? 17 : 11 } = o;
  const at = (s: number): P => [x + Math.sin(s * 5) * 4, y - s * h];
  const out = stem([0, 0.25, 0.5, 0.75, 1].map(at), 3.6, 2, green, 0.75, 1.1);
  const leaves: P[][] = [];
  for (let i = 0; i < nodes; i++) {
    const side = i % 2 ? 1 : -1;
    const [px, py] = at(0.16 + (0.8 * i) / nodes);
    leaves.push(blade(px, py, size, size * 0.7, side > 0 ? -8 : 188, 0.5, true), blade(px + side * size * 0.7, py - 5, size, size * 0.62, side > 0 ? -48 : 228, 0.5, true));
    if (grown && i > 2) out.push(svg('path', { d: `M${px + side * 24},${py - 14} q${side * 9},-3 ${side * 8},-10 q${-side * 5},-4 ${-side * 5},2`, stroke: INK, 'stroke-width': 1, fill: 'none' }));
  }
  out.push(...many(leaves, green, 0.62, 1));
  if (grown) out.push(...many([blade(x + 5, y - h * 0.5, 25, 8, 64, 0.5)], '#7fb04e', 0.9, 1.1), ...many([blade(x + 2, y - h, 11, 11, -60, 0.6, true), blade(x + 1, y - h, 11, 11, -130, 0.6, true)], '#e9a9c4', 0.8, 1));
  return out;
}

export interface Stalk { x: number; y: number; h: number; /** Size of its head of grain, 1 for an ordinary one. */ head?: number; /** Flat on the ground. */ down?: boolean; lean?: number }

/** Stalks of ripe wheat. */
export function wheat(stalks: readonly Stalk[], leaves = true): SVGElement[] {
  const [straw, grain, green]: P[][][] = [[], [], []];
  for (const { x, y, h, head = 1, down = false, lean = 0 } of stalks) {
    const mid: P[] = down ? [[x, y], [x + h * 0.1, y - h * 0.24], [x + h * 0.42, y - h * 0.3], [x + h * 0.74, y - h * 0.13]] : [[x, y], [x + lean * 0.4, y - h * 0.5], [x + lean, y - h]];
    straw.push(ribbon(mid, 2.6, 1.7));
    const [a, b] = [mid[mid.length - 2], mid[mid.length - 1]];
    const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const [ux, uy] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) grain.push(blade(b[0] - ux * i * 4.6 * head, b[1] - uy * i * 4.6 * head, 9 * head, 4.6 * head, deg + k * 28, 0.45));
    if (leaves && !down) green.push(blade(x + lean * 0.2, y - h * 0.25, h * 0.36, 4.6, -90 + (lean < 0 ? -30 : 30), 0.4));
  }
  return [...many(straw, '#c9b04e', 0.9, 0.9), ...many(green, '#a3ad4c', 0.65, 0.9), ...many(grain, '#dcb23e', 0.85, 0.9)];
}
