// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in. Where Botany
// or Fabric & Form already gave a thing a colour (water, sugar, wood, madder,
// indigo), the bridge keeps it.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';

export const COL = {
  ink: '#26211d',
  soft: '#625a52',
  paper: '#fbf8f2',
  grid: 'rgba(38, 33, 29, 0.14)',
  /** The reader's own guess or choice, wherever it is shown. */
  you: '#d98a3c',
  good: '#3f8f5a',
  bad: '#b4372f',
  /** Green, living tissue: the outer skin and cortex of a stem, a leaf. */
  leaf: '#4f8a3c',
  /** Water, wherever it moves (Botany's colour). */
  water: '#3d7ea6',
  /** Sugar, and the phloem that carries it (Botany's colour). */
  sugar: '#c98a2e',
  /** Wood: xylem, the woody core of a flax stem, lignin. */
  wood: '#7a5a3a',
  /** Fibre cells and their walls: bast fibre, a cotton hair. */
  fibre: '#c9a24a',
  /** Cellulose: chains, microfibrils, the strands wound in a wall. */
  cellulose: '#2f7f8a',
  /** Pectin, the glue between cells that retting rots. */
  pectin: '#a86b9c',
  /** Bacteria and fungi, and the enzymes they make. */
  microbe: '#6b6f78',
  /** Dyes: madder red, indigo blue, and the colourless or yellow stages before. */
  madder: '#b8342e',
  indigo: '#2b4a8a',
  indoxyl: '#c9b84a',
  /** The enzyme that cuts a sugar off a stored dye molecule. */
  enzyme: '#5b4b8a',
  /** Rayon and other regenerated cellulose (Fabric & Form's colour). */
  rayon: '#8a6d4f',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);
