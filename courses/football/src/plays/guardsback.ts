// The flying wedge's successor at the line of scrimmage: Penn's "guards
// back" of the 1890s, as a Harvard Crimson writer described it in 1926. The
// right guard drops into the backfield before the snap and the right
// halfback takes his place on the line, so seven still stand on it. The
// quarterback takes the snap, the guard takes the ball from him on the run
// and plunges into the hole to the right of the center, and five teammates
// fall in behind him and push: a wedge of six men. The what-if runs the
// same play under the rules of 1910, when pushing or pulling the runner was
// banned and the backs could only block for him (an interior lineman in the
// backfield also had to stand five yards back, as this guard does). Who
// stood where is drawn in general terms from that description; each man's
// path is ours.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const guardsBack: Play = {
  id: 'guards-back',
  title: 'Guards back, Penn, late 1890s, with the backs pushing the runner',
  era: 1897,
  duration: 3.0,
  toGain: 5,
  view: [-10, 10, -7, 9],
  variantLabel: 'The rules',
  players: [
    o('LE', 'E', [[-6, -1, 0], [-5.0, -1.9, 0.5], [-3.0, -2.3, 1.0], [-1.4, -1.6, 1.6], [-0.6, -0.4, 2.3], [-0.4, 0.6, 3.0]], 'arrow'),
    o('LT', 'T', [[-4, -1, 0], [-4.3, 0.2, 0.8], [-4.5, 0.6, 1.8], [-4.6, 0.8, 3.0]]),
    o('LG', 'G', [[-2, -1, 0], [-2.4, 0.2, 0.7], [-2.8, 0.7, 1.8], [-3.0, 1.0, 3.0]]),
    o('C', 'C', [[0, -1, 0], [-0.4, 0.2, 0.6], [-1.0, 0.8, 1.6], [-1.3, 1.2, 3.0]]),
    o('RHL', 'HB', [[2, -1, 0], [2.6, 0.1, 0.6], [3.2, 0.7, 1.6], [3.5, 1.0, 3.0]], 'block'),
    o('RT', 'T', [[4, -1, 0], [4.4, 0.1, 0.7], [4.8, 0.5, 1.8], [5.0, 0.8, 3.0]]),
    o('RE', 'E', [[6, -1, 0], [5.4, -1.9, 0.5], [4.0, -1.9, 1.0], [2.9, -0.8, 1.6], [2.3, 1.0, 2.3], [2.4, 2.4, 3.0]], 'arrow'),
    o('QB', 'Q', [[0, -2.3, 0], [0.2, -2.9, 0.35], [-0.2, -2.0, 0.8], [-0.1, -0.5, 1.5], [0.1, 0.8, 2.3], [0.1, 1.6, 3.0]], 'arrow'),
    o('RG', 'G', [[1.4, -5.0, 0], [1.1, -3.4, 0.45], [1.0, -1.4, 0.95], [1.1, 0.2, 1.55], [1.2, 1.7, 2.3], [1.2, 2.4, 3.0]], 'arrow'),
    o('FB', 'FB', [[0, -5.6, 0], [0.6, -4.3, 0.5], [1.0, -2.6, 1.0], [1.1, -0.9, 1.6], [1.2, 0.5, 2.3], [1.2, 1.2, 3.0]], 'arrow'),
    o('LH', 'HB', [[-2.6, -4.6, 0], [-0.8, -4.9, 0.5], [1.4, -4.1, 1.0], [2.4, -2.3, 1.6], [2.4, -0.3, 2.3], [2.3, 1.2, 3.0]], 'arrow'),
    d('DEL', 'E', [[-6, 1, 0], [-5.6, 1.8, 0.8], [-4.6, 2.8, 1.8], [-3.6, 3.4, 3.0]]),
    d('DTL', 'T', [[-4, 1, 0], [-4.2, 1.5, 0.8], [-4.5, 1.8, 1.8], [-4.6, 2.0, 3.0]]),
    d('DGL', 'G', [[-2, 1, 0], [-2.3, 1.6, 0.8], [-2.6, 2.0, 1.8], [-2.8, 2.3, 3.0]]),
    d('DC', 'C', [[0, 1, 0], [-0.5, 1.6, 0.6], [-1.1, 2.2, 1.6], [-1.4, 2.6, 3.0]]),
    d('DGR', 'G', [[2, 1, 0], [2.6, 1.4, 0.6], [3.3, 1.9, 1.6], [3.6, 2.3, 3.0]]),
    d('DTR', 'T', [[4, 1, 0], [4.5, 1.4, 0.8], [4.9, 1.8, 1.8], [5.0, 2.0, 3.0]]),
    d('DER', 'E', [[6, 1, 0], [6.0, 2.0, 0.8], [5.2, 3.2, 1.8], [4.4, 3.8, 3.0]]),
    d('DQ', 'B', [[0.5, 4.5, 0], [0.9, 4.2, 0.8], [1.2, 3.9, 1.8], [1.2, 3.6, 3.0]], true),
    d('DHL', 'HB', [[-5, 5, 0], [-3.4, 4.8, 1.0], [-1.0, 4.2, 2.0], [0.0, 3.8, 3.0]]),
    d('DHR', 'HB', [[5, 5, 0], [4.2, 4.6, 1.0], [3.2, 4.0, 2.0], [2.5, 3.7, 3.0]]),
    d('DFB', 'FB', [[0, 12, 0], [0.4, 10, 1.0], [1.0, 7.6, 2.0], [1.4, 6.0, 3.0]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.15 }, { t: 0.45, to: 'RG' }],
  variants: [
    {
      id: 'push',
      label: '1897: push the runner',
      result: 'Six men drove into one gap at once, and the defense had to stop all of them to stop the runner. The pile moved about three yards before it fell, which under the rules of the 1890s was enough: five yards in three downs, two plays like this and a first down.',
    },
    {
      id: 'block',
      label: '1910: block only',
      players: {
        QB: { path: [[0, -2.3, 0], [0.2, -2.9, 0.35], [-1.4, -3.4, 1.0], [-3.2, -3.8, 1.8], [-4.4, -3.6, 3.0]], job: 'Hands the ball off and runs a fake to the left.' },
        FB: { path: [[0, -5.6, 0], [1.4, -4.6, 0.4], [2.2, -2.4, 0.9], [2.3, -0.2, 1.4], [2.0, 1.6, 2.2], [1.8, 2.4, 3.0]], job: 'Leads through the hole.' },
        LH: { path: [[-2.6, -4.6, 0], [-0.8, -4.9, 0.5], [1.8, -4.6, 1.0], [4.6, -3.6, 1.6], [7.0, -2.2, 2.3], [8.4, -0.6, 3.0]], job: 'Fakes a sweep around the right end.' },
        LE: { path: [[-6, -1, 0], [-6.2, 0.2, 0.7], [-5.9, 1.4, 1.6], [-5.6, 2.6, 3.0]], job: 'Blocks the end on his side.' },
        RE: { path: [[6, -1, 0], [6.4, 0.2, 0.8], [6.4, 1.6, 1.8], [6.0, 2.8, 3.0]], job: 'Blocks the end on his side.' },
        RG: { path: [[1.4, -5.0, 0], [1.1, -3.4, 0.45], [1.0, -1.4, 0.95], [1.1, 0.2, 1.6], [1.0, 0.9, 2.3], [0.9, 1.2, 3.0]], job: 'Carries the ball into the hole with nobody behind him.' },
        DQ: { path: [[0.5, 4.5, 0], [0.8, 3.6, 0.8], [0.9, 2.8, 1.6], [0.8, 2.3, 2.3], [0.6, 2.1, 3.0]] },
        DHL: { path: [[-5, 5, 0], [-3.4, 4.4, 1.0], [-1.4, 3.6, 2.0], [-0.6, 3.0, 3.0]] },
        DHR: { path: [[5, 5, 0], [4.2, 4.4, 1.0], [3.0, 3.6, 2.0], [2.4, 3.2, 3.0]] },
        DER: { path: [[6, 1, 0], [6.6, 2.2, 0.8], [6.2, 3.6, 1.8], [5.6, 4.6, 3.0]] },
        DEL: { path: [[-6, 1, 0], [-5.6, 2.0, 0.8], [-4.8, 3.0, 1.8], [-4.0, 3.8, 3.0]] },
      },
      beats: [
        { t: 0, label: 'Snap', text: 'The same line-up, run under the rules of 1910: nobody may push or pull the ball carrier, so the backs have to block for him or get out of the way.' },
        { t: 0.45, label: 'Handoff', text: 'The guard takes the ball from the quarterback on the run and heads for the hole to the right of the center.' },
        { t: 1.5, label: 'Hole', text: 'The fullback leads through the hole and the halfback fakes a sweep, but the runner meets the defender behind the line on his own.' },
      ],
      result: 'With nobody driving him from behind, the runner went down after about two yards. The play still worked as a short gain, but it no longer turned six men into one battering ram, and a gain of two yards a carry did not add up to ten yards in three downs.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The right guard has dropped into the backfield and the right halfback stands in his place on the line. The quarterback takes the snap.' },
    { t: 0.45, label: 'Handoff', text: 'The guard takes the ball from the quarterback on the run and heads for the hole to the right of the center.' },
    { t: 1.5, label: 'Wedge', text: 'Both ends, the quarterback, the fullback and the left halfback fall in behind the guard and push, a wedge of six men on one gap.' },
    { t: 2.3, label: 'Pile', text: 'The defender standing behind the line meets the guard head on and the defense piles in from both sides, but the pushing goes on until the whole mass falls.' },
  ],
  result: 'Six men drove into one gap at once, and the defense had to stop all of them to stop the runner. The pile moved about three yards before it fell.',
};
