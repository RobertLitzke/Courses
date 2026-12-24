// The shapes in mushroom-pan.ts: a slice of mushroom, an iron pan and the
// sheet of water in it, as triangles; and the camera they are seen with.
// Everything is in centimeters, x to the right, y away from the cook, z up,
// from the middle of the pan's floor.

import { FLOOR, REACH } from './pan-heat';
import { THICK } from './pan-pieces';

/** The drawing's size, where the middle of the pan falls in it, units to a centimeter there, and the camera. */
export const VIEW = { w: 400, h: 376, x: 194, y: 204, scale: 12.7, far: 64, pitch: 0.99 } as const;
const [SIN, COS] = [Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)];

/** A point of the scene on the drawing. */
export function project(x: number, y: number, z: number): [number, number] {
  const k = (VIEW.scale * VIEW.far) / (VIEW.far + y * COS - z * SIN);
  return [VIEW.x + x * k, VIEW.y - (y * SIN + z * COS) * k];
}

/** The point at height `z` seen at a place on the drawing. */
export function unproject(sx: number, sy: number, z = 0): [number, number] {
  const [a, b] = [(sx - VIEW.x) / (VIEW.scale * VIEW.far), (VIEW.y - sy) / (VIEW.scale * VIEW.far)];
  // y·SIN + z·COS = b (far + y·COS − z·SIN)
  const y = (b * (VIEW.far - z * SIN) - z * COS) / (SIN - b * COS);
  return [a * (VIEW.far + y * COS - z * SIN), y];
}

export interface Mesh { data: Float32Array; index: Uint16Array; stride: number }

type P = readonly [number, number];
const bend = (a: P, b: P, c: P, d: P, n: number): P[] => Array.from({ length: n }, (_, i) => {
  const t = i / n;
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as unknown as P;
});

/** The outline of a mushroom cut down its middle, stem toward -y. Every point of it can be seen from (0, 0). */
export function outline(): P[] {
  const half: P[] = [
    ...bend([0, -2.12], [0.34, -2.14], [0.66, -2.08], [0.68, -1.82], 4),
    ...bend([0.68, -1.82], [0.64, -1.3], [0.5, -0.95], [0.62, -0.72], 4),
    ...bend([0.62, -0.72], [0.95, -0.58], [1.5, -0.72], [1.98, -0.5], 4),
    ...bend([1.98, -0.5], [2.42, -0.28], [2.3, 0.62], [1.72, 1.18], 5),
    ...bend([1.72, 1.18], [1.2, 1.66], [0.6, 1.82], [0, 1.82], 5),
  ];
  const left = half.slice(1).reverse().map(([x, y]): P => [-x, y]);
  return [...half, [0, 1.82], ...left];
}

/** Rows of points joined into a skin: `at(row, col)` gives the values of a corner. */
function skin(rows: number, cols: number, at: (r: number, c: number) => number[], closed = true): Mesh {
  const data: number[] = [];
  const index: number[] = [];
  const wide = closed ? cols : cols - 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) data.push(...at(r, c));
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c < wide; c++) {
    const [a, b] = [r * cols + c, r * cols + ((c + 1) % cols)];
    index.push(a, a + cols, b, b, a + cols, b + cols);
  }
  return { data: new Float32Array(data), index: new Uint16Array(index), stride: data.length / (rows * cols) };
}

/** x y z, normal, how near the edge (0 to 1). */
export function sliceMesh(): Mesh {
  const o = outline();
  const n = o.length;
  const out = o.map((_, i) => {
    const [a, b] = [o[(i + n - 1) % n], o[(i + 1) % n]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const t = THICK / 2;
  const top: [number, number, number][] = [[0, t * 0.94, 0], [0.45, t * 0.97, 0], [0.75, t, 0.02], [0.9, t * 0.97, 0.16], [0.975, t * 0.8, 0.6]];
  const rings = [...top, [1, t * 0.35, 0.97], [1, -t * 0.35, 0.97], ...[...top].reverse().map(([f, z, k]) => [f, -z, k])] as [number, number, number][];
  return skin(rings.length, n, (r, c) => {
    const [f, z, k] = rings[r];
    const up = Math.sign(z) * Math.sqrt(1 - k * k);
    return [o[c][0] * f, o[c][1] * f, z, out[c][0] * k, out[c][1] * k, up, f];
  });
}

/** x y z, normal, distance from the middle along the metal as pan-heat.ts counts it. */
export function panMesh(): Mesh {
  // Across the floor, round the corner, up the wall, over the lip and down the outside.
  const line: [number, number, number][] = [
    [0, 0, 0], [4, 0, 4], [8, 0, 8], [10.6, 0, 10.6], [11.4, 0.06, FLOOR], [12, 0.3, 11.9], [12.5, 0.8, 12.3], [13, 1.7, 12.9], [13.5, 3, 13.5],
    [13.85, 4, REACH], [14, 4.28, REACH], [14.25, 4.4, REACH], [14.5, 4.28, REACH], [14.5, 4, REACH], [14.1, 2.6, REACH], [13.4, 0.8, REACH], [12.6, -0.4, REACH], [11.8, -0.75, REACH],
  ];
  return skin(line.length, 96, (r, c) => {
    const a = (c / 96) * 2 * Math.PI;
    const [p, q] = [line[Math.max(0, r - 1)], line[Math.min(line.length - 1, r + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [nr, nz] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    const [rr, z, far] = line[r];
    return [rr * Math.cos(a), rr * Math.sin(a), z, nr * Math.cos(a), nr * Math.sin(a), nz, far];
  });
}

/** The handle, out toward the cook's right hand, with a ridge down it. */
export function handleMesh(): Mesh {
  const way = -0.62;
  const stops: [number, number, number, number][] = [[13.6, 3.3, 2.6, 0.7], [14.6, 3.5, 1.9, 0.62], [16.2, 3.85, 1.35, 0.55], [18.5, 4.2, 1.3, 0.55], [22, 4.5, 1.7, 0.6], [27, 4.7, 1.9, 0.6]];
  return skin(stops.length, 16, (r, c) => {
    const [d, z, wide, tall] = stops[r];
    const a = (c / 16) * 2 * Math.PI;
    const [s, u] = [Math.cos(a), Math.sin(a)];
    const [side, up] = [Math.sign(s) * Math.abs(s) ** 0.6 * wide, Math.sign(u) * Math.abs(u) ** 0.7 * tall];
    const l = Math.hypot(s / wide, u / tall);
    const [ns, nu] = [s / wide / l, u / tall / l];
    return [d * Math.cos(way) - side * Math.sin(way), d * Math.sin(way) + side * Math.cos(way), z + up, -ns * Math.sin(way), ns * Math.cos(way), nu, REACH];
  });
}

/** A flat round sheet, as wide as the pan's floor: x y. */
export function sheetMesh(): Mesh {
  return skin(22, 80, (r, c) => {
    const a = (c / 80) * 2 * Math.PI;
    const d = (r / 21) * 12.1;
    return [d * Math.cos(a), d * Math.sin(a)];
  });
}
