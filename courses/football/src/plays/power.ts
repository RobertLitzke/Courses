// Lessons 3 and 5: power, the oldest run in the book that still works. From
// the I formation the line blocks down (each man takes the defender inside
// him), the fullback kicks out the end, and the left guard pulls across and
// leads up through the hole for a linebacker. Lesson 3 runs it into seven
// men in the box and then into eight; lesson 5 runs it at a defense that
// spills it outside, once with every fit held and once with the alley empty.

import type { Key, Play, PlayerDef } from 'playboard/play';
import { fourThree, moving } from './defense';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });

/** The offense's blocks, the same in every version: only the tailback's path changes. */
const blockers = (): PlayerDef[] => [
  o('SE', 'X', [[-14, -1, 0], [-13.6, 5.4, 1.3]], 'block'),
  o('LT', 'LT', [[-3.6, -1, 0], [-3.5, 3.1, 1.0]], 'block'),
  o('LG', 'LG', [[-1.8, -1, 0], [-1.3, -2.0, 0.3], [2.4, -1.7, 0.8], [4.4, 0.4, 1.1], [4.3, 2.8, 1.45]], 'block'),
  o('C', 'C', [[0, -1, 0], [-1.1, 0.0, 0.5]], 'block'),
  o('RG', 'RG', [[1.8, -1, 0], [2.0, 0.1, 0.5]], 'block'),
  o('RT', 'RT', [[3.6, -1, 0], [2.9, 0.2, 0.5]], 'block'),
  o('TE', 'Y', [[5.4, -1, 0], [6.1, 3.0, 0.9]], 'block'),
  o('QB', 'QB', [[0, -2.4, 0], [0.6, -3.6, 0.5], [-0.6, -4.8, 1.1]], 'none'),
  o('FB', 'FB', [[0, -4.6, 0], [3.0, -2.2, 0.6], [6.0, 0.0, 1.0]], 'block'),
  o('FL', 'Z', [[12, -2, 0], [12, 5.2, 1.3]], 'block'),
];

const tb = (path: Key[]): PlayerDef => o('TB', 'TB', [[0, -7, 0], [0.8, -4.6, 0.7], [4.3, -1.4, 1.3], ...path]);

const front = {
  LE: [[-3.6, -0.3, 0.8], [-1.0, -1.6, 1.8]] as Key[],
  LDT: [[-1.4, 0.8, 0.5]] as Key[],
  RDT: [[2.5, 0.8, 0.5]] as Key[],
  W: [[-3.3, 4.0, 1.0]] as Key[],
  CL: [[-13.6, 7, 1.3]] as Key[],
};

const BALL = [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.7, to: 'TB' }];

export const powerBox: Play = {
  id: 'power-box',
  title: 'Power from the I formation, into seven and then eight in the box',
  duration: 3,
  toGain: 10,
  variantLabel: 'In the box',
  players: [
    ...blockers(),
    tb([[4.6, 1.5, 1.7], [4.8, 5.0, 2.2], [4.9, 7.2, 2.6]]),
    ...moving(fourThree(), {
      ...front,
      RE: [[6.2, 1.0, 0.7], [5.8, 0.8, 1.0]],
      M: [[2.4, 3.6, 0.9], [3.9, 3.3, 1.4]],
      S: [[5.9, 3.6, 0.9]],
      CR: [[11.6, 6.6, 1.3]],
      SS: [[5.2, 9.6, 1.4], [5.0, 7.8, 2.6]],
      FS: [[-0.5, 10.5, 1.8], [2.6, 8.6, 2.8]],
    }),
  ],
  ball: BALL,
  variants: [
    { id: 'seven', label: 'Seven' },
    {
      id: 'eight',
      label: 'Eight',
      players: {
        TB: { path: [[0, -7, 0], [0.8, -4.6, 0.7], [4.3, -1.4, 1.3], [4.6, 1.2, 1.7], [4.7, 1.8, 2.1]] },
        SS: { path: [[4.6, 6.6, 0], [4.7, 4.2, 0.9], [4.7, 2.5, 1.7], [4.7, 2.4, 2.1]], key: true },
        FS: { path: [[0, 13, 0], [1.5, 11, 1.5], [3.5, 8, 2.6]] },
      },
      beats: [
        { t: 0, label: 'Set', text: 'Seven offensive players can block: five linemen, the tight end and the fullback. The defense has eight in the box: four linemen, three linebackers and the strong safety, ringed, walked down from deep. One safety is left deep in the middle.' },
        { t: 0.1, label: 'Snap', text: 'The blocking is exactly the same: the right side blocks down, the center blocks back, and the left guard pulls toward the right.' },
        { t: 0.7, label: 'Handoff', text: 'The fullback kicks the end out, the guard turns up through the hole, and the tailback takes the handoff and follows them.' },
        { t: 1.45, label: 'The hole', text: 'Seven blockers have seven defenders, and nobody has the strong safety. He runs straight into the hole.' },
      ],
      result: 'Every blocker has his man, and the strong safety, walked down before the snap, comes through the hole untouched. He meets the tailback a yard or two past the line. Eight defenders against seven blockers leaves one free, and he made the tackle.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Seven offensive players can block: five linemen, the tight end and the fullback. Count the defenders in the box: four linemen and three linebackers make seven, and with eight in the box the strong safety has walked down to join them.' },
    { t: 0.1, label: 'Snap', text: 'The right side blocks down on the defender inside each man, and the center blocks back. The left guard pulls behind the line toward the right.' },
    { t: 0.7, label: 'Handoff', text: 'The fullback kicks the end out, the guard turns up through the hole, and the tailback takes the handoff and follows them.' },
    { t: 1.45, label: 'The hole', text: 'The pulling guard meets the middle linebacker in the hole. Each of the seven defenders near the ball has a blocker on him.' },
    { t: 2.1, label: 'Safety', text: 'Nobody in the box is left over, so the first free defender is a safety, coming down from ten yards deep.' },
  ],
  result: 'The tailback gains seven yards before the strong safety brings him down. Seven blockers against seven defenders left nobody free near the line of scrimmage.',
};

