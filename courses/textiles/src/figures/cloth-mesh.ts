// The square of cloth as a mesh that lies along its threads: cut straight, or with
// the square turned 45 degrees to them, so that its edges run through the crossings.

export type Cut = 'straight' | 'bias';

export interface Sheet {
  /** Places now, x y z a point: x right, y up, z to the viewer. */
  at: Float64Array;
  /** Where each point is in the flat square, x −0.5 to 0.5 and y 0 (top) to −1. */
  flat: Float64Array;
  /** Which warp and which weft thread run through it, in meshes. */
  thread: Float64Array;
  tri: Uint16Array;
  /** The next point along the weft and along the warp, two a point; −1 at an edge. */
  next: Int32Array;
  count: number;
  /** The size of a mesh. */
  mesh: number;
  cut: Cut;
}

/** The mesh of a square, straight or cut at 45 degrees; `find` gives the point where two threads cross, or −1. */
export function lay(cut: Cut): { sheet: Sheet; find: (i: number, j: number) => number; nodes: [number, number][] } {
  const M = 23;
  const n = cut === 'straight' ? 32 : 2 * M;
  const mesh = cut === 'straight' ? 1 / n : 1 / (Math.SQRT2 * M);
  const id = new Map<number, number>();
  const key = (i: number, j: number) => (i + 200) * 1000 + j + 200;
  const nodes: [number, number][] = [];
  const flat: number[] = [];
  for (let j = -80; j <= 80; j++) {
    for (let i = -80; i <= 80; i++) {
      const [x, y] = cut === 'straight' ? [i / n - 0.5, -j / n] : [(i - j) / (2 * M), -(i + j) / (2 * M) - 0.5];
      if (x < -0.50001 || x > 0.50001 || y > 1e-5 || y < -1.00001) continue;
      id.set(key(i, j), nodes.length);
      nodes.push([i, j]);
      flat.push(x, y);
    }
  }
  const find = (i: number, j: number) => id.get(key(i, j)) ?? -1;
  const tri: number[] = [];
  // Squares split along alternate diagonals; at the edge of a bias cut, half squares. Each square looks from its own corner.
  for (let j = -81; j <= 80; j++) {
    for (let i = -81; i <= 80; i++) {
      const q = [find(i, j), find(i + 1, j), find(i + 1, j + 1), find(i, j + 1)];
      const has = q.filter((k) => k >= 0);
      if (has.length === 3) tri.push(...has);
      else if (has.length === 4) tri.push(...((i + j) % 2 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[1], q[3], q[1], q[2], q[3]]));
    }
  }
  return { sheet: { at: new Float64Array(nodes.length * 3), flat: Float64Array.from(flat), thread: Float64Array.from(nodes.flat()), tri: Uint16Array.from(tri), next: Int32Array.from(nodes.flatMap(([i, j]) => [find(i + 1, j), find(i, j + 1)])), count: nodes.length, mesh, cut }, find, nodes };
}
