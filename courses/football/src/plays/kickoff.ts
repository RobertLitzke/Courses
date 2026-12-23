// Lesson 34: the kickoff since 2024. The kicking team's ten coverage men
// line up at the receiving team's 40, the receivers' blockers five to ten
// yards away in the setup zone, and nobody but the kicker and the returners
// may move until the ball comes down. Here the origin is the receiving
// team's 40, where the coverage stands, so the kicker kicks from y = -25
// (his own 35) and the goal line is y = 40. The kicking team is drawn as
// the offense, since it has the ball at the start. In the first variant
// every coverage man keeps his lane and the returner has to bounce outside;
// in the second one leaves his lane for the ball and the seam opens.

import type { Key, Play, PlayerDef } from 'playboard/play';

type Paths = Record<string, Key[]>;

const LANES: Paths = {
  L5: [[-22, -1, 0], [-22, -1, 3.6], [-21, 2.4, 4.1], [-19, 6.2, 4.7], [-17.4, 7.6, 6], [-16.2, 8.4, 7.8]],
  L4: [[-17, -1, 0], [-17, -1, 3.6], [-16.1, 2.4, 4.1], [-14.4, 6.2, 4.7], [-12.8, 7.6, 6], [-11.8, 8.4, 7.8]],
  L3: [[-12, -1, 0], [-12, -1, 3.6], [-11.2, 2.4, 4.1], [-9.6, 6.2, 4.7], [-8.2, 7.6, 6], [-7.4, 8.4, 7.8]],
  L2: [[-7, -1, 0], [-7, -1, 3.6], [-6.5, 2.4, 4.1], [-5.4, 6.2, 4.7], [-4.4, 7.6, 6], [-3.8, 8.4, 7.8]],
  L1: [[-2.5, -1, 0], [-2.5, -1, 3.6], [-2.1, 2.4, 4.1], [-1.4, 6.2, 4.7], [-0.6, 7.6, 6], [-0.2, 8.4, 7.8]],
  R1: [[2.5, -1, 0], [2.5, -1, 3.6], [2.7, 2.4, 4.1], [3, 6.2, 4.7], [3.4, 7.6, 6], [3.8, 8.4, 7.8]],
  R2: [[7, -1, 0], [7, -1, 3.6], [7.2, 2.4, 4.1], [7.6, 6.2, 4.7], [7.4, 7.6, 6], [7.6, 8.4, 7.8]],
  R3: [[12, -1, 0], [12, -1, 3.6], [12.1, 2.4, 4.1], [12.4, 6.2, 4.7], [12.8, 7.6, 6], [13.6, 8.4, 7.8]],
  R4: [[17, -1, 0], [17, -1, 3.6], [17, 2.4, 4.1], [17, 6.2, 4.7], [16.4, 7.6, 6], [16.6, 8.4, 7.8]],
  R5: [[22, -1, 0], [22, -1, 3.6], [21.6, 3, 4.2], [21, 7, 4.9], [19.8, 9.6, 6.2], [18.4, 10.6, 7], [17.8, 10.9, 7.8]],
  K: [[-1.4, -31, -1], [-0.4, -27.4, -0.4], [0, -25.6, 0], [0.4, -22, 1.2], [0.8, -17, 3], [1.2, -15, 3.6], [3, -9, 5], [6.2, -3.6, 6.4], [9, 0.6, 7.2], [10.4, 2.4, 7.8]],
  B1: [[-20, 6, 0], [-20, 6, 3.6], [-19.5, 6.4, 4.2], [-19, 7.3, 4.7], [-17.4, 8.6, 6], [-16.2, 9.4, 7.8]],
  B2: [[-15, 6, 0], [-15, 6, 3.6], [-14.7, 6.4, 4.2], [-14.4, 7.3, 4.7], [-12.8, 8.6, 6], [-11.8, 9.4, 7.8]],
  B3: [[-10, 6, 0], [-10, 6, 3.6], [-9.8, 6.4, 4.2], [-9.6, 7.3, 4.7], [-8.2, 8.6, 6], [-7.4, 9.4, 7.8]],
  B4: [[-5, 6, 0], [-5, 6, 3.6], [-5.2, 6.4, 4.2], [-5.4, 7.3, 4.7], [-4.4, 8.6, 6], [-3.8, 9.4, 7.8]],
  B5: [[0, 9.5, 0], [0, 9.5, 3.6], [-0.7, 9.9, 4.2], [-1.4, 7.3, 4.7], [-0.6, 8.6, 6], [-0.2, 9.4, 7.8]],
  B6: [[5, 6, 0], [5, 6, 3.6], [4, 6.4, 4.2], [3, 7.3, 4.7], [3.4, 8.6, 6], [3.8, 9.4, 7.8]],
  B7: [[10, 6, 0], [10, 6, 3.6], [8.8, 6.4, 4.2], [7.6, 7.3, 4.7], [7.4, 8.6, 6], [7.6, 9.4, 7.8]],
  B8: [[15, 6, 0], [15, 6, 3.6], [13.7, 6.4, 4.2], [12.4, 7.3, 4.7], [12.8, 8.6, 6], [13.6, 9.4, 7.8]],
  B9: [[20, 6, 0], [20, 6, 3.6], [18.5, 6.4, 4.2], [17, 7.3, 4.7], [16.4, 8.6, 6], [16.6, 9.4, 7.8]],
  KR: [[1, 37, 0], [1, 37, 3.6], [1.4, 33, 4.2], [2.4, 26, 4.9], [3.6, 19.4, 5.6], [5, 15.6, 6.1], [8.4, 13.8, 6.6], [12.4, 12.4, 7.1], [15.6, 11.4, 7.5], [17, 11, 7.8]],
  KR2: [[-6, 30, 0], [-6, 30, 3.6], [-4.4, 27, 4.2], [-1.6, 22, 4.9], [0.6, 17.4, 5.6], [3.2, 14.2, 6.2], [6.2, 12.6, 6.8], [9.2, 11.6, 7.4], [10.6, 11, 7.8]],
};

