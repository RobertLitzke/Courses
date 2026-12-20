// Lesson 14: the option. Both plays come from split backs under center,
// against a 5-2. The veer leaves the defensive tackle over the right tackle
// unblocked and reads him: if he stays wide the dive back gets the ball, if
// he crashes on the dive the quarterback keeps it outside him. The speed
// option leaves the end outside the tight end unblocked: if he comes for
// the quarterback, the ball is pitched; if he widens to the pitch man, the
// quarterback keeps it and turns up inside him.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

/** The 5-2 line-up: a nose guard on the center, tackles outside the tackles, ends outside them, two linebackers. */
const fiveTwo = (moves: Record<string, Key[]>, key: string): PlayerDef[] => {
  const base: [string, string, number, number][] = [
    ['EL', 'E', -5.8, 1], ['TL', 'T', -4.2, 1], ['NG', 'N', 0, 1], ['TR', 'T', 4.2, 1], ['ER', 'E', 7.4, 1],
    ['LBL', 'L', -2.2, 4], ['LBR', 'L', 2.2, 4], ['CL', 'C', -13, 7], ['CR', 'C', 12, 7], ['SL', 'S', -5, 11], ['SR', 'S', 5, 10.5],
  ];
  return base.map(([id, label, x, y]) => d(id, label, [[x, y, 0], ...(moves[id] ?? [])], id === key));
};

const SNAP = { t: 0, to: 'QB', air: 0.1 };

const VEER_DIVE: Key[] = [[1.8, -5.0, 0], [2.4, -2.4, 0.5], [2.8, -0.6, 0.8]];
const VEER_QB: Key[] = [[0, -2.4, 0], [1.4, -2.7, 0.35], [1.9, -2.5, 0.6]];

