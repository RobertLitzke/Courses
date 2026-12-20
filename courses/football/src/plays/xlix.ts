// Branch lesson L3: second and goal at the 1 in Super Bowl XLIX, February
// 1, 2015, drawn as a reconstruction. Seattle (offense) trails 28 to 24
// with 26 seconds left and one timeout. The goal line is y = 1. Jermaine
// Kearse and Ricardo Lockette are stacked on the right; Kearse is meant to
// screen the defender over Lockette, who runs a quick slant. Brandon
// Browner jams Kearse at the line, and Malcolm Butler (ringed) breaks on
// the slant and intercepts. The second pill shows the play as drawn up.

import type { Key, Play, PlayerDef } from 'playboard/play';

type Paths = Record<string, Key[]>;
const SNAP = { t: 0, to: 'QB', air: 0.25 };

const BASE: Paths = {
  WR: [[-15, -2, 0], [-14.6, 1, 0.6], [-13.4, 4, 1.2], [-12, 6, 1.8], [-11.2, 7, 2.6], [-10.8, 7.6, 3.2]],
  TE: [[-5.4, -1, 0], [-5.6, 0.6, 0.5], [-5.2, 3, 1.1], [-4.2, 4.6, 1.7], [-3.4, 5.2, 2.4], [-3.0, 5.6, 3.2]],
  LT: [[-3.6, -1, 0], [-4.2, -1.8, 0.5], [-4.6, -2.4, 1.2], [-4.2, -2.6, 1.8], [-3.8, -2.0, 2.5], [-3.4, -1.4, 3.2]],
  LG: [[-1.8, -1, 0], [-1.8, -1.8, 0.5], [-1.6, -2.4, 1.2], [-2.0, -2.6, 1.8], [-2.2, -2.0, 2.5], [-2.4, -1.2, 3.2]],
  C: [[0, -1, 0], [0, -1.8, 0.5], [0.4, -2.2, 1.2], [0, -2.6, 1.8], [-0.4, -2.0, 2.5], [-0.6, -1.4, 3.2]],
  RG: [[1.8, -1, 0], [1.8, -1.8, 0.5], [1.6, -2.4, 1.2], [2.0, -2.6, 1.8], [2.4, -2.0, 2.5], [2.8, -1.4, 3.2]],
  RT: [[3.6, -1, 0], [4.2, -1.8, 0.5], [4.8, -2.4, 1.2], [4.6, -2.8, 1.8], [4.6, -2.2, 2.5], [4.8, -1.4, 3.2]],
  K: [[11, -1, 0], [11.4, -0.4, 0.4], [11.8, 0, 0.9], [12.0, 0.2, 1.5], [12.2, 0.4, 2.3], [12.4, 0.8, 3.2]],
  QB: [[0, -5, 0], [0.2, -5.2, 0.3], [0.6, -5.4, 0.7], [0.8, -5.2, 1.2], [1.2, -4.6, 1.8], [1.8, -3.6, 2.6], [2.2, -3.0, 3.2]],
  RB: [[-1.8, -5, 0], [-3, -3.6, 0.6], [-4.6, -1.6, 1.2], [-5.6, 0, 1.8], [-6, 1.2, 2.6], [-6.2, 1.8, 3.2]],
  L: [[11, -2.6, 0], [10.6, -1.2, 0.35], [10.0, -0.2, 0.7], [9.2, 0.8, 1.05], [8.6, 1.5, 1.35], [8.2, 1.2, 1.7], [7.8, 0.8, 2.4], [7.4, 0.6, 3.2]],
  E1: [[-5.6, 0.8, 0], [-5.4, -0.6, 0.5], [-5.6, -1.6, 1.2], [-5.0, -2.4, 1.8], [-4.6, -1.8, 2.5], [-4.2, -1.0, 3.2]],
  T1: [[-0.9, 0.8, 0], [-0.9, -0.4, 0.5], [-0.8, -1.2, 1.2], [-1.0, -1.6, 1.8], [-1.4, -0.8, 2.5], [-1.8, 0.2, 3.2]],
  T2: [[0.9, 0.8, 0], [1.0, -0.4, 0.5], [1.0, -1.2, 1.2], [1.2, -1.6, 1.8], [1.6, -0.8, 2.5], [2.0, 0.2, 3.2]],
  E2: [[5.6, 0.8, 0], [5.8, -0.8, 0.5], [6.0, -2.0, 1.2], [5.6, -2.8, 1.8], [5.0, -2.2, 2.5], [4.6, -1.2, 3.2]],
  LB1: [[-3.6, 3.4, 0], [-3.8, 2.6, 0.5], [-4.4, 2.8, 1.1], [-4.4, 4.2, 1.7], [-3.8, 4.8, 2.4], [-3.4, 5.2, 3.2]],
  LB2: [[0.4, 3.4, 0], [0.6, 2.6, 0.5], [1.4, 2.4, 1.0], [3.6, 2.2, 1.6], [5.4, 1.8, 2.2], [6.4, 1.4, 2.8], [6.8, 1.2, 3.2]],
  LB3: [[4.4, 3.4, 0], [4.6, 2.4, 0.5], [5.0, 2.4, 1.0], [6.0, 2.2, 1.5], [6.8, 1.8, 2.1], [7.2, 1.2, 2.7], [7.3, 0.8, 3.2]],
  FS: [[-1, 8, 0], [-0.8, 7.6, 0.5], [0.6, 6.8, 1.1], [3, 5.6, 1.7], [5.0, 4.0, 2.3], [6.2, 2.6, 2.9], [6.6, 2.2, 3.2]],
  CL: [[-15, 1.6, 0], [-14.8, 2.6, 0.6], [-13.6, 4.8, 1.2], [-12.2, 6.6, 1.8], [-11.6, 7.6, 2.6], [-11.4, 8.2, 3.2]],
  BR: [[11, 0.6, 0], [11.6, 0.8, 0.4], [12.2, 1.0, 0.9], [12.6, 1.2, 1.5], [12.8, 1.4, 2.3], [13.0, 1.8, 3.2]],
  BU: [[12.6, 4, 0], [12.4, 3.8, 0.35], [11.6, 3.2, 0.7], [10.2, 2.2, 1.05], [8.8, 1.6, 1.33], [8.4, 1.2, 1.6], [8.0, 0.6, 1.9], [7.6, 0.2, 2.4], [7.2, 0.0, 3.2]],
};

