// Lesson 21: the 1978 contact rule. A pressed corner on the flanker's go
// route. Before 1978 the corner could keep hitting the receiver all the way
// downfield, and he rides him to the sideline; from 1978 contact had to end
// five yards past the line, and the receiver who gets off the jam runs free.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const release: Play = {
  id: 'release',
  title: 'A pressed flanker running a go route, under the rules before 1978 and after',
  era: 1978,
  duration: 2.8,
  toGain: 10,
  view: [-17, 19, -9, 27],
  variantLabel: 'The rules',
  players: [
    o('X', 'X', [[-13, -1, 0], [-13.4, 8, 1.0], [-14, 18, 2.2], [-14.2, 21, 2.8]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.6, 0.7], [-4.0, -3.0, 1.6], [-2.8, -4.4, 2.8]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.0, -2.4, 0.7], [-1.8, -2.6, 2.8]]),
    o('C', 'C', [[0, -1, 0], [0, -2.2, 0.7], [0.2, -2.4, 2.8]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.0, -2.4, 0.7], [1.8, -2.6, 2.8]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.6, 0.7], [4.0, -3.0, 1.6], [3.0, -4.6, 2.8]]),
    o('Y', 'Y', [[5.4, -1, 0], [5.8, 6, 0.9], [4.6, 7.0, 1.3], [4.0, 7.4, 2.8]]),
    o('QB', 'QB', [[0, -2.4, 0], [0, -7.6, 1.1], [0, -7.2, 1.5], [0.2, -7.0, 2.8]], 'none'),
    o('FB', 'FB', [[1.8, -5.2, 0], [2.6, -4.0, 0.6], [2.8, -3.8, 2.8]], 'block'),
    o('HB', 'HB', [[-2.4, -5.2, 0], [-5.0, -3.6, 0.8], [-8.0, -0.4, 1.6], [-9.4, 1.6, 2.1], [-10.0, 4.6, 2.8]]),
    o('Z', 'Z', [[12, -1, 0], [12.2, 0.2, 0.45], [12.7, 3.8, 0.85], [13.2, 8.8, 1.25], [13.7, 14.6, 1.75], [14.1, 21.4, 2.4], [14.3, 24.8, 2.8]]),
    d('LE', 'E', [[-5, 1, 0], [-5.6, -2.8, 0.9], [-4.6, -3.6, 1.6], [-3.2, -5.0, 2.8]]),
    d('LDT', 'T', [[-1.5, 1, 0], [-1.8, -1.4, 0.8], [-1.6, -1.6, 2.8]]),
    d('RDT', 'T', [[2.2, 1, 0], [2.0, -1.4, 0.8], [1.8, -1.6, 2.8]]),
    d('RE', 'E', [[6.6, 1, 0], [6.0, -2.8, 0.9], [4.8, -3.8, 1.6], [3.4, -5.2, 2.8]]),
    d('W', 'W', [[-4, 4.5, 0], [-6.4, 5.2, 1.0], [-8.4, 4.8, 1.8], [-9.6, 5.6, 2.8]]),
    d('M', 'M', [[0, 4.5, 0], [0.4, 7.2, 1.0], [1.4, 8.4, 1.7], [5.0, 12.4, 2.8]]),
    d('S', 'S', [[6, 4.5, 0], [5.2, 6.4, 1.0], [4.6, 7.6, 1.6], [8.4, 11.6, 2.8]]),
    d('CL', 'C', [[-13, 7, 0], [-13.4, 11, 1.2], [-14, 16, 2.2], [-14.2, 19.6, 2.8]]),
    d('CR', 'C', [[12, 0.8, 0], [12.4, 1.1, 0.4], [12.1, 4.1, 1.05], [13.0, 10.6, 1.7], [13.6, 18.4, 2.4], [13.8, 22.4, 2.8]], true),
    d('SS', '$', [[5, 12, 0], [5.4, 13.6, 1.0], [5.2, 14.4, 2.0], [5.0, 15.0, 2.8]]),
    d('FS', 'F', [[-2, 14, 0], [1.6, 16.6, 1.2], [6.4, 20.2, 2.2], [8.6, 21.6, 2.8]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.5, to: 'Z', air: 0.9 }],
  variants: [
    {
      id: 'before',
      label: 'Before 1978',
      players: {
        Z: { path: [[12, -1, 0], [12.2, -0.4, 0.5], [12.9, 3.6, 1.1], [13.6, 9.4, 1.7], [14.6, 12.4, 2.0], [15.6, 15.6, 2.4], [16.0, 18.4, 2.8]] },
        M: { path: [[0, 4.5, 0], [0.4, 7.2, 1.0], [-1.4, 7.0, 1.8], [-5.6, 5.4, 2.8]] },
        S: { path: [[6, 4.5, 0], [5.2, 6.4, 1.0], [4.6, 7.6, 1.6], [1.0, 6.8, 2.8]] },
        CR: { path: [[12, 0.8, 0], [12.3, 0.0, 0.45], [12.9, 4.4, 1.1], [13.4, 10.2, 1.7], [14.2, 12.8, 2.0], [15.0, 15.8, 2.4], [15.4, 18.6, 2.8]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.75, to: 'HB', air: 0.35 }],
      result: 'The corner stayed on the flanker all the way, hitting him at the line and again at ten yards, and rode him toward the sideline. By the time the quarterback looked, there was no window, so he dumped the ball to the halfback in the flat for three yards.',
    },
    {
      id: 'after',
      label: 'After 1978',
      result: 'The corner jammed the flanker at the line but had to let go five yards downfield. The flanker was a step past him by twelve yards, the free safety was still coming over from the middle, and the ball dropped in for a long gain.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'The corner, ringed, is pressed on the flanker at the line, with one safety deep in the middle. The flanker runs straight down the sideline.' },
    { t: 0.45, label: 'Jam', text: 'The corner hits the flanker at the snap to throw off his release.' },
    { t: 1.1, label: 'Five yards', text: 'Five yards past the line of scrimmage. Under the 1978 rule this is where contact has to stop.' },
    { t: 1.5, label: 'Throw', text: 'The quarterback sets at seven yards and looks at the flanker.' },
  ],
  read: {
    t: 1.45,
    ask: 'You are the quarterback. Look at the flanker and the ringed corner. Where does the ball go?',
    options: ['Deep to the flanker', 'Check it down to the halfback in the flat', 'The tight end over the middle'],
    answer: { before: 1, after: 0 },
    why: {
      before: ['The corner is still on him, riding him to the sideline; there is no window.', 'Right: the corner never let go of the flanker. Take the short gain.', 'Two linebackers are sitting on the tight end.'],
      after: ['Right: the corner had to let go at five yards, and the flanker is a step past him with the safety still coming.', 'Safe, but the flanker is open deep.', 'Two linebackers are sitting on the tight end.'],
    },
  },
};