export const veer: Play = {
  id: 'veer',
  title: 'The inside veer: give or keep, reading the defensive tackle',
  duration: 2.4,
  toGain: 10,
  view: [-14, 15, -7, 14],
  variantLabel: 'The tackle',
  players: [
    o('SE', 'X', [[-13, -1, 0], [-13, 6, 1.0], [-12, 12, 2.0]], 'block'),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.0, 0.3, 0.5]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-1.8, 0.4, 0.4], [-2.0, 3.0, 1.0]]),
    o('C', 'C', [[0, -1, 0], [0, 0.0, 0.5]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.9, 0.4, 0.4], [2.2, 3.0, 1.0]]),
    o('RT', 'RT', [[3.6, -1, 0], [3.6, 0.8, 0.5], [4.4, 6.2, 1.3]]),
    o('TE', 'Y', [[5.4, -1, 0], [6.4, 0.4, 0.5]], 'block'),
    o('QB', 'QB', VEER_QB, 'none'),
    o('LH', 'H', [[-1.8, -5.0, 0], [2.6, -4.6, 0.6], [7.0, -3.2, 1.2], [9.0, -0.4, 1.8]]),
    o('RH', 'H', [...VEER_DIVE, [3.0, 4.6, 1.4], [3.2, 6.8, 1.9]]),
    o('FL', 'Z', [[12, -2, 0], [12.0, 5.4, 1.2]], 'block'),
    ...fiveTwo({
      TR: [[4.6, 0.2, 0.6], [4.8, -0.6, 1.0]],
      NG: [[0, 1.2, 0.5]],
      TL: [[-3.6, 1.4, 0.5]],
      ER: [[6.8, 1.2, 0.5]],
      LBR: [[2.4, 3.4, 0.6], [2.6, 3.4, 1.0]],
      LBL: [[-1.0, 3.6, 0.6], [1.0, 4.8, 1.2], [2.4, 6.6, 1.9]],
      SR: [[4.6, 7.8, 1.0], [4.2, 6.6, 1.3]],
      CR: [[11.4, 6.4, 1.2]],
      SL: [[-2.0, 10.4, 1.2], [2.8, 8.6, 1.9]],
      CL: [[-12.4, 9.0, 1.2]],
      EL: [[-4.4, -1.0, 0.8], [0.4, -2.0, 1.8]],
    }, 'TR'),
  ],
  ball: [SNAP, { t: 0.65, to: 'RH' }],
  variants: [
    {
      id: 'sits',
      label: 'Stays wide',
      result: 'The tackle stayed outside and squared up to the quarterback, so the quarterback left the ball with the dive back, who ran straight past the spot the tackle had left and gained seven yards before the far linebacker and safety caught him.',
    },
    {
      id: 'crashes',
      label: 'Crashes',
      players: {
        TR: { path: [[4.2, 1, 0], [3.2, -0.2, 0.6], [2.9, -0.4, 0.9]] },
        RH: { path: [...VEER_DIVE, [2.7, -0.4, 1.0]], end: 'block' },
        QB: { path: [...VEER_QB, [4.4, -0.8, 1.0], [5.2, 3.4, 1.5], [5.8, 8.0, 2.1], [6.0, 8.6, 2.4]] },
        SR: { path: [[5, 10.5, 0], [5.4, 9.6, 1.2], [6.0, 9.2, 2.1]] },
        LBL: { path: [[-2.2, 4, 0], [-1.0, 3.6, 0.6], [2.0, 5.6, 1.4], [5.0, 8.6, 2.3]] },
      },
      ball: [SNAP],
      result: 'The tackle crashed down on the dive back, so the quarterback pulled the ball out and ran where the tackle had been. The tight end had the end, the offensive tackle had climbed to the safety, and the quarterback was eight yards up the field before anyone reached him.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The quarterback steps toward the right halfback, who dives for the gap between the guard and the tackle. The right tackle ignores the defensive tackle over him and climbs toward the safety.' },
    { t: 0.35, label: 'Mesh', text: 'The quarterback puts the ball in the dive back\'s stomach and rides it with him for a step, eyes on the unblocked tackle, ringed.' },
    { t: 0.65, label: 'Decide', text: 'He either lets go of the ball or pulls it back out, depending on what the tackle did.' },
  ],
  read: {
    t: 0.55,
    ask: 'You are the quarterback, with the ball in the dive back\'s stomach. Watch the ringed tackle. Give it to the dive back, or keep it?',
    options: ['Give', 'Keep'],
    answer: { sits: 0, crashes: 1 },
    why: {
      sits: ['Right: he stayed wide to take you, so the dive back has the gap inside him.', 'He is waiting for you outside; keeping runs straight into him.'],
      crashes: ['He has come down on the dive back; giving hands the ball to a man about to be tackled.', 'Right: he crashed inside, so the space he left is yours.'],
    },
  },
};

const SPEED_QB: Key[] = [[0, -2.4, 0], [1.4, -2.8, 0.3], [5.0, -2.0, 0.9], [5.6, -1.7, 1.0]];
const SPEED_PITCH: Key[] = [[-1.8, -5.0, 0], [3.0, -4.4, 0.5], [7.6, -3.2, 1.0], [10.2, -2.3, 1.35]];

