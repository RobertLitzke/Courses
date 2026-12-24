// The sky behind the black hole: the bright stars in their true places, laid
// out by the Milky Way (x toward its center, z toward its north pole), and
// sorted into cells on the faces of a cube, so that a shader finds the ones
// near any direction in a few looks.

import type { V3 } from './hole-view';

/** Name if the figure uses one; right ascension in hours and minutes, declination in degrees and minutes (J2000), magnitude, and color: -1 blue, 0 white, 1 orange. */
type Star = readonly [ra: string, dec: string, mag: number, tint: number];

/** Antares comes first: it is the star the reader steers. */
export const STARS: readonly Star[] = ([
  // Scorpius
  '16 29.4|-26 26|1.0|1', '17 33.6|-37 06|1.6|-1', '17 37.3|-43 00|1.9|.2', '16 00.3|-22 37|2.3|-1', '16 50.2|-34 18|2.3|.7', '17 42.5|-39 02|2.4|-1', '16 05.4|-19 48|2.6|-1', '17 30.8|-37 18|2.7|-1', '16 35.9|-28 13|2.8|-1', '16 21.2|-25 36|2.9|-1', '15 58.9|-26 07|2.9|-1', '17 47.6|-40 08|3.0|.2', '16 51.9|-38 03|3.0|-1', '17 12.2|-43 14|3.3|.2', '16 54.6|-42 22|3.6|.8', '15 56.9|-29 13|3.9|-1',
  // Sagittarius
  '18 24.2|-34 23|1.85|-.4', '18 55.3|-26 18|2.05|-1', '19 02.6|-29 53|2.6|0', '18 21.0|-29 50|2.7|.8', '18 28.0|-25 25|2.8|.6', '19 09.8|-21 01|2.9|.2', '18 05.8|-30 25|3.0|.6', '18 17.6|-36 46|3.1|1', '18 45.7|-26 59|3.2|-.6', '19 06.9|-27 40|3.3|.7',
  // Ophiuchus, Serpens, Libra
  '17 34.9|12 34|2.1|0', '17 10.4|-15 43|2.4|0', '16 37.2|-10 34|2.6|-1', '16 14.3|-03 42|2.7|1', '17 43.5|04 34|2.8|.7', '16 57.7|09 23|3.2|.7', '16 18.3|-04 42|3.2|.6', '17 22.0|-25 00|3.3|-1', '17 59.0|-09 46|3.3|.6', '15 44.3|06 26|2.65|.7', '14 50.9|-16 02|2.75|0', '15 17.0|-09 23|2.6|-.6', '15 04.1|-25 17|3.3|1',
  // Lupus, Ara, the Southern Triangle
  '14 41.9|-47 23|2.3|-1', '14 58.5|-43 08|2.7|-1', '15 35.1|-41 10|2.8|-1', '15 21.4|-40 39|3.2|-1', '15 22.7|-44 41|3.4|-1', '17 25.3|-55 32|2.8|.9', '17 31.8|-49 53|2.9|-1', '16 58.6|-55 59|3.1|.9', '16 48.7|-69 02|1.9|.9', '15 55.1|-63 26|2.85|.1', '15 18.9|-68 41|2.9|0',
  // Centaurus, the Southern Cross
  '14 39.6|-60 50|-0.3|.4', '14 03.8|-60 22|0.6|-1', '14 06.7|-36 22|2.06|.7', '12 41.5|-48 58|2.2|0', '13 39.9|-53 28|2.3|-1', '14 35.5|-42 09|2.3|-1', '13 55.5|-47 17|2.55|-1', '13 20.6|-36 43|2.75|0', '12 26.6|-63 06|0.8|-1', '12 47.7|-59 41|1.25|-1', '12 31.2|-57 07|1.6|1', '12 15.1|-58 45|2.8|-1',
  // Aquila, Lyra, Cygnus
  '19 50.8|08 52|0.77|0', '19 46.3|10 37|2.7|1', '19 05.4|13 52|3.0|0', '20 11.3|-00 49|3.2|-.4', '19 25.5|03 07|3.4|.1', '19 06.2|-04 53|3.4|-.5', '18 36.9|38 47|0.03|-.2', '20 41.4|45 17|1.25|0', '20 22.2|40 15|2.2|.3', '20 46.2|33 58|2.5|.7', '19 45.0|45 08|2.9|-.3', '19 30.7|27 58|3.1|.7',
  // The rest of the sky's brightest
  '13 25.2|-11 10|1.0|-1', '14 15.7|19 11|-0.05|.8', '22 08.2|-46 58|1.7|-.6', '22 42.7|-46 53|2.1|1', '22 57.6|-29 37|1.16|0', '20 25.6|-56 44|1.9|-1', '01 37.7|-57 14|0.46|-1', '21 47.0|-16 08|2.9|.1', '20 21.0|-14 47|3.1|.5', '06 24.0|-52 42|-0.7|.1', '06 45.1|-16 43|-1.46|-.2', '05 55.2|07 24|0.5|1', '05 14.5|-08 12|0.1|-.6', '05 25.1|06 21|1.6|-1', '05 40.8|-01 57|1.8|-1', '05 36.2|-01 12|1.7|-1', '05 32.0|-00 18|2.2|-1', '05 47.8|-09 40|2.1|-1', '07 39.3|05 14|0.4|.2', '04 35.9|16 31|0.85|1', '05 16.7|46 00|0.08|.5', '07 34.6|31 53|1.6|0', '07 45.3|28 02|1.1|.7', '10 08.4|11 58|1.4|-.6', '02 31.8|89 16|2.0|.3',
  '11 03.7|61 45|1.8|.7', '11 01.8|56 23|2.4|0', '11 53.8|53 42|2.4|0', '12 15.4|57 02|3.3|0', '12 54.0|55 58|1.8|0', '13 23.9|54 56|2.2|0', '13 47.5|49 19|1.9|-1', '00 40.5|56 32|2.2|.8', '00 09.2|59 09|2.3|.2', '00 56.7|60 43|2.4|-.8', '01 25.8|60 14|2.7|0', '01 54.4|63 40|3.4|-.8', '06 58.6|-28 58|1.5|-1', '07 08.4|-26 24|1.8|.4', '06 22.7|-17 57|2.0|-1', '07 24.1|-29 18|2.45|-.6',
] as const).map((s) => { const [ra, dec, mag, tint] = s.split('|'); return [ra, dec, Number(mag), Number(tint)] as const; });

