// Lesson 4: curl-flat, a high-low stretch on one defender. From the shotgun
// the outside receiver runs a curl at about ten yards and the slot runs to
// the flat. The nickel back (the flat defender in Cover 3) cannot cover
// both; the quarterback watches him and throws to whichever receiver he
// leaves.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const H_ROUTE: Key[] = [[9, -2, 0], [11.4, 0.4, 0.7], [15, 1.5, 1.4]];
const Z_ROUTE: Key[] = [[14, -2, 0], [14, 9.2, 1.3], [13.2, 8.2, 1.6]];

export const curlFlat: Play = {
  id: 'curl-flat',
  title: 'Curl-flat against Cover 3, the quarterback reading the flat defender',
  duration: 2.8,
  toGain: 7,
  view: [-16, 17, -8, 15],
  variantLabel: 'The flat defender',
  players: [
    o('X', 'X', [[-14, -1, 0], [-14, 14, 2.6]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.4, -2.2, 0.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.0, -2.2, 0.6]]),
    o('C', 'C', [[0, -1, 0], [0, -2.0, 0.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.0, -2.2, 0.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.4, -2.2, 0.6]]),
    o('Y', 'Y', [[5.4, -1, 0], [6.0, -1.6, 0.6]], 'block'),
    o('H', 'H', H_ROUTE),
    o('Z', 'Z', Z_ROUTE),
    o('QB', 'QB', [[0, -5, 0], [0, -6.4, 0.7], [0, -5.9, 1.2]], 'none'),
    o('RB', 'RB', [[-1.5, -5, 0], [-2.4, -3.4, 0.7]], 'block'),
    d('LE', 'E', [[-5, 1, 0], [-5.6, -1.6, 0.9]]),
    d('LT2', 'T', [[-1.5, 1, 0], [-1.9, -0.5, 0.8]]),
    d('RT2', 'T', [[2.2, 1, 0], [2.0, -0.5, 0.8]]),
    d('RE', 'E', [[6.6, 1, 0], [6.2, -0.4, 0.9]]),
    d('W', 'W', [[-3, 4.5, 0], [-4.5, 8.5, 1.2]]),
    d('M', 'M', [[1, 4.5, 0], [4.5, 8.5, 1.2]]),
    d('N', 'N', [[9.5, 4.5, 0], [10.6, 6.0, 0.7], [12.2, 7.2, 1.3], [12.6, 7.4, 1.8], [14.6, 3.6, 2.6]], true),
    d('SS', '$', [[-8, 6, 0], [-11, 5, 1.2]]),
    d('CL', 'C', [[-14, 7, 0], [-14, 14, 2.4]]),
    d('CR', 'C', [[14, 7, 0], [14.6, 12.8, 1.4], [14.2, 13, 2.2]]),
    d('FS', 'F', [[0, 13, 0], [1, 14, 1.4]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.25 }, { t: 1.35, to: 'H', air: 0.45 }],
  variants: [
    {
      id: 'sinks',
      label: 'Sinks',
      players: { H: { path: [...H_ROUTE, [15.2, 1.6, 1.8], [15.6, 4.8, 2.6]] } },
      result: 'The nickel back sank under the curl, so the slot in the flat was alone. The quarterback threw it to him, and he turned up the sideline for five yards before the nickel back could get back down to him.',
    },
    {
      id: 'widens',
      label: 'Widens',
      players: {
        N: { path: [[9.5, 4.5, 0], [11.6, 3.0, 0.7], [14.0, 2.0, 1.3], [14.4, 1.9, 1.8], [13.6, 6.4, 2.6]] },
        Z: { path: [...Z_ROUTE, [13.2, 8.3, 1.85], [13.6, 10.6, 2.6]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.25 }, { t: 1.35, to: 'Z', air: 0.5 }],
      result: 'The nickel back jumped the flat route, so the curl behind him was open. The ball arrived as the receiver turned, ten yards downfield, and the deep corner made the tackle after two more.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Third and 7. On the right, the outside receiver (Z) runs a curl: ten yards up, then a turn back toward the quarterback. The slot (H) runs to the flat, near the sideline. The nickel back, ringed, is the one defender between them.' },
    { t: 0.25, label: 'Drop', text: 'The quarterback takes three steps back from the shotgun as the receivers release. The line steps back to make a pocket.' },
    { t: 0.9, label: 'Choose', text: 'The nickel back has to choose: drop toward the curl or widen to the flat. The deep corner backs off to guard the deep third behind both.' },
    { t: 1.35, label: 'Throw', text: 'The quarterback sets his feet and throws to the receiver the nickel back did not take.' },
  ],
  read: {
    t: 1.25,
    ask: 'You are the quarterback. Watch the ringed nickel back. Which receiver do you throw to?',
    options: ['The curl (Z)', 'The flat (H)'],
    answer: { sinks: 1, widens: 0 },
    why: {
      sinks: ['He dropped under the curl; a throw there goes into his hands.', 'Right: he sank toward the curl, so nobody is near the flat.'],
      widens: ['Right: he went to the flat, so the curl behind him is open.', 'He is standing on the flat route; the throw would be broken up or picked off.'],
    },
  },
};
