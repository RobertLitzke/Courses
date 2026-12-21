// Lesson 14: Sam Huff reading his keys against the Browns, late 1950s,
// drawn in general terms. The Giants' 4-3 against a split backfield with
// Jim Brown at fullback. The middle linebacker watches the two guards at
// the snap: a guard who pulls runs to where the ball is going, so Huff
// flows with him; guards who step back to pass block mean a pass, so he
// drops to the middle of the field.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 3.2;
const SNAP = { t: 0, to: 'QB', air: 0.1 };

/** The pass: the guards set back, the tight end runs a hook in the middle, Brown swings to the flat. */
const PASS: Record<string, { path: Key[]; end?: PlayerDef['end'] }> = {
  LT: { path: [[-3.6, -1, 0], [-4.2, -2.0, 0.5], [-4.6, -2.8, 1.2], [-4.8, -3.4, 2.2], [-4.9, -3.8, D]] },
  LG: { path: [[-1.8, -1, 0], [-1.9, -2.0, 0.5], [-1.9, -2.6, 1.2], [-2.0, -3.0, 2.2], [-2.0, -3.3, D]] },
  C: { path: [[0, -1, 0], [0, -1.9, 0.5], [0.1, -2.5, 1.2], [0.2, -2.9, 2.2], [0.2, -3.2, D]] },
  RG: { path: [[1.8, -1, 0], [1.9, -2.0, 0.5], [2.0, -2.6, 1.2], [2.1, -3.0, 2.2], [2.2, -3.3, D]] },
  RT: { path: [[3.6, -1, 0], [4.2, -2.0, 0.5], [4.6, -2.8, 1.2], [4.8, -3.4, 2.2], [4.9, -3.8, D]] },
  RE: { path: [[5.4, -1, 0], [5.2, 4.0, 0.8], [4.2, 9.0, 1.5], [3.4, 10.0, 1.9], [3.0, 9.6, 2.4], [2.8, 9.4, D]], end: 'arrow' },
  QB: { path: [[0, -2.4, 0], [0, -5.0, 0.6], [0.2, -6.8, 1.2], [0.3, -6.9, 1.9], [0.4, -6.6, D]], end: 'none' },
  FB: { path: [[-1.8, -5.0, 0], [0.4, -5.4, 0.5], [4.6, -4.6, 1.2], [8.6, -2.2, 1.9], [10.6, 0.6, 2.4], [11.0, 2.4, 2.8], [11.0, 3.0, D]] },
  HB: { path: [[1.8, -5.0, 0], [1.4, -4.6, 0.4], [0.9, -4.2, 1.0], [0.8, -4.0, 2.0], [1.3, -4.6, D]], end: 'block' },
  DE1: { path: [[-4.8, 1, 0], [-5.2, -1.0, 0.5], [-5.6, -2.6, 1.2], [-5.6, -3.4, 2.2], [-5.4, -4.0, D]] },
  DT1: { path: [[-1.2, 1, 0], [-1.6, -0.6, 0.5], [-1.8, -1.6, 1.2], [-1.9, -2.0, 2.2], [-1.9, -2.3, D]] },
  DT2: { path: [[1.2, 1, 0], [1.6, -0.6, 0.5], [1.9, -1.6, 1.2], [2.0, -2.0, 2.2], [2.1, -2.3, D]] },
  DE2: { path: [[6.6, 1, 0], [6.2, -0.8, 0.5], [5.8, -2.4, 1.2], [5.7, -3.0, 2.2], [5.7, -3.4, D]] },
  M: { path: [[0, 4.5, 0], [0, 4.5, 0.35], [0.6, 6.6, 0.9], [1.6, 8.6, 1.5], [2.2, 9.0, 1.9], [2.4, 8.6, 2.4], [2.5, 8.4, D]] },
  LB1: { path: [[-4, 4, 0], [-4.4, 6.0, 0.8], [-4.4, 7.6, 1.6], [-4.0, 7.8, 2.4], [-3.6, 7.6, D]] },
  LB2: { path: [[4.2, 4, 0], [5.6, 4.4, 0.8], [7.6, 3.6, 1.6], [9.6, 3.4, 2.4], [10.4, 3.6, 2.8], [10.6, 3.8, D]] },
  S2: { path: [[5, 11, 0], [5.6, 12.4, 1.0], [6.4, 13.0, 2.0], [7.6, 11.0, 2.8], [8.2, 10.0, D]] },
  CB2: { path: [[12, 7, 0], [12.8, 9.6, 1.0], [13.0, 13.0, 2.0], [12.8, 15.2, 2.8], [12.6, 16.0, D]] },
  Z: { path: [[12, -2, 0], [12.4, 6.0, 1.0], [12.4, 12.6, 2.0], [12.2, 15.4, 2.8], [12.2, 16.4, D]], end: 'arrow' },
};

