// Lesson 31: Quarters match. Two deep safeties each read the inside
// receiver on their side (#2). The ringed right safety reads the slot: if
// he goes vertical, the safety carries him man to man up the seam; if he
// goes short or out, the safety is free to help the corner on the outside
// receiver; if he blocks, it is a run and the safety comes up to fill.

import type { Key, Play, PlayerDef } from 'playboard/play';

type Paths = Record<string, Key[]>;
const SNAP = { t: 0, to: 'QB', air: 0.1 };

// The base: a pass with the slot running up the seam.
const VERT: Paths = {
  X: [[-15, -1, 0], [-15, 6, 0.8], [-14.8, 12, 1.7], [-14.6, 15, 2.6]],
  Y: [[-5.4, -1, 0], [-6.6, 2, 0.6], [-9, 3.4, 1.2], [-10.6, 4, 2.0], [-11, 4.4, 2.6]],
  LT: [[-3.6, -1, 0], [-4.4, -2.0, 0.6], [-4.8, -2.6, 1.4], [-4.4, -3.0, 2.0], [-4.8, -3.2, 2.6]],
  LG: [[-1.8, -1, 0], [-1.8, -2.0, 0.5], [-1.4, -2.6, 1.4], [-2.0, -3.0, 2.0], [-1.6, -3.4, 2.6]],
  C: [[0, -1, 0], [0, -1.9, 0.5], [0.5, -2.5, 1.4], [-0.2, -2.9, 2.0], [0.3, -3.3, 2.6]],
  RG: [[1.8, -1, 0], [1.8, -2.0, 0.5], [1.4, -2.6, 1.4], [2.0, -3.0, 2.0], [1.6, -3.4, 2.6]],
  RT: [[3.6, -1, 0], [4.4, -2.0, 0.6], [4.8, -2.6, 1.4], [4.4, -3.0, 2.0], [4.8, -3.2, 2.6]],
  QB: [[0, -2.4, 0], [0, -7, 1.0], [0, -6.8, 1.45], [0.4, -6.4, 2.0], [0.8, -6.0, 2.6]],
  RB: [[1.6, -5.6, 0], [2.6, -4.6, 0.5], [4.6, -3.0, 1.0], [6.4, -1.2, 1.5], [7.4, 0.2, 1.8], [8.0, 1.2, 1.95], [8.4, 2.0, 2.2], [8.8, 3.2, 2.6]],
  H: [[8, -2, 0], [8.2, 4, 0.6], [8.4, 11, 1.4], [8.4, 14.0, 2.0], [8.2, 15.2, 2.6]],
  Z: [[15, -1, 0], [15, 6, 0.8], [14.6, 11, 1.4], [12, 14, 1.9], [10, 15.6, 2.6]],
  LE: [[-5, 1, 0], [-5.2, -1.4, 0.6], [-5.4, -2.2, 1.4], [-5.0, -2.8, 2.0], [-5.4, -3.0, 2.6]],
  LDT: [[-1.2, 1, 0], [-1.0, -0.9, 0.5], [-0.8, -1.5, 1.4], [-1.4, -1.9, 2.0], [-1.0, -2.3, 2.6]],
  RDT: [[1.2, 1, 0], [1.0, -0.9, 0.5], [0.8, -1.5, 1.4], [1.4, -1.9, 2.0], [1.0, -2.3, 2.6]],
  RE: [[5, 1, 0], [5.2, -1.4, 0.6], [5.4, -2.2, 1.4], [5.0, -2.8, 2.0], [5.4, -3.0, 2.6]],
  W: [[-3, 4.5, 0], [-5, 4.0, 0.6], [-8, 3.6, 1.2], [-10, 4.0, 2.0], [-10.6, 4.4, 2.6]],
  M: [[0.4, 4.5, 0], [0.6, 7, 0.8], [1.4, 8, 1.4], [4.4, 5.6, 2.0], [7.6, 3.6, 2.6]],
  NB: [[5.6, 4.5, 0], [6.6, 5.4, 0.5], [7.2, 5.0, 1.0], [7.6, 3.4, 1.6], [8.2, 2.6, 2.1], [8.6, 3.0, 2.6]],
  CL: [[-15, 7, 0], [-15.2, 9, 0.8], [-15, 13, 1.7], [-14.8, 15.6, 2.6]],
  SL: [[-6, 10, 0], [-7, 11, 0.6], [-9.6, 13, 1.4], [-11.6, 14.4, 2.2], [-12, 15, 2.6]],
  SR: [[6, 10, 0], [6.2, 10.4, 0.4], [7.4, 12, 1.0], [8.0, 14.0, 1.6], [8.4, 15.0, 2.2], [8.6, 15.6, 2.6]],
  CR: [[15, 7, 0], [15.2, 9, 0.7], [14.8, 12, 1.4], [12.8, 14.4, 2.0], [11, 15.6, 2.6]],
};

