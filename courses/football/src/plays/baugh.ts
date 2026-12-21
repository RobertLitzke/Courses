// Lesson 8: Sammy Baugh against man and zone, drawn in general terms for
// Washington's single wing of the late 1930s against a 6-2 with three deep.
// On the strong side the end (Wayne Millner's position) runs a deep in-cut
// and the wingback a corner route behind him; the far end runs deep to hold
// the far halfback. The ringed halfback over the end tells the passer which
// coverage it is: in man he follows the end inside, and the linebacker left
// on the wingback cannot run with him; in zone he sinks to guard the deep
// outside, the linebacker drops short, and the in-cut opens between them.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 4.2;

/** Man coverage: the halfback follows the end, the linebacker takes the wingback, the safety helps in the middle. */
const MAN: Record<string, { path: Key[] }> = {
  HR: { path: [[9.5, 8, 0], [9.0, 10.4, 0.8], [8.6, 15.0, 1.7], [7.6, 17.4, 2.0], [5.0, 18.0, 2.4], [4.0, 18.6, 2.7], [6.4, 19.6, 3.4], [9.6, 22.4, D]] },
  LB2: { path: [[5.6, 4.2, 0], [6.0, 5.4, 0.6], [5.8, 8.2, 1.4], [7.6, 10.0, 1.8], [10.6, 14.4, 2.4], [13.0, 17.6, 2.9], [14.6, 22, 3.5], [15.2, 24.6, D]] },
  S: { path: [[1, 15, 0], [3, 17.6, 1.2], [5, 19.8, 1.9], [9, 21.4, 2.7], [13, 25, 3.5], [15.2, 26.8, D]] },
};