export const speedOption: Play = {
  id: 'speed-option',
  title: 'The speed option: pitch or keep, reading the end',
  duration: 2.6,
  toGain: 10,
  view: [-12, 17, -7, 14],
  variantLabel: 'The end',
  players: [
    o('SE', 'X', [[-13, -1, 0], [-13, 6, 1.0], [-12, 12, 2.0]], 'block'),
    o('LT', 'LT', [[-3.6, -1, 0], [-2.8, 0.3, 0.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-0.6, 0.6, 0.6]]),
    o('C', 'C', [[0, -1, 0], [1.0, 0.4, 0.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.6, 0.4, 0.5], [3.4, 3.0, 1.1]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.8, 0.4, 0.6]]),
    o('TE', 'Y', [[5.4, -1, 0], [7.0, 2.6, 0.7], [7.8, 6.6, 1.4]], 'block'),
    o('QB', 'QB', SPEED_QB, 'none'),
    o('LH', 'H', [...SPEED_PITCH, [11.8, 3.0, 1.9], [12.4, 9.6, 2.6]]),
    o('RH', 'H', [[1.8, -5.0, 0], [5.6, -2.6, 0.7], [8.4, 1.8, 1.3], [8.6, 3.0, 1.6]], 'block'),
    o('FL', 'Z', [[12, -2, 0], [11.6, 5.6, 1.2]], 'block'),
    ...fiveTwo({
      ER: [[6.4, -0.6, 0.7], [6.0, -1.4, 1.0]],
      TR: [[5.0, 1.0, 0.6]],
      NG: [[0.8, 1.2, 0.6]],
      TL: [[-3.0, 1.4, 0.6]],
      LBR: [[4.6, 3.4, 0.8], [7.8, 3.4, 1.6]],
      LBL: [[-1.0, 3.6, 0.6], [3.6, 4.6, 1.4], [8.4, 6.8, 2.2]],
      SR: [[6.4, 8.6, 1.0], [7.4, 7.4, 1.4]],
      CR: [[11.2, 6.2, 1.2]],
      SL: [[-1.0, 10.4, 1.0], [7.0, 10.2, 2.0], [12.0, 10.0, 2.6]],
      CL: [[-11.6, 9.0, 1.2], [-2.0, 12.0, 2.6]],
      EL: [[-4.2, -1.0, 0.8], [1.6, -2.4, 1.8]],
    }, 'ER'),
  ],
  ball: [SNAP, { t: 1.0, to: 'LH', air: 0.35 }],
  variants: [
    {
      id: 'takes-qb',
      label: 'Takes the QB',
      result: 'The end came straight at the quarterback, who pitched the ball just before he was hit. The halfback caught it running at full speed with only a cornerback, already blocked, between him and the sideline, and ran until the safety forced him out about ten yards on.',
    },
    {
      id: 'takes-pitch',
      label: 'Takes the pitch',
      players: {
        ER: { path: [[7.4, 1, 0], [8.8, -0.8, 0.8], [10.2, -1.6, 1.3], [11.0, -0.4, 1.8]] },
        QB: { path: [...SPEED_QB, [6.6, 1.2, 1.4], [7.0, 5.6, 1.9], [7.2, 8.4, 2.4]] },
        LH: { path: [...SPEED_PITCH, [11.2, -0.6, 1.8]], end: 'none' },
        LBL: { path: [[-2.2, 4, 0], [-1.0, 3.6, 0.6], [3.6, 4.6, 1.4], [6.6, 7.4, 2.2]] },
        SR: { path: [[5, 10.5, 0], [6.4, 8.6, 1.0], [7.4, 7.4, 1.4], [7.6, 8.6, 2.4]] },
      },
      ball: [SNAP],
      result: 'The end ran wide with the pitch man, so the quarterback kept the ball and turned up the field inside him, where the tight end and the halfback had blocked the linebacker and the safety. He gained eight yards before the far linebacker caught him from behind.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The quarterback runs right along the line, and the left halfback runs with him, about four yards outside and a yard behind, the spacing that keeps a pitch backward and easy to catch.' },
    { t: 0.5, label: 'Attack', text: 'Nobody blocks the end outside the tight end, ringed. The quarterback runs straight at him to make him choose.' },
    { t: 1.0, label: 'Choose', text: 'The quarterback pitches the ball or keeps it, depending on which way the end went.' },
  ],
  read: {
    t: 0.85,
    ask: 'You are the quarterback. Watch the ringed end. Pitch it, or keep it?',
    options: ['Pitch', 'Keep'],
    answer: { 'takes-qb': 0, 'takes-pitch': 1 },
    why: {
      'takes-qb': ['Right: he is coming for you, so the halfback outside him is free.', 'He is about to tackle you; keeping it means a loss.'],
      'takes-pitch': ['He has widened to the halfback; a pitch goes right to him.', 'Right: he went with the pitch man, so the lane inside him is open.'],
    },
  },
};