const GAP: Paths = {
  R2: [[7, -1, 0], [7, -1, 3.6], [6.2, 2.6, 4.1], [5.4, 6.6, 4.7], [4.6, 8.6, 5.6], [4.2, 9.6, 6.4], [4, 10.2, 7.8]],
  B7: [[10, 6, 0], [10, 6, 3.6], [8.4, 6.8, 4.2], [6.6, 7.8, 4.7], [5.8, 9.6, 5.6], [5.4, 10.8, 6.4], [5.2, 11.4, 7.8]],
  KR: [[1, 37, 0], [1, 37, 3.6], [1.6, 33, 4.2], [3.2, 26, 4.9], [5.4, 19.4, 5.6], [7.4, 14.4, 6.1], [8.8, 9.4, 6.55], [10, 4.2, 7], [11, -1, 7.45], [11.4, -3.4, 7.8]],
  KR2: [[-6, 30, 0], [-6, 30, 3.6], [-4.4, 27, 4.2], [-1.2, 22, 4.9], [2, 17.6, 5.6], [4.8, 13.6, 6.2], [6.8, 10, 6.8], [8, 6.8, 7.4], [8.4, 5.6, 7.8]],
  R5: [[22, -1, 0], [22, -1, 3.6], [21.6, 3, 4.2], [20.6, 6.4, 4.9], [18.4, 7.6, 6.2], [15.6, 4.6, 6.9], [13.6, 0.6, 7.4], [12.8, -2, 7.8]],
  K: [[-1.4, -31, -1], [-0.4, -27.4, -0.4], [0, -25.6, 0], [0.4, -22, 1.2], [0.8, -17, 3], [1.2, -15, 3.6], [3, -10, 5], [6.4, -6.6, 6.4], [9.6, -4.6, 7.3], [10.8, -4, 7.8]],
};

const o = (id: string, label: string): PlayerDef => ({ id, side: 'offense', label, path: LANES[id], end: 'none' });
const d = (id: string, label: string, key?: boolean): PlayerDef => ({ id, side: 'defense', label, path: LANES[id], end: 'none', ...(key ? { key } : {}) });

export const kickoff: Play = {
  id: 'kickoff',
  title: 'The kickoff since 2024: coverage lanes and the return',
  era: 2024,
  start: 'kick',
  motion: 1.0,
  duration: 7.8,
  toGain: 5,
  goal: 40,
  view: [-27, 27, -35, 42],
  variantLabel: 'The coverage',
  players: [
    o('K', 'K'), o('L5', 'L5'), o('L4', 'L4'), o('L3', 'L3'), o('L2', 'L2'), o('L1', 'L1'),
    o('R1', 'R1'), { ...o('R2', 'R2'), key: true }, o('R3', 'R3'), o('R4', 'R4'), o('R5', 'R5'),
    d('B1', 'B'), d('B2', 'B'), d('B3', 'B'), d('B4', 'B'), d('B5', 'B'), d('B6', 'B'), d('B7', 'B'), d('B8', 'B'), d('B9', 'B'),
    d('KR', 'KR', true), d('KR2', 'KR'),
  ],
  ball: [{ t: -0.05, to: 'K' }, { t: 0, to: 'KR', air: 3.6 }],
  variants: [
    {
      id: 'lanes',
      label: 'Lanes held',
      result: 'Every coverage man ran straight at the blocker in front of him and stayed in his lane, so the wall in the middle had no seam. The returner ran into it, bounced toward the right sideline, and the outside man, who had never left his lane, pushed him out at the 29. A touchback would have put the ball at the 35.',
    },
    {
      id: 'gap',
      label: 'One leaves his lane',
      players: Object.fromEntries(Object.entries(GAP).map(([id, path]) => [id, { path }])),
      result: 'The ringed coverage man, R2, ran for the ball instead of his lane, and the blocker in front of him drove him further inside. That opened a seam outside him, between his lane and the next. The returner hit it at full speed and was through the coverage before anyone could close, and only the kicker was left. He forced him toward the sideline and tackled him at the kicking team\'s 47, a 50-yard return.',
    },
  ],
  beats: [
    { t: -1.0, label: 'Set', text: 'Ten coverage men stand at the receiving team\'s 40, the blue line. Nine blockers wait five to ten yards away, and two returners stand deep. The yellow line is the 35, where a touchback puts the ball since 2025.' },
    { t: 0, label: 'Kick', text: 'The kicker kicks from his own 35. Nobody else may move until the ball lands or a returner touches it.' },
    { t: 3.6, label: 'Catch', text: 'The returner catches it at the 3, and all twenty-two players start at once, from five yards apart instead of forty.' },
    { t: 5.6, label: 'Lanes', text: 'Watch the ringed coverage man. Each of the ten has a lane, and the return looks for the one who leaves it.' },
  ],
};
