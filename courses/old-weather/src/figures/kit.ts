// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';
export * from './plot';

export const COL = {
  ink: '#2a2520',
  soft: '#6b6156',
  paper: '#fbf6ec',
  grid: 'rgba(42, 37, 32, 0.14)',
  /** Wind: arrows, the wind's heading, a rose diagram's petals. */
  wind: '#c7782f',
  /** Dune sand and sandstone. */
  sand: '#d4a54a',
  /** Silt and loess: wind-blown dust. */
  dust: '#b89b72',
  /** Clay and lake mud: the dark winter layer of a varve. */
  mud: '#6f5f4e',
  /** Rain and lake water. */
  water: '#3d7ea6',
  /** Water vapour in the air. */
  vapour: '#7fb0cf',
  /** Heavy water (oxygen-18 or deuterium): the same colour wherever it is counted. */
  heavy: '#7a4fb8',
  /** Soil carbonate (caliche) and the light summer layer of a varve. */
  lime: '#e9e2cf',
  /** A buried soil (paleosol). */
  soil: '#8a4a2b',
  /** Plants and the warm, wet times they mark. */
  plant: '#4f8a3c',
  /** Cold: ice sheets, glacial times. */
  cold: '#4a88b8',
  /** Warm: interglacial times, the tropics. */
  warm: '#c4462f',
  /** Rock: mountains, basalt. */
  rock: '#8f8577',
  /** A model's line, beside real numbers. */
  model: '#5b4b8a',
  /** Real measurements: always dots, in ink. */
  data: '#2a2520',
  good: '#3f8f5a',
  bad: '#c0392b',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, dial, prose, tint } = courseKit(COL);

/** A number with thousands separated: 40,000. */
export const big = (n: number) => Math.round(n).toLocaleString('en-US');

/** A number to `d` significant figures, without a run of zeros after the point. */
export const sig = (n: number, d = 2) => Number(n.toPrecision(d)).toLocaleString('en-US', { maximumFractionDigits: 6 });

/** A count in words a reader takes in at a glance: 2,400, 1.3 million, 19 million. */
export function count(n: number): string {
  if (n >= 1e9) return `${sig(n / 1e9, 2)} billion`;
  if (n >= 1e6) return `${sig(n / 1e6, 2)} million`;
  return big(n);
}

/** Put a short name in front of a row of chips ("Rule:"), so it does not pass for a row of guesses. Returns the row. */
export function named<T extends { node: HTMLElement }>(row: T, name: string): T {
  const tag = document.createElement('span');
  tag.className = 'chip-label';
  tag.textContent = name;
  row.node.prepend(tag);
  return row;
}
