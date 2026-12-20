// Branch lesson L1: Seattle's Cover 3 against Four Verticals, as the
// Legion of Boom played it around 2013. One deep safety (Earl Thomas),
// the strong safety (Kam Chancellor, ringed) down at seven yards over the
// tight end, and corners who step, kick and bail to the deep thirds. With
// a "seam alert" the down safety carries the second seam route, so the
// deep safety has only one seam to worry about. The second pill shows a
// plain spot-drop Cover 3, where the down safety sinks to his zone and the
// deep safety is caught between two seams.

import type { Key, Play, PlayerDef } from 'playboard/play';

type Paths = Record<string, Key[]>;
const SNAP = { t: 0, to: 'QB', air: 0.25 };

const BASE: Paths = {
  X: [[-16, -1, 0], [-16.2, 5, 0.8], [-16, 12, 1.7], [-15.6, 18, 2.6], [-15.2, 22, 3.4]],
  H: [[-9, -2, 0], [-8.6, 4, 0.8], [-8, 11, 1.7], [-7.6, 17, 2.6], [-7.4, 21, 3.4]],
  LT: [[-3.6, -1, 0], [-4.4, -2.0, 0.6], [-4.8, -2.8, 1.4], [-4.4, -3.2, 2.0], [-4.0, -2.4, 2.7], [-3.6, -1.2, 3.4]],
  LG: [[-1.8, -1, 0], [-1.8, -2.0, 0.5], [-1.4, -2.6, 1.4], [-2.0, -3.0, 2.0], [-2.4, -2.0, 2.7], [-2.8, -0.6, 3.4]],
  C: [[0, -1, 0], [0, -1.9, 0.5], [0.5, -2.5, 1.4], [-0.2, -2.9, 2.0], [-0.8, -2.0, 2.7], [-1.4, -0.8, 3.4]],
  RG: [[1.8, -1, 0], [1.8, -2.0, 0.5], [1.4, -2.6, 1.4], [2.0, -3.0, 2.0], [1.4, -2.2, 2.7], [0.6, -1.2, 3.4]],
  RT: [[3.6, -1, 0], [4.6, -2.0, 0.6], [5.4, -2.8, 1.4], [5.0, -3.4, 2.0], [4.2, -2.8, 2.7], [3.2, -2.0, 3.4]],
  Y: [[5.4, -1, 0], [5.8, 4.6, 0.8], [6.2, 11, 1.7], [6.4, 17, 2.6], [6.4, 20.6, 3.4]],
  Z: [[15, -2, 0], [15.2, 5, 0.8], [15, 12, 1.7], [14.8, 18, 2.6], [14.6, 22, 3.4]],
  QB: [[0, -5, 0], [0, -6.4, 0.6], [0, -7.0, 1.2], [0.2, -6.8, 1.8], [0.4, -6.4, 2.4], [0.6, -6.0, 3.4]],
  RB: [[-1.8, -5, 0], [-2.6, -4.4, 0.5], [-3.6, -3.6, 1.0], [-6, -1.6, 1.6], [-7.8, 0.6, 2.1], [-8.8, 2.4, 2.6], [-9.4, 3.6, 3.0], [-9.6, 4.0, 3.4]],
  E1: [[-5.6, 1, 0], [-5.6, -1.2, 0.6], [-5.6, -2.4, 1.4], [-5.0, -3.4, 2.0], [-4.6, -2.6, 2.7], [-4.4, -1.4, 3.4]],
  T1: [[-1.2, 1, 0], [-1.0, -0.9, 0.5], [-0.8, -1.5, 1.4], [-1.2, -1.9, 2.0], [-1.6, -1.0, 2.7], [-2.0, 0.4, 3.4]],
  T2: [[1.4, 1, 0], [1.2, -0.9, 0.5], [1.0, -1.5, 1.4], [1.2, -1.9, 2.0], [0.4, -1.2, 2.7], [-0.4, 0.2, 3.4]],
  LEO: [[7.6, 1, 0], [7.4, -1.6, 0.6], [6.8, -3.4, 1.4], [6.0, -4.4, 2.0], [4.8, -3.8, 2.7], [3.8, -3.0, 3.4]],
  W: [[-4.6, 4.6, 0], [-6, 5.4, 0.6], [-7.4, 6.4, 1.2], [-7.8, 6.0, 1.8], [-8.4, 4.8, 2.3], [-9.0, 4.4, 2.8], [-9.4, 4.8, 3.4]],
  M: [[0, 5, 0], [0, 6.6, 0.6], [-0.4, 8.6, 1.4], [-1.6, 8.6, 1.9], [-4.6, 7, 2.4], [-7.2, 5.6, 3.0], [-8.4, 5.4, 3.4]],
  S: [[8.4, 4, 0], [9.4, 5, 0.6], [10.6, 6.2, 1.2], [11.2, 7, 1.8], [11.2, 7.4, 2.4], [10.2, 7.0, 3.0], [9.2, 6.8, 3.4]],
  SS: [[6.6, 7, 0], [6.8, 7.6, 0.5], [7.0, 10, 1.1], [7.0, 13.6, 1.7], [6.9, 17.2, 2.4], [6.8, 19.6, 3.0], [6.8, 20.4, 3.4]],
  FS: [[0, 13, 0], [-0.8, 13.6, 0.6], [-2.6, 14.8, 1.3], [-4.6, 16.4, 2.0], [-6, 18.4, 2.7], [-6.6, 20, 3.4]],
  CL: [[-16, 1, 0], [-15.8, 2.2, 0.5], [-16, 6, 1.0], [-15.8, 12.4, 1.8], [-15.6, 17.4, 2.6], [-15.2, 21, 3.4]],
  CR: [[15, 1, 0], [14.8, 2.2, 0.5], [15, 6, 1.0], [14.8, 12.4, 1.8], [14.6, 17.4, 2.6], [14.4, 21, 3.4]],
};

