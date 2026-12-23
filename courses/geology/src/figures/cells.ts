// Ground shared out between points, each spot to the nearest: the columns of a
// lava flow, and the crystals of a coarse rock that grew until they met.

export type Pt = [number, number];

/** The part of a shape nearer to `a` than to `b`. */
function nearer(shape: Pt[], a: Pt, b: Pt): Pt[] {
  const [nx, ny] = [b[0] - a[0], b[1] - a[1]];
  const c = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2;
  const off = (p: Pt) => nx * p[0] + ny * p[1] - c;
  const out: Pt[] = [];
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length];
    const [d, e] = [off(p), off(q)];
    if (d <= 0) out.push(p);
    if (d < 0 !== e < 0 && d !== e) out.push([p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)]);
  });
  return out;
}

/** Each point's share of a `w` by `h` box. Points farther off than `reach` are left out of the sum. */
export const cellsOf = (seeds: readonly Pt[], w: number, h: number, reach = Infinity): Pt[][] => seeds.map((s, k) => {
  let cell: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]];
  seeds.forEach((q, j) => { if (j !== k && cell.length && Math.hypot(q[0] - s[0], q[1] - s[1]) < reach) cell = nearer(cell, s, q); });
  return cell;
});