/** Huff's keys: the guards tell him run or pass. */
export const huffKeys: Play = {
  id: 'huff-keys',
  title: 'Sam Huff reading the guards, late 1950s',
  era: 1958,
  duration: D,
  toGain: 10,
  view: [-14, 15, -7, 17],
  variantLabel: 'The guards',
  players: [
    o('LE', 'E', [[-12, -1, 0], [-12, 6, 1.0], [-11, 12, 2.0], [-10, 15, D]], 'arrow'),
    o('LT', 'T', [[-3.6, -1, 0], [-3.8, -0.4, 0.4], [-3.2, -0.8, 1.0], [-2.6, -1.2, 1.8], [-2.2, -1.4, D]], 'none'),
    o('LG', 'G', [[-1.8, -1, 0], [-1.4, -2.0, 0.3], [2.0, -2.4, 0.8], [5.0, -1.4, 1.3], [6.4, 1.2, 1.7], [6.8, 2.4, 2.0], [6.9, 2.8, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [-0.8, 0.0, 0.4], [-0.9, 0.2, 1.6], [-1.2, 0.7, D]], 'block'),
    o('RG', 'G', [[1.8, -1, 0], [1.4, 0.0, 0.4], [1.3, 0.2, 1.6], [1.5, 0.7, D]], 'block'),
    o('RT', 'T', [[3.6, -1, 0], [3.8, 1.4, 0.6], [4.0, 3.0, 1.2], [4.2, 3.4, 2.2], [4.3, 3.6, D]], 'block'),
    o('RE', 'E', [[5.4, -1, 0], [5.8, 1.6, 0.5], [6.6, 4.2, 1.1], [7.6, 5.8, 1.8], [8.2, 6.4, 2.6], [8.4, 6.6, D]], 'block'),
    o('Z', 'FL', [[12, -2, 0], [12.2, 2.0, 0.8], [12.0, 4.0, 1.6], [11.8, 4.6, 2.4], [11.8, 5.0, D]], 'block'),
    o('QB', 'QB', [[0, -2.4, 0], [0.6, -3.2, 0.3], [0.4, -4.2, 0.8], [-0.2, -5.0, 1.6], [-0.8, -6.0, D]], 'none'),
    o('FB', 'FB', [[-1.8, -5.0, 0], [0.6, -5.2, 0.4], [3.4, -4.4, 0.9], [6.4, -2.6, 1.4], [8.4, 0.0, 1.9], [9.6, 2.6, 2.4], [10.1, 3.8, 2.8], [10.2, 4.2, D]]),
    o('HB', 'HB', [[1.8, -5.0, 0], [3.8, -3.4, 0.5], [5.4, -1.2, 1.0], [6.0, -0.2, 1.4], [6.3, 0.2, 2.2], [6.5, 0.5, D]], 'block'),
    d('DE1', 'E', [[-4.8, 1, 0], [-4.4, 0.6, 0.4], [-3.4, 0.0, 1.0], [-1.6, -0.6, 1.8], [-0.2, -0.6, D]]),
    d('DT1', 'T', [[-1.2, 1, 0], [-1.3, 1.0, 0.4], [-1.5, 1.2, 1.6], [-1.9, 1.8, D]]),
    d('DT2', 'T', [[1.2, 1, 0], [1.4, 0.9, 0.4], [1.5, 1.1, 1.6], [1.9, 1.7, D]]),
    d('DE2', 'E', [[6.6, 1, 0], [6.6, 1.0, 0.4], [6.8, 1.2, 1.6], [7.2, 1.8, D]]),
    d('LB1', 'L', [[-4, 4, 0], [-3.0, 4.0, 0.6], [-0.4, 4.6, 1.4], [3.0, 5.4, 2.2], [5.0, 5.8, D]]),
    d('M', 'M', [[0, 4.5, 0], [0, 4.5, 0.35], [2.4, 4.2, 0.9], [5.4, 4.4, 1.6], [8.2, 4.8, 2.4], [9.2, 5.0, 2.8], [9.4, 5.0, D]], true),
    d('LB2', 'L', [[4.2, 4, 0], [5.2, 4.0, 0.6], [6.4, 3.4, 1.4], [7.2, 3.2, 1.9], [7.4, 3.6, 2.4], [7.5, 3.8, D]]),
    d('CB1', 'C', [[-12, 7, 0], [-12.4, 9, 1.0], [-11.6, 13, 2.0], [-10.6, 15.6, D]]),
    d('CB2', 'C', [[12, 7, 0], [12.0, 6.4, 0.8], [11.4, 5.6, 1.8], [11.2, 5.8, 2.6], [11.0, 6.1, D]]),
    d('S1', 'S', [[-5, 11, 0], [-3, 10.4, 1.0], [1, 9, 2.0], [5, 7.6, D]]),
    d('S2', 'S', [[5, 11, 0], [6.0, 9.0, 1.0], [8.0, 7.0, 2.0], [9.4, 6.2, 2.8], [9.8, 6.0, D]]),
  ],
  ball: [SNAP, { t: 0.3, to: 'FB', air: 0.3 }],
  variants: [
    {
      id: 'pull',
      label: 'One pulls',
      result: 'The left guard pulled to the right, and Huff went with him at once, over the top of the blocks. Brown had to run wide to get outside the guard\'s block on the linebacker, and Huff met him from the inside after four yards.',
    },
    {
      id: 'set',
      label: 'Both set back',
      players: PASS,
      ball: [SNAP, { t: 2.0, to: 'FB', air: 0.5 }],
      result: 'Both guards stepped back to protect the quarterback, so Huff dropped straight back to the middle of the field and stood in the tight end\'s path at ten yards. The quarterback looked off the hook and threw short to Brown in the flat, where the outside linebacker tackled him for a gain of three.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'Huff, ringed, lines up four and a half yards off the ball over the center. At the snap he looks at the two guards in front of him, not at the ball.' },
    { t: 0.35, label: 'Key', text: 'A guard who pulls runs toward where the ball is going. Guards who step back are setting up to protect a passer.' },
    { t: 1.4, label: 'Fit', text: 'Huff has made his first steps from what the guards told him, before the back or the quarterback has shown anything.' },
  ],
  read: {
    t: 0.35,
    ask: 'You are Huff. Watch the two guards. Where do you go?',
    options: ['Flow with the pulling guard', 'Drop to the middle of the field'],
    answer: { pull: 0, set: 1 },
    why: {
      pull: ['Right: a pulling guard leads to the ball, so you go with him over the top.', 'A pulling guard means a run; dropping back leaves Brown room to turn the corner.'],
      set: ['Both guards are pass blocking; running to the sideline leaves the middle open behind you.', 'Right: guards stepping back mean a pass, so you get back to the middle zone.'],
    },
  },
};
