// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in. Minerals are
// drawn in a typical colour (a drawing convention, never a rule for naming:
// lesson 4), and the bonds, atoms and test results have one colour each.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';

export const COL = {
  ink: '#26211d',
  soft: '#625a52',
  paper: '#fbf8f2',
  grid: 'rgba(38, 33, 29, 0.16)',
  /** The reader's own guess or choice, wherever it is shown. */
  you: '#d98a3c',
  good: '#3f8f5a',
  bad: '#b4372f',
  /** Bonds: strong ones dark, weak ones (where a crystal splits) orange. */
  strong: '#26211d',
  weak: '#e07a2f',
  /** Atoms. */
  carbon: '#3b3b3b',
  silicon: '#5b7fa8',
  oxygen: '#c0504a',
  metal: '#8a8f99',
  chromium: '#2e9a5e',
  /** Typical colours of minerals in drawings. */
  quartz: '#c9cdd0',
  feldspar: '#e3a58e',
  plagioclase: '#e6e2d6',
  mica: '#3a332c',
  hornblende: '#26342b',
  olivine: '#8a9a3a',
  garnet: '#8e2a2e',
  calcite: '#e9dcb8',
  /** Light: what goes in, and what comes back out of a stone. */
  light: '#e6b422',
  /** Heat and melt, in cooling figures. */
  hot: '#d9482b',
  cool: '#5b7fa8',
  /** Water, and the bubbles of gas in a magma. */
  water: '#3f7fb5',
  gas: '#9bb7c9',
  /** Ice, in the cobble figure. */
  ice: '#9fc6dd',
  /** Crystal faces in the grower: the cube faces and the octahedron (corner) faces. */
  cubeFace: '#3f6fa0',
  octaFace: '#b0528a',
  /** Rain and acid, in the gravestone figure. */
  acid: '#7a9a3a',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider and dial coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, dial, prose, tint } = courseKit(COL);
