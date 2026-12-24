// The eye that sees the play: in the passer's head, or lifted off the field
// until it looks nearly straight down. True perspective all the way up.

export type V3 = readonly [number, number, number];

export interface View {
  eye: V3;
  right: V3;
  up: V3;
  ahead: V3;
  /** Pixels to a yard, one yard from the eye. */
  lens: number;
  w: number;
  h: number;
  /** Where a point falls in the picture, and its distance ahead; nothing for a point behind the eye. */
  see: (x: number, y: number, z: number) => [number, number, number] | null;
}

/** A passer's eye, yards off the grass: 6 feet 1 inch. */
export const EYE = 2.03;
/** The eye at the top of its climb. */
const HIGH = 49;
const ease = (k: number) => k * k * (3 - 2 * k);

/** How high the eye is, yards, `k` of the way up (0 to 1). */
export const heightAt = (k: number): number => EYE * (HIGH / EYE) ** k;

export function viewOf(w: number, h: number, at: readonly [number, number], turn: number, k: number): View {
  const e = ease(k);
  const z = heightAt(k);
  // It backs away as it climbs, then comes in over the field.
  const eye: V3 = [at[0] * (1 - e), at[1] * (1 - e) + 6 * e - 13 * Math.sin(Math.PI * k) ** 1.4, z];
  const yaw = turn * (1 - e);
  // Down a little from the pocket; up high, at a spot ten yards past the line.
  const aim = Math.atan2(z, Math.max(0.5, 3 + 5 * e * e - eye[1]));
  const dip = 0.115 * (1 - Math.min(1, k * 3)) + aim * Math.min(1, k * 3) ** 1.2 * (0.8 + 0.2 * k);
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(dip), Math.sin(dip)];
  const ahead: V3 = [sy * cp, cy * cp, -sp];
  const right: V3 = [cy, -sy, 0];
  const up: V3 = [sy * sp, cy * sp, cp];
  const lens = 362 + 78 * e;
  return {
    eye, right, up, ahead, lens, w, h,
    see: (x, y, zz) => {
      const d = [x - eye[0], y - eye[1], zz - eye[2]];
      const deep = d[0] * ahead[0] + d[1] * ahead[1] + d[2] * ahead[2];
      if (deep < 0.35) return null;
      return [w / 2 + ((d[0] * right[0] + d[1] * right[1] + d[2] * right[2]) * lens) / deep, h / 2 - ((d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) * lens) / deep, deep];
    },
  };
}

/** The same view as a matrix for WebGL, column by column. */
export function matrixOf(v: View): Float32Array {
  const [n, f] = [0.35, 260];
  const [sx, sy] = [(2 * v.lens) / v.w, (2 * v.lens) / v.h];
  const dot = (a: V3) => -(a[0] * v.eye[0] + a[1] * v.eye[1] + a[2] * v.eye[2]);
  const { right: r, up: u, ahead: a } = v;
  const [p, q] = [(f + n) / (f - n), (-2 * f * n) / (f - n)];
  const m = new Float32Array(16);
  for (let i = 0; i < 3; i++) { m[i * 4] = r[i] * sx; m[i * 4 + 1] = u[i] * sy; m[i * 4 + 2] = a[i] * p; m[i * 4 + 3] = a[i]; }
  m[12] = dot(r) * sx; m[13] = dot(u) * sy; m[14] = dot(a) * p + q; m[15] = dot(a);
  return m;
}
