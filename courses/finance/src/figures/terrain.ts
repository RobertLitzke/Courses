// An engraved landscape on the claret ground, the painting behind the course's
// marquees after the first (cycling-art): ridges one behind another, each a
// data series, all to one scale, with the reader's own in gold.

import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { GOLD, LOOK, NOTE, rosette, SPENT } from './look';

export interface View {
  w: number; h: number;
  /** The front row's left end, its length and the height of its foot. */
  left: number; wide: number; front: number;
  /** How far up and right the back row stands. */
  depth: number; skew: number;
  /** The center of the rosette in the sky. */
  sun: readonly [x: number, y: number, r: number];
}

export interface Ridge {
  /** Heights, in drawing units, evenly spaced from left to right. */
  h: number[];
  /** Which points are in the red: a stretch that failed. */
  hot?: (i: number) => boolean;
  /** Where the money ran out: the line is red all along and stops at a dot. */
  end?: number;
  /** Where it stands, 0 at the front to 1 at the back; evenly spaced if left out. */
  at?: number;
}

/** Where a point stands: `at` is 0 at the front and 1 at the back, `u` is 0 to 1 along the row. */
export const spot = (v: View) => ({
  x: (at: number, u: number) => v.left + at * v.skew + u * v.wide,
  y: (at: number, h = 0) => v.front - at * v.depth - h,
});

function ground(c: Ctx, v: View): void {
  const at = spot(v);
  c.fillStyle = ramp(c, 0, 0, 0, v.h, [[0, LOOK.dusk[0]], [0.42, LOOK.dusk[1]], [0.62, '#3f1527'], [1, LOOK.dusk[0]]]);
  c.fillRect(0, 0, v.w, v.h);
  const [x, y, r] = v.sun;
  glow(c, x, y, r * 2.3, '#a5485c', 0.45, 0.6);
  rosette(c, x, y, r, '#f3cfc0', 0.16);
  c.fillStyle = '#260b18';
  c.beginPath();
  for (const [a, u] of [[0, 0], [1, 0], [1, 1], [0, 1]]) c.lineTo(at.x(a, u), at.y(a));
  c.fill();
}

export function paintTerrain(c: Ctx, art: Stage, v: View, ridges: readonly Ridge[], own: Ridge & { at: number }): void {
  const p = spot(v);
  const n = ridges.length;
  art.still(c, 'ground', (k) => ground(k, v));
  const dip = v.depth / Math.max(1, n - 1);
  const pointsOf = (r: Ridge, at: number) => r.h.map((h, i) => [p.x(at, i / (r.h.length - 1)), p.y(at, h)] as const);

  for (let r = n - 1; r >= 0; r--) {
    const row = ridges[r];
    const at = row.at ?? r / (n - 1);
    const pts = pointsOf(row, at);
    const foot = p.y(at);
    const last = pts.length - 1;
    c.beginPath();
    c.moveTo(pts[0][0], foot + 1.4);
    for (const q of pts) c.lineTo(...q);
    c.lineTo(pts[last][0], foot + 1.4);
    c.closePath();
    c.fillStyle = mix('#2c0d1b', '#6b2f45', at, 0.9);
    c.fill();
    // Few ridges stand far apart, so their slopes are engraved too.
    if (dip > 5) {
      c.strokeStyle = fade(NOTE, 0.13);
      c.lineWidth = 0.45;
      c.beginPath();
      for (let x = pts[0][0]; x <= pts[last][0]; x += 2.6) {
        const s = ((x - pts[0][0]) / v.wide) * last;
        const i = Math.min(last - 1, Math.floor(s));
        const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (s - i);
        c.moveTo(x, y);
        c.lineTo(x, Math.min(foot, y + 26));
      }
      c.stroke();
    }
    if (row.end !== undefined) continue;
    for (const up of [false, true]) {
      c.beginPath();
      for (let i = 0; i < last; i++) {
        if ((row.h[i + 1] >= row.h[i]) !== up) continue;
        c.moveTo(...pts[i]);
        c.lineTo(...pts[i + 1]);
      }
      c.strokeStyle = fade(NOTE, (up ? 0.95 : 0.65) - at * 0.12);
      c.lineWidth = up ? 0.95 : 0.65;
      c.stroke();
    }
  }
  // The front of the land, cut down to the floor.
  const front = ridges[0].h;
  c.strokeStyle = fade(NOTE, 0.22);
  c.lineWidth = 0.5;
  c.beginPath();
  for (let u = 0; u <= 1; u += 0.01) {
    const s = u * (front.length - 1);
    const i = Math.min(front.length - 2, Math.floor(s));
    c.moveTo(p.x(0, u), p.y(0));
    c.lineTo(p.x(0, u), p.y(0, front[i] + (front[i + 1] - front[i]) * (s - i)));
  }
  c.stroke();

  // What failed shows through the hills in front of it.
  c.lineJoin = 'round';
  ridges.forEach((row, r) => {
    const pts = pointsOf(row, row.at ?? r / (n - 1));
    red(c, row, pts, 1.2, 0.9);
    if (row.end !== undefined) spotAt(c, pts[Math.min(row.end, pts.length - 1)], 1.6, SPENT);
  });

  // The reader's own, in gold, engraved down to its foot.
  const pts = pointsOf(own, own.at);
  const stop = Math.min(own.end ?? pts.length - 1, pts.length - 1);
  const foot = p.y(own.at);
  const line = () => {
    c.beginPath();
    for (let i = 0; i <= stop; i++) c.lineTo(...pts[i]);
  };
  line();
  c.lineTo(pts[stop][0], foot);
  c.lineTo(pts[0][0], foot);
  c.closePath();
  c.fillStyle = fade('#3a1620', 0.3);
  c.fill();
  c.strokeStyle = fade(GOLD, 0.5);
  c.lineWidth = 0.6;
  c.beginPath();
  for (let x = pts[0][0]; x <= pts[stop][0]; x += 2.2) {
    const s = ((x - pts[0][0]) / v.wide) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(s));
    c.moveTo(x, foot);
    c.lineTo(x, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (s - i));
  }
  c.stroke();
  line();
  c.strokeStyle = fade('#1a0610', 0.7);
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = GOLD;
  c.lineWidth = 2.4;
  c.stroke();
  if (own.hot) red(c, { h: own.h, hot: own.hot }, pts, 2.8, 1);
}

/** The stretches in the red, or the whole of a line that ran out. */
function red(c: Ctx, row: Ridge, pts: readonly (readonly [number, number])[], width: number, alpha: number): void {
  c.beginPath();
  if (row.end !== undefined) for (let i = 0; i <= Math.min(row.end, pts.length - 1); i++) c.lineTo(...pts[i]);
  else if (row.hot) {
    for (let i = 0; i < pts.length; i++) {
      if (!row.hot(i)) continue;
      const [x, y] = pts[i];
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      c.moveTo((a[0] + x) / 2, (a[1] + y) / 2);
      c.lineTo(x, y);
      c.lineTo((b[0] + x) / 2, (b[1] + y) / 2);
    }
  }
  c.strokeStyle = fade(SPENT, alpha);
  c.lineWidth = width;
  c.stroke();
}

function spotAt(c: Ctx, [x, y]: readonly [number, number], r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

/** The one point being read: a dot with a halo. */
export function lamp(c: Ctx, x: number, y: number, color: string = GOLD): void {
  glow(c, x, y, 16, color, 0.6);
  spotAt(c, [x, y], 4.4, color);
  c.strokeStyle = '#1a0610';
  c.lineWidth = 1;
  c.stroke();
}
