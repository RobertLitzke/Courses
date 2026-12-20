// Lesson 27: Smash against the Tampa 2. Two deep safeties, the middle
// linebacker running down the middle with the tight end's seam, and the
// cornerbacks squatting short. On the right the flanker runs a six-yard
// hitch and the slot a corner route behind it: a high-low on the ringed
// cornerback. If he sits on the hitch, the corner route is open in front of
// the deep safety; if he sinks under the corner route, the hitch is open.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const smash: Play = {
  id: 'smash',
  title: 'Smash against the Tampa 2: the corner squats, then sinks',
  era: 2006,
  duration: 2.6,
  toGain: 6,
  view: [-17, 17, -9, 17],
  variantLabel: 'The corner',
  players: [
    o('X', 'X', [[-14, -1, 0], [-13.8, 4, 0.6], [-13.6, 10, 1.3], [-13.4, 15, 2.0], [-13.2, 16.6, 2.6]]),
    o('Y', 'Y', [[-5.4, -1, 0], [-4.6, 5, 0.7], [-3.2, 11, 1.3], [-2.4, 15, 1.9], [-2.2, 16.6, 2.6]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.4, -2.0, 0.6], [-4.8, -2.6, 1.4], [-4.4, -3.0, 2.0], [-4.8, -3.2, 2.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-1.8, -2.0, 0.5], [-1.4, -2.6, 1.4], [-2.0, -3.0, 2.0], [-1.6, -3.4, 2.6]]),
    o('C', 'C', [[0, -1, 0], [0, -1.9, 0.5], [0.5, -2.5, 1.4], [-0.2, -2.9, 2.0], [0.3, -3.3, 2.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.8, -2.0, 0.5], [1.4, -2.6, 1.4], [2.0, -3.0, 2.0], [1.6, -3.4, 2.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.4, -2.0, 0.6], [4.8, -2.6, 1.4], [4.4, -3.0, 2.0], [4.8, -3.2, 2.6]]),
    o('QB', 'QB', [[0, -2.4, 0], [0, -7.4, 1.0], [0, -7.0, 1.25], [0.6, -6.6, 1.9], [1.2, -6.2, 2.6]], 'none'),
    o('RB', 'RB', [[-1.8, -5.6, 0], [-2.6, -4.4, 0.6], [-3.6, -3.6, 1.1], [-6, -1, 1.7], [-7.6, 1.4, 2.6]]),
    o('H', 'H', [[8, -2, 0], [8.2, 4, 0.7], [8.6, 9, 1.2], [10.8, 11.8, 1.6], [12.8, 13.6, 2.0], [13.6, 14.4, 2.2], [14.4, 15.2, 2.6]]),
    o('Z', 'Z', [[14, -1, 0], [14.2, 4, 0.6], [14.2, 6.2, 0.95], [13.8, 5.8, 1.2], [14.2, 7, 1.8], [14.8, 9.6, 2.6]]),
    d('LE', 'E', [[-5, 1, 0], [-5.2, -1.4, 0.6], [-5.4, -2.2, 1.4], [-5.0, -2.8, 2.0], [-5.4, -3.0, 2.6]]),
    d('LDT', 'T', [[-1.2, 1, 0], [-1.0, -0.9, 0.5], [-0.8, -1.5, 1.4], [-1.4, -1.9, 2.0], [-1.0, -2.3, 2.6]]),
    d('RDT', 'T', [[1.8, 1, 0], [1.6, -0.9, 0.5], [1.4, -1.5, 1.4], [2.0, -1.9, 2.0], [1.6, -2.3, 2.6]]),
    d('RE', 'E', [[5, 1, 0], [5.2, -1.4, 0.6], [5.4, -2.2, 1.4], [5.0, -2.8, 2.0], [5.4, -3.0, 2.6]]),
    d('W', 'W', [[-4, 4.5, 0], [-5.4, 7.4, 0.9], [-6, 8.6, 1.6], [-5.4, 9, 2.6]]),
    d('M', 'M', [[0, 5, 0], [-0.6, 8, 0.6], [-1.6, 12, 1.2], [-2, 15, 1.8], [-1.8, 16, 2.6]]),
    d('S', 'S', [[4, 4.5, 0], [6, 7.4, 0.9], [7.6, 8.6, 1.6], [9.8, 9.6, 2.2], [11.4, 10.6, 2.6]]),
    d('CL', 'C', [[-14, 5, 0], [-13.6, 4, 0.5], [-13.2, 7, 1.2], [-12.2, 9, 2.0], [-11.6, 10, 2.6]]),
    d('SL', '$', [[-6, 13, 0], [-8, 14.6, 0.9], [-10, 15.6, 1.6], [-11, 16, 2.6]]),
    d('SR', 'F', [[6, 13, 0], [7.4, 14.6, 0.9], [9, 15.2, 1.6], [11.4, 15.4, 2.2], [13.0, 15.0, 2.6]]),
    d('CR', 'C', [[14, 5, 0], [14, 5.2, 0.5], [13.6, 5.6, 1.0], [13.2, 6.0, 1.5], [13.8, 8.4, 2.0], [14.8, 11.4, 2.6]], true),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.25, to: 'H', air: 0.95 }],
  variants: [
    {
      id: 'squat',
      label: 'Squats',
      result: 'The cornerback sat on the hitch, as a Cover 2 corner is taught to, and the slot receiver\'s corner route came open behind him, toward the sideline and in front of the deep safety, who was still too far inside. The ball dropped in near the sideline fifteen yards downfield.',
    },
    {
      id: 'sink',
      label: 'Sinks',
      players: {
        CR: { path: [[14, 5, 0], [14.2, 6, 0.5], [14.4, 9, 1.1], [15, 12, 1.7], [15, 11.6, 2.1], [15, 10.4, 2.6]] },
        Z: { path: [[14, -1, 0], [14.2, 4, 0.6], [14.2, 6.2, 0.95], [13.8, 5.8, 1.2], [13.8, 5.8, 1.9], [14.6, 8.4, 2.3], [15, 9.8, 2.6]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.15, to: 'Z', air: 0.75 }],
      result: 'This time the cornerback backed up under the corner route, taking it away, and the flanker\'s hitch was open in front of him. The quarterback threw it on time, and the corner came back down to tackle after a gain of ten.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Two deep safeties and cornerbacks five yards off: Cover 2. On the right, the flanker will run a hitch and the slot receiver a corner route behind it.' },
    { t: 0.5, label: 'Middle', text: 'The middle linebacker turns and runs down the middle with the tight end. That is the Tampa 2: he covers the hole between the safeties.' },
    { t: 0.9, label: 'Read', text: 'The quarterback watches only the ringed cornerback. He cannot cover both the hitch and the corner route.' },
  ],
  read: {
    t: 0.95,
    ask: 'You are the quarterback, at the top of your drop. Watch the ringed cornerback. Where does the ball go?',
    options: ['The corner route, over him', 'The hitch, in front of him', 'The tight end\'s seam, down the middle'],
    answer: { squat: 0, sink: 1 },
    why: {
      squat: ['Right: he is sitting on the hitch, so the corner route is open behind him and in front of the deep safety.', 'He is sitting right on the hitch; throw it and he breaks on the ball.', 'The middle linebacker is running with the tight end, which is the whole point of the Tampa 2.'],
      sink: ['He has backed up under the corner route and would be in the throw\'s path.', 'Right: he has sunk under the corner route, so the hitch is open in front of him.', 'The middle linebacker is running down the seam with him.'],
    },
  },
};