// Plain spot-drop Cover 3: the strong safety sinks to his curl-flat spot,
// the Sam takes the hook, and the free safety stays in the middle between
// two seams. The ball goes up the seam to the tight end.
const SPOT: Paths = {
  SS: [[6.6, 7, 0], [7.4, 7.6, 0.5], [9, 8.6, 1.1], [10, 9.2, 1.7], [9.4, 10.4, 2.2], [8.2, 13, 2.8], [7.4, 15.4, 3.4]],
  S: [[8.4, 4, 0], [8.0, 5.6, 0.6], [7.2, 7.4, 1.2], [6.0, 8.6, 1.8], [5.4, 11.0, 2.4], [5.8, 14.2, 3.0], [6.0, 15.6, 3.4]],
  FS: [[0, 13, 0], [0, 14, 0.6], [-0.4, 15.6, 1.3], [0.4, 16.8, 1.9], [2.6, 18.6, 2.4], [4.8, 20.6, 2.9], [5.8, 21.8, 3.4]],
  Y: [[5.4, -1, 0], [5.8, 4.6, 0.8], [6.2, 11, 1.7], [6.3, 14.4, 2.2], [6.4, 18.4, 2.8], [6.4, 21.2, 3.4]],
  QB: [[0, -5, 0], [0, -6.4, 0.6], [0, -7.0, 1.2], [0.2, -6.8, 1.6], [0.6, -6.2, 2.4], [0.8, -5.6, 3.4]],
  M: [[0, 5, 0], [0, 6.6, 0.6], [-0.4, 8.6, 1.4], [0.6, 9.6, 1.9], [2.6, 11.6, 2.5], [4.0, 13.4, 3.0], [4.6, 14.4, 3.4]],
};

