// Lesson 9: English cloth words on the map. The reader should be able to see
// that the words came from the lands and ports the cloth itself came through.
// Words named after a city sit at that city (dots); words borrowed from a
// language are on a label over the lands where it was spoken. A still:
// nothing here is a cause the reader can change.

import { LOOK } from './look';
import { COL } from './kit';
import { place, plate, worldMap, type LonLat, type PlaceOptions } from './world';

const W = 400;
const MAP = worldMap({ lon: [18, 126], lat: [-8, 57] }, W);

/** Words named after a city: the word, the city, where, and how to set the name. */
export const CITY_WORDS: readonly { word: string; city: string; at: LonLat; set?: PlaceOptions }[] = [
  { word: 'damask', city: 'Damascus', at: [36.3, 33.5], set: { dx: -32, dy: -31, anchor: 'middle', lead: true } },
  { word: 'muslin', city: 'Mosul', at: [43.1, 36.3], set: { dx: 0, dy: -46, anchor: 'middle', lead: true } },
  { word: 'baldachin', city: 'Baghdad', at: [44.4, 33.3], set: { dx: 7, dy: 17 } },
  { word: 'tabby', city: 'Baghdad', at: [44.4, 33.3] },
  { word: 'fustian', city: 'Fustat (Cairo)', at: [31.2, 30.0], set: { dx: -42, dy: 26 } },
  { word: 'calico', city: 'Calicut', at: [75.8, 11.3], set: { dx: -8, dy: 2, anchor: 'end' } },
  { word: 'cashmere', city: 'Kashmir', at: [74.8, 34.1], set: { dx: 8, dy: -2 } },
  { word: 'satin', city: 'Quanzhou', at: [118.6, 24.9], set: { dx: 14, dy: 19, anchor: 'end' } },
];

/** Words borrowed from a language: the top middle of its label, and what it lists. */
export const LANGUAGE_WORDS: readonly { language: string; at: LonLat; words: string[] }[] = [
  { language: 'Arabic', at: [50, 20], words: ['cotton', 'mohair'] },
  { language: 'Persian', at: [61, 55.5], words: ['taffeta', 'seersucker', 'shawl', 'pyjama'] },
  { language: 'Hindi, Urdu', at: [90, 29], words: ['chintz', 'khaki', 'bandanna', 'dungaree'] },
  { language: 'Malay', at: [109, 8], words: ['gingham'] },
];

export function wordsStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, MAP.h);
  s.append(MAP.base);
  for (const l of LANGUAGE_WORDS) {
    const [x, y] = MAP.xy(l.at);
    const wide = 82;
    s.append(plate(x - wide / 2, y, wide, 24 + l.words.length * 14),
      LOOK.soft(x, y + 16, l.language, { anchor: 'middle' }),
      ...l.words.map((word, i) => LOOK.ink(x, y + 31 + i * 14, word, { anchor: 'middle' })));
  }
  // Group the city words by city so Baghdad shows both.
  const byCity = new Map<string, (typeof CITY_WORDS)[number][]>();
  for (const w of CITY_WORDS) byCity.set(w.city, [...(byCity.get(w.city) ?? []), w]);
  for (const [city, ws] of byCity) s.append(place(MAP, ws[0].at, ws.map((x) => x.word).join(', '), { sub: city, color: COL.madder, r: 4.4, ...ws[0].set }));
  return { node };
}