export const runFit: Play = {
  id: 'run-fit',
  title: 'Power against a spill defense, read by the middle linebacker',
  duration: 3.6,
  toGain: 10,
  variantLabel: 'The safety',
  players: [
    ...blockers(),
    tb([[6.4, -1.0, 1.75], [9.0, 0.9, 2.3], [9.9, 2.2, 2.75]]),
    ...moving(fourThree(), {
      ...front,
      RE: [[5.4, 0.4, 0.8], [5.2, 0.3, 1.1]],
      M: [[0, 4.5, 0.35], [3.2, 3.8, 1.0], [7.6, 2.8, 2.2], [9.4, 2.6, 2.75]],
      S: [[6.6, 3.4, 0.9]],
      CR: [[11.4, 4.2, 1.6], [10.6, 2.8, 2.75]],
      SS: [[7.6, 7.2, 1.4], [9.9, 3.4, 2.75]],
      FS: [[-1, 10.5, 1.8], [4, 8.5, 3.0]],
    }).map((p) => (p.id === 'M' ? { ...p, key: true } : p)),
  ],
  ball: BALL,
  variants: [
    { id: 'fit', label: 'Fills the alley' },
    {
      id: 'bust',
      label: 'Jumps inside',
      players: {
        TB: { path: [[0, -7, 0], [0.8, -4.6, 0.7], [4.3, -1.4, 1.3], [6.4, -1.0, 1.75], [9.0, 0.9, 2.3], [10.0, 4.0, 2.7], [10.3, 9.0, 3.2], [10.0, 13.5, 3.6]] },
        SS: { path: [[5, 11, 0], [5.0, 6.5, 1.0], [4.6, 3.4, 1.6], [6.2, 3.0, 2.4]] },
        CR: { path: [[12, 7, 0], [12.4, 5.6, 1.4], [12.4, 5.4, 2.0]] },
        M: { path: [[0, 4.5, 0], [0, 4.5, 0.35], [3.2, 3.8, 1.0], [7.6, 2.8, 2.2], [8.6, 3.6, 2.8]] },
      },
      result: 'The safety came downhill into the gap that the end and the pulling guard had already filled, so nobody was left in the alley. The corner is walled off by the receiver, the runner turns up past the linebacker\'s dive, and the only defender left is the free safety, coming from the far side. One player out of his fit turned a short gain into a long one.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'You are the middle linebacker, ringed in white. The defense has called a spill: the end will bounce the run outside, the corner sets the edge, and the strong safety fills the alley between them.' },
    { t: 0.1, label: 'Snap', text: 'The guards are your keys. The right guard blocks down, and the left guard pulls toward the right.' },
    { t: 0.8, label: 'Wrong arm', text: 'The end dives under the fullback\'s kick-out block, inside it, and the hole the play was built to hit closes behind him. The guard and the tailback have to bounce wider.' },
    { t: 1.75, label: 'Bounce', text: 'The tailback runs outside the pile. Outside him now are the corner, setting the edge from outside in, and the safety coming down into the alley between corner and pile.' },
    { t: 2.3, label: 'Rally', text: 'The run is spilling toward the sideline, where the defense has numbers waiting.' },
  ],
  read: {
    t: 0.35,
    ask: 'The left guard has pulled toward the right side. Where do you go?',
    options: ['Run with the pulling guard, over the top of the pile', 'Hold your gap and wait for the back to show you', 'Dart into the gap the guard left'],
    answer: 0,
    why: [
      'Right: a pulling guard runs to where the ball is going, so linebackers are taught to go with him. He leads you to the play.',
      'Waiting costs the half second it takes the guard to get to you; by then he is in your face and you are blocked.',
      'The gap he left is on the backside, the side away from the play; the center blocks back into it and the ball is going the other way.',
    ],
  },
  result: 'The end spilled the play outside, the corner turned it back in, and the safety came down the alley between them. You, the corner and the safety meet the tailback after two yards. Every gap had its defender.',
};