// The slot runs to the flat; the nickel takes him and the safety helps on the post.
const OUT: Paths = {
  H: [[8, -2, 0], [8.6, 1.6, 0.5], [10.4, 3.0, 0.9], [12.2, 3.4, 1.35], [13.0, 4.4, 1.7], [13.4, 5.4, 2.1], [13.6, 5.8, 2.6]],
  NB: [[5.6, 4.5, 0], [7.0, 4.2, 0.5], [9.4, 4.0, 0.9], [11.4, 4.4, 1.3], [12.8, 5.2, 1.8], [13.4, 6.2, 2.6]],
  SR: [[6, 10, 0], [7.0, 10.6, 0.5], [9.2, 12, 1.1], [11.0, 13.4, 1.7], [11.4, 14.6, 2.2], [11, 15.2, 2.6]],
  QB: [[0, -2.4, 0], [0, -6.4, 0.8], [0, -6.4, 0.95], [0.2, -6.2, 1.6], [0.4, -6, 2.6]],
  RB: [[1.6, -5.6, 0], [2.6, -4.6, 0.5], [3.6, -3.8, 1.0], [3.8, -3.4, 1.8], [3.4, -3.6, 2.6]],
};

// A run: inside zone to the right, the slot blocking the nickel.
const RUN: Paths = {
  X: [[-15, -1, 0], [-15, 3, 0.6], [-14.6, 5, 1.2], [-14.2, 5.8, 1.9], [-14.6, 6.4, 2.6]],
  CL: [[-15, 7, 0], [-15, 6, 0.6], [-14.6, 6.4, 1.2], [-14.2, 7, 1.9], [-14.6, 7.6, 2.6]],
  Y: [[-5.4, -1, 0], [-5.6, 0, 0.5], [-5.4, 0.4, 1.4], [-5.8, 0.6, 2.6]],
  LE: [[-5, 1, 0], [-5.2, 0.6, 0.5], [-5.6, 1.0, 1.4], [-5.8, 1.4, 2.6]],
  LT: [[-3.6, -1, 0], [-3.0, -0.4, 0.4], [-2.6, 0.0, 1.0], [-2.4, 0.2, 1.6], [-2.6, 0.4, 2.6]],
  LG: [[-1.8, -1, 0], [-1.2, -0.2, 0.4], [-0.8, 0.2, 1.0], [-0.4, 0.8, 1.6], [-0.6, 1.4, 2.6]],
  C: [[0, -1, 0], [0.6, -0.2, 0.4], [1.2, 0.2, 1.0], [1.6, 0.8, 1.6], [1.4, 1.6, 2.6]],
  RG: [[1.8, -1, 0], [2.4, -0.2, 0.4], [2.8, 0.2, 1.0], [3.2, 1.0, 1.6], [3.0, 1.8, 2.6]],
  RT: [[3.6, -1, 0], [4.4, -0.2, 0.4], [5.0, 0.2, 1.0], [5.2, 0.8, 1.6], [5.0, 1.4, 2.6]],
  LDT: [[-1.2, 1, 0], [-0.8, 0.8, 0.4], [-0.6, 1.0, 1.0], [-0.2, 1.6, 1.6], [-0.4, 2.2, 2.6]],
  RDT: [[1.2, 1, 0], [1.8, 0.8, 0.4], [2.4, 1.0, 1.0], [2.8, 1.8, 1.6], [2.6, 2.6, 2.6]],
  RE: [[5, 1, 0], [5.6, 0.6, 0.4], [5.8, 1.0, 1.0], [5.6, 1.6, 1.6], [5.2, 2.4, 2.6]],
  QB: [[0, -2.4, 0], [0.8, -3.4, 0.4], [1.0, -3.8, 0.6], [-0.6, -4.6, 1.1], [-2.6, -5.0, 1.7], [-4.2, -4.6, 2.6]],
  RB: [[1.6, -5.6, 0], [1.4, -4.4, 0.35], [1.6, -3.6, 0.6], [2.6, -1, 0.9], [3.6, 1.6, 1.3], [4.4, 4.0, 1.7], [5.0, 5.6, 2.1], [5.2, 6.0, 2.6]],
  H: [[8, -2, 0], [7.8, 1.4, 0.5], [7.4, 3.2, 0.9], [7.2, 3.6, 1.6], [7.0, 4.0, 2.6]],
  NB: [[5.6, 4.5, 0], [6.4, 4.4, 0.5], [7.2, 4.2, 0.9], [7.4, 4.4, 1.6], [7.2, 4.8, 2.6]],
  Z: [[15, -1, 0], [15, 3, 0.6], [14.6, 5, 1.2], [14.2, 5.8, 1.9], [14.6, 6.4, 2.6]],
  CR: [[15, 7, 0], [15, 6, 0.6], [14.6, 6.4, 1.2], [14.2, 7, 1.9], [14.6, 7.6, 2.6]],
  W: [[-3, 4.5, 0], [-2, 4.2, 0.6], [0, 4.4, 1.2], [2.6, 5.4, 2.0], [4.0, 6.0, 2.6]],
  M: [[0.4, 4.5, 0], [1.4, 4.2, 0.5], [2.6, 3.8, 1.0], [3.8, 4.4, 1.5], [4.4, 5.4, 2.0], [4.8, 6.4, 2.6]],
  SL: [[-6, 10, 0], [-5.4, 9.4, 0.8], [-3, 8.4, 1.6], [0, 7.6, 2.6]],
  SR: [[6, 10, 0], [6.0, 9.2, 0.4], [5.8, 7.6, 1.0], [5.6, 6.8, 1.6], [5.0, 6.6, 2.1], [5.6, 6.4, 2.6]],
};

