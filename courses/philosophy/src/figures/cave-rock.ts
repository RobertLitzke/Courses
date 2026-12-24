// The grain of the cave's rock, made once as a picture the shader looks up.

/** A tile of uneven rock, for the shader to look up: its height, 0 to 1, and its slopes. */
export function rockTile(size = 256): { w: number; h: number; data: Float32Array } {
  const z = new Float32Array(size * size);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Noise from slopes set at the corners of a grid that meets itself at the edges. */
  const field = (cells: number) => {
    const g = Array.from({ length: cells * cells }, () => rand() * 6.2832).map((a) => [Math.cos(a), Math.sin(a)]);
    return (u: number, v: number) => {
      const [i, j] = [Math.floor(u * cells), Math.floor(v * cells)];
      const [a, b] = [u * cells - i, v * cells - j];
      const at = (p: number, q: number) => { const s = g[(((j + q) % cells) + cells) % cells * cells + ((((i + p) % cells) + cells) % cells)]; return s[0] * (a - p) + s[1] * (b - q); };
      const [x, y] = [a, b].map((f) => f * f * f * (f * (f * 6 - 15) + 10));
      return (at(0, 0) * (1 - x) + at(1, 0) * x) * (1 - y) + (at(0, 1) * (1 - x) + at(1, 1) * x) * y;
    };
  };
  const [pushX, pushY] = [field(4), field(4)];
  for (let cells = 4, amp = 1; cells <= 128; cells *= 2, amp *= 0.55) {
    const f = field(cells);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const [u, v] = [x / size, y / size];
        const s = f(u + 0.09 * pushX(u, v), v + 0.09 * pushY(u, v));
        // Folded over in the middle octaves, which cuts cracks and ledges.
        z[y * size + x] += amp * (cells >= 8 && cells <= 32 ? 0.45 - Math.abs(s) * 1.7 : s);
      }
    }
  }
  const [lo, hi] = z.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [9, -9]);
  const data = new Float32Array(size * size * 4);
  for (let i = 0; i < z.length; i++) z[i] = (z[i] - lo) / (hi - lo);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const at = (p: number, q: number) => z[((q + size) % size) * size + ((p + size) % size)];
      data.set([at(x, y), (at(x + 1, y) - at(x - 1, y)) * 7, (at(x, y + 1) - at(x, y - 1)) * 7, 1], (y * size + x) * 4);
    }
  }
  return { w: size, h: size, data };
}
