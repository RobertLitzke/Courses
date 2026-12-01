// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';
export * from './plot';

export const COL = {
  ink: '#1f2a28',
  soft: '#5b6762',
  paper: '#fbf8ef',
  grid: 'rgba(31, 42, 40, 0.14)',
  /** The sea and the tide lines. */
  sea: '#2f6f8f',
  water: '#3d7ea6',
  rock: '#9a917f',
  /** Ground that rose in an earthquake (as on Geology's map of 1964). */
  rose: '#3f8a5a',
  /** Ground that sank. */
  sank: '#b4553a',
  /** Living bands, top to bottom of a rocky shore. */
  lichen: '#2b2b2b',
  barnacle: '#cfc6ae',
  mussel: '#4a4f6a',
  rockweed: '#8a7a2e',
  kelp: '#5f7a2a',
  coralline: '#c27b8c',
  /** What died when it was lifted out of reach of the sea: bleached shells and crusts. */
  dead: '#f3efe4',
  /** Marsh plants on mud, and the mud itself. */
  marsh: '#7aa04a',
  mud: '#9a8566',
  /** Trees of the forest edge: spruce and cedar. */
  forest: '#2f5a3a',
  /** A model's line, wherever it runs beside real numbers. */
  model: '#5b4b8a',
  /** Real measurements: always dots, in ink. */
  data: '#1f2a28',
  heat: '#c4462f',
  good: '#3f8f5a',
  bad: '#c0392b',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);
