// Colors that can be read. A course's palette (COL) is made for its pages; on
// a drawing's two grounds the same hue has to be darker or lighter to carry
// words and thin lines. These keep the hue and move it just far enough.

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (v: number[]): string => `#${v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')}`;

/** A #rrggbb part of the way to another, as #rrggbb (`mix` in paint gives rgba, which cannot be mixed again). */
export const blend = (a: string, b: string, t: number): string => {
  const q = channels(b);
  return toHex(channels(a).map((x, i) => x + (q[i] - x) * t));
};

const light = (hex: string): number => {
  const [r, g, b] = channels(hex).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** How far apart two colors are for reading, 1 to 21 (WCAG); words want 4.5, thick marks 3. */
export function contrast(a: string, b: string): number {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** `color` moved toward `toward` by the least that lets it be read on every one of `grounds`. */
export function readable(color: string, grounds: readonly string[], toward: string, least = 4.5): string {
  for (let t = 0; t < 1; t += 0.04) {
    const c = blend(color, toward, t);
    if (grounds.every((g) => contrast(c, g) >= least)) return c;
  }
  return toward;
}