const over = (paths: Paths) => Object.fromEntries(Object.entries(paths).map(([id, path]) => [id, { path }]));
const o = (id: string, label: string, end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path: BASE[id], ...(end ? { end } : {}) });
const d = (id: string, label: string, key?: boolean): PlayerDef => ({ id, side: 'defense', label, path: BASE[id], ...(key ? { key } : {}) });

export const legion: Play = {
  id: 'legion',
  title: 'Seattle\'s Cover 3 against Four Verticals',
  era: 2013,
  duration: 3.4,
  toGain: 10,
  view: [-19, 19, -9, 24],
  variantLabel: 'The strong safety',
  players: [
    o('X', 'X'), o('H', 'H'), o('LT', 'LT'), o('LG', 'LG'), o('C', 'C'), o('RG', 'RG'), o('RT', 'RT'),
    o('Y', 'Y'), o('Z', 'Z'), o('QB', 'QB', 'none'), o('RB', 'RB'),
    d('E1', 'E'), d('T1', 'T'), d('T2', 'T'), d('LEO', 'L'), d('W', 'W'), d('M', 'M'), d('S', 'S'),
    { ...d('SS', '$', true), job: 'Kam Chancellor, the strong safety, down at seven yards over the tight end.' },
    { ...d('FS', 'F'), job: 'Earl Thomas, the free safety, alone in the deep middle.' },
    { ...d('CL', 'C'), job: 'A cornerback: step, kick, then bail to the deep third.' },
    { ...d('CR', 'C'), job: 'Richard Sherman\'s side: step, kick, then bail to the deep third.' },
  ],
  ball: [SNAP, { t: 1.9, to: 'RB', air: 0.4 }],
  variants: [
    {
      id: 'alert',
      label: 'Seam alert',
      result: 'Chancellor carried the tight end up the seam, so Thomas could lean to the other one, and the corners stayed on top of the outside receivers. With all four deep routes covered, the quarterback dumped the ball to the back in the flat, and the weak-side linebacker tackled him after four yards.',
    },
    {
      id: 'spot',
      label: 'Plain Cover 3',
      players: over(SPOT),
      ball: [SNAP, { t: 1.5, to: 'Y', air: 0.7 }],
      beats: [
        { t: 0, label: 'Set', text: 'The same Cover 3 look: Thomas alone in the deep middle, Chancellor down at seven yards over the tight end.' },
        { t: 0.8, label: 'Spot', text: 'This time Chancellor sinks toward his curl-flat spot and lets the tight end run past him.' },
        { t: 1.5, label: 'Seam', text: 'Thomas has two seam routes on either side of him and can only stand between them. The ball goes up the right seam.' },
      ],
      result: 'With the strong safety sinking to his spot, both inside receivers ran up the seams against one deep safety. The quarterback threw to the tight end behind Chancellor, and Thomas tackled him from the side after a gain of about 21 yards.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'One safety deep, Earl Thomas, and Kam Chancellor, ringed, down at seven yards over the tight end: Seattle\'s Cover 3. Two receivers on each side can all go deep.' },
    { t: 0.5, label: 'Kick', text: 'The corners take a patient step with the outside foot, then kick back and run, staying on top of the outside receivers.' },
    { t: 1.1, label: 'Seams', text: 'Both inside receivers run up the seams. Chancellor carries the tight end, and Thomas leans to the other seam.' },
    { t: 1.9, label: 'Check down', text: 'Nothing deep is open, and the quarterback dumps the ball to the back in the flat.' },
  ],
  read: {
    t: 0.6,
    ask: 'You are the ringed strong safety, with a seam alert called. The tight end releases straight up the field. What is your job?',
    options: ['Carry him up the seam', 'Sink to your curl-flat spot', 'Come up for the back in the flat'],
    answer: 0,
    why: [
      'Right: a seam alert means the down safety takes the second seam, so the deep safety only has one to cover.',
      'That is plain spot-drop Cover 3. Run the second pill to see what it leaves open.',
      'The back is the linebacker\'s; leave the seam and the tight end is open behind you.',
    ],
  },
};