// As drawn up: Kearse releases inside and screens Butler, Browner trails
// him, and Lockette catches the slant and steps into the end zone.
const PICK: Paths = {
  K: [[11, -1, 0], [10.8, 0.4, 0.4], [10.8, 1.8, 0.8], [10.8, 2.4, 1.05], [10.6, 2.6, 1.4], [10.2, 2.8, 2.0], [9.8, 3.0, 3.2]],
  BR: [[11, 0.6, 0], [11.4, 1.2, 0.4], [11.6, 2.0, 0.8], [11.4, 2.8, 1.2], [11.0, 3.6, 1.8], [10.4, 4.2, 2.6], [10.0, 4.6, 3.2]],
  BU: [[12.6, 4, 0], [12.4, 3.8, 0.35], [11.6, 3.2, 0.7], [11.0, 2.8, 1.0], [10.8, 3.0, 1.3], [10.0, 3.4, 1.8], [9.2, 3.6, 2.4], [8.8, 3.8, 3.2]],
  L: [[11, -2.6, 0], [10.6, -1.2, 0.35], [10.0, -0.2, 0.7], [9.2, 0.8, 1.05], [8.6, 1.5, 1.35], [8.2, 2.6, 1.7], [7.8, 3.6, 2.2], [7.6, 4.0, 3.2]],
};

