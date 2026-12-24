// The camera and the ground of the range of retirements: heights worked out
// on a fine grid from the balances, with their slopes and the shadows of a
// low sun, and where a place falls in the picture. No drawing here.

export type P3 = readonly [number, number, number];

/** The land lies from -1 to 1 across (the retirees) and over DEEP from back (year 0) to front (year 30). */
export const DEEP = 1.24;
/** The height of one starting balance. */
export const TALL = 0.155;
/** Toward the sun: low, behind the land and to the left. */
export const SUN: P3 = [-0.84, 0.36, -0.4];

const ACROSS = 3;
const ALONG = 4;

export interface Ground {
  nx: number; nz: number;
  /** Four to a point: height, slope across, slope along, and 0 (shadow) to 1 (sun). */
  data: Float32Array;
}

export const makeGround = (rows: number, years: number): Ground => {
  const [nx, nz] = [(rows - 1) * ACROSS + 1, years * ALONG + 1];
  return { nx, nz, data: new Float32Array(nx * nz * 4) };
};

/** Lay the land over `rows` of balances: straight from one retiree to the next, and smooth from year to year through every balance. */
export function lay(g: Ground, rows: readonly (readonly number[])[]): void {
  const { nx, nz, data } = g;
  const last = rows[0].length - 1;
  const line = new Float32Array(rows.length * nz);
  rows.forEach((b, r) => {
    // Tangents held in check, so the curve never overshoots a balance.
    const slope = b.map((v, k) => {
      if (k <= 0 || k >= last) return 0.5 * (b[Math.min(last, k + 1)] - b[Math.max(0, k - 1)]);
      const [d0, d1] = [v - b[k - 1], b[k + 1] - v];
      return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
    });
    for (let j = 0; j < nz; j++) {
      const s = j / ALONG;
      const i = Math.min(last - 1, Math.floor(s));
      const t = s - i;
      const [p, q] = [b[i], b[i + 1]];
      const [t2, t3] = [t * t, t * t * t];
      line[r * nz + j] = TALL * ((2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * slope[i] + (3 * t2 - 2 * t3) * q + (t3 - t2) * slope[i + 1]);
    }
  });
  const at = (i: number, j: number) => data[(j * nx + i) * 4];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const r = Math.min(rows.length - 2, Math.floor(i / ACROSS));
    const t = i / ACROSS - r;
    data[(j * nx + i) * 4] = line[r * nz + j] * (1 - t) + line[(r + 1) * nz + j] * t;
  }
  const [dx, dz] = [2 / (nx - 1), DEEP / (nz - 1)];
  // The top of the shadow is carried away from the sun, one point across at a
  // time: it falls as it goes, and any higher ground takes over from it.
  const sunward = Math.sign(SUN[0]);
  const step = dx / Math.abs(SUN[0]);
  const [drift, fall] = [(step * SUN[2]) / dz, step * SUN[1]];
  let above = new Float32Array(nz).fill(-1);
  for (let n = 0; n < nx; n++) {
    const i = sunward < 0 ? n : nx - 1 - n;
    const [a, b] = [Math.max(0, i - 1), Math.min(nx - 1, i + 1)];
    const next = new Float32Array(nz);
    for (let j = 0; j < nz; j++) {
      const o = (j * nx + i) * 4;
      const [c, d] = [Math.max(0, j - 1), Math.min(nz - 1, j + 1)];
      data[o + 1] = (at(b, j) - at(a, j)) / ((b - a) * dx);
      data[o + 2] = (at(i, d) - at(i, c)) / ((d - c) * dz);
      const from = j + drift;
      const f = Math.floor(from);
      const shade = f < 0 || f + 1 >= nz ? -1 : above[f] + (above[f + 1] - above[f]) * (from - f) - fall;
      data[o + 3] = 1 - Math.max(0, Math.min(1, (shade - Math.max(0, data[o])) / 0.022));
      next[j] = Math.max(shade, data[o]);
    }
    above = next;
  }
}

