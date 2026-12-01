// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';
export * from './plot';

export const COL = {
  ink: '#2a2520',
  soft: '#6a6055',
  paper: '#fbf7ee',
  grid: 'rgba(42, 37, 32, 0.14)',
  /** Pale early wood, laid down in spring. */
  early: '#ecd9ad',
  /** Dense late wood, the dark edge of a ring. */
  late: '#9a6a3c',
  /** Wood in general, and a ring width bar. */
  wood: '#7a5a3a',
  bark: '#5a4636',
  /** The living cambium. */
  cambium: '#4f8a3c',
  /** Living trees, needles and forest. */
  leaf: '#4f8a3c',
  /** A dead tree, and the year it died. */
  dead: '#8a8580',
  /** An earthquake and the damage it does: always this red. */
  quake: '#c0392b',
  /** A dry year, and the drought it brings. */
  drought: '#d9952f',
  /** Glacier ice. */
  ice: '#7fb3d5',
  /** Water and the sea. */
  water: '#3d7ea6',
  /** Rock, till and moraine. */
  rock: '#8f8473',
  /** Map lichen. */
  lichen: '#b8c23a',
  /** A model's line, wherever it runs beside real numbers. */
  model: '#5b4b8a',
  /** The true date, wherever a figure knows it. */
  truth: '#2f6f9f',
  good: '#3f8f5a',
  bad: '#c0392b',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);
