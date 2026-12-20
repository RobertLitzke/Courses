// Lesson 16: the Packers sweep, Lombardi's "No. 1 play". From split backs
// both guards pull to the right, the fullback blocks the defensive end, the
// center cuts off the middle linebacker and the tight end blocks the strong
// side linebacker whichever way he goes. The halfback follows the guards and
// reads that block: if the linebacker fights outside, the back cuts up inside
// it; if the linebacker squeezes inside, the back goes wide. Running to
// daylight is that choice.

import type { Key, Play, PlayerDef } from 'playboard/play';
import { fourThree, moving } from './defense';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });

const START_HB: Key[] = [[-2.4, -5.2, 0], [-0.4, -5.0, 0.6], [3.0, -4.0, 1.0], [5.6, -2.4, 1.4]];
const KRAMER: Key[] = [[1.8, -1, 0], [2.2, -2.0, 0.3], [5.8, -1.8, 0.8], [7.4, -0.2, 1.2]];
const THURSTON: Key[] = [[-1.8, -1, 0], [-1.4, -2.2, 0.3], [3.0, -2.4, 0.8], [5.6, -1.0, 1.25]];

export const packersSweep: Play = {
  id: 'packers-sweep',
  title: 'The Packers sweep, with the strong-side linebacker fighting outside and then squeezing inside',
  era: 1962,
  duration: 3.4,
  toGain: 10,
  view: [-16, 16, -8, 16],
  variantLabel: 'The linebacker',
  players: [
    o('X', 'X', [[-14, -1, 0], [-13.4, 6, 1.4]], 'block'),
    o('LT', 'LT', [[-3.6, -1, 0], [-2.2, 0.0, 0.5]], 'block'),
    o('LG', 'LG', [...THURSTON, [5.8, 2.4, 1.7], [4.2, 4.6, 2.1]], 'block'),
    o('C', 'C', [[0, -1, 0], [1.2, 1.6, 0.6], [2.2, 3.0, 1.2]], 'block'),
    o('RG', 'RG', [...KRAMER, [7.2, 3.2, 1.7], [7.4, 6.0, 2.2]], 'block'),
    o('RT', 'RT', [[3.6, -1, 0], [2.8, 0.1, 0.5]], 'block'),
    o('TE', 'Y', [[5.4, -1, 0], [6.8, 1.6, 0.6], [7.8, 2.0, 1.2], [8.4, 1.9, 1.8]], 'block'),
    o('QB', 'QB', [[0, -2.4, 0], [-0.6, -3.6, 0.4], [0.4, -4.6, 0.75], [-0.8, -4.4, 1.5]], 'none'),
    o('FB', 'FB', [[1.8, -5.2, 0], [4.6, -2.6, 0.6], [6.6, -0.4, 1.0]], 'block'),
    o('HB', 'HB', [...START_HB, [6.6, 0.0, 1.8], [6.3, 3.8, 2.3], [6.0, 8.2, 2.8], [5.6, 12.0, 3.3]]),
    o('Z', 'Z', [[12.4, -2, 0], [13.0, 3.8, 1.0], [13.6, 4.6, 1.6]], 'block'),
    ...moving(fourThree(), {
      LE: [[-3.6, -1.6, 0.8], [-0.4, -3.6, 1.8]],
      LDT: [[-1.6, 0.4, 0.5]],
      RDT: [[2.4, 0.6, 0.5]],
      RE: [[7.0, 0.2, 0.8], [6.8, 0.1, 1.0]],
      W: [[-1.0, 4.6, 0.8], [2.6, 5.2, 1.6], [4.0, 5.0, 2.1]],
      M: [[1.4, 3.8, 0.6], [2.4, 3.4, 1.2]],
      S: [[7.4, 3.4, 0.6], [8.6, 2.6, 1.2], [9.0, 2.4, 1.8]],
      CR: [[13.0, 5.4, 1.0], [13.6, 5.4, 1.6]],
      SS: [[5.6, 9.0, 0.8], [7.2, 7.2, 1.6], [7.5, 6.8, 2.2]],
      FS: [[0, 11.0, 1.0], [3.6, 10.4, 2.2]],
      CL: [[-14, 9.0, 1.4]],
    }).map((p) => (p.id === 'S' ? { ...p, key: true } : p)),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.75, to: 'HB' }],
  variants: [
    {
      id: 'out',
      label: 'Fights outside',
      result: 'The linebacker fought to stay outside, so the tight end drove him further out, and a seam opened inside the block. The halfback cut up through it behind Thurston, Kramer took the strong safety, and the free safety brought him down eleven yards later.',
    },
    {
      id: 'in',
      label: 'Squeezes inside',
      players: {
        S: { path: [[6, 4.5, 0], [5.4, 3.2, 0.6], [5.0, 2.4, 1.2], [4.8, 2.2, 1.8]] },
        TE: { path: [[5.4, -1, 0], [5.6, 1.2, 0.6], [5.2, 1.8, 1.2]] },
        RG: { path: [...KRAMER, [9.6, 2.4, 1.7], [10.2, 5.0, 2.2]] },
        LG: { path: [...THURSTON, [7.6, 0.8, 1.6], [8.6, 3.8, 2.1]] },
        HB: { path: [...START_HB, [8.4, -0.6, 1.8], [10.2, 2.0, 2.2], [11.2, 6.0, 2.7], [11.6, 11.0, 3.3]] },
        SS: { path: [[5, 11, 0], [6.6, 9.0, 0.8], [9.2, 7.0, 1.6], [10.0, 5.6, 2.2]] },
        W: { path: [[-4, 4.5, 0], [-1.0, 4.6, 0.8], [4.4, 5.2, 1.6], [8.2, 4.4, 2.1]] },
      },
      result: 'The linebacker crashed inside to close the seam, so the tight end sealed him there, and the edge was open. The halfback bent outside the tight end, Kramer kicked out the strong safety and Thurston turned up for the weak-side linebacker. He was pushed out of bounds eleven yards downfield.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Split backs, the tight end and flanker on the right. The strong-side linebacker over the tight end is ringed; everyone knows the sweep is coming his way.' },
    { t: 0.3, label: 'Pull', text: 'Both guards pull to the right, Kramer first and Thurston behind him. The fullback heads for the defensive end and the center cuts off the middle linebacker.' },
    { t: 0.75, label: 'Handoff', text: 'The quarterback turns and hands off. The halfback starts wide, behind his guards, with his eyes on the tight end\'s block.' },
    { t: 1.4, label: 'The read', text: 'The tight end does not choose a direction. He takes the linebacker whichever way the linebacker wants to go, and the halfback runs to the other side of the block.' },
  ],
  read: {
    t: 1.4,
    ask: 'You are the halfback. Watch the tight end\'s block on the ringed linebacker. Where do you run?',
    options: ['Up inside the tight end\'s block', 'Wide, outside the block', 'Cut all the way back to the left'],
    answer: { out: 0, in: 1 },
    why: {
      out: ['Right: the linebacker is fighting outside and the tight end is taking him there, so the seam is inside.', 'The linebacker and the tight end are both out there; you would run into the pile.', 'Both guards and the fullback are on the right. A cutback leaves every blocker behind you.'],
      in: ['The linebacker has crashed into that seam; the tight end has sealed him in it.', 'Right: the linebacker is pinned inside, so the edge is yours, with Kramer leading.', 'Both guards and the fullback are on the right. A cutback leaves every blocker behind you.'],
    },
  },
};
