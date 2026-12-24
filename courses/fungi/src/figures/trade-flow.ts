// How a flow divides in a net of threads: Kirchhoff's laws, solved by conjugate
// gradients. And the shortest net of straight lines, to measure one against.
// Pure arithmetic, used by trade-sim.ts.

/**
 * Rounds of conjugate gradients toward the pressures `u` at the forks of a net
 * when one unit flows in at `from` and out at the fixed ones: `p` and `q` are
 * the ends of each way, `hold` its conductance, `diag` their sum at each fork.
 */
export function settle(u: Float64Array, from: number, fixed: Uint8Array, diag: Float64Array, p: Int32Array, q: Int32Array, hold: Float64Array, rounds: number): void {
  const n = u.length;
  const m = hold.length;
  const r = new Float64Array(n);
  const d = new Float64Array(n);
  const out = new Float64Array(n);
  let rz = 0;
  for (let it = -1; it < rounds; it++) {
    const v = it < 0 ? u : d;
    for (let i = 0; i < n; i++) out[i] = diag[i] * v[i];
    for (let i = 0; i < m; i++) {
      const a = p[i];
      const b = q[i];
      out[a] -= hold[i] * v[b];
      out[b] -= hold[i] * v[a];
    }
    let step = 1;
    if (it >= 0) {
      let dq = 0;
      for (let i = 0; i < n; i++) if (!fixed[i]) dq += d[i] * out[i];
      if (!(dq > 1e-14)) return;
      step = rz / dq;
    }
    let next = 0;
    let big = 0;
    for (let i = 0; i < n; i++) {
      if (fixed[i]) continue;
      if (it < 0) r[i] = (i === from ? 1 : 0) - out[i];
      else { u[i] += step * d[i]; r[i] -= step * out[i]; }
      const e = r[i] < 0 ? -r[i] : r[i];
      if (e > big) big = e;
      next += (r[i] * r[i]) / diag[i];
    }
    if (big < 5e-4) return;
    const keep = it < 0 ? 0 : next / rz;
    for (let i = 0; i < n; i++) if (!fixed[i]) d[i] = r[i] / diag[i] + keep * d[i];
    rz = next;
  }
}

type P = readonly [number, number];

/** A minimum spanning tree (Prim's method): the straight lines, shortest in all, that tie every one of `points` to `home`, whose own points count as one place. */
export function spanning(home: readonly P[], points: readonly P[]): { lines: [P, P][]; length: number } {
  const left = [...points];
  const got = [...home];
  const lines: [P, P][] = [];
  let length = 0;
  while (left.length) {
    let best: [number, number, number] = [Infinity, 0, 0];
    left.forEach((p, i) => got.forEach((g, j) => { const d = Math.hypot(p[0] - g[0], p[1] - g[1]); if (d < best[0]) best = [d, i, j]; }));
    const [p] = left.splice(best[1], 1);
    lines.push([got[best[2]], p]);
    length += best[0];
    got.push(p);
  }
  return { lines, length };
}
