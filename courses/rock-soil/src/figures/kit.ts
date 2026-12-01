// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in. Sand, silt,
// clay, water, air and organic matter are Dirt's own colours, so a grain
// size looks the same in both courses.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';
export * from './plot';

export const COL = {
  ink: '#26221f',
  soft: '#645c55',
  paper: '#fbf8f1',
  grid: 'rgba(38, 34, 31, 0.14)',
  /** Grain sizes, as in Dirt. */
  sand: '#c08a28',
  silt: '#7c8a5c',
  clay: '#b0502c',
  sandPale: '#f1dfb0',
  siltPale: '#dfe3cc',
  clayPale: '#f0cdb8',
  /** Water and air in the pores, as in Dirt. */
  water: '#3a7fb4',
  waterPale: '#cfe2f0',
  air: '#6aa9c0',
  organic: '#3b2a1a',
  /** The minerals of granite. */
  quartz: '#8e8a82',
  feldspar: '#d99a8e',
  mica: '#2f2b28',
  /** Iron oxidised to rust, in weathered rock and red soils. */
  iron: '#b5562a',
  /** Fresh, unweathered rock. */
  rock: '#7d7f86',
  /** Ions dissolved and carried away in water. */
  ion: '#6a4fa0',
  /** Glacier ice. */
  ice: '#9cc7dd',
  /** Gravel and stones bigger than sand. */
  gravel: '#6f665c',
  /** Dense, compacted till (hardpan). */
  till: '#6d6a5e',
  good: '#4f8f3a',
  bad: '#b8432f',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);
