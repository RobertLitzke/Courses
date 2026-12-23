// The look of Xs and Os: a grass field at the end of the day, seen from nearly overhead.
//
// 1. Dark ground (TURF, in models/playboard): every play. Light ground (PAPER): timelines, bars, the route tree.
// 2. The material is chalk on grass: a run ends in an arrow, a block in a T-bar. Players are thick discs with letters.
// 3. Every man's assignment is drawn before the snap: 1.9 wide, 2.8 for the ones that matter most, fading as the play runs.
// 4. Look down steeply. A low camera hides the shape of the play.
// 5. Blue offense, red defense, gold for whoever has the ball, a white ring on the man to watch.
// 6. Before a read is answered, every way the play can go is drawn alike: no path, width or color gives it away.
// 7. A marquee is one moment of one real game, slow enough to follow.
// 8. Avoid crowds, stadium scenery behind the players, and words over a path.

// The colours that always mean the same thing, in every figure and in the
// text ([[words|key]]), and the figure kit with them filled in. The board's
// own drawing (field, players, paths) takes these from here, so a colour
// means one thing across the course: offense, defense, the ball carrier,
// the reader's key, open space and a broken fit.

import { courseKit } from 'didactics/kit';

export * from 'didactics/figure';

export const COL = {
  ink: '#221b1a',
  soft: '#5f5452',
  steel: '#6f7d86',
  paper: '#fbf8f2',
  grid: 'rgba(34, 27, 26, 0.14)',
  /** The reader's own guess or choice, wherever it is shown. */
  you: '#7a5bb0',
  good: '#3f8f5a',
  bad: '#c0392b',
  /** The two sides of the ball. */
  offense: '#1f3f7a',
  defense: '#c43a2f',
  /** The ball and whoever carries it. */
  ball: '#e8b02a',
  /** The defender the reader reads (the key), or the conflict player. */
  key: '#2f8fa8',
  /** Open grass, and a busted fit or void. */
  space: '#f3e07a',
  bust: '#e8786e',
  /** The field. */
  turf: '#3f7d3c',
  turf2: '#46853f',
  chalk: '#ffffff',
  los: '#5aa0ff',
  first: '#ffe14a',
} as const;
export type ColorKey = keyof typeof COL;

/** The slider coloured by a palette key, prose with the palette filled in, and tint for a translucent fill (didactics/kit). */
export const { slider, prose, tint } = courseKit(COL);
