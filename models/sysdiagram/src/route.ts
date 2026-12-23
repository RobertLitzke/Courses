// The roads between machines: straight, with square corners, out on one side
// and back on the other. No DOM.

export type Pt = readonly [x: number, y: number];

/** Something with a middle and a size, for a road to start or end at. */
export interface Box { x: number; y: number; w: number; h: number }

/**
 * A road from box `a` to box `b`. Side by side it leaves by the side, turns
 * once at `turn` (an x; default half way) and arrives by the side; one above
 * the other (their widths overlap) it does the same downwards. `via` gives the
 * corners instead.
 */
export function road(a: Box, b: Box, turn?: number, via?: readonly Pt[]): Pt[] {
  const side = (box: Box, [tx, ty]: Pt): Pt => {
    // Leave straight toward the first corner when it is level with the box, else by the nearer side.
    if (Math.abs(ty - box.y) < box.h / 2) return [box.x + (Math.sign(tx - box.x) * box.w) / 2, ty];
    return [tx, box.y + (Math.sign(ty - box.y) * box.h) / 2];
  };
  if (via?.length) return [side(a, via[0]), ...via, side(b, via[via.length - 1])];
  if (Math.abs(b.x - a.x) < (a.w + b.w) / 2) {
    const d = Math.sign(b.y - a.y) || 1;
    const [y0, y1] = [a.y + (d * a.h) / 2, b.y - (d * b.h) / 2];
    if (Math.abs(b.x - a.x) < 1) return [[a.x, y0], [b.x, y1]];
    const my = turn ?? (y0 + y1) / 2;
    return [[a.x, y0], [a.x, my], [b.x, my], [b.x, y1]];
  }
  const d = Math.sign(b.x - a.x);
  const [x0, x1] = [a.x + (d * a.w) / 2, b.x - (d * b.w) / 2];
  if (Math.abs(b.y - a.y) < 1) return [[x0, a.y], [x1, b.y]];
  const mx = turn ?? (x0 + x1) / 2;
  return [[x0, a.y], [mx, a.y], [mx, b.y], [x1, b.y]];
}

/** The same road moved `by` units to its left (as you travel it): a lane. Square corners stay square. */
export function lane(pts: readonly Pt[], by: number): Pt[] {
  const left = (i: number): Pt => {
    const [p, q] = [pts[i], pts[i + 1]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
  };
  return pts.map((p, i) => {
    const a = left(Math.max(0, i - 1));
    const b = left(Math.min(pts.length - 2, i));
    // At a square corner the two sides add; along a straight they are the same one.
    const same = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-6;
    return same ? [p[0] + a[0] * by, p[1] + a[1] * by] : [p[0] + (a[0] + b[0]) * by, p[1] + (a[1] + b[1]) * by];
  });
}

export const length = (pts: readonly Pt[]): number => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/** How far before and after a corner a mark starts and ends its turn. */
const TURN = 8;

/**
 * The point a share `f` of the way along, the angle of travel there in degrees
 * (0 right, 90 down), and how much straight road lies behind it (`run`), for
 * its trail. Corners are cut round, so a mark turns rather than flips.
 */
export function along(pts: readonly Pt[], f: number): { x: number; y: number; angle: number; run: number } {
  let left = Math.max(0, Math.min(1, f)) * length(pts);
  const cut = (i: number) => (i > 0 && i < pts.length - 1
    ? Math.min(TURN, ...[i - 1, i + 1].map((j) => Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) / 2)) : 0);
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (left > len && i < pts.length - 1) {
      left -= len;
      continue;
    }
    left = Math.min(left, len);
    const [before, after] = [cut(i - 1), cut(i)];
    const bend = left < before ? i - 1 : left > len - after ? i : -1;
    if (bend > 0) {
      // A curve from `r` before the corner to `r` after it, with the corner as its handle.
      const r = cut(bend);
      const c = pts[bend];
      const t = bend === i ? (left - (len - r)) / (2 * r) : (r + left) / (2 * r);
      const to = (j: number): Pt => {
        const d = Math.hypot(pts[j][0] - c[0], pts[j][1] - c[1]) || 1;
        return [c[0] + ((pts[j][0] - c[0]) * r) / d, c[1] + ((pts[j][1] - c[1]) * r) / d];
      };
      const [a, b] = [to(bend - 1), to(bend + 1)];
      const at = (k: 0 | 1) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * c[k] + t * t * b[k];
      const way = (k: 0 | 1) => (1 - t) * (c[k] - a[k]) + t * (b[k] - c[k]);
      const behind = Math.hypot(c[0] - pts[bend - 1][0], c[1] - pts[bend - 1][1]) - r;
      return { x: at(0), y: at(1), angle: (Math.atan2(way(1), way(0)) * 180) / Math.PI, run: Math.min(behind, 26) * (1 - t) };
    }
    const k = len ? left / len : 0;
    return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, angle: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, run: left - before };
  }
  return { x: pts[0][0], y: pts[0][1], angle: 0, run: 0 };
}
