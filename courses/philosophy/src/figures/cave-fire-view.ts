// Where the prisoner's eyes are in the cave, from chained in the seat to
// standing behind the fire's side of the low wall, and what each view makes of
// a place. `way` runs from 0 to 1; the head turns to the right all along it.

import type { V3 } from './cave-fire';

export const W = 400;
export const H = 322;

/** way, the eyes' place, and the way they look: degrees round to the right from the wall, degrees up, and the lens: units across the picture to a meter, a meter away. */
const STOPS: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [0, 0, 1.25, 2.9, 0, 9.5, 300],
  [0.12, 0, 1.25, 2.9, 38, 6, 310],
  [0.27, 0, 1.35, 2.6, 100, 4, 330],
  [0.44, 0.05, 1.72, 2.0, 176, 1, 330],
  [0.58, 1.6, 1.85, 2.5, 214, 0, 330],
  [0.76, 2.3, 2.1, 4.8, 272, -3, 370],
  [1, 1.62, 2.52, 6.78, 328.5, -11.5, 405],
];

export interface View { eye: V3; right: V3; up: V3; ahead: V3; /** Degrees round from the wall. */ round: number; lens: number }

/** `tug` is how many degrees more the head is turned, against the chain. */
export function viewAt(way: number, tug = 0): View {
  const k = Math.max(0, Math.min(1, way));
  let i = 0;
  while (i < STOPS.length - 2 && k > STOPS[i + 1][0]) i++;
  const [a, b, c, d] = [STOPS[Math.max(0, i - 1)], STOPS[i], STOPS[i + 1], STOPS[Math.min(STOPS.length - 1, i + 2)]];
  const u = (k - b[0]) / (c[0] - b[0]);
  // A smooth run through every stop, whatever the gaps between them.
  const at = (j: number) => {
    const w = c[0] - b[0];
    const m0 = i === 0 ? (c[j] - b[j]) / w : (c[j] - a[j]) / (c[0] - a[0]);
    const m1 = i === STOPS.length - 2 ? 0 : (d[j] - b[j]) / (d[0] - b[0]);
    const [u2, u3] = [u * u, u * u * u];
    return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m0 * w + (3 * u2 - 2 * u3) * c[j] + (u3 - u2) * m1 * w;
  };
  const [yaw, pitch] = [((at(4) + tug) * Math.PI) / 180, (at(5) * Math.PI) / 180];
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return { eye: [at(1), at(2), at(3)], ahead: [sy * cp, sp, -cy * cp], right: [cy, 0, sy], up: [-sy * sp, cp, cy * sp], round: at(4) + tug, lens: at(6) };
}

/** Where a place in the cave falls in the picture, and how far ahead of the eyes it is. */
export function onto(v: View, p: V3): [number, number, number] {
  const d = [0, 1, 2].map((i) => p[i] - v.eye[i]);
  const dot = (a: V3) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  const z = dot(v.ahead);
  const k = v.lens / Math.max(0.05, z);
  return [W / 2 + dot(v.right) * k, H / 2 - dot(v.up) * k, z];
}

/** How bright what the eyes are turned to is: 0 the wall, 1 the fire itself. */
export function glare(v: View, fire: V3): number {
  const d = [0, 1, 2].map((i) => fire[i] - v.eye[i]);
  const c = (v.ahead[0] * d[0] + v.ahead[1] * d[1] + v.ahead[2] * d[2]) / Math.hypot(...d);
  const near = Math.max(0, Math.min(1, (c - 0.1) / 0.8));
  // Past the low wall everything is lit from close by.
  const lit = Math.max(0, Math.min(1, (v.eye[2] - 3) / 1.6));
  return Math.max(near * near * (3 - 2 * near), 0.46 * lit);
}
