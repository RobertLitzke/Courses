// Lesson 20: the 3-4's fourth rusher. Three linemen and two outside
// linebackers stand on the line; before the snap the two linebackers look
// the same. At the snap one rushes and the other drops into coverage, and
// the running back, whose job in the protection is the fourth rusher, has
// to see which one is coming.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const QB: Key[] = [[0, -2.4, 0], [0, -7.4, 1.1], [0, -7.0, 1.6], [0.2, -6.8, 2.6]];
const X: Key[] = [[-14, -1, 0], [-14, 11, 1.4], [-13.4, 10, 1.7], [-12.6, 13.6, 2.6]];
const Z: Key[] = [[12, -2, 0], [12.4, 11, 1.4], [11.8, 10, 1.7], [11.2, 13.6, 2.6]];

export const fourthRusher: Play = {
  id: 'fourth-rusher',
  title: 'A 3-4 rushing four, with the left and then the right outside linebacker coming',
  era: 1980,
  duration: 2.6,
  toGain: 10,
  view: [-17, 17, -9, 17],
  variantLabel: 'The rusher',
  players: [
    o('X', 'X', X),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.0, 0.7]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-1.6, -2.2, 0.7]]),
    o('C', 'C', [[0, -1, 0], [0, -1.8, 0.7]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.6, -2.2, 0.7]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.0, 0.7]]),
    o('Y', 'Y', [[5.4, -1, 0], [5.6, 8, 1.1], [8.4, 9, 1.5], [9.6, 9.6, 2.6]]),
    o('QB', 'QB', QB, 'none'),
    o('H', 'H', [[-8, -2, 0], [-8, 9, 1.3], [-7.6, 18, 2.6]]),
    o('Z', 'Z', Z),
    o('RB', 'RB', [[0, -6, 0], [-2.4, -5.4, 0.5], [-4.2, -4.6, 0.95]], 'block'),
    d('LE', 'E', [[-4.2, 1, 0], [-4.2, -1.2, 0.7]]),
    d('NT', 'N', [[0, 1, 0], [0, -1.0, 0.7]]),
    d('RE', 'E', [[4.2, 1, 0], [4.2, -1.2, 0.7]]),
    d('LO', 'L', [[-6.8, 1.2, 0], [-6.6, -2.2, 0.6], [-4.8, -4.2, 0.95]], true),
    d('RO', 'L', [[7.6, 1.2, 0], [9.6, 4, 0.8], [10.8, 7.4, 1.6], [11.0, 9.4, 2.2]], true),
    d('LI', 'M', [[-2.2, 4.5, 0], [-4.4, 8.6, 1.2], [-5.4, 9.6, 2.0]]),
    d('RI', 'M', [[2.2, 4.5, 0], [3.6, 8.6, 1.2], [5.4, 9.4, 2.0]]),
    d('CL', 'C', [[-14, 7, 0], [-14.4, 12, 1.4], [-13.8, 11.4, 2.0]]),
    d('CR', 'C', [[12, 7, 0], [12.6, 12, 1.4], [12.0, 12.0, 2.0]]),
    d('SL', 'S', [[-6, 12, 0], [-7.4, 15.4, 1.4], [-8, 17, 2.2]]),
    d('SR', 'S', [[6, 12, 0], [5.0, 15.0, 1.4], [3.6, 16.4, 2.2]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.6, to: 'X', air: 0.4 }],
  variants: [
    {
      id: 'left',
      label: 'Left',
      result: 'The left outside linebacker came, the right one dropped into the flat. The back stepped left and met the rusher, and with four rushers blocked by six the quarterback had time to throw. With the left linebacker rushing, nobody was underneath on the left, and the split end\'s curl was caught there for a first down.',
    },
    {
      id: 'right',
      label: 'Right',
      players: {
        LO: { path: [[-6.8, 1.2, 0], [-9, 4, 0.8], [-10.4, 7, 1.6], [-11.2, 9.4, 2.2]] },
        RO: { path: [[7.6, 1.2, 0], [7.4, -2.0, 0.6], [5.0, -4.0, 0.95]] },
        RB: { path: [[0, -6, 0], [2.4, -5.4, 0.5], [4.4, -4.4, 0.95]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.6, to: 'Z', air: 0.4 }],
      result: 'This time the right outside linebacker came, from outside the tight end, and the left one dropped. The back saw it, stepped right and met him. The flanker\'s curl on the right, the side the rusher had left, was caught for a first down.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Three linemen and two outside linebackers, both ringed, standing on the line. Four will rush; the offense cannot tell which linebacker will be the fourth.' },
    { t: 0.3, label: 'Snap', text: 'The tackles take the ends, the center the nose tackle, and the guards look for the inside linebackers. The fourth rusher, whoever he is, belongs to the running back.' },
    { t: 0.6, label: 'Rush', text: 'One outside linebacker comes; the other turns and runs to the flat.' },
  ],
  read: {
    t: 0.35,
    ask: 'You are the running back. One ringed linebacker is rushing. Who do you block?',
    options: ['Step left and take the left linebacker', 'Step right and take the right linebacker', 'Nobody is coming: run your route'],
    answer: { left: 0, right: 1 },
    why: {
      left: ['Right: he is coming off the left edge, and the right one is dropping.', 'He is turning to run to the flat; you would block air while the left one hits the quarterback.', 'One of them is coming; release and the quarterback is sacked from the blind side.'],
      right: ['He has turned to drop; the rusher is on the right, outside the tight end.', 'Right: the right one is coming and the left one is dropping.', 'One of them is coming; release and the quarterback is sacked.'],
    },
  },
};
