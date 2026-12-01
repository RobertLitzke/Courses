// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';

export const COL = {
  ink: '#23212b',
  soft: '#5f5d6b',
  paper: '#fbf8f1',
  grid: 'rgba(35, 33, 43, 0.13)',
  /** The night sky, wherever a figure shows it. */
  sky: '#141a2e',
  skyLine: '#3a4363',
  sun: '#e8a93a',
  earth: '#3f7fb0',
  moon: '#8d8a84',
  light: '#d9a521',
  planet: '#c4583c',
  orbit: '#8a8fa8',
  /** What was measured. */
  seen: '#23212b',
  /** Newton's law, and what it predicts. */
  newton: '#3f72c4',
  /** Einstein's law, and what it predicts. */
  einstein: '#d9733a',
  /** An unseen mass added to save a law: Neptune, Vulcan, dark matter. */
  unseen: '#8a5fc0',
  /** A changed law: Hall's exponent, MOND. */
  law: '#2f9a8a',
  /** Light not bent at all. */
  zero: '#8d8a84',
  good: '#3f8f5a',
  bad: '#c0392b',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);

/** A number to `d` significant figures, without a run of zeros after the point. */
export const sig = (n: number, d = 2) => Number(n.toPrecision(d)).toLocaleString('en-US', { maximumFractionDigits: 6 });

/** A guess before the controls; see didactics/figure guessFirst. */
export { guessFirst } from 'didactics/figure';
