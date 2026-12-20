// Lesson 24: the 46 and the hot receiver. Buddy Ryan's front covers all
// three interior linemen and stacks two linebackers on the line at the
// tight end's side, with the strong safety up as a linebacker on the weak
// side. Against six rushers the offense has six blockers and the
// quarterback can wait for the dig; when the safety blitzes too, the split
// end on his side turns his route into a slant behind him and the ball is
// thrown before the seventh rusher arrives.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const hotRoute: Play = {
  id: 'hot-route',
  title: 'Third and 8 against the 46: six rushers, then seven',
  era: 1985,
  duration: 2.6,
  toGain: 8,
  view: [-17, 17, -9, 17],
  variantLabel: 'The rush',
  players: [
    o('X', 'X', [[-14, -1, 0], [-14, 10, 1.3], [-13.4, 9.2, 1.7], [-13, 10, 2.6]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.4, -2.0, 0.6], [-4.8, -2.6, 1.4], [-4.6, -2.8, 2.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-1.8, -2.0, 0.6], [-1.4, -2.6, 1.4], [-2.0, -3.0, 2.0], [-1.6, -3.4, 2.6]]),
    o('C', 'C', [[0, -1, 0], [0, -1.9, 0.6], [0.5, -2.5, 1.4], [-0.2, -2.9, 2.0], [0.3, -3.3, 2.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.8, -2.0, 0.6], [1.4, -2.6, 1.4], [2.0, -3.0, 2.0], [1.6, -3.4, 2.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [3.8, -2.0, 0.6], [3.6, -2.8, 2.6]]),
    o('Y', 'Y', [[5.4, -1, 0], [5.8, 6, 0.9], [8.8, 8, 1.5], [10, 8.6, 2.6]]),
    o('QB', 'QB', [[0, -2.4, 0], [0, -7.4, 1.1], [0, -7.0, 1.6], [0.2, -6.8, 2.6]], 'none'),
    o('FB', 'FB', [[0, -4.6, 0], [3.4, -3.6, 0.7], [4.0, -3.4, 1.4], [3.8, -3.6, 2.6]], 'block'),
    o('RB', 'RB', [[0, -6.6, 0], [-3, -6.4, 0.5], [-7, -4, 1.2], [-9, 0, 2.0], [-9.6, 2, 2.6]]),
    o('Z', 'Z', [[12, -2, 0], [12.2, 4, 0.6], [12.3, 10.6, 1.2], [6.6, 11.4, 1.7], [4.2, 11.6, 2.0], [1, 12.6, 2.6]]),
    d('LE', 'E', [[-5.6, 1, 0], [-5.4, -1.6, 0.6], [-5.4, -2.4, 1.4], [-5.0, -3.2, 2.6]]),
    d('LDT', 'T', [[-1.9, 1, 0], [-1.8, -0.9, 0.6], [-1.4, -1.6, 1.4], [-2.0, -2.0, 2.0], [-1.6, -2.4, 2.6]]),
    d('NT', 'N', [[0, 1, 0], [0.1, -0.9, 0.6], [0.5, -1.5, 1.4], [-0.2, -1.9, 2.0], [0.3, -2.3, 2.6]]),
    d('RDT', 'T', [[1.9, 1, 0], [1.8, -0.9, 0.6], [1.4, -1.6, 1.4], [2.0, -2.0, 2.0], [1.6, -2.4, 2.6]]),
    d('WL', 'L', [[3.8, 1.5, 0], [4.2, -0.8, 0.6], [4.0, -1.8, 1.4], [3.8, -2.2, 2.6]]),
    d('SL', 'L', [[6.8, 1.5, 0], [5.6, -1.6, 0.55], [4.6, -2.8, 0.8], [4.6, -2.6, 2.6]]),
    d('ML', 'M', [[0, 4.5, 0], [3.4, 6.2, 0.8], [7.8, 8.2, 1.5], [9.4, 8.8, 2.6]]),
    d('SS', '$', [[-3.6, 4.5, 0], [-5, 3.4, 0.6], [-7.6, 1.6, 1.3], [-9, 1.8, 2.0], [-9.6, 2.8, 2.6]], true),
    d('CL', 'C', [[-14, 6, 0], [-14.2, 10, 1.3], [-13.6, 10.6, 1.9], [-13.2, 11.2, 2.6]]),
    d('CR', 'C', [[12, 6, 0], [12.6, 10, 1.2], [8, 11.4, 1.8], [5, 12, 2.2], [2.4, 12.6, 2.6]]),
    d('FS', 'F', [[0, 13, 0], [-0.6, 14.6, 0.9], [0.2, 14.4, 1.6], [1.2, 13.4, 2.6]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.6, to: 'Z', air: 0.4 }],
  variants: [
    {
      id: 'six',
      label: 'Six',
      result: 'Four linemen and the two linebackers on the line came, and the offense had six to block them: five linemen and the fullback. The strong safety went with the back, and the middle linebacker with the tight end. The quarterback had time to set up and hit the flanker on the dig, eleven yards downfield, for a first down.',
    },
    {
      id: 'seven',
      label: 'Seven',
      players: {
        SS: { path: [[-3.6, 4.5, 0], [-2.8, 1.2, 0.45], [-2.6, -1.4, 0.7], [-1.2, -4.2, 1.0], [-0.6, -5.0, 1.25], [-0.9, -4.4, 2.0], [-1.4, -3.6, 2.6]] },
        QB: { path: [[0, -2.4, 0], [0, -5.0, 0.6], [0, -5.2, 0.85], [0.2, -5.4, 1.2], [0.6, -5.6, 2.6]] },
        X: { path: [[-14, -1, 0], [-13.6, 3, 0.45], [-10.6, 5.4, 0.85], [-9.2, 6.4, 1.1], [-8.4, 7.0, 1.25], [-6.4, 8.4, 1.6], [-3.8, 10.4, 2.1], [-2.2, 11.2, 2.6]] },
        CL: { path: [[-14, 6, 0], [-13.6, 5.6, 0.45], [-11.4, 6.2, 1.0], [-8.6, 7.8, 1.5], [-5.0, 10.0, 2.1], [-3.0, 10.8, 2.6]] },
        FS: { path: [[0, 13, 0], [-1.6, 13, 0.6], [-3.4, 12.2, 1.3], [-2.8, 11.8, 2.0], [-2.2, 11.8, 2.6]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.8, to: 'X', air: 0.45 }],
      result: 'The strong safety blitzed through the gap between the left guard and tackle: seven rushers for six blockers, and nobody left to block him. The split end saw him go and cut his route into a slant behind him, the quarterback saw the same thing and threw at once, and the ball was gone before the safety arrived. The corner, playing outside, could only chase, and the free safety stopped the split end eleven yards downfield.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Split end on the left, tight end and flanker on the right, a fullback and a running back behind the quarterback. The 46: every interior lineman has a man over him, and two linebackers stand on the line at the tight end\'s side. The strong safety, ringed, stands four yards off the ball like a linebacker, in front of the left tackle.' },
    { t: 0.3, label: 'Snap', text: 'Five linemen and the fullback block. The running back swings to the left flat.' },
    { t: 0.5, label: 'Count', text: 'Watch the ringed safety. If he drops with the running back, six rush and six block; if he comes, there is one rusher too many.' },
  ],
  read: {
    t: 0.5,
    ask: 'You are the quarterback, two steps into your drop. Count the rushers. What now?',
    options: ['Throw at once to the split end, slanting in behind the safety', 'Finish the drop and wait for the flanker\'s dig', 'Turn and hand off to the fullback'],
    answer: { six: 1, seven: 0 },
    why: {
      six: ['The safety dropped to cover the back, so the split end runs his curl and there is no hot throw. You have time.', 'Right: six come and six block, so finish the drop and the dig comes open.', 'It is a called pass; the fullback is blocking the linebacker off the edge.'],
      seven: ['Right: the safety is the seventh rusher and nobody blocks him, and the space he left is where the split end is slanting. Throw now.', 'The unblocked safety will be on you before the dig comes open.', 'It is a called pass; the fullback is already blocking a linebacker, and the safety would meet the handoff.'],
    },
  },
};
