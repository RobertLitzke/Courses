// Lesson 29: the wide zone. Under center, two tight ends, the back seven
// yards deep. Every lineman steps right together and blocks whoever is in
// his path; the back aims outside the right tackle and reads the defense
// as he goes. If the edge is reached and the defense is slow, he bounces
// outside; if the defense flows hard with the line, he cuts back behind it.
// The quarterback hands off and fakes a bootleg the other way.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const SNAP = { t: 0, to: 'QB', air: 0.1 };

export const wideZone: Play = {
  id: 'wide-zone',
  title: 'The wide zone to the right: bounce or cut back',
  era: 1998,
  duration: 2.6,
  toGain: 10,
  view: [-17, 17, -9, 14],
  variantLabel: 'The defense',
  players: [
    o('X', 'X', [[-14, -1, 0], [-14, 3, 0.6], [-13.6, 5, 1.2], [-13.4, 5.6, 2.6]], 'block'),
    o('U', 'U', [[-5.4, -1, 0], [-4.8, -0.2, 0.5], [-4.0, 0.0, 1.0], [-3.2, 0.2, 1.6], [-2.6, 0.6, 2.6]], 'block'),
    o('LT', 'LT', [[-3.6, -1, 0], [-2.6, -0.6, 0.5], [-1.6, 0.4, 1.0], [-1.2, 1.0, 1.6], [-1.0, 1.4, 2.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-0.8, -0.6, 0.5], [0.2, 0.4, 1.0], [0.6, 1.4, 1.6], [0.8, 2, 2.6]]),
    o('C', 'C', [[0, -1, 0], [1.0, -0.6, 0.5], [2.0, 0.4, 1.0], [2.4, 1.8, 1.6], [2.6, 2.6, 2.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.8, -0.6, 0.5], [3.6, 0.2, 1.0], [4.0, 1.0, 1.6], [4.2, 1.4, 2.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.6, -0.4, 0.5], [5.2, 1.2, 1.0], [5.2, 2.4, 1.6], [5.4, 2.8, 2.6]]),
    o('Y', 'Y', [[5.4, -1, 0], [6.8, -0.4, 0.5], [7.4, 0.4, 1.0], [7.0, 1.2, 1.6], [6.6, 1.6, 2.6]], 'block'),
    o('QB', 'QB', [[0, -2.4, 0], [1.2, -3.6, 0.4], [2.2, -4.2, 0.6], [1.0, -5.0, 1.0], [-2.0, -5.4, 1.6], [-4.6, -4.8, 2.2], [-6.0, -4.0, 2.6]], 'none'),
    o('RB', 'RB', [[0, -7, 0], [1.6, -6.2, 0.4], [3.6, -4.4, 0.8], [4.6, -2.6, 1.1], [6.4, -0.6, 1.4], [8.4, 2.6, 1.8], [9.4, 7, 2.3], [9.8, 9.6, 2.6]]),
    o('Z', 'Z', [[12, -1, 0], [12, 3, 0.6], [11.6, 5, 1.2], [11.2, 5.6, 2.6]], 'block'),
    d('LE', 'E', [[-5, 1, 0], [-4.4, 0.8, 0.5], [-3.6, 0.6, 1.0], [-2.8, 0.8, 1.6], [-2.0, 1.4, 2.6]]),
    d('LDT', 'T', [[-1.5, 1, 0], [-0.8, 1.2, 0.5], [0.0, 1.6, 1.0], [0.4, 2.2, 1.6], [0.6, 2.8, 2.6]]),
    d('RDT', 'T', [[2.2, 1, 0], [2.8, 1.2, 0.5], [3.4, 1.6, 1.0], [3.8, 2.0, 1.6], [4.0, 2.4, 2.6]]),
    d('RE', 'E', [[6.6, 1, 0], [6.8, 0.4, 0.5], [6.6, 0.8, 1.0], [6.0, 1.4, 1.6], [5.6, 1.8, 2.6]], true),
    d('W', 'W', [[-4, 4.5, 0], [-3, 4.6, 0.6], [-1.6, 5.0, 1.2], [0.6, 5.8, 1.8], [3.6, 7.4, 2.4], [4.8, 8.2, 2.6]]),
    d('M', 'M', [[0, 4.5, 0], [0.8, 4.8, 0.6], [2.0, 5.2, 1.2], [4.0, 5.4, 1.6], [6.6, 6.8, 2.1], [8.4, 8.6, 2.6]]),
    d('S', 'S', [[6, 4.5, 0], [5.8, 3.8, 0.6], [5.4, 3.0, 1.2], [5.6, 3.2, 1.8], [6.4, 4.6, 2.6]]),
    d('CL', 'C', [[-14, 7, 0], [-14, 6, 0.6], [-13.6, 6.4, 1.2], [-13.2, 7, 2.6]]),
    d('CR', 'C', [[12, 7, 0], [12, 6, 0.6], [11.6, 6.4, 1.2], [11.0, 7.0, 2.6]]),
    d('SS', '$', [[5, 11, 0], [5.6, 10.4, 0.8], [7.4, 9.6, 1.6], [9.0, 9.6, 2.2], [9.6, 9.8, 2.6]]),
    d('FS', 'F', [[-4, 12, 0], [-2.4, 11.6, 0.8], [1.0, 11, 1.6], [5, 10.4, 2.2], [7, 10.4, 2.6]]),
  ],
  ball: [SNAP, { t: 0.6, to: 'RB' }],
  variants: [
    {
      id: 'bounce',
      label: 'Slow',
      result: 'The tight end got his head outside the ringed end and turned him in, and the linebackers were slow to flow. The back saw the edge open, bounced outside the tight end, and ran for ten yards before the strong safety caught him.',
    },
    {
      id: 'cutback',
      label: 'Flows fast',
      players: {
        RE: { path: [[6.6, 1, 0], [7.6, 0.4, 0.5], [8.4, 0.2, 1.0], [8.2, 0.6, 1.6], [7.2, 1.6, 2.2], [5.0, 3.0, 2.6]] },
        Y: { path: [[5.4, -1, 0], [6.8, -0.4, 0.5], [7.6, -0.2, 1.0], [7.6, 0.2, 1.6], [7.2, 0.6, 2.6]] },
        LDT: { path: [[-1.5, 1, 0], [-0.4, 1.4, 0.5], [1.2, 1.8, 1.0], [2.4, 2.4, 1.6], [2.2, 3.4, 2.6]] },
        W: { path: [[-4, 4.5, 0], [-2, 4.6, 0.5], [1.0, 4.4, 1.0], [3.4, 4.0, 1.4], [2.6, 5.0, 1.9], [0.6, 7.0, 2.6]] },
        M: { path: [[0, 4.5, 0], [2.4, 4.2, 0.5], [5.0, 3.6, 1.0], [6.6, 3.4, 1.4], [5.0, 4.8, 1.9], [2.0, 7.0, 2.6]] },
        S: { path: [[6, 4.5, 0], [7.4, 3.6, 0.6], [8.6, 3.0, 1.2], [8.0, 4.0, 1.8], [5.6, 6.2, 2.6]] },
        FS: { path: [[-4, 12, 0], [-3.4, 11, 0.8], [-2.2, 9.4, 1.6], [-1.4, 8.0, 2.2], [-1.0, 7.6, 2.6]] },
        SS: { path: [[5, 11, 0], [5.8, 10, 0.8], [5.0, 9.2, 1.6], [2.4, 8.6, 2.2], [0.6, 8.4, 2.6]] },
        RB: { path: [[0, -7, 0], [1.6, -6.2, 0.4], [3.6, -4.4, 0.8], [4.6, -2.6, 1.1], [3.6, -1.6, 1.3], [2.0, -0.6, 1.55], [0.0, 1.4, 1.85], [-0.8, 4, 2.15], [-1.0, 6.4, 2.45], [-1.0, 7.2, 2.6]] },
      },
      result: 'This time the ringed end widened and held the edge, and every linebacker raced to the right with the line. The back planted his foot at the aiming point and cut back behind them, between the left tackle and the left guard, and the free safety met him seven yards downfield.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Two tight ends, the back seven yards deep. Every lineman will step to the right at the snap and block whoever is in his path.' },
    { t: 0.6, label: 'Handoff', text: 'The quarterback hands off and fakes a bootleg to the left. The back aims for a point just outside the right tackle.' },
    { t: 1.0, label: 'Cut', text: 'Near the aiming point the back reads the ringed end and the linebackers, then makes one cut.' },
  ],
  read: {
    t: 1.05,
    ask: 'You are the back, a step from the aiming point outside the right tackle. Where do you go?',
    options: ['Bounce it outside the tight end', 'Cut back behind the flow, through the left side', 'Run straight into the line at the aiming point'],
    answer: { bounce: 0, cutback: 1 },
    why: {
      bounce: ['Right: the end has been turned in and the linebackers are late, so the edge is yours.', 'The linebackers have not flowed past you; cutting back runs into them.', 'The tight end has sealed the end inside, which piles bodies at the aiming point. The room is outside.'],
      cutback: ['The end is holding the edge wide, with linebackers coming at you; bouncing runs into all of them.', 'Right: everyone has flowed right with the line, so the space is behind them.', 'The linebackers are arriving at the aiming point; the space is behind them.'],
    },
  },
};
