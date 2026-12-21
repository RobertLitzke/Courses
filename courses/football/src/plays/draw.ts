// Lesson 11: the Cleveland Browns' draw, drawn in general terms for 1946.
// Otto Graham drops as if to pass, the line sets to pass block and rides the
// rushers past, and Marion Motley, who looks as if he is staying in to
// block, takes a late handoff and runs through the middle they left. The
// left halfback swings wide as a receiver would. Against a defense
// that charges after the passer the draw breaks for a long gain; against
// one whose linemen and linebackers sit and read, Motley runs into them.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 4.0;

/** The defense that sits: linemen hold the line and the linebackers read and fill. */
const SIT: Record<string, { path: Key[] }> = {
  DE1: { path: [[-5.2, 1, 0], [-5.6, -0.6, 0.7], [-5.2, -0.4, 1.6], [-4.4, 0.4, 2.4], [-4.0, 0.8, D]] },
  DT1: { path: [[-2.6, 1, 0], [-2.8, 0.0, 0.7], [-2.4, 0.6, 1.6], [-1.5, 1.4, 2.4], [-1.3, 1.8, D]] },
  MG: { path: [[0, 1, 0], [0, 0.4, 0.7], [0.4, 1.0, 1.6], [0.6, 1.6, 2.2], [0.3, 2.2, 3.0], [0.2, 2.6, D]] },
  DT2: { path: [[2.6, 1, 0], [2.8, 0.0, 0.7], [2.4, 0.6, 1.6], [2.0, 1.4, 2.4], [1.9, 1.9, D]] },
  DE2: { path: [[5.2, 1, 0], [5.6, -0.6, 0.7], [5.2, -0.4, 1.6], [4.2, 0.6, 2.4], [3.8, 1.0, D]] },
  LB1: { path: [[-3.2, 4.4, 0], [-3.0, 4.4, 0.8], [-1.6, 3.6, 1.8], [-0.4, 2.8, 2.6], [-0.2, 3.0, D]] },
  MLB: { path: [[0, 4.6, 0], [0, 4.4, 0.8], [0.6, 3.6, 1.8], [1.4, 3.0, 2.4], [1.6, 3.2, D]] },
  LB2: { path: [[3.2, 4.4, 0], [3.0, 4.4, 0.8], [2.4, 3.6, 1.8], [2.6, 2.8, 2.6], [2.8, 3.0, D]] },
  LT: { path: [[-3.6, -1, 0], [-3.9, -2.0, 0.7], [-3.8, -1.8, 1.6], [-3.6, -1.2, 2.4], [-3.4, -0.9, D]] },
  LG: { path: [[-1.8, -1, 0], [-1.9, -1.9, 0.7], [-1.9, -1.4, 1.6], [-1.8, -0.6, 2.4], [-1.7, -0.3, D]] },
  C: { path: [[0, -1, 0], [0, -1.8, 0.7], [-0.1, -1.0, 1.6], [-0.4, -0.4, 2.4], [-0.5, -0.1, D]] },
  RG: { path: [[1.8, -1, 0], [1.9, -1.9, 0.7], [2.0, -1.2, 1.6], [2.4, -0.6, 2.4], [2.9, 0.4, D]] },
  RT: { path: [[3.6, -1, 0], [3.9, -2.0, 0.7], [3.9, -1.6, 1.6], [3.8, -1.0, 2.4], [3.6, -0.7, D]] },
  FB: { path: [[0, -5.0, 0], [0.2, -4.7, 0.6], [0.6, -4.6, 1.05], [0.9, -3.0, 1.4], [1.0, -1.6, 1.7], [1.0, -0.6, 2.0], [0.9, 0.2, 2.4], [1.0, 1.0, D]] },
};

