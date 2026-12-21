// Lesson 13: the modern T. The quarterback stands under the center, three
// backs line up side by side behind him, and one of them can go in motion
// before the snap. The counter sends the motion man and a halfback right,
// draws the linebackers after them, and hands to the fullback going left.
// The second play stops in the middle of the motion and asks the reader to
// tell man coverage from zone by who follows the man in motion.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

/** The right halfback's motion: from beside the fullback out toward the right sideline, still moving at the snap. */
const MOTION: Key[] = [[2.6, -5.2, -1.6], [6.0, -4.6, -0.8], [9.0, -3.6, 0]];

/** A 6-2 against the T: `from` is when defenders who move before the snap start moving. */
const sixTwo = (from: number, moves: Record<string, Key[]> = {}): PlayerDef[] => {
  const base: [string, string, number, number][] = [
    ['D1', 'E', -6.4, 1], ['D2', 'T', -3.0, 1], ['D3', 'G', -0.9, 1], ['D4', 'G', 0.9, 1], ['D5', 'T', 3.0, 1], ['D6', 'E', 6.4, 1],
    ['LB1', 'L', -1.8, 4], ['LB2', 'L', 1.8, 4], ['HL', 'H', -9, 7.5], ['HR', 'H', 9, 7.5], ['S', 'S', 0, 13],
  ];
  return base.map(([id, label, x, y]) => d(id, label, [[x, y, (moves[id]?.[0][2] ?? 0) < 0 ? from : 0], ...(moves[id] ?? [])]));
};

export const tCounter: Play = {
  id: 't-counter',
  title: 'The T-formation counter, with a halfback in motion',
  era: 1940,
  motion: 1.6,
  duration: 2.8,
  toGain: 10,
  view: [-14, 16, -8, 20],
  players: [
    o('LE', 'E', [[-5.4, -1, 0], [-6.0, 0.2, 0.5]], 'block'),
    o('LT', 'LT', [[-3.6, -1, 0], [-3.8, 0.4, 0.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-1.6, 0.4, 0.4], [-0.6, 3.4, 1.0]]),
    o('C', 'C', [[0, -1, 0], [-0.7, 0.2, 0.5]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.0, 0.2, 0.5]]),
    o('RT', 'RT', [[3.6, -1, 0], [3.0, 0.2, 0.5]]),
    o('RE', 'E', [[5.4, -1, 0], [6.0, 0.2, 0.5]], 'block'),
    o('QB', 'QB', [[0, -2.4, 0], [0.5, -3.1, 0.3], [-0.2, -3.4, 0.6], [-0.8, -4.8, 1.2]], 'none'),
    o('LH', 'LH', [[-2.6, -5.2, 0], [1.6, -4.6, 0.5], [6.0, -3.4, 1.0], [9.0, 0.0, 1.6]]),
    o('FB', 'FB', [[0, -5.2, 0], [-0.6, -3.6, 0.5], [-1.8, -1.4, 0.8], [-2.2, 2.0, 1.1], [-2.8, 7.4, 1.6], [-4.0, 14.0, 2.4], [-4.4, 17.6, 2.8]]),
    o('RH', 'RH', [...MOTION, [11.4, 4.0, 1.0], [12.0, 12.0, 2.2]]),
    ...sixTwo(-1.6, {
      D2: [[-3.6, 1.6, 0.8]],
      D3: [[-0.4, 1.2, 0.6]],
      LB1: [[0.6, 3.6, 0.6], [1.4, 3.4, 0.9], [-0.6, 4.6, 1.6]],
      LB2: [[3.0, 4.0, -0.4], [4.6, 3.0, 0.9], [5.4, 2.6, 1.3]],
      HR: [[11.6, 7.4, -0.2], [12.0, 9.0, 1.2], [12.2, 11.0, 2.2]],
      HL: [[-8.0, 9.0, 0.8], [-5.4, 12.6, 2.0], [-4.8, 17.4, 2.8]],
      S: [[1.2, 11.6, 0.8], [-1.6, 13.0, 1.8], [-3.6, 16.6, 2.8]],
    }),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.55, to: 'FB' }],
  beats: [
    { t: -1.6, label: 'Motion', text: 'Before the snap the right halfback turns and jogs toward the sideline. Under the rules he must move parallel to the line or away from it. The defensive halfback on that side widens with him.' },
    { t: 0, label: 'Snap', text: 'The quarterback takes the ball from the center, turns and holds it out to the left halfback, who is running right as if on a sweep.' },
    { t: 0.55, label: 'Handoff', text: 'The fake goes to the halfback, the ball goes to the fullback, who has stepped left. Both linebackers have taken a step toward the fake.' },
    { t: 1.1, label: 'Hole', text: 'The left guard climbs to the linebacker, the tackle drives his man outside, and the fullback goes straight through the gap between them.' },
  ],
  result: 'The motion pulled one defender wide, the fake pulled the linebackers right, and the fullback went the other way. Only the far halfback and the safety were left to chase him, eighteen yards downfield.',
};

