// Lesson 20: Sid Gillman's Chargers attacking a lone free safety with two
// deep routes, drawn in general terms for the early 1960s. Max protection,
// a seven-step drop and three receivers deep: the flanker up the left
// sideline, the tight end up the seam on the left and Lance Alworth, the
// split end, on a post from the right. Man coverage underneath and one free safety, ringed,
// in the middle. Whichever deep route the safety helps on, the other is
// one on one with a defender trailing.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 3.6;
const SNAP = { t: 0, to: 'QB', air: 0.1 };

/** Two deep routes against one free safety. */
export const gillmanDeep: Play = {
  id: 'gillman-deep',
  title: 'Gillman\'s Chargers: two deep routes on one free safety',
  era: 1963,
  duration: D,
  toGain: 10,
  view: [-15, 15, -9, 28],
  variantLabel: 'The safety',
  players: [
    o('LE', 'FL', [[-13, -2, 0], [-13, 5.4, 0.9], [-12.6, 14, 1.8], [-12.2, 22, 2.8], [-12.0, 25, 3.2], [-11.8, 26.4, D]], 'arrow'),
    o('TE', 'TE', [[-5.4, -1, 0], [-5.2, 6, 0.9], [-4.6, 13, 1.7], [-4.2, 20, 2.5], [-4.0, 24, 3.0], [-4.0, 25.6, D]], 'arrow'),
    o('LT', 'T', [[-3.6, -1, 0], [-4.0, -2.0, 0.5], [-4.3, -2.7, 1.2], [-4.5, -3.1, 2.2], [-4.6, -3.4, D]], 'block'),
    o('LG', 'G', [[-1.8, -1, 0], [-1.9, -2.0, 0.5], [-1.9, -2.6, 1.2], [-2.0, -3.0, 2.2], [-2.0, -3.3, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [0, -1.9, 0.5], [0.1, -2.5, 1.2], [0.2, -2.9, 2.2], [0.2, -3.2, D]], 'block'),
    o('RG', 'G', [[1.8, -1, 0], [1.9, -2.0, 0.5], [2.0, -2.6, 1.2], [2.1, -3.0, 2.2], [2.2, -3.3, D]], 'block'),
    o('RT', 'T', [[3.6, -1, 0], [4.0, -2.0, 0.5], [4.3, -2.7, 1.2], [4.5, -3.1, 2.2], [4.6, -3.4, D]], 'block'),
    o('FL', 'E', [[13, -1, 0], [12.8, 5.4, 0.9], [12.4, 12.4, 1.7], [10.2, 16.6, 2.2], [6.8, 21.6, 2.8], [5.0, 24.2, 3.2], [4.2, 25.4, D]], 'arrow'),
    o('QB', 'QB', [[0, -2.4, 0], [0, -5.0, 0.6], [0, -7.6, 1.4], [0.2, -8.0, 2.0], [0.4, -7.6, 2.6], [0.5, -7.2, D]], 'none'),
    o('FB', 'FB', [[-1.6, -5, 0], [-2.8, -4.6, 0.5], [-3.4, -4.6, 1.0], [-3.6, -4.8, 2.0], [-3.8, -5.2, D]], 'block'),
    o('HB', 'HB', [[1.6, -5, 0], [2.8, -4.6, 0.5], [3.4, -4.6, 1.0], [3.6, -4.8, 2.0], [3.8, -5.2, D]], 'block'),
    d('DE1', 'E', [[-4.8, 1, 0], [-5.4, -1, 0.6], [-5.6, -2.4, 1.4], [-5.6, -3.0, 2.4], [-5.6, -3.4, D]]),
    d('DT1', 'T', [[-1.4, 1, 0], [-1.6, -0.6, 0.6], [-1.8, -1.4, 1.4], [-1.9, -1.9, 2.4], [-1.9, -2.2, D]]),
    d('DT2', 'T', [[1.4, 1, 0], [1.6, -0.6, 0.6], [1.8, -1.4, 1.4], [1.9, -1.9, 2.4], [2.0, -2.2, D]]),
    d('DE2', 'E', [[6.4, 1, 0], [6.6, -1, 0.6], [6.2, -2.4, 1.4], [5.8, -3.0, 2.4], [5.6, -3.4, D]]),
    d('LB1', 'L', [[-4, 4, 0], [-6.8, 6.6, 1.0], [-8.8, 8.4, 1.8], [-9.2, 9.0, 2.6], [-9.2, 9.4, D]]),
    d('M', 'M', [[0, 4.5, 0], [0, 7, 0.8], [0.2, 9.4, 1.6], [0.4, 10.4, 2.4], [0.4, 10.8, D]]),
    d('LB2', 'L', [[4.8, 4, 0], [5.6, 7, 1.0], [6.4, 9.2, 1.8], [6.6, 9.8, 2.6], [6.6, 10.0, D]]),
    d('CB1', 'C', [[-13, 7, 0], [-13.4, 9.4, 0.9], [-13, 15, 1.8], [-12.6, 21, 2.8], [-12.4, 24, 3.2], [-12.3, 25.2, D]]),
    d('SS', 'S', [[-5, 10, 0], [-5.4, 10.6, 0.6], [-5.6, 13.4, 1.5], [-5.2, 18.4, 2.3], [-5.0, 22.4, 3.0], [-5.0, 24, D]]),
    d('CB2', 'C', [[13, 7, 0], [13.2, 9.4, 0.9], [12.8, 14, 1.7], [10.8, 17.4, 2.3], [7.6, 21.4, 2.9], [6.2, 23.2, 3.3], [5.6, 24, D]]),
    d('FS', 'F', [[0, 13, 0], [0.4, 13.6, 0.9], [1.4, 15.6, 1.7], [3.0, 19.0, 2.4], [4.2, 21.6, 2.9], [4.8, 23, D]], true),
  ],
  ball: [SNAP, { t: 2.3, to: 'TE', air: 0.9 }],
  variants: [
    {
      id: 'post',
      label: 'Helps on the post',
      result: 'The free safety drifted toward Alworth\'s post, so the quarterback threw the seam. The tight end caught it twenty-five yards downfield a step ahead of the strong safety, who had been running with him from the start and could not turn and catch up.',
    },
    {
      id: 'seam',
      label: 'Helps on the seam',
      players: {
        FS: { path: [[0, 13, 0], [-0.6, 13.6, 0.9], [-2.0, 15.6, 1.7], [-3.0, 19.0, 2.4], [-3.4, 21.6, 2.9], [-3.4, 23, D]] },
      },
      ball: [SNAP, { t: 2.2, to: 'FL', air: 1.0 }],
      result: 'The free safety drifted toward the tight end, so the quarterback threw the post. Alworth caught it in the middle of the field twenty-five yards downfield with the cornerback two steps behind him and nobody left in front.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'Both backs stay in to block, and three receivers go deep: the flanker up the left sideline, the tight end up the seam and Alworth, the split end on the right, on a post. Each has a man defender on him, and one free safety, ringed, is in the middle.' },
    { t: 1.4, label: 'Drop', text: 'The quarterback takes a seven-step drop, a long one that the extra blockers buy him time for.' },
    { t: 2.0, label: 'Read', text: 'The safety cannot help on both deep routes in the middle of the field. Watch which way he drifts.' },
  ],
  read: {
    t: 2.0,
    ask: 'You are the quarterback. Watch the ringed free safety. Throw the seam or the post?',
    options: ['The seam', 'The post'],
    answer: { post: 0, seam: 1 },
    why: {
      post: ['Right: he is drifting toward Alworth, so the tight end on the seam is one on one.', 'The safety is heading toward the post; throwing it puts two defenders on the ball.'],
      seam: ['He has drifted toward the tight end; the seam now has two defenders on it.', 'Right: he went toward the seam, so Alworth on the post has only the trailing cornerback.'],
    },
  },
};
