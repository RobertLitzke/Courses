// Lesson 17: a pass of the kind Unitas threw Raymond Berry on the 1958
// tying drive (a reconstruction: the play-by-play gives yards, not routes).
// Berry runs a deep sideline out on timing, the tight end hooks over the
// middle and the flanker runs deep. In the first version the corner plays
// off and bails, and the out is open; in the second the weak-side
// linebacker widens under the out, and the hook he left is open.

import type { Key, Play, PlayerDef } from 'playboard/play';
import { fourThree, moving } from './defense';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });

export const twoMinute: Play = {
  id: 'two-minute',
  title: 'A timed sideline out to Berry, with the corner bailing and then the linebacker widening under it',
  era: 1958,
  duration: 2.6,
  toGain: 10,
  view: [-21, 14, -9, 18],
  variantLabel: 'The defense',
  players: [
    o('X', 'X', [[-13, -1, 0], [-13.2, 9.6, 1.25], [-17.2, 10.4, 1.75], [-18.2, 10.4, 2.0], [-19.6, 10.8, 2.3], [-20.4, 11.0, 2.6]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.4, 0.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.0, -2.6, 0.6]]),
    o('C', 'C', [[0, -1, 0], [0, -2.4, 0.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.0, -2.6, 0.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.4, 0.6]]),
    o('Y', 'Y', [[5.4, -1, 0], [2.6, 6.4, 0.9], [1.2, 9.4, 1.3], [1.4, 8.4, 1.7], [1.8, 8.6, 2.6]]),
    o('QB', 'QB', [[0, -2.4, 0], [0, -7.4, 1.05], [0, -7.0, 1.4]], 'none'),
    o('FB', 'FB', [[1.8, -5.2, 0], [2.6, -4.2, 0.6]], 'block'),
    o('HB', 'HB', [[-2.4, -5.2, 0], [-3.0, -4.4, 0.5], [-6.6, -2.4, 1.1], [-8.6, 0.2, 1.7]]),
    o('Z', 'Z', [[12, -2, 0], [12.6, 10, 1.3], [13, 19, 2.4]]),
    ...moving(fourThree(), {
      LE: [[-5.2, -3.2, 0.9], [-4.2, -4.6, 1.6]],
      LDT: [[-1.6, -1.4, 0.8]],
      RDT: [[2.2, -1.4, 0.8]],
      RE: [[5.8, -3.0, 0.9], [4.4, -4.6, 1.6]],
      W: [[-5.0, 8.0, 0.9], [-6.6, 8.6, 1.6]],
      M: [[0.4, 8.0, 0.9], [1.0, 8.4, 1.4]],
      S: [[7.4, 7.6, 1.0]],
      CL: [[-13, 12.6, 1.3], [-15.6, 12.6, 1.9]],
      CR: [[12.6, 12, 1.2], [13.2, 18, 2.4]],
      SS: [[6.4, 14, 1.4], [10, 17, 2.4]],
      FS: [[-3.4, 15, 1.4], [-6, 16, 2.2]],
    }).map((p) => (p.id === 'CL' ? { ...p, path: [[-13, 8, 0] as Key, ...p.path.slice(1)], key: true } : p.id === 'W' ? { ...p, key: true } : p)),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.4, to: 'X', air: 0.4 }],
  variants: [
    {
      id: 'bail',
      label: 'Corner bails',
      result: 'The corner backpedaled to stay over the top of Berry, and the linebacker underneath sat in the middle of the field. The ball was in the air before Berry made his cut, and he caught it at the sideline between them, a first down and out of bounds to stop the clock.',
    },
    {
      id: 'widen',
      label: 'Linebacker widens',
      players: {
        W: { path: [[-4, 4.5, 0], [-9.0, 7.6, 0.9], [-14.8, 9.6, 1.6], [-16.4, 10.0, 1.9]] },
        M: { path: [[0, 4.5, 0], [-2.0, 7.6, 0.9], [-3.6, 8.4, 1.5]] },
        CL: { path: [[-13, 8, 0], [-13.4, 13.4, 1.3], [-14.4, 15, 1.9]] },
        Y: { path: [[5.4, -1, 0], [2.6, 6.4, 0.9], [1.2, 9.4, 1.3], [1.4, 8.4, 1.7], [1.0, 10.6, 2.1], [0.6, 12.4, 2.6]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.4, to: 'Y', air: 0.3 }],
      result: 'The weak-side linebacker ran for the sideline under Berry\'s out, and the middle linebacker slid over to help him. That left the hook over the middle empty, and the tight end sat down in it for a twelve-yard catch. The defense had taken away the out by giving up the middle.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Berry is the split end on the left. The left corner and the weak-side linebacker, both ringed, are the two defenders who decide whether his out route is open.' },
    { t: 0.6, label: 'Stem', text: 'Berry runs straight upfield, as if going deep. The tight end crosses toward the middle and the flanker runs deep on the right.' },
    { t: 1.05, label: 'Drop', text: 'The quarterback finishes his seven-step drop and sets. On a timed route the ball goes before the receiver breaks.' },
    { t: 1.4, label: 'Throw', text: 'Berry plants and breaks for the sideline. Watch the two ringed defenders, then throw.' },
  ],
  read: {
    t: 1.3,
    ask: 'You are the quarterback, with the clock running. Watch the ringed corner and linebacker, then throw.',
    options: ['Berry, on the sideline out', 'The tight end, hooking over the middle', 'The flanker, deep on the right'],
    answer: { bail: 0, widen: 1 },
    why: {
      bail: ['Right: the corner is deep and the linebacker is inside, so the sideline is open, and a catch there stops the clock.', 'The middle linebacker is sitting right in front of him.', 'A corner and a safety are both over the top of him.'],
      widen: ['The linebacker has run under the out; a throw there is an interception the other way.', 'Right: the linebacker who widened left the middle empty, and the tight end sits down in it.', 'A corner and a safety are both over the top of him.'],
    },
  },
};
