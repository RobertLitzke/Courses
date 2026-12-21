// Lesson 22: Air Coryell's seam and dig against two deep safeties. Kellen
// Winslow, the tight end, runs straight up the seam; the flanker runs a deep
// dig, an in-cut at about sixteen yards. The right safety cannot cover both:
// if he carries the tight end deep, the dig opens under him; if he drives
// down on the dig, the seam opens behind him.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const seamDig: Play = {
  id: 'seam-dig',
  title: 'The tight end up the seam and the flanker on a deep dig, against two deep safeties',
  era: 1980,
  duration: 2.8,
  toGain: 10,
  view: [-17, 17, -9, 27],
  variantLabel: 'The safety',
  players: [
    o('X', 'X', [[-13, -1, 0], [-13.4, 9, 1.1], [-13.6, 20, 2.4], [-13.7, 24, 2.8]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.6, 0.7], [-4.0, -3.0, 1.6], [-2.8, -4.4, 2.8]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.0, -2.4, 0.7], [-1.8, -3.0, 2.8]]),
    o('C', 'C', [[0, -1, 0], [0, -2.2, 0.7], [0.2, -2.8, 1.8], [0.6, -3.4, 2.8]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.0, -2.4, 0.7], [1.8, -3.0, 2.8]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.6, 0.7], [4.0, -3.0, 1.6], [3.0, -4.6, 2.8]]),
    o('Y', 'Y', [[5.4, -1, 0], [6.0, 10, 1.2], [6.4, 22, 2.4], [6.6, 26, 2.8]]),
    o('QB', 'QB', [[0, -2.4, 0], [0, -7.8, 1.2], [0, -7.4, 1.6], [0.2, -7.0, 2.8]], 'none'),
    o('FB', 'FB', [[1.8, -5.2, 0], [2.6, -4.0, 0.6], [3.0, -4.4, 2.8]], 'block'),
    o('HB', 'HB', [[-2.4, -5.2, 0], [-5.0, -3.6, 0.8], [-8.0, -0.4, 1.6], [-9.4, 1.6, 2.1], [-10.0, 3.4, 2.8]]),
    o('Z', 'Z', [[12, -2, 0], [12.4, 10, 1.2], [12.2, 15, 1.6], [8.0, 16, 2.0], [4.0, 16.4, 2.4], [1.0, 17, 2.8]]),
    d('LE', 'E', [[-5, 1, 0], [-5.6, -2.8, 0.9], [-4.6, -3.6, 1.6], [-3.2, -5.0, 2.8]]),
    d('LDT', 'T', [[-1.5, 1, 0], [-1.8, -1.4, 0.8], [-1.4, -2.0, 2.8]]),
    d('RDT', 'T', [[2.2, 1, 0], [2.0, -1.4, 0.8], [1.6, -2.0, 2.8]]),
    d('RE', 'E', [[6.6, 1, 0], [6.0, -2.8, 0.9], [4.8, -3.8, 1.6], [3.4, -5.2, 2.8]]),
    d('W', 'W', [[-4, 4.5, 0], [-6.4, 8.6, 1.2], [-7.6, 9.4, 2.0], [-9.0, 6.4, 2.8]]),
    d('M', 'M', [[0, 4.5, 0], [1.6, 10, 1.2], [2.0, 12, 2.0], [2.6, 13.4, 2.8]]),
    d('S', 'S', [[6, 4.5, 0], [8.0, 9.0, 1.2], [8.6, 10.6, 2.0], [7.6, 12.0, 2.8]]),
    d('CL', 'C', [[-13, 6, 0], [-13.6, 5.0, 0.6], [-12.6, 3.6, 1.6], [-11.2, 3.2, 2.8]]),
    d('CR', 'C', [[12, 6, 0], [12.6, 5.0, 0.6], [13.0, 4.0, 1.4], [12.4, 5.6, 2.8]]),
    d('SL', 'S', [[-8, 13, 0], [-10, 18, 1.6], [-11.4, 22, 2.4], [-11.8, 24, 2.8]]),
    d('SR', 'S', [[8, 13, 0], [7.6, 16, 1.2], [7.2, 21, 2.2], [7.0, 24, 2.8]], true),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.75, to: 'Z', air: 0.5 }],
  variants: [
    {
      id: 'carry',
      label: 'Carries the seam',
      result: 'The safety turned and ran with Winslow up the seam. That left nobody over the middle linebacker, and the flanker crossed into the space the safety had left, sixteen yards downfield, as the ball arrived.',
    },
    {
      id: 'drive',
      label: 'Drives on the dig',
      players: {
        SR: { path: [[8, 13, 0], [8.6, 14.4, 1.0], [9.0, 15.2, 1.6], [7.0, 16.2, 2.1], [5.0, 16.6, 2.8]] },
        Z: { path: [[12, -2, 0], [12.4, 10, 1.2], [12.2, 15, 1.6], [8.0, 16, 2.0], [5.6, 16.2, 2.4], [3.4, 16.8, 2.8]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.75, to: 'Y', air: 0.65 }],
      result: 'The safety saw the flanker break inside and came down hard to meet him. Winslow kept running up the seam behind him, the other safety was on the far side with the split end, and the ball dropped over Winslow\'s shoulder 22 yards downfield.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Two safeties deep, the right one ringed. Winslow, the tight end, will run straight up the seam; the flanker, Joiner, runs a deep dig across the middle.' },
    { t: 1.2, label: 'Stretch', text: 'Winslow is past the linebackers and heading deep, and the flanker is planting to cut inside at sixteen yards. Both routes are in the ringed safety\'s half of the field.' },
    { t: 1.75, label: 'Throw', text: 'Fouts sets at the end of his seven-step drop. Watch the safety, then throw to whoever he left.' },
  ],
  read: {
    t: 1.6,
    ask: 'You are the quarterback. Watch the ringed safety. Who is open?',
    options: ['Winslow up the seam', 'The flanker on the dig', 'The halfback in the flat'],
    answer: { carry: 1, drive: 0 },
    why: {
      carry: ['The safety is running with him stride for stride.', 'Right: the safety went deep with Winslow, so the dig has the space under him.', 'Open for three yards; the dig is open for sixteen.'],
      drive: ['Right: the safety came down on the dig, and Winslow is alone behind him.', 'The safety is driving on him; the ball would arrive with the safety.', 'Open for three yards; Winslow is open for twenty.'],
    },
  },
};
