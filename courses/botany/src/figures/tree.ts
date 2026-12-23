// Trees, bushes and glass drawn in the course's pen and wash, for the figures
// that need a whole plant. A tree's leaves are one wash and one line however
// many there are, so a slider can redraw it.

import { svg } from 'didactics/dom';
import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { INK, pen, through, wash } from './look';
import { blade, ribbon } from './plate';

/** Many closed shapes in one color, as one wash and one line. */
export const many = (all: readonly (readonly P[])[], color: string, alpha = 0.5, w = 1.1, ink = INK): SVGElement[] => (all.length ? [
  wash(all.map((p) => through(p, true)).join(' '), color, alpha),
  svg('path', { d: all.map((p) => pen(p, w, true)).join(' '), fill: ink }),
] : []);

export interface TreeOptions {
  /** Height of the trunk to its tip, and the longest branch. */
  h: number;
  spread: number;
  /** Trunk width at the ground. */
  trunk?: number;
  branches?: number;
  /** Leaves to a branch, and one leaf's length and width. */
  leaves?: number;
  leaf?: readonly [number, number];
  /** How far branches bend down at the tip, 0 to 1. */
  droop?: number;
  /** Share of the leaves still on, and their color. */
  held?: number;
  color?: string;
  alpha?: number;
  wood?: string;
  ink?: string;
  /** Where the first branch leaves the trunk, as a share of its height. */
  bare?: number;
  seed?: number;
}

/** A broadleaf tree standing at (x, y). */
export function tree(x: number, y: number, o: TreeOptions): SVGElement[] {
  const { h, spread, trunk = 7, branches = 9, leaves = 7, leaf = [12, 5], droop = 0.4, held = 1, color = COL.leaf, alpha = 0.55, wood = COL.wood, ink = INK, bare = 0.3, seed = 3 } = o;
  const rng = makeRng(seed);
  const sway = (s: number) => Math.sin(s * 4 + seed) * h * 0.012;
  const wooden: P[][] = [];
  const green: P[][] = [];
  for (let i = 0; i < branches; i++) {
    const s = bare + (0.97 - bare) * (branches > 1 ? i / (branches - 1) : 1);
    const side = i % 2 ? 1 : -1;
    const up = (s - bare) / (1 - bare);
    const long = spread * (0.74 + 0.3 * Math.sin(up * 2.6) - 0.42 * up ** 3) * (0.9 + rng() * 0.2);
    const lift = ((26 + 52 * up) * Math.PI) / 180;
    const [bx, by] = [x + sway(s), y - s * h];
    const at = (t: number): P => [bx + side * Math.cos(lift) * long * t, by - Math.sin(lift) * long * t + droop * long * 0.75 * t * t];
    wooden.push(ribbon([0, 0.25, 0.5, 0.75, 1].map(at), Math.max(1.4, trunk * 0.4 * (1 - 0.5 * up)), 0.8));
    for (let j = 0; j < leaves; j++) {
      const t = 0.22 + (0.8 * (j + 0.4)) / leaves;
      const keep = rng();
      const [turn, size] = [rng() * 26 - 13, 0.85 + rng() * 0.3];
      if (keep > held) continue;
      const [px, py] = at(Math.min(1, t));
      const [qx, qy] = at(Math.min(1, t) - 0.08);
      const along = (Math.atan2(py - qy, px - qx) * 180) / Math.PI;
      green.push(blade(px, py, leaf[0] * size, leaf[1] * size, along + (j % 2 ? 52 : -52) * (j === leaves - 1 ? 0.2 : 1) + turn, 0.45));
    }
  }
  const mid = [0, 0.25, 0.5, 0.75, 1].map((s): P => [x + sway(s), y - s * h]);
  return [...many(wooden, wood, 0.75, 1, ink), ...many([ribbon(mid, trunk, 1)], wood, 0.8, 1.3, ink), ...many(green, color, alpha, 0.9, ink)];
}

/** A glass bell jar whose foot is at y, `w` by `h`, about x; `line` is its ink. */
export const bell = (x: number, y: number, w: number, h: number, line = INK, fill = 0.35): SVGElement[] => {
  const [l, r, t] = [x - w / 2, x + w / 2, y - h];
  return [
    svg('path', { d: `M${l},${y} V${t + 38} Q${l},${t} ${l + 38},${t} H${r - 38} Q${r},${t} ${r},${t + 38} V${y}`, fill: '#ffffff', 'fill-opacity': fill, stroke: line, 'stroke-width': 1.8 }),
    svg('circle', { cx: x, cy: t - 7, r: 7, fill: '#ffffff', 'fill-opacity': 0.3, stroke: line, 'stroke-width': 1.5 }),
    svg('path', { d: `M${l + 11},${y - 20} V${t + 46} Q${l + 11},${t + 26} ${l + 22},${t + 18}`, stroke: '#ffffff', 'stroke-width': 3, opacity: 0.8, fill: 'none', 'stroke-linecap': 'round' }),
  ];
};

/** A box with square corners a little out of true, for tubs, boards and pots: the four corners, in order. */
export const boxy = (...c: P[]): P[] => c.flatMap((p) => [p, p]);