/** Baugh's throw against man and against zone. */
export const baughRead: Play = {
  id: 'man-zone',
  title: 'Washington\'s single wing against man and zone, late 1930s',
  era: 1937,
  duration: D,
  toGain: 10,
  view: [-14, 20, -9, 30],
  variantLabel: 'Coverage',
  players: [
    o('LE', 'E', [[-7.5, -1, 0], [-7.8, 7, 1.0], [-7.6, 15.5, 2.0], [-7.4, 22, 2.8], [-7.2, 27, D]], 'arrow'),
    o('LG', 'G', [[-1.8, -1, 0], [-1.9, -1.8, 0.6], [-1.9, -2.3, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [0, -1.9, 0.6], [0, -2.3, D]], 'block'),
    o('RG', 'G', [[1.8, -1, 0], [1.9, -1.8, 0.6], [1.9, -2.3, D]], 'block'),
    o('LT', 'T', [[3.6, -1, 0], [3.7, -1.8, 0.6], [3.7, -2.3, D]], 'block'),
    o('RT', 'T', [[5.4, -1, 0], [5.6, -1.8, 0.6], [5.7, -2.4, D]], 'block'),
    o('RE', 'E', [[9.0, -1, 0], [9.2, 5.5, 0.8], [9.2, 13.6, 1.7], [8.2, 15.6, 2.0], [5.0, 16.2, 2.4], [2.0, 16.6, 2.8], [0.4, 19.0, 3.1], [-1.0, 22.4, 3.6], [-2.0, 25.4, D]], 'arrow'),
    o('WB', 'WB', [[7.4, -2.4, 0], [6.6, 2, 0.6], [6.6, 8.6, 1.4], [8.4, 11.2, 1.8], [11.6, 15.6, 2.4], [14.0, 19, 2.9], [15.6, 23, 3.5], [16.6, 26, D]], 'arrow'),
    o('BB', 'BB', [[2.7, -2.2, 0], [5.6, -3.4, 0.8], [6.3, -4.3, D]], 'block'),
    o('FB', 'FB', [[1.2, -4.6, 0], [-1.0, -4.6, 0.6], [-2.6, -4.6, 1.4], [-2.4, -5.0, D]], 'block'),
    o('TB', 'TB', [[-0.4, -5.4, 0], [-0.8, -6.6, 0.8], [-1.0, -7.1, 1.6], [-1.0, -7.2, 2.0], [-0.8, -6.6, 3.0], [-0.5, -6.0, D]], 'none'),
    d('DE1', 'E', [[-5.2, 1, 0], [-4.6, -1.6, 0.8], [-3.9, -3.4, 1.6], [-3.7, -3.8, D]]),
    d('T1', 'T', [[-2.4, 1, 0], [-2.2, -0.4, 0.6], [-2.0, -0.7, D]]),
    d('G1', 'G', [[0.9, 1, 0], [0.6, -0.4, 0.6], [0.5, -0.6, D]]),
    d('G2', 'G', [[3.6, 1, 0], [3.2, -0.4, 0.6], [3.1, -0.6, D]]),
    d('T2', 'T', [[6.3, 1, 0], [6.0, -0.6, 0.6], [5.9, -0.9, D]]),
    d('E2', 'E', [[9.2, 1, 0], [8.6, -1.5, 0.8], [7.8, -2.6, 1.4], [7.6, -2.9, D]]),
    d('LB1', 'L', [[0.6, 4.2, 0], [0.2, 7, 1.0], [0.0, 8, 2.0], [-0.4, 12, 3.0], [-1.0, 17, D]]),
    d('LB2', 'L', [[5.6, 4.2, 0], [7.2, 6.2, 0.8], [8.4, 7.6, 1.6], [6.6, 9.4, 2.4], [3.6, 13, 3.0], [1.6, 17, 3.6], [0.6, 21.0, D]]),
    d('HL', 'H', [[-8, 9, 0], [-7.6, 12, 0.8], [-7.2, 17.5, 1.6], [-7.0, 22, 2.4], [-6.8, 26, 3.2], [-6.6, 29.4, D]]),
    d('HR', 'H', [[9.5, 8, 0], [10.0, 10, 0.8], [11.2, 14, 1.6], [12.6, 18.0, 2.2], [13.6, 21.4, 2.8], [10.6, 22.2, 3.5], [5.0, 23.4, D]], true),
    d('S', 'S', [[1, 15, 0], [1.2, 18, 1.2], [1.6, 20, 2.0], [1.4, 20.4, 2.6], [0.4, 21.6, 3.0], [-0.4, 23.4, 3.6], [-0.6, 24.2, D]]),
  ],
  ball: [{ t: 0, to: 'TB', air: 0.35 }, { t: 2.0, to: 'RE', air: 0.6 }],
  variants: [
    {
      id: 'zone',
      label: 'Zone',
      result: 'The halfback sank to guard the deep outside and the linebacker dropped only a few yards, so the end crossed the field between them. He caught it near the middle about sixteen yards downfield, and the safety brought him down after a gain of about twenty-five.',
    },
    {
      id: 'man',
      label: 'Man',
      players: MAN,
      ball: [{ t: 0, to: 'TB', air: 0.35 }, { t: 2.0, to: 'WB', air: 0.9 }],
      result: 'The halfback followed the end across the field and the safety came over to help, so the in-cut was covered twice. The linebacker assigned to the wingback could not keep up deep, and the wingback caught the ball near the sideline more than twenty yards downfield.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The ball goes back to the tailback. On the right, the end runs up the field and the wingback releases inside him. The far end runs deep to keep the other halfback away.' },
    { t: 1.0, label: 'Stems', text: 'Both receivers drive straight upfield. Watch the ringed halfback over the end.' },
    { t: 1.9, label: 'Breaks', text: 'The end cuts across the middle at about sixteen yards, and the wingback breaks for the corner underneath him.' },
  ],
  read: {
    t: 1.9,
    ask: 'You are the tailback. Watch the ringed halfback. Throw to the end crossing the middle, or to the wingback breaking for the corner?',
    options: ['The end, across the middle', 'The wingback, to the corner'],
    answer: { zone: 0, man: 1 },
    why: {
      zone: ['Right: the halfback sank to guard the deep outside and nobody is in the middle at that depth.', 'The halfback has sunk to guard exactly that corner of the field.'],
      man: ['The halfback has followed the end inside, and the safety is coming to help.', 'Right: the halfback went with the end, and the linebacker on the wingback cannot keep up deep.'],
    },
  },
};
