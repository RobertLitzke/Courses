// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in. Temperature
// has its own ramp (cold to hot) and no taste borrows its reds and oranges.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';

export const COL = {
  ink: '#26211d',
  soft: '#625a52',
  /** With ink and soft, the neutral group colours: a sort whose groups are not ingredients, tastes or temperatures. */
  steel: '#6f7d86',
  paper: '#fbf8f2',
  grid: 'rgba(38, 33, 29, 0.14)',
  /** The reader's own guess or choice, wherever it is shown. */
  you: '#7a5bb0',
  good: '#3f8f5a',
  bad: '#b4372f',
  /** The tastes and the other parts of a dish's balance. */
  salt: '#5b7fa8',
  sour: '#8f9420',
  sweet: '#d07aa0',
  bitter: '#5a6b3a',
  umami: '#8a5a3c',
  rich: '#e0aa3e',
  chilli: '#a8326e',
  aroma: '#3f9a8a',
  crunch: '#9a7b52',
  /** Part III's ingredients of structure: water, oil, protein, starch and pectin. */
  water: '#3f7fb5',
  oil: '#d9b13a',
  protein: '#b0603a',
  starch: '#d8ccb0',
  pectin: '#6aa05a',
  /** Temperature, cold to hot, used for nothing else. */
  cold: '#3b6fb6',
  warm: '#e8a33a',
  hot: '#c8401f',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);