/** Lesson 13's second play: who follows the man in motion. */
export const motionTells: Play = {
  id: 'motion-tells',
  title: 'Man or zone: who follows the man in motion',
  era: 1940,
  motion: 2.0,
  duration: 1.4,
  view: [-14, 16, -8, 16],
  variantLabel: 'The coverage',
  players: [
    o('LE', 'E', [[-5.4, -1, 0], [-5.4, 3.6, 0.8], [-2.0, 7.4, 1.4]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-3.8, -2.0, 0.6], [-3.9, -2.5, 1.4]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-1.9, -2.1, 0.6], [-1.9, -2.6, 1.4]]),
    o('C', 'C', [[0, -1, 0], [0, -2.0, 0.6], [0.1, -2.5, 1.4]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.9, -2.1, 0.6], [2.0, -2.6, 1.4]]),
    o('RT', 'RT', [[3.6, -1, 0], [3.8, -2.0, 0.6], [3.9, -2.5, 1.4]]),
    o('RE', 'E', [[5.4, -1, 0], [5.8, 6.0, 0.9], [7.0, 10.0, 1.4]]),
    o('QB', 'QB', [[0, -2.4, 0], [0, -6.0, 1.0], [0.1, -6.5, 1.4]], 'none'),
    o('LH', 'LH', [[-2.6, -5.2, 0], [-3.4, -3.4, 0.6], [-3.7, -3.8, 1.4]], 'block'),
    o('FB', 'FB', [[0, -5.2, 0], [1.4, -3.8, 0.6], [1.8, -4.2, 1.4]], 'block'),
    o('RH', 'RH', [[2.6, -5.2, -2.0], [6.0, -4.6, -1.2], [10.0, -3.2, -0.2], [11.0, -3.0, 0], [13.0, 2.0, 0.8], [13.6, 5.0, 1.4]]),
    ...sixTwo(-2.0, {
      LB2: [[1.8, 4, -1.4], [6.0, 4.2, -0.6], [10.4, 4.0, 0], [12.6, 4.6, 1.0], [13.0, 6.4, 1.4]],
      LB1: [[-1.8, 4, 0], [-2.4, 6.0, 1.0]],
      D1: [[-5.6, -1.0, 1.0], [-5.2, -2.0, 1.4]],
      D2: [[-3.2, -0.4, 1.0], [-3.0, -0.9, 1.4]],
      D5: [[3.4, -0.4, 1.0]],
      D6: [[5.8, -1.0, 1.0], [5.4, -1.8, 1.4]],
    }),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }],
  variants: [
    {
      id: 'man',
      label: 'Man',
    },
    {
      id: 'zone',
      label: 'Zone',
      players: {
        LB2: { path: [[1.8, 4, 0], [3.4, 5.6, 1.0], [4.4, 6.6, 1.4]] },
        HR: { path: [[9, 7.5, -1.4], [12.4, 6.4, -0.2], [12.6, 6.4, 0], [13.2, 5.0, 1.0]] },
        S: { path: [[0, 13, -1.4], [5.0, 12.6, -0.2], [6.4, 12.4, 1.0]] },
        HL: { path: [[-9, 7.5, -1.4], [-4.0, 11.0, -0.2], [-2.6, 12.0, 1.0]] },
      },
    },
  ],
  beats: [
    { t: -2.0, label: 'Motion', text: 'The right halfback goes in motion toward the right sideline. Watch the defense, not him: whoever moves with him tells the quarterback what coverage is coming.' },
    { t: 0, label: 'Snap', text: 'At the snap the motion man turns upfield on the outside, and the quarterback drops to throw.' },
  ],
  read: {
    t: -0.5,
    ask: 'Stop the motion here. You are the quarterback. Is the defense in man or zone?',
    options: ['Man: a linebacker is following him', 'Zone: the deep backs are sliding over'],
    answer: { man: 0, zone: 1 },
    why: {
      man: ['Right: the right linebacker ran all the way across with him, so each defender is matched to one receiver.', 'The deep backs stayed where they were. The one who moved was a linebacker, following his man.'],
      zone: ['Nobody followed him across; the linebacker stayed in the middle.', 'Right: no one ran with him, but the halfback, safety and far halfback each slid one spot toward the motion. They are guarding areas.'],
    },
  },
};
