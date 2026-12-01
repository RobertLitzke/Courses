// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';

export const COL = {
  ink: '#1f232b',
  soft: '#5d6270',
  paper: '#fbf8f1',
  grid: 'rgba(31, 35, 43, 0.13)',
  /** The night sky, wherever a figure shows it. */
  sky: '#151b2b',
  skyLine: '#3a4363',
  /** Sunlight and the lit side of anything. */
  sun: '#e8a93a',
  /** Shadow on the Moon or the ground. */
  shadow: '#2a2f3d',
  moon: '#b9b5ac',
  earth: '#3f7fb0',
  /** Stars and their trails. */
  star: '#f4ecd8',
  /** The camera's frame and what it records (Out of Auto's amber). */
  frame: '#f2a23a',
  /** Jupiter. */
  planet: '#c4783c',
  orbit: '#8a8fa8',
  /** What was measured or recorded. */
  seen: '#1f232b',
  /** What a model or rule predicts. */
  model: '#c75b6a',
  good: '#3f8f5a',
  bad: '#c0392b',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);

/** A number with thousands separated: 40,000. */
export const big = (n: number) => Math.round(n).toLocaleString('en-US');

/** A number to `d` significant figures, without a run of zeros after the point. */
export const sig = (n: number, d = 2) => Number(n.toPrecision(d)).toLocaleString('en-US', { maximumFractionDigits: 6 });

/** A guess before the controls; see didactics/figure guessFirst. */
export { guessFirst } from 'didactics/figure';