/** From the sky's own north and equinox (J2000) to the Milky Way's (the matrix of the Hipparcos catalogue). */
const TO_GALAXY = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.44482963, 0.7469822445], [-0.867666149, -0.1980763734, 0.4559837762]] as const;

export function direction(ra: string, dec: string): V3 {
  const [h, m] = ra.split(' ').map(Number);
  const [d, min] = dec.replace('-', '').split(' ').map(Number);
  const [a, b] = [((h + m / 60) * Math.PI) / 12, ((dec.startsWith('-') ? -1 : 1) * (d + min / 60) * Math.PI) / 180];
  const v = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
  return TO_GALAXY.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as unknown as V3;
}

export const ANTARES = direction(STARS[0][0], STARS[0][1]);

/** Cells along the side of a cube's face. */
export const CELLS = 16;

/** The cube's face a direction falls on, and where on it, -1 to 1 by even angles. The shader's `onCube` is the same. */
export function cellOf([x, y, z]: V3): [face: number, u: number, v: number] {
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  const even = (p: number, q: number) => (Math.atan(p / q) * 4) / Math.PI;
  if (ax >= ay && ax >= az) return [x > 0 ? 0 : 1, even(y, ax), even(z, ax)];
  if (ay >= az) return [y > 0 ? 2 : 3, even(z, ay), even(x, ay)];
  return [z > 0 ? 4 : 5, even(x, az), even(y, az)];
}

/** The stars as a picture for the shader: a texel to a cell, with room for a second and third star further down: place on the face, strength, tint. */
export function starCells(): { w: number; h: number; data: Float32Array } {
  const [w, h] = [6 * CELLS, 3 * CELLS];
  const data = new Float32Array(w * h * 4);
  for (const [ra, dec, mag, tint] of STARS) {
    const [face, u, v] = cellOf(direction(ra, dec));
    const [i, j] = [u, v].map((q) => Math.min(CELLS - 1, Math.floor(((q + 1) / 2) * CELLS)));
    const at = (row: number) => ((j + row * CELLS) * w + face * CELLS + i) * 4;
    const spot = [0, 1, 2].map(at).find((k) => !data[k + 2]);
    if (spot !== undefined) data.set([u, v, 10 ** (-0.2 * (mag - 1)), tint], spot);
  }
  return { w, h, data };
}
