// Lesson 15: the Browns' pass against the Giants' umbrella, 1950. The
// offense is the Browns' T with a split end and a flanker, the fullback
// staying in to block. The defense lines up in a six-man line with one
// linebacker and four backs. In the old way of playing it the ends rush;
// in Steve Owen's umbrella they drop to the flats at the snap, so the
// defense turns into four rushers, three underneath and four deep: the
// shape that Tom Landry's 4-3 lined up in from the start.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const QB: Key[] = [[0, -2.4, 0], [0, -7.6, 1.1], [0, -7.2, 1.5]];

export const umbrella: Play = {
  id: 'umbrella',
  title: 'A Browns pass against the six-man line, with the ends rushing and then dropping',
  era: 1950,
  duration: 2.6,
  toGain: 10,
  view: [-16, 16, -10, 18],
  variantLabel: 'The ends',
  players: [
    o('X', 'X', [[-12, -1, 0], [-12, 10.6, 1.4], [-11.2, 9.6, 1.8]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.4, 0.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.0, -2.6, 0.6]]),
    o('C', 'C', [[0, -1, 0], [0, -2.4, 0.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.0, -2.6, 0.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.4, 0.6]]),
    o('Y', 'Y', [[5.4, -1, 0], [4.6, 8.6, 1.3], [3.8, 7.8, 1.7]]),
    o('QB', 'QB', QB, 'none'),
    o('FB', 'FB', [[0, -5.2, 0], [-1.4, -5.0, 0.5], [-2.0, -4.8, 1.0]], 'block'),
    o('HB', 'HB', [[2.6, -5.2, 0], [7.0, -3.2, 0.6], [11.0, -0.4, 1.2], [12.6, 0.8, 1.7]]),
    o('FL', 'Z', [[12, -2, 0], [12.6, 18, 2.6]]),
    d('DL', 'E', [[-6.4, 1, 0], [-5.4, -3.2, 0.8], [-3.8, -4.4, 1.4]]),
    d('TL', 'T', [[-3.0, 1, 0], [-3.4, -1.0, 0.7]]),
    d('GL', 'G', [[-0.9, 1, 0], [-1.4, -1.0, 0.7]]),
    d('GR', 'G', [[0.9, 1, 0], [1.4, -1.0, 0.7]]),
    d('TR', 'T', [[3.0, 1, 0], [3.4, -1.0, 0.7]]),
    d('DR', 'E', [[7.0, 1, 0], [6.0, -3.2, 0.8], [4.0, -4.8, 1.4]], true),
    d('M', 'M', [[0, 4.5, 0], [0.4, 6.4, 0.8], [2.0, 7.2, 1.4]]),
    d('HL', 'H', [[-12, 7, 0], [-12.4, 9.0, 1.0], [-11.8, 10.4, 1.6]]),
    d('HR', 'H', [[12, 7, 0], [12.6, 11.0, 1.2], [13.0, 15.6, 2.4]]),
    d('SL', 'S', [[-4, 13, 0], [-4.6, 15.0, 1.2]]),
    d('SR', 'S', [[4, 13, 0], [5.6, 14.0, 1.2], [8.6, 15.4, 2.2]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.6, to: 'HB', air: 0.55 }],
  variants: [
    {
      id: 'rush',
      label: 'Rush',
      result: 'With both ends rushing, only the linebacker was left underneath, and he was in the middle with the tight end. The halfback caught the ball alone in the flat and turned up for eight yards before the halfback behind him came up.',
      players: { HB: { path: [[2.6, -5.2, 0], [7.0, -3.2, 0.6], [11.0, -0.4, 1.2], [12.6, 0.8, 1.7], [13.4, 5.8, 2.6]] } },
    },
    {
      id: 'drop',
      label: 'Drop',
      players: {
        DL: { path: [[-6.4, 1, 0], [-7.6, 3.4, 0.6], [-9.6, 6.4, 1.2], [-10.4, 7.2, 1.8]] },
        DR: { path: [[7.0, 1, 0], [8.4, 2.4, 0.5], [11.0, 2.4, 1.2], [12.2, 1.6, 1.8], [12.6, 1.2, 2.2]] },
        M: { path: [[0, 4.5, 0], [0.4, 6.4, 0.8], [3.2, 7.2, 1.5]] },
        HB: { path: [[2.6, -5.2, 0], [7.0, -3.2, 0.6], [11.0, -0.4, 1.2], [12.6, 0.8, 1.7]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }],
      result: 'At the snap both ends turned and ran to the flats, and the defense became four rushers, three underneath and four deep. The halfback in the flat had an end on him, the tight end had the linebacker, and the deep routes had the four backs. The quarterback threw the ball away.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'Six on the line, one linebacker and four backs deep: two halfbacks wide and two safeties. The fullback stays in to block; four receivers go out.' },
    { t: 0.8, label: 'Ends', text: 'Watch the two defensive ends, the right one ringed. They either rush the passer or turn and run back toward the sideline.' },
    { t: 1.5, label: 'Throw', text: 'The quarterback sets up seven yards deep and looks for whoever is open underneath.' },
  ],
  read: {
    t: 1.5,
    ask: 'You are the quarterback. Watch the ringed end, then pick a receiver.',
    options: ['The halfback in the flat', 'The tight end over the middle', 'Nobody: throw it away'],
    answer: { rush: 0, drop: 2 },
    why: {
      rush: ['Right: the end who would have covered the flat is rushing you, so the halfback is alone.', 'The linebacker is sitting right in front of him.', 'There is an open man; throwing it away wastes a down.'],
      drop: ['The ringed end ran straight to the flat; he is waiting for that throw.', 'The linebacker is on him, with a safety behind.', 'Right: three underneath and four deep leave nothing open on this pattern; live for the next down.'],
    },
  },
};
