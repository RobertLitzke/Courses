// Contour lines of any smooth field on a page, by marching squares: isobars,
// heights, temperatures.

import type { Pt } from './look';

export interface FieldBox { x: number; y: number; w: number; h: number }

/** The lines where `field` crosses `level`, as one path. `step` is the size of the squares it looks at. */
export function contour(field: (x: number, y: number) => number, level: number, box: FieldBox, step = 5): string {
  const out: string[] = [];
  const [nx, ny] = [Math.ceil(box.w / step), Math.ceil(box.h / step)];
  const at = (i: number, j: number): Pt => [box.x + (i * box.w) / nx, box.y + (j * box.h) / ny];
  const value = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (__, i) => field(...at(i, j)) - level));
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
      const cuts: Pt[] = [];
      corners.forEach(([a, b], k) => {
        const [c, d] = corners[(k + 1) % 4];
        const [v, w] = [value[b][a], value[d][c]];
        if (v > 0 === w > 0) return;
        const [p, q, s] = [at(a, b), at(c, d), v / (v - w)];
        cuts.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]);
      });
      for (let k = 0; k + 1 < cuts.length; k += 2) out.push(`M${cuts[k].map((v) => v.toFixed(1)).join(',')}L${cuts[k + 1].map((v) => v.toFixed(1)).join(',')}`);
    }
  }
  return out.join('');
}

/** Where a straight line from `a` toward `b` first crosses `level`, or null. */
export function crossing(field: (x: number, y: number) => number, level: number, a: Pt, b: Pt): Pt | null {
  let before = field(...a) - level;
  for (let k = 1; k <= 200; k++) {
    const p: Pt = [a[0] + ((b[0] - a[0]) * k) / 200, a[1] + ((b[1] - a[1]) * k) / 200];
    const now = field(...p) - level;
    if (now > 0 !== before > 0) return p;
    before = now;
  }
  return null;
}
