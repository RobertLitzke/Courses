// Lesson 7: Don Hutson's first NFL catch, September 22, 1935, drawn in
// general terms from the accounts: on the first play from scrimmage Arnie
// Herber, the Packers' tailback, threw deep to Hutson at left end, and the
// Bears' halfback Beattie Feathers, who thought the ball was out of reach,
// was beaten for an 83-yard touchdown. The Packers' single-wing look and the
// Bears' 6-2 are generic for 1935.
//
// Two versions of the same snap: Hutson sprinting from the start, which a
// halfback can match by turning and running at once, and Hutson's change of
// pace, which lets the halfback settle before Hutson accelerates past him.
// In the first, Herber throws short to the other end instead.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 5.4;

/** Hutson's change of pace: three-quarter speed until the halfback settles, then a burst. */
const CHANGE: Record<string, { path: Key[] }> = {
  LE: { path: [[-7.5, -1, 0], [-8.0, 4, 0.75], [-8.4, 11, 1.75], [-8.2, 20, 2.65], [-7.4, 30, 3.65], [-6.6, 38.5, 4.5], [-6.0, 46, D]] },
  HL: { path: [[-8, 9, 0], [-7.6, 11.0, 0.8], [-7.0, 12.6, 1.75], [-6.6, 15.0, 2.2], [-6.4, 19.5, 2.8], [-6.4, 26.5, 3.65], [-6.2, 32, 4.3], [-5.8, 38, 5.0], [-5.6, 40, D]] },
  S: { path: [[1, 15, 0], [0.4, 17, 1.6], [-1.4, 21, 2.8], [-3.2, 28, 3.8], [-4.2, 34, 4.6], [-4.4, 38, D]] },
  LB1: { path: [[0.6, 4.2, 0], [-1.5, 8, 1.4], [-2.5, 10, 2.6], [-3.4, 14, 3.8], [-4.0, 17, D]] },
  LB2: { path: [[5.6, 4.2, 0], [6.0, 6.4, 1.0], [6.2, 8.4, 2.6], [4.0, 14, 4.0], [2.4, 19, D]] },
  HR: { path: [[11, 8, 0], [10.4, 9.6, 1.4], [9.8, 10.6, 2.6], [7.0, 18, 4.2], [4.6, 23, D]] },
  RE: { path: [[7.2, -1, 0], [7.6, 3, 0.6], [7.6, 6.6, 1.3], [7.2, 6.2, 1.8], [7.0, 5.8, 2.6], [7.4, 7.0, 3.6], [7.6, 7.6, D]] },
};

