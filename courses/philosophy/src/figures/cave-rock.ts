// The grain of the cave's rock, made once as a picture the shader looks up.

/** A tile of uneven rock, for the shader to look up: its height, 0 to 1, and its slopes. Worked out in steps, a frame apart, so that opening the lesson never stalls. */
export async function rockTile(rest: () => Promise<void>, size = 256): Promise<{ w: number; h: number; data: Float32Array }> {
  const z = new Float32Array(size * size);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Noise from slopes set at the corners of a grid that meets itself at the edges. */
  const field = (cells: number) => {
    const n = cells * cells;
    const [gx, gy] = [new Float64Array(n), new Float64Array(n)];
    for (let i = 0; i < n; i++) { const a = rand() * 6.2832; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    return (u: number, v: number): number => {
      const x = u * cells, y = v * cells;
      const i = Math.floor(x), j = Math.floor(y);
      const a = x - i, b = y - j;
      const i0 = ((i % cells) + cells) % cells, j0 = (((j % cells) + cells) % cells) * cells;
      const i1 = (i0 + 1) % cells, j1 = (j0 + cells) % n;
      const p = a * a * a * (a * (a * 6 - 15) + 10), q = b * b * b * (b * (b * 6 - 15) + 10);
      const top = (gx[j0 + i0] * a + gy[j0 + i0] * b) * (1 - p) + (gx[j0 + i1] * (a - 1) + gy[j0 + i1] * b) * p;
      const low = (gx[j1 + i0] * a + gy[j1 + i0] * (b - 1)) * (1 - p) + (gx[j1 + i1] * (a - 1) + gy[j1 + i1] * (b - 1)) * p;
      return top * (1 - q) + low * q;
    };
  };
  // Where each texel is looked up: pushed about a little, once for all the octaves.
  const [pushX, pushY] = [field(4), field(4)];
  const [us, vs] = [new Float64Array(size * size), new Float64Array(size * size)];
  for (let i = 0; i < us.length; i++) {
    const [u, v] = [(i % size) / size, Math.floor(i / size) / size];
    us[i] = u + 0.09 * pushX(u, v);
    vs[i] = v + 0.09 * pushY(u, v);
  }
  for (let cells = 4, amp = 1; cells <= 128; cells *= 2, amp *= 0.55) {
    await rest();
    const f = field(cells);
    // Folded over in the middle octaves, which cuts cracks and ledges.
    const folded = cells >= 8 && cells <= 32;
    for (let i = 0; i < z.length; i++) {
      const s = f(us[i], vs[i]);
      z[i] += amp * (folded ? 0.45 - Math.abs(s) * 1.7 : s);
    }
  }
  await rest();
  let [lo, hi] = [9, -9];
  for (const v of z) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < z.length; i++) z[i] = (z[i] - lo) / (hi - lo);
  const data = new Float32Array(size * size * 4);
  for (let y = 0, o = 0; y < size; y++) {
    const up = ((y + 1) % size) * size, down = ((y - 1 + size) % size) * size, here = y * size;
    for (let x = 0; x < size; x++, o += 4) {
      data[o] = z[here + x];
      data[o + 1] = (z[here + ((x + 1) % size)] - z[here + ((x - 1 + size) % size)]) * 7;
      data[o + 2] = (z[up + x] - z[down + x]) * 7;
      data[o + 3] = 1;
    }
  }
  return { w: size, h: size, data };
}