const over = (paths: Paths) => Object.fromEntries(Object.entries(paths).map(([id, path]) => [id, { path }]));
const o = (id: string, label: string, end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path: VERT[id], ...(end ? { end } : {}) });
const d = (id: string, label: string, key?: boolean): PlayerDef => ({ id, side: 'defense', label, path: VERT[id], ...(key ? { key } : {}) });

export const quarters: Play = {
  id: 'quarters',
  title: 'Quarters match: the safety reads the slot',
  era: 2011,
  duration: 2.6,
  toGain: 10,
  view: [-17, 17, -8, 17],
  variantLabel: 'The slot',
  players: [
    o('X', 'X'), o('Y', 'Y'), o('LT', 'LT'), o('LG', 'LG'), o('C', 'C'), o('RG', 'RG'), o('RT', 'RT'),
    o('QB', 'QB', 'none'), o('RB', 'RB'), o('H', 'H'), o('Z', 'Z'),
    d('LE', 'E'), d('LDT', 'T'), d('RDT', 'T'), d('RE', 'E'), d('W', 'W'), d('M', 'M'), d('NB', 'N'),
    d('CL', 'C'), d('SL', '$'), d('SR', 'F', true), d('CR', 'C'),
  ],
  ball: [SNAP, { t: 1.45, to: 'RB', air: 0.45 }],
  variants: [
    {
      id: 'vertical',
      label: 'Goes deep',
      result: 'The slot ran straight up the seam, so the safety turned and ran with him man to man, and the corner did the same with the flanker\'s post. With both deep routes covered, the quarterback checked the ball down to the back in the flat, and the nickel back, who had let the slot go to the safety, came down to make the tackle.',
    },
    {
      id: 'out',
      label: 'Goes short',
      players: over(OUT),
      ball: [SNAP, { t: 0.95, to: 'H', air: 0.4 }],
      result: 'The slot ran to the flat, which the nickel back took. That freed the safety to help the corner on the flanker\'s post, and the two of them bracketed it. The quarterback threw to the flat instead, and the nickel tackled the slot after three yards.',
    },
    {
      id: 'run',
      label: 'Blocks',
      players: over(RUN),
      ball: [SNAP, { t: 0.55, to: 'RB' }],
      result: 'The slot came at the nickel back to block him: a run. The safety, only eight yards deep, saw it at once and came straight down into the gap, meeting the back six yards downfield along with the middle linebacker.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Two deep safeties, the corners off and outside: the shell of Cover 2 or Quarters. The ringed right safety reads the slot receiver, the second receiver from the sideline on his side.' },
    { t: 0.4, label: 'Read', text: 'Vertical, short or blocking: what the slot does in the first steps decides the safety\'s job.' },
  ],
  read: {
    t: 0.45,
    ask: 'You are the ringed safety. What is the slot doing, and what is your job?',
    options: ['Carry him up the seam', 'Help the corner on the outside receiver', 'Come up and fill against the run'],
    answer: { vertical: 0, out: 1, run: 2 },
    why: {
      vertical: ['Right: he is going vertical, so he is yours man to man.', 'He is running up the seam right past you; help outside and he is open.', 'The line is pass-blocking and the slot is running a route; this is a pass.'],
      out: ['He has broken to the flat; the nickel has him there.', 'Right: he went short, so the nickel takes him and you are free to double the flanker.', 'The line is pass-blocking; coming up leaves the flanker alone deep.'],
      run: ['He is blocking the nickel, not running up the seam.', 'The flanker is blocking the corner; there is no route to help on.', 'Right: the slot is blocking and the line is run-blocking. Fill the gap.'],
    },
  },
};
