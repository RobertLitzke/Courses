// Light through a thin slice of crystal between polarizers, from first
// principles: which way a grain splits light and by how much, how far one beam
// falls behind the other, and the color that comes out (the Michel-Lévy
// colors). Used by slice.ts; tested against known values in slice.test.ts.

export type Vec = readonly [number, number, number];

/** The colors run to this lag, nm; past it they are close to white. */
export const LAG_MAX = 4000;
export const LAG_STEPS = 1024;

// The eye: CIE 1931 color matching, as the sums of Gaussians fitted by Wyman, Sloan and Shirley (2013).
const lobe = (l: number, a: number, mid: number, lo: number, hi: number) => a * Math.exp(-0.5 * ((l - mid) / (l < mid ? lo : hi)) ** 2);
const eye = (l: number): Vec => [
  lobe(l, 1.056, 599.8, 37.9, 31) + lobe(l, 0.362, 442, 16, 26.7) + lobe(l, -0.065, 501.1, 20.4, 26.2),
  lobe(l, 0.821, 568.8, 46.9, 40.5) + lobe(l, 0.286, 530.9, 16.3, 31.1),
  lobe(l, 1.217, 437, 11.8, 36) + lobe(l, 0.681, 459, 26, 13.8),
];
const BAND = Array.from({ length: 81 }, (_, i) => 380 + i * 5).map((l) => ({ l, eye: eye(l) }));
const WHITE = [0, 1, 2].map((k) => BAND.reduce((s, b) => s + b.eye[k], 0));
const D65 = [0.9505, 1, 1.089];

/** The light of an even white lamp after each wavelength (nm) is let through by `pass`, as linear sRGB; all of it is 1, 1, 1. */
export function seen(pass: (nm: number) => number): Vec {
  const [x, y, z] = [0, 1, 2].map((k) => (BAND.reduce((s, b) => s + b.eye[k] * pass(b.l), 0) / WHITE[k]) * D65[k]);
  const rgb = [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z];
  // A color no screen can show is grayed until it fits.
  const low = Math.min(...rgb);
  const k = low < 0 ? y / (y - low) : 1;
  return rgb.map((v) => y + (v - y) * k) as unknown as Vec;
}

/** What a grain that sits at 45° to crossed polarizers sends through, for a lag in nm: the sum of sin²(π lag / λ) over the visible. */
export const lagColor = (lag: number): Vec => seen((l) => Math.sin((Math.PI * lag) / l) ** 2);

let table: Float32Array | null = null;
/** `lagColor` from 0 to LAG_MAX, LAG_STEPS of them, four floats each: a strip for the shader. */
export function lagTable(): Float32Array {
  if (table) return table;
  table = new Float32Array(LAG_STEPS * 4);
  for (let i = 0; i < LAG_STEPS; i++) table.set([...lagColor((i / (LAG_STEPS - 1)) * LAG_MAX), 1], i * 4);
  return table;
}

/** 0 to 1 linear light as an sRGB value, 0 to 1. */
export const encode = (v: number): number => (v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);

/** How far the slower beam falls behind in a slice `thick` mm thick, nm, where the two indices differ by `split`. */
export const lag = (split: number, thick: number): number => split * thick * 1e6;

/**
 * The two vibrations a crystal allows in light coming straight down through
 * it: `split`, the difference of their refractive indices, and `slow`, the
 * direction of the slower one, radians. `n` are the crystal's three indices
 * and `axes` the directions they lie along (unit, at right angles; z is up).
 */
export function section(n: Vec, axes: readonly [Vec, Vec, Vec]): { split: number; slow: number } {
  // The impermeability, 1/n², cut by the plane of the slide.
  let [xx, xy, yy] = [0, 0, 0];
  axes.forEach((a, i) => { const b = 1 / n[i] ** 2; xx += b * a[0] * a[0]; xy += b * a[0] * a[1]; yy += b * a[1] * a[1]; });
  const mid = (xx + yy) / 2;
  const half = Math.hypot((xx - yy) / 2, xy);
  return { split: 1 / Math.sqrt(mid - half) - 1 / Math.sqrt(mid + half), slow: Math.atan2(2 * xy, xx - yy) / 2 + Math.PI / 2 };
}

/**
 * Light through one polarizer, the grain, and a second one crossed with the
 * first: linear sRGB. `turn` is the angle from the first polarizer to the
 * grain's slow direction, `slow` and `fast` what the mineral lets through of
 * each vibration, `color` is lagColor. Without a tint it is sin²(2 turn) × color.
 */
export function crossed(turn: number, color: Vec, slow: Vec, fast: Vec): Vec {
  const s = Math.sin(2 * turn) ** 2;
  return color.map((c, i) => s * ((Math.sqrt(slow[i]) - Math.sqrt(fast[i])) ** 2 / 4 + Math.sqrt(slow[i] * fast[i]) * c)) as unknown as Vec;
}
/** The same with the second polarizer out. */
export const single = (turn: number, slow: Vec, fast: Vec): Vec => slow.map((s, i) => s * Math.cos(turn) ** 2 + fast[i] * Math.sin(turn) ** 2) as unknown as Vec;

const NAMES = [[40, 'black'], [200, 'gray'], [320, 'white'], [430, 'yellow'], [490, 'orange'], [540, 'red'], [595, 'violet'], [690, 'blue'], [840, 'green'], [930, 'yellow'], [970, 'orange'], [1060, 'pink'], [1130, 'violet'], [1240, 'blue'], [1430, 'green'], [1480, 'yellow'], [1700, 'pink'], [1980, 'pale green'], [2350, 'pale pink']] as const;
/** The color's plain name, from the usual chart. */
export const colorName = (nm: number): string => NAMES.find(([to]) => nm < to)?.[1] ?? 'nearly white';