/** Hutson's first NFL catch, against the Bears in 1935. */
export const hutson: Play = {
  id: 'hutson',
  title: 'Herber to Hutson, Green Bay against the Bears, 1935',
  era: 1935,
  duration: D,
  toGain: 10,
  view: [-20, 14, -9, 48],
  variantLabel: 'Hutson runs',
  players: [
    o('LE', 'E', [[-7.5, -1, 0], [-7.8, 4, 0.6], [-8.2, 13, 1.55], [-8.0, 22, 2.5], [-7.6, 30, 3.4], [-7.4, 35, 4.2], [-7.2, 37, D]], 'arrow'),
    o('LG', 'G', [[-1.8, -1, 0], [-1.9, -1.8, 0.6], [-1.9, -2.3, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [0, -1.9, 0.6], [0, -2.3, D]], 'block'),
    o('RG', 'G', [[1.8, -1, 0], [1.9, -1.8, 0.6], [1.9, -2.3, D]], 'block'),
    o('LT', 'T', [[3.6, -1, 0], [3.7, -1.8, 0.6], [3.7, -2.3, D]], 'block'),
    o('RT', 'T', [[5.4, -1, 0], [5.6, -1.8, 0.6], [5.7, -2.4, D]], 'block'),
    o('RE', 'E', [[7.2, -1, 0], [7.6, 3, 0.6], [7.6, 6.6, 1.3], [7.2, 6.2, 1.8], [7.0, 5.8, 2.6], [7.8, 7.0, 3.6], [8.4, 7.6, 4.0], [8.6, 7.8, D]], 'arrow'),
    o('BB', 'BB', [[2.7, -2.2, 0], [1.4, -3.4, 0.8], [1.2, -3.9, D]], 'block'),
    o('WB', 'WB', [[8.6, -2.0, 0], [8.2, -3.6, 0.6], [7.8, -5.0, 1.4], [7.5, -5.5, D]], 'block'),
    o('FB', 'FB', [[1.2, -4.6, 0], [-1.0, -4.6, 0.6], [-2.6, -4.6, 1.4], [-2.4, -5.0, D]], 'block'),
    o('TB', 'TB', [[-0.4, -5.4, 0], [-0.8, -6.6, 0.8], [-1.0, -7.1, 1.6], [-1.0, -7.2, 2.6], [-0.8, -6.6, 3.6], [-0.5, -6.0, D]], 'none'),
    d('DE1', 'E', [[-5.2, 1, 0], [-4.6, -1.6, 0.8], [-3.9, -3.4, 1.6], [-3.7, -3.8, D]]),
    d('T1', 'T', [[-2.4, 1, 0], [-2.2, -0.4, 0.6], [-2.0, -0.7, D]]),
    d('G1', 'G', [[0.9, 1, 0], [0.6, -0.4, 0.6], [0.5, -0.6, D]]),
    d('G2', 'G', [[3.6, 1, 0], [3.2, -0.4, 0.6], [3.1, -0.6, D]]),
    d('T2', 'T', [[6.3, 1, 0], [6.0, -0.6, 0.6], [5.9, -0.9, D]]),
    d('E2', 'E', [[9.2, 1, 0], [8.4, -1.5, 0.8], [7.6, -3.4, 1.6], [7.2, -3.9, D]]),
    d('LB1', 'L', [[0.6, 4.2, 0], [-1.5, 8, 1.4], [-2.5, 10, 2.6], [-1.0, 10, 3.2], [3.0, 9.4, 4.0], [5.8, 9.0, D]]),
    d('LB2', 'L', [[5.6, 4.2, 0], [6.0, 6.4, 1.0], [6.2, 8.4, 2.6], [7.4, 8.6, 3.6], [8.2, 8.8, 4.0], [8.4, 8.8, D]]),
    d('HL', 'H', [[-8, 9, 0], [-7.0, 10.6, 0.4], [-6.4, 15, 1.0], [-6.2, 21, 1.75], [-6.2, 27, 2.5], [-6.4, 32.5, 3.4], [-6.6, 36.5, 4.2], [-6.6, 38.5, D]], true),
    d('HR', 'H', [[11, 8, 0], [10.4, 9.6, 1.4], [9.8, 10.6, 2.6], [9.6, 10.4, 3.6], [9.4, 9.8, D]]),
    d('S', 'S', [[1, 15, 0], [-1.5, 19, 1.6], [-3.4, 24, 2.8], [-3.8, 27, 3.6], [-3.6, 28, D]]),
  ],
  ball: [{ t: 0, to: 'TB', air: 0.35 }, { t: 2.6, to: 'RE', air: 0.6 }],
  variants: [
    {
      id: 'full',
      label: 'Full speed',
      beats: [
        { t: 0, label: 'Snap', text: 'The ball goes back to the tailback, Arnie Herber. Hutson, the left end, sets off straight up the field at full speed.' },
        { t: 0.6, label: 'Turn', text: 'The ringed halfback sees a sprinter coming and turns to run with him at once, keeping a step or two deeper than Hutson the whole way.' },
        { t: 2.6, label: 'Throw', text: 'Hutson is covered with the halfback on top of him, so Herber throws short to the other end on a hook.' },
      ],
      result: 'A halfback who turned and ran from the snap could stay between Hutson and the ball. The short pass gained about eight yards before the linebacker brought the end down.',
    },
    {
      id: 'change',
      label: 'Change of pace',
      players: CHANGE,
      ball: [{ t: 0, to: 'TB', air: 0.35 }, { t: 2.6, to: 'LE', air: 1.5 }],
      beats: [
        { t: 0, label: 'Snap', text: 'The ball goes back to Herber. Hutson sets off up the field at about three-quarter speed.' },
        { t: 0.8, label: 'Settle', text: 'The ringed halfback, seeing no great hurry, backpedals slowly and then stops to watch the play, about two yards deeper than Hutson.' },
        { t: 1.9, label: 'Burst', text: 'Hutson accelerates. By the time the halfback turns to run, Hutson is level with him and pulling away.' },
        { t: 2.6, label: 'Throw', text: 'Herber throws long, to where Hutson will be rather than where he is.' },
      ],
      result: 'The halfback, the Bears\' Beattie Feathers, thought the ball was out of his reach until Hutson ran under it without breaking stride. On the real play he ran on for an 83-yard touchdown, the only score in a 7 to 0 win.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The ball goes back to the tailback, Arnie Herber. Hutson is the left end.' },
  ],
};