/** Height at a place across (0 to 1) and along (0 to 1). */
export function heightAt(g: Ground, u: number, v: number): number {
  const [x, z] = [Math.max(0, Math.min(1, u)) * (g.nx - 1), Math.max(0, Math.min(1, v)) * (g.nz - 1)];
  const [i, j] = [Math.min(g.nx - 2, Math.floor(x)), Math.min(g.nz - 2, Math.floor(z))];
  const [s, t] = [x - i, z - j];
  const h = (a: number, b: number) => g.data[(b * g.nx + a) * 4];
  return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t;
}

export interface Camera {
  eye: P3;
  /** Where a place falls in the picture, in its own units. */
  at: (p: P3) => [number, number];
  /** The way out from the eye through a point of the picture. */
  ray: (x: number, y: number) => P3;
  /** For a vertex shader, column by column. */
  matrix: Float32Array;
}

/** The camera at `turn` degrees round the land, for a picture `w` by `h` units with the middle of the land at (`cx`, `cy`). */
export function camera(turn: number, w: number, h: number, cx: number, cy: number): Camera {
  const a = (turn * Math.PI) / 180;
  const p = (22.5 * Math.PI) / 180;
  const far = 2.36 + 0.75 * Math.abs(Math.sin(a));
  const lens = w * 0.83;
  const aim: P3 = [0, 0.1, 0];
  const back: P3 = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)];
  const right: P3 = [Math.cos(a), 0, -Math.sin(a)];
  const up: P3 = [-Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p)];
  const eye: P3 = [aim[0] + back[0] * far, aim[1] + back[1] * far, aim[2] + back[2] * far];
  const dot = (m: P3, q: P3) => m[0] * q[0] + m[1] * q[1] + m[2] * q[2];
  const from = [-dot(right, eye), -dot(up, eye), dot(back, eye)];
  const [n0, n1] = [0.2, 60];
  const [kx, ky, ox, oy] = [(2 * lens) / w, (2 * lens) / h, (2 * cx) / w - 1, 1 - (2 * cy) / h];
  const kz = (n1 + n0) / (n1 - n0);
  const matrix = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const [X, Y, Z] = c < 3 ? [right[c], up[c], -back[c]] : from;
    matrix[c * 4] = kx * X + ox * Z;
    matrix[c * 4 + 1] = ky * Y + oy * Z;
    matrix[c * 4 + 2] = kz * Z - (c === 3 ? (2 * n1 * n0) / (n1 - n0) : 0);
    matrix[c * 4 + 3] = Z;
  }
  return {
    eye, matrix,
    at: (q) => {
      const d: P3 = [q[0] - eye[0], q[1] - eye[1], q[2] - eye[2]];
      const z = Math.max(0.05, -dot(back, d));
      return [cx + (lens * dot(right, d)) / z, cy - (lens * dot(up, d)) / z];
    },
    ray: (x, y) => {
      const [i, j] = [(x - cx) / lens, (cy - y) / lens];
      return [right[0] * i + up[0] * j - back[0], right[1] * i + up[1] * j - back[1], right[2] * i + up[2] * j - back[2]];
    },
  };
}

/** Whether anything of the land stands between the eye and a place. */
export function hidden(g: Ground, eye: P3, p: P3): boolean {
  for (let k = 1; k <= 40; k++) {
    const t = 0.02 + (k / 40) * 0.6;
    const [x, y, z] = [0, 1, 2].map((i) => p[i] + (eye[i] - p[i]) * t);
    if (Math.abs(x) > 1 || Math.abs(z) > DEEP / 2 || y > 1.1) return false;
    if (heightAt(g, (x + 1) / 2, z / DEEP + 0.5) > y + 0.006) return true;
  }
  return false;
}

/** The place across the land (0 to 1) that a point of the picture falls on, or null for sea and sky. */
export function touch(g: Ground, cam: Camera, x: number, y: number): number | null {
  const d = cam.ray(x, y);
  for (let t = 0.8; t < 5; t += 0.008) {
    const [px, py, pz] = [cam.eye[0] + d[0] * t, cam.eye[1] + d[1] * t, cam.eye[2] + d[2] * t];
    if (py < -0.02) return null;
    if (Math.abs(px) > 1.005 || Math.abs(pz) > DEEP / 2) continue;
    if (Math.max(0, heightAt(g, (px + 1) / 2, pz / DEEP + 0.5)) >= py) return (px + 1) / 2;
  }
  return null;
}
