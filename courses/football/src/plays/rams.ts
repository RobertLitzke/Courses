// Lesson 15: the 1951 Rams stretching one defender with two receivers,
// drawn in general terms. Three ends: Tom Fears split left, a tight end on
// the right and Elroy Hirsch out wide on the right as the flanker. Hirsch
// runs deep up the sideline and the tight end runs a square-out at twelve
// yards underneath him. The halfback over Hirsch, ringed, cannot cover
// both: if he sinks with Hirsch, the out is open; if he jumps the out,
// Hirsch is gone deep.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 3.6;
const SNAP = { t: 0, to: 'QB', air: 0.1 };
const HIRSCH: Key[] = [[12, -2, 0], [12.2, 5.4, 0.9], [12.0, 13, 1.8], [11.4, 21, 2.8], [11.0, 25, 3.3], [10.8, 26.4, D]];

/** High and low on one halfback: Hirsch deep, the tight end on a square-out. */
export const ramsStretch: Play = {
  id: 'rams-stretch',
  title: 'The Rams\' three ends: Hirsch deep and an out underneath, 1951',
  era: 1951,
  duration: D,
  toGain: 10,
  view: [-14, 16, -8, 29],
  variantLabel: 'The halfback',
  players: [
    o('LE', 'E', [[-10, -1, 0], [-10, 5.4, 0.8], [-9.6, 11.4, 1.5], [-6, 15, 2.3], [-2.4, 16.4, 3.0], [-1.2, 16.8, D]], 'arrow'),
    o('LT', 'T', [[-3.6, -1, 0], [-4.2, -2.0, 0.5], [-4.6, -2.8, 1.2], [-4.8, -3.3, 2.2], [-5.1, -4.0, D]], 'block'),
    o('LG', 'G', [[-1.8, -1, 0], [-1.9, -2.0, 0.5], [-1.9, -2.6, 1.2], [-2.0, -3.0, 2.2], [-2.0, -3.3, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [0, -1.9, 0.5], [0.1, -2.5, 1.2], [0.2, -2.9, 2.2], [0.2, -3.2, D]], 'block'),
    o('RG', 'G', [[1.8, -1, 0], [1.9, -2.0, 0.5], [2.0, -2.6, 1.2], [2.1, -3.0, 2.2], [2.2, -3.3, D]], 'block'),
    o('RT', 'T', [[3.6, -1, 0], [4.2, -2.0, 0.5], [4.6, -2.8, 1.2], [4.8, -3.3, 2.2], [5.1, -4.0, D]], 'block'),
    o('RE', 'E', [[5.4, -1, 0], [5.8, 5, 0.8], [6.2, 11, 1.5], [7.0, 12, 1.75], [10.4, 12.2, 2.3], [12.6, 12.0, 2.8], [13.6, 11.6, D]], 'arrow'),
    o('FL', 'FL', HIRSCH, 'arrow'),
    o('QB', 'QB', [[0, -2.4, 0], [0, -5.0, 0.6], [0, -7.0, 1.3], [0.2, -7.4, 1.9], [0.4, -7.0, 2.6], [0.5, -6.6, D]], 'none'),
    o('FB', 'FB', [[0, -5.2, 0], [1.6, -4.6, 0.5], [2.2, -4.4, 1.0], [2.5, -4.4, 2.0], [2.8, -4.7, D]], 'block'),
    o('HB', 'HB', [[-2, -5.2, 0], [-4.6, -5.0, 0.6], [-7.4, -3.2, 1.4], [-8.8, -0.2, 2.2], [-9.4, 1.6, 2.8], [-9.6, 2.6, D]], 'arrow'),
    d('DE1', 'E', [[-6.4, 1, 0], [-6.6, -1, 0.6], [-6.4, -2.6, 1.4], [-5.9, -3.6, 2.4], [-5.8, -4.2, D]]),
    d('DT1', 'T', [[-3.0, 1, 0], [-2.8, -0.6, 0.6], [-2.5, -1.4, 1.4], [-2.3, -1.9, 2.4], [-2.2, -2.2, D]]),
    d('MG', 'G', [[0, 1, 0], [0, -0.4, 0.6], [0.1, -1.2, 1.4], [0.2, -1.7, 2.4], [0.3, -2.0, D]]),
    d('DT2', 'T', [[3.0, 1, 0], [2.8, -0.6, 0.6], [2.5, -1.4, 1.4], [2.4, -1.9, 2.4], [2.4, -2.2, D]]),
    d('DE2', 'E', [[6.6, 1, 0], [6.8, -1, 0.6], [6.4, -2.6, 1.4], [5.9, -3.6, 2.4], [5.8, -4.2, D]]),
    d('LB1', 'L', [[-2.6, 4, 0], [-3.4, 7, 0.8], [-4.0, 9.4, 1.6], [-3.6, 10.0, 2.4], [-3.0, 10.6, D]]),
    d('LB2', 'L', [[2.6, 4, 0], [3.4, 8, 1.0], [4.6, 10, 1.6], [7.6, 10.8, 2.4], [10.4, 11.0, 3.0], [11.4, 11.0, D]]),
    d('HB1', 'H', [[-10, 7, 0], [-10.4, 9.6, 0.8], [-9.8, 13.4, 1.6], [-6.8, 16.4, 2.4], [-3.6, 18, 3.0], [-2.4, 18.4, D]]),
    d('HB2', 'H', [[12, 7, 0], [11.4, 9.6, 0.9], [10.8, 14.4, 1.8], [10.2, 20.2, 2.6], [10.0, 22.2, 2.9], [9.9, 22.8, D]], true),
    d('S1', 'S', [[-4, 12, 0], [-4, 14, 1.0], [-3.4, 17, 2.2], [-2.6, 19.4, 3.0], [-2.2, 20, D]]),
    d('S2', 'S', [[5, 12, 0], [6, 14, 1.0], [8, 17, 2.0], [9.0, 19.0, 2.8], [9.2, 19.8, D]]),
  ],
  ball: [SNAP, { t: 2.0, to: 'RE', air: 0.6 }],
  variants: [
    {
      id: 'sinks',
      label: 'Sinks deep',
      result: 'The halfback ran with Hirsch, and the safety came over the top, so the quarterback threw the out. The tight end caught it near the sideline twelve yards downfield, with the linebacker still two steps away, and stepped out of bounds to stop the clock.',
    },
    {
      id: 'jumps',
      label: 'Jumps the out',
      players: {
        HB2: { path: [[12, 7, 0], [12.4, 8.6, 0.9], [11.6, 10.6, 1.7], [11.8, 11.6, 2.2], [12.8, 11.9, 2.7], [13.4, 11.6, D]] },
        S2: { path: [[5, 12, 0], [6, 14, 1.0], [7.6, 17.6, 2.0], [9.0, 21.0, 2.8], [9.8, 23.4, 3.3], [10.0, 24.0, D]] },
        RE: { path: [[5.4, -1, 0], [5.8, 5, 0.8], [6.2, 11, 1.5], [7.0, 12, 1.75], [10.2, 12.2, 2.3], [11.6, 12.4, 2.7], [12.2, 12.6, D]], end: 'arrow' },
      },
      ball: [SNAP, { t: 1.9, to: 'FL', air: 1.2 }],
      result: 'The halfback came up to take the out, and Hirsch ran past the spot where he had been. The quarterback threw deep, and Hirsch caught it in stride twenty-five yards downfield with the safety three yards behind him.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'Three ends: one split left, one tight on the right, and Hirsch out wide on the right as the flanker. The fullback stays in to block.' },
    { t: 0.9, label: 'Stems', text: 'Hirsch runs straight up the sideline. The tight end runs up the field inside him. The ringed halfback over Hirsch has both of them in front of him.' },
    { t: 1.7, label: 'Break', text: 'The tight end breaks to the sideline at twelve yards, underneath Hirsch. The halfback has to choose between the man going deep and the man cutting in front of him.' },
  ],
  read: {
    t: 1.7,
    ask: 'You are the quarterback. Watch the ringed halfback. Throw deep to Hirsch, or short to the out?',
    options: ['Deep to Hirsch', 'The out underneath'],
    answer: { sinks: 1, jumps: 0 },
    why: {
      sinks: ['He has sunk with Hirsch and the safety is coming over the top; a deep throw goes to two defenders.', 'Right: the halfback went deep with Hirsch, so the out underneath him is open.'],
      jumps: ['Right: the halfback came up for the out, so Hirsch is alone deep.', 'He has jumped the out; the throw goes right to him.'],
    },
  },
};
