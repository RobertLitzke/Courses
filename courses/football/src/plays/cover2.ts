// Lesson 19: the Steelers' Cover 2 against a play-action pass, 1970s. Two
// safeties split the deep field in halves, the corners play the flats, and
// the linebackers drop underneath. The flanker runs a corner route at the
// hole between the corner and the safety. In the first version the corner
// plays off and the flanker gets there on time; in the second the corner
// jams him at the line, as the rules then allowed, and the route arrives
// late, inside, where a linebacker and the safety are waiting.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const steelCover2: Play = {
  id: 'steel-cover-2',
  title: 'A play-action corner route against Cover 2, with the corner playing off and then jamming',
  era: 1976,
  duration: 2.8,
  toGain: 10,
  view: [-17, 20, -9, 22],
  variantLabel: 'The corner',
  players: [
    o('X', 'X', [[-13, -1, 0], [-13.4, 8, 1.0], [-14, 18, 2.2]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.6, 0.7], [-4.6, -3.4, 1.6], [-4.4, -4.0, 2.8]], 'none'),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.0, -2.4, 0.7]]),
    o('C', 'C', [[0, -1, 0], [0, -2.2, 0.7]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.0, -2.4, 0.7]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.6, 0.7]]),
    o('Y', 'Y', [[5.4, -1, 0], [5.8, 8, 1.0], [5.4, 19, 2.3]]),
    o('QB', 'QB', [[0, -2.4, 0], [0.4, -4.2, 0.5], [0, -7.8, 1.3], [0, -7.4, 1.65]], 'none'),
    o('FB', 'FB', [[1.8, -5.2, 0], [0.8, -3.4, 0.5], [1.6, -2.8, 1.0]], 'block'),
    o('HB', 'HB', [[-2.4, -5.2, 0], [2.0, -4.6, 0.6], [8.0, -1.6, 1.3], [12.0, 0.2, 1.9]]),
    o('Z', 'Z', [[12, -2, 0], [12.8, 10, 1.3], [15.8, 16.2, 1.95], [16.8, 17.6, 2.3], [17.8, 19.4, 2.6], [18.4, 20.6, 2.8]]),
    d('LE', 'E', [[-5, 1, 0], [-5.8, -2.8, 0.9], [-4.4, -5.2, 1.8]]),
    d('LDT', 'T', [[-1.5, 1, 0], [-1.6, -1.2, 0.8]]),
    d('RDT', 'T', [[2.2, 1, 0], [2.0, -1.2, 0.8]]),
    d('RE', 'E', [[6.6, 1, 0], [6.0, -2.8, 0.9], [4.4, -5.4, 1.8]]),
    d('W', 'W', [[-4, 4.5, 0], [-5.0, 8.6, 1.0], [-6.4, 9.4, 1.8]]),
    d('M', 'M', [[0, 4.5, 0], [2.6, 8.4, 1.0], [4.4, 13.6, 2.0]]),
    d('S', 'S', [[6, 4.5, 0], [8.4, 7.6, 1.0], [9.4, 8.6, 1.8]]),
    d('CL', 'C', [[-13, 6, 0], [-13.4, 10, 1.2], [-14, 14, 2.0]]),
    d('CR', 'C', [[12, 6, 0], [12.8, 5, 0.6], [14, 3, 1.3], [12.8, 1.4, 1.9]], true),
    d('SL', 'S', [[-8, 13, 0], [-8.8, 15.6, 1.2], [-11.4, 17.6, 2.2]]),
    d('SR', 'S', [[8, 13, 0], [6.6, 15, 1.2], [5.4, 17.4, 2.1]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.65, to: 'Z', air: 0.55 }],
  variants: [
    {
      id: 'off',
      label: 'Plays off',
      result: 'With the corner six yards off, the flanker ran his route untouched and on time. The corner sank to the flat to take the halfback, the safety was pulled inside by the tight end, and the ball dropped into the hole between them for a 20-yard gain.',
    },
    {
      id: 'jam',
      label: 'Jams',
      players: {
        CR: { path: [[12, 0.8, 0], [11.8, 0.4, 0.35], [12.8, 1.4, 1.0], [12.6, 1.8, 1.9], [13.4, 3.8, 2.8]] },
        Z: { path: [[12, -2, 0], [11.8, -0.4, 0.45], [10.4, 4, 1.05], [11.4, 10, 1.6], [13.6, 13.6, 2.15], [15.2, 15.4, 2.5]] },
        S: { path: [[6, 4.5, 0], [8.8, 8.4, 1.0], [10.6, 10.4, 1.6], [12.2, 12.6, 2.2]] },
        SR: { path: [[8, 13, 0], [9.8, 15, 1.2], [13.2, 16.0, 2.1]] },
        SL: { path: [[-8, 13, 0], [-6.0, 15.4, 1.2], [-1.4, 16.8, 2.2]] },
        QB: { path: [[0, -2.4, 0], [0.4, -4.2, 0.5], [0, -7.8, 1.3], [0, -7.4, 1.65], [0.6, -7.0, 2.4], [0.4, -7.1, 2.8]] },
        LE: { path: [[-5, 1, 0], [-5.8, -2.8, 0.9], [-4.4, -5.2, 1.8], [-1.2, -6.8, 2.5], [-0.2, -7.0, 2.8]] },
        RE: { path: [[6.6, 1, 0], [6.0, -2.8, 0.9], [4.4, -5.4, 1.8], [2.4, -6.6, 2.6]] },
        LT: { path: [[-3.6, -1, 0], [-4.2, -2.6, 0.7], [-3.4, -4.6, 2.0], [-2.0, -5.8, 2.6]] },
        RT: { path: [[3.6, -1, 0], [4.2, -2.6, 0.7], [3.6, -4.4, 2.0], [3.0, -5.4, 2.6]] },
        HB: { path: [[-2.4, -5.2, 0], [2.0, -4.6, 0.6], [8.0, -1.6, 1.3], [12.0, 0.2, 1.9], [13.2, 3.4, 2.5], [13.6, 5.0, 2.8]] },
        W: { path: [[-4, 4.5, 0], [-5.0, 8.6, 1.0], [-6.4, 9.4, 1.8], [-5.6, 9.0, 2.8]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }],
      result: 'The corner hit the flanker at the line and steered him inside, and by the time he reached his break the outside linebacker had run under him and the safety was already over the top. The corner finished his jam and sat in the flat in front of the halfback, and a linebacker and a safety covered the tight end. Nothing was open, and the defensive end got to the quarterback.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Two safeties deep, each with half the field. The corners, the right one ringed, have the flats; the three linebackers drop underneath. The flanker on the right will run a corner route at the hole between the corner and the safety.' },
    { t: 0.5, label: 'Fake', text: 'The quarterback fakes a handoff to the fullback, then keeps dropping. The tight end runs up the seam to hold the safety inside.' },
    { t: 1.3, label: 'Break', text: 'The flanker breaks for the corner flag at about 12 yards. On time, he arrives where the ball is thrown just as the quarterback sets.' },
  ],
  read: {
    t: 1.6,
    ask: 'You are the quarterback. Watch the ringed corner and the flanker, then throw or don\'t.',
    options: ['The flanker on the corner route', 'The halfback in the flat', 'Nobody: throw it away'],
    answer: { off: 0, jam: 2 },
    why: {
      off: ['Right: the flanker got there on time, the corner is down in the flat and the safety is inside on the tight end.', 'The corner has sunk to the flat; the halfback is covered.', 'The flanker is open; throwing it away wastes a gain.'],
      jam: ['The jam made him late and pushed him inside; the linebacker is under him and the safety is over him.', 'The corner finished his jam and is sitting in the flat in front of the halfback.', 'Right: the jam broke the timing of the whole play. Throw it away and live for the next down.'],
    },
  },
};