/** Graham to Motley on the draw, against a rush and against a defense that sits. */
export const brownsDraw: Play = {
  id: 'browns-draw',
  title: 'The Browns\' draw: Graham to Motley, late 1940s',
  era: 1946,
  duration: D,
  toGain: 10,
  view: [-12, 14, -8, 21],
  variantLabel: 'The defense',
  players: [
    o('LE', 'E', [[-7, -1, 0], [-7.2, 8, 1.2], [-7.0, 15, 2.0], [-6.8, 20, 2.8], [-6.6, 23, D]], 'arrow'),
    o('LT', 'T', [[-3.6, -1, 0], [-4.0, -2.2, 0.7], [-4.4, -3.2, 1.4], [-4.8, -3.9, 2.4], [-5.1, -4.6, D]], 'block'),
    o('LG', 'G', [[-1.8, -1, 0], [-2.0, -2.0, 0.7], [-2.4, -2.5, 1.4], [-2.8, -3.0, 2.4], [-3.0, -3.6, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [-0.5, -1.9, 0.7], [-1.0, -2.3, 1.4], [-1.3, -2.8, 2.4], [-1.5, -3.4, D]], 'block'),
    o('RG', 'G', [[1.8, -1, 0], [2.2, -2.0, 0.7], [2.8, -2.6, 1.4], [3.3, -3.2, 2.4], [3.6, -3.8, D]], 'block'),
    o('RT', 'T', [[3.6, -1, 0], [4.4, -2.2, 0.7], [5.0, -3.0, 1.4], [5.4, -3.8, 2.4], [5.6, -4.4, D]], 'block'),
    o('RE', 'E', [[7, -1, 0], [7.2, 8, 1.2], [7.0, 15, 2.0], [6.6, 20, 2.8], [6.4, 23, D]], 'arrow'),
    o('QB', 'QB', [[0, -2.2, 0], [-0.1, -3.6, 0.6], [-0.4, -4.2, 1.05], [-0.8, -6.0, 1.8], [-1.2, -7.2, 2.8], [-1.4, -7.8, D]], 'none'),
    o('FB', 'FB', [[0, -5.0, 0], [0.2, -4.7, 0.6], [0.6, -4.6, 1.05], [0.9, -3.0, 1.4], [1.0, 0, 1.8], [1.6, 5, 2.3], [2.6, 10.4, 2.9], [3.2, 15.4, 3.5], [3.4, 17.6, D]]),
    o('LH', 'LH', [[-2.6, -5.0, 0], [-4.4, -5.6, 0.5], [-7.2, -5.0, 1.1], [-9.0, -2.8, 1.8], [-10.0, 0.4, 2.6], [-10.4, 2.8, D]], 'arrow'),
    o('RH', 'RH', [[11, -2, 0], [11.2, 7, 1.2], [11.0, 14, 2.0], [10.6, 19, 2.8], [10.4, 22, D]], 'arrow'),
    d('DE1', 'E', [[-5.2, 1, 0], [-5.6, -1.6, 0.7], [-5.8, -3.8, 1.4], [-5.9, -4.9, D]]),
    d('DT1', 'T', [[-2.6, 1, 0], [-3.0, -1.0, 0.7], [-3.5, -2.6, 1.4], [-3.9, -3.6, 2.4], [-4.1, -4.4, D]]),
    d('MG', 'G', [[0, 1, 0], [-0.6, -0.6, 0.7], [-1.6, -2.0, 1.4], [-2.2, -3.0, 2.4], [-2.5, -3.8, D]]),
    d('DT2', 'T', [[2.6, 1, 0], [3.2, -1.0, 0.7], [3.8, -2.4, 1.4], [4.3, -3.2, 2.4], [4.6, -3.9, D]]),
    d('DE2', 'E', [[5.2, 1, 0], [5.8, -1.6, 0.7], [6.2, -3.8, 1.4], [6.4, -4.8, D]]),
    d('LB1', 'L', [[-3.2, 4.4, 0], [-4.0, 8, 1.0], [-3.6, 9, 1.6], [-1.0, 12, 2.8], [1.2, 15.2, 3.6], [1.8, 16.4, D]]),
    d('MLB', 'M', [[0, 4.6, 0], [-0.6, 7, 0.8], [-1.4, 9, 1.3], [-0.6, 9.2, 1.9], [0.2, 9.8, 2.4], [0.9, 12.2, 3.2], [2.2, 16.0, D]], true),
    d('LB2', 'L', [[3.2, 4.4, 0], [4.6, 8, 1.0], [4.6, 9, 1.6], [4.2, 12, 2.6], [3.9, 15.0, 3.3], [3.9, 16.4, D]]),
    d('CB1', 'H', [[-7, 7, 0], [-7.4, 10, 1.0], [-7.2, 16, 2.0], [-7.0, 21, 2.8], [-6.8, 24, D]]),
    d('CB2', 'H', [[11, 7, 0], [11.4, 9.6, 1.0], [11.2, 15, 2.0], [10.8, 20.4, 2.8], [10.6, 23.4, D]]),
    d('S', 'S', [[0, 13, 0], [0, 15, 1.0], [0.4, 15.6, 1.8], [2.0, 16.0, 2.8], [2.4, 17.6, 3.6], [2.4, 18.6, D]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.1, to: 'FB', air: 0 }],
  variants: [
    {
      id: 'rush',
      label: 'Rushes the passer',
      result: 'The linemen charged after Graham and the linebackers dropped to cover passes, so Motley ran through the middle they had left. Motley was nearly twenty yards downfield before the safety and two linebackers caught up with him.',
    },
    {
      id: 'sit',
      label: 'Sits and reads',
      players: SIT,
      result: 'The defensive linemen held their ground instead of chasing Graham, and the linebackers read the handoff and came up. Motley ran into a wall at the line and gained about a yard.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'Graham takes the snap under center and drops as if to pass. The line sets to pass block, and Motley, the fullback, looks as if he is staying in to protect.' },
    { t: 0.7, label: 'Invite', text: 'Against a pass rush, the blockers let the defensive linemen come and steer them wide and deep, past the quarterback.' },
    { t: 1.1, label: 'Handoff', text: 'Halfway through his drop Graham hands the ball to Motley, who heads for the middle. The halfback swings wide as if he were a receiver, and the ringed linebacker has to decide whether to drop or come up.' },
  ],
};
