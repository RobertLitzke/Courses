// Lesson 12: Don Faurot's split T at Missouri, 1941, drawn in general terms.
// The line takes wide splits, which spreads the 6-2 across the field. The
// fullback dives over the center, the quarterback runs down the line with
// the left halfback trailing as the pitch man, and nobody blocks the right
// defensive end. If the end comes for the quarterback, he pitches; if the
// end widens with the halfback, he keeps it and turns up inside him.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 2.8;
const QB: Key[] = [[0, -2.4, 0], [1.2, -2.8, 0.3], [4.6, -2.4, 0.8], [7.0, -1.8, 1.15]];
const PITCH: Key[] = [[-2.6, -5.0, 0], [1.4, -4.7, 0.5], [6.4, -3.8, 1.0], [10.0, -2.9, 1.35]];
const SNAP = { t: 0, to: 'QB', air: 0.1 };

/** Faurot's split-T option against a 6-2. */
export const splitT: Play = {
  id: 'split-t',
  title: 'The split-T option: Missouri, 1941',
  era: 1941,
  duration: D,
  toGain: 10,
  view: [-13, 17, -7, 14],
  variantLabel: 'The end',
  players: [
    o('LE', 'E', [[-8, -1, 0], [-6.8, 3.0, 0.8], [-4.4, 6.8, 1.6], [-3.2, 8.0, 2.4], [-2.8, 8.4, D]], 'block'),
    o('LT', 'T', [[-5.2, -1, 0], [-4.6, 1.4, 0.6], [-2.8, 3.4, 1.2], [-0.6, 4.6, 2.0], [0.6, 5.0, D]], 'arrow'),
    o('LG', 'G', [[-2.6, -1, 0], [-3.4, 0.0, 0.5], [-3.7, 0.2, 1.6], [-3.9, 0.5, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [-0.5, 0.0, 0.5], [-0.7, 0.2, 1.6], [-0.9, 0.4, D]], 'block'),
    o('RG', 'G', [[2.6, -1, 0], [3.6, 0.0, 0.5], [4.1, 0.2, 1.6], [4.3, 0.5, D]], 'block'),
    o('RT', 'T', [[5.2, -1, 0], [5.4, 0.0, 0.5], [5.6, 0.2, 1.6], [5.7, 0.5, D]], 'block'),
    o('RE', 'E', [[8, -1, 0], [7.4, 1.6, 0.6], [6.4, 3.4, 1.2], [6.0, 4.0, 2.0], [5.8, 4.4, D]], 'block'),
    o('QB', 'QB', [...QB, [7.3, -1.6, 1.5], [7.4, -1.0, D]], 'none'),
    o('FB', 'FB', [[0, -5.2, 0], [0.8, -2.6, 0.5], [1.0, -0.6, 0.9], [1.1, -0.1, 1.6], [1.2, 0.1, D]], 'block'),
    o('LH', 'H', [...PITCH, [11.4, -0.6, 1.6], [12.2, 2.4, 1.9], [12.8, 8.4, 2.5], [13.0, 10.2, D]]),
    o('RH', 'H', [[2.6, -5.0, 0], [6.0, -3.2, 0.6], [9.2, 0.4, 1.2], [10.0, 3.6, 1.7], [10.3, 5.0, 2.3], [10.4, 5.4, D]], 'block'),
    d('DE1', 'E', [[-9.6, 1, 0], [-8.4, 0.0, 0.6], [-5.6, -2.6, 1.6], [-3.6, -3.8, D]]),
    d('DT1', 'T', [[-5.8, 1, 0], [-4.8, 1.0, 0.6], [-4.4, 1.2, 1.6], [-4.2, 1.5, D]]),
    d('DG1', 'G', [[-1.4, 1, 0], [-1.2, 1.0, 0.5], [-1.0, 1.2, 1.6], [-0.8, 1.5, D]]),
    d('DG2', 'G', [[1.4, 1, 0], [1.5, 0.8, 0.5], [1.7, 0.9, 1.6], [1.9, 1.2, D]]),
    d('DT2', 'T', [[5.8, 1, 0], [5.2, 1.0, 0.5], [5.0, 1.2, 1.6], [5.0, 1.5, D]]),
    d('DE2', 'E', [[9.6, 1, 0], [8.8, -0.4, 0.6], [7.8, -1.4, 1.1], [7.9, -2.0, 1.4], [8.4, -1.6, D]], true),
    d('LB1', 'L', [[-3.2, 4, 0], [-1.6, 4.2, 0.6], [0.6, 4.6, 1.2], [2.8, 5.6, 2.0], [4.0, 6.4, D]]),
    d('LB2', 'L', [[3.2, 4, 0], [4.4, 4.0, 0.6], [5.0, 4.6, 1.2], [5.2, 5.0, 2.0], [5.3, 5.3, D]]),
    d('HB1', 'H', [[-10, 8, 0], [-9.0, 8.0, 0.6], [-6.0, 8.6, 1.4], [-3.8, 9.2, 2.2], [-3.2, 9.4, D]]),
    d('HB2', 'H', [[10, 8, 0], [10.4, 7.0, 0.8], [10.6, 6.4, 1.3], [10.8, 6.3, 2.0], [11.0, 6.4, D]]),
    d('S', 'S', [[0, 12, 0], [3.0, 11.0, 0.8], [7.0, 10.4, 1.6], [10.6, 10.2, 2.3], [12.0, 10.4, D]]),
  ],
  ball: [SNAP, { t: 1.2, to: 'LH', air: 0.3 }],
  variants: [
    {
      id: 'takes-qb',
      label: 'Takes the QB',
      result: 'The end came for the quarterback, who pitched just before he was hit. The halfback caught it at full speed outside him, with the right halfback blocking the last defender on that side, and ran until the safety forced him out about ten yards on.',
    },
    {
      id: 'takes-pitch',
      label: 'Takes the pitch',
      players: {
        DE2: { path: [[9.6, 1, 0], [10.4, -0.4, 0.6], [11.2, -1.4, 1.1], [11.8, -1.6, 1.5], [12.0, -1.2, D]] },
        QB: { path: [...QB, [7.6, 1.2, 1.5], [8.0, 5.0, 2.1], [8.2, 7.4, D]] },
        LH: { path: [...PITCH, [10.6, -2.6, 1.7], [10.9, -1.8, D]], end: 'none' },
        LB1: { path: [[-3.2, 4, 0], [-1.6, 4.2, 0.6], [0.6, 4.6, 1.2], [4.2, 5.8, 2.0], [7.0, 6.8, D]] },
        S: { path: [[0, 12, 0], [3.0, 11.0, 0.8], [6.0, 10.4, 1.6], [7.6, 9.4, 2.3], [8.4, 8.6, D]] },
      },
      ball: [SNAP],
      result: 'The end ran wide with the pitch man, so the quarterback kept the ball and turned up inside him through the space the wide splits had opened. He gained about eight yards before a linebacker and the safety met him.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The linemen stand a yard or more apart, and the defensive line has spread with them. The fullback dives over the center, and the quarterback runs right along the line with the left halfback trailing him.' },
    { t: 0.5, label: 'Attack', text: 'Nobody blocks the right defensive end, ringed. The quarterback runs straight at him to make him choose.' },
    { t: 1.2, label: 'Choose', text: 'The quarterback pitches the ball or keeps it, depending on which way the end went.' },
  ],
  read: {
    t: 0.95,
    ask: 'You are the quarterback. Watch the ringed end. Pitch it, or keep it?',
    options: ['Pitch', 'Keep'],
    answer: { 'takes-qb': 0, 'takes-pitch': 1 },
    why: {
      'takes-qb': ['Right: he is coming for you, so the halfback outside him is free.', 'He is about to tackle you; keeping it means a loss.'],
      'takes-pitch': ['He has widened to the halfback; a pitch goes right to him.', 'Right: he went with the pitch man, so the lane inside him is open.'],
    },
  },
};