const over = (paths: Paths) => Object.fromEntries(Object.entries(paths).map(([id, path]) => [id, { path }]));
const o = (id: string, label: string, end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path: BASE[id], ...(end ? { end } : {}) });
const d = (id: string, label: string, key?: boolean): PlayerDef => ({ id, side: 'defense', label, path: BASE[id], ...(key ? { key } : {}) });

export const xlix: Play = {
  id: 'xlix',
  title: 'Second and goal at the 1, Super Bowl XLIX, reconstructed',
  era: 2015,
  duration: 3.2,
  goal: 1,
  view: [-19, 19, -9, 13],
  variantLabel: 'At the line',
  players: [
    o('WR', 'WR'), o('TE', 'TE'), o('LT', 'LT'), o('LG', 'LG'), o('C', 'C'), o('RG', 'RG'), o('RT', 'RT'),
    { ...o('K', 'WR'), job: 'Jermaine Kearse, the front receiver of the stack, who is meant to screen Butler.' },
    { ...o('QB', 'QB', 'none'), job: 'Russell Wilson, the quarterback.' },
    { ...o('RB', 'RB'), job: 'Marshawn Lynch, the running back.' },
    { ...o('L', 'WR', 'none'), job: 'Ricardo Lockette, the back receiver of the stack, running a quick slant.' },
    d('E1', 'E'), d('T1', 'T'), d('T2', 'T'), d('E2', 'E'), d('LB1', 'L'), d('LB2', 'L'), d('LB3', 'L'), d('FS', '$'), d('CL', 'C'),
    { ...d('BR', 'C'), job: 'Brandon Browner, a cornerback, who had won a Super Bowl with Seattle the year before.' },
    { ...d('BU', 'C', true), job: 'Malcolm Butler, an undrafted rookie cornerback, sent in for a linebacker when the Patriots saw three receivers.' },
  ],
  ball: [SNAP, { t: 0.9, to: 'BU', air: 0.45 }],
  variants: [
    {
      id: 'jam',
      label: 'Browner jams',
      result: 'Browner jammed Kearse at the line and held him there, so nobody screened Butler. Butler broke on the slant as Wilson threw, beat Lockette to the spot and intercepted at the goal line with about 20 seconds left. New England won 28 to 24.',
    },
    {
      id: 'pick',
      label: 'As drawn up',
      players: over(PICK),
      ball: [SNAP, { t: 0.9, to: 'L', air: 0.45 }],
      result: 'As the play was drawn, Kearse slips inside before Browner can jam him and runs into Butler\'s path. Butler has to go around him, and Lockette catches the slant at the goal line and steps into the end zone.',
    },
  ],
  beats: [
    { t: 0, label: 'Second and goal', text: 'Seattle trails 28 to 24 with 26 seconds left and one timeout. Two receivers are stacked on the right, Kearse in front and Lockette behind him.' },
    { t: 0.35, label: 'Stack', text: 'Lockette breaks inside on the slant. Kearse is supposed to get in Butler\'s way.' },
    { t: 0.9, label: 'Throw', text: 'Wilson throws on his first step. Butler, the ringed cornerback, is already moving.' },
    { t: 1.35, label: 'Ball', text: 'Ball, receiver and cornerback arrive at the goal line together.' },
  ],
  read: {
    t: 0.4,
    ask: 'You are the ringed cornerback, lined up on the back receiver of a stack. The front receiver is coming inside toward you and the back one is breaking in on a slant. What do you do?',
    options: ['Break on the slant now, in front of the receiver', 'Wait for the receivers to sort themselves out', 'Drop to the back of the end zone'],
    answer: 0,
    why: [
      'Right: a quick slant at the goal line is thrown on the first step, so the corner has to go before the ball does.',
      'Waiting gives the front receiver time to screen you and the slant time to arrive.',
      'Nobody is going deep; the slant is caught at the goal line in front of you.',
    ],
  },
};
