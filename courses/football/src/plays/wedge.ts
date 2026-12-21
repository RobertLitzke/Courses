// Lesson 7: the flying wedge, Harvard against Yale, 19 November 1892, the
// kickoff that opened the second half. Two groups of Harvard players start
// some twenty yards behind the ball and sprint toward it; as they arrive the
// kicker taps the ball with his foot, picks it up and tosses it back to the
// runner inside the V. The wedge hits Yale's front at full speed. Who stood
// where is drawn from the accounts in general terms, not from a diagram of
// the day: the shape, the start and the toss are the record's; each man's
// path is ours.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end: PlayerDef['end'] = 'none'): PlayerDef => ({ id, side: 'offense', label, path, end });
const d = (id: string, label: string, path: Key[]): PlayerDef => ({ id, side: 'defense', label, path });

/** Where each wedge man runs: from his start deep and wide, to his spot in the V at the kick, then on into Yale with the V's lean to the left. */
const wedgeMan = (id: string, start: [number, number], slot: [number, number], hit: number): PlayerDef => {
  const [sx, sy] = slot;
  return o(id, 'H', [
    [start[0], start[1], -2.6],
    [sx, sy, 0],
    [sx - 0.8, sy + 5.5, 0.9],
    [sx - 1.6, sy + 8 + hit, 1.7],
    [sx - 2.2, sy + 9.5 + hit, 2.6],
    [sx - 2.4, sy + 10.6 + hit, 3.4],
  ]);
};

export const flyingWedge: Play = {
  id: 'flying-wedge',
  title: 'The flying wedge, Harvard against Yale, 1892',
  era: 1892,
  start: 'kick',
  motion: 2.6,
  duration: 3.4,
  view: [-17, 17, -23, 24],
  players: [
    // The kicker, with the ball on the spot.
    o('K', 'K', [[0, -1, 0], [1.4, -1.0, 0.35], [2.6, 1.4, 1.2], [2.2, 6, 2.2], [1.6, 8.0, 3.4]]),
    // The V at the kick: the point toward Yale, the runner inside.
    { ...wedgeMan('P', [12, -20], [-0.4, -3.0], 0), path: [[12, -20, -2.6], [-0.4, -3.0, 0], [-1.2, 2.5, 0.9], [-2.0, 5.0, 1.7], [-2.9, 6.2, 2.6], [-3.0, 7.4, 3.4]] },
    { ...wedgeMan('L1', [-12, -19], [-1.6, -4.2], 0.6), path: [[-12, -19, -2.6], [-1.6, -4.2, 0], [-2.4, 1.3, 0.9], [-3.2, 4.4, 1.7], [-3.8, 5.9, 2.6], [-4.4, 7.0, 3.4]] },
    { ...wedgeMan('R1', [13, -18], [0.8, -4.2], 0.4), path: [[13, -18, -2.6], [0.8, -4.2, 0], [0, 1.3, 0.9], [-0.6, 4.4, 1.7], [-1.0, 5.9, 2.6], [-1.2, 7.4, 3.4]] },
    wedgeMan('L2', [-13, -17], [-2.8, -5.4], 1.2),
    wedgeMan('R2', [14, -16.5], [2.0, -5.4], 1.0),
    wedgeMan('L3', [-14, -15], [-4.0, -6.6], 1.8),
    wedgeMan('R3', [15, -15], [3.2, -6.6], 1.6),
    wedgeMan('L4', [-15, -13.5], [-5.2, -7.8], 2.4),
    wedgeMan('R4', [16, -13.5], [4.4, -7.8], 2.2),
    o('B', 'B', [[-11, -21, -2.6], [-0.4, -6.0, 0], [-0.8, -3.4, 0.4], [-1.4, 1.8, 1.2], [-1.7, 3.4, 1.7], [-2.0, 4.4, 2.2], [-1.9, 7.6, 2.6], [-3.6, 13.5, 3.2], [-3.7, 14.5, 3.4]], 'arrow'),
    // Yale, ten yards off the ball, charging to meet it.
    d('Y1', 'Y', [[-12, 10, 0], [-8.5, 7, 1.2], [-6.8, 12.6, 2.4], [-4.6, 13.2, 3.2]]),
    d('Y2', 'Y', [[-8, 10, 0], [-4.6, 6.4, 1.1], [-5.0, 9.0, 1.8], [-6.2, 11.0, 3.4]]),
    d('Y3', 'Y', [[-4, 10, 0], [-2.2, 5.4, 1.0], [-4.4, 10.4, 1.9], [-5.4, 12.2, 3.4]]),
    d('Y4', 'Y', [[0, 10, 0], [-0.8, 4.8, 1.0], [-1.8, 9.2, 1.9], [-2.0, 11.8, 3.4]]),
    d('Y5', 'Y', [[4, 10, 0], [1.4, 5.0, 1.0], [-0.2, 8.8, 2.0], [-0.8, 11.4, 3.4]]),
    d('Y6', 'Y', [[8, 10, 0], [3.8, 5.8, 1.1], [1.6, 9.8, 2.3], [0.2, 12.8, 3.4]]),
    d('Y7', 'Y', [[12, 10, 0], [7.2, 7.0, 1.2], [2.2, 13.0, 2.6], [-2.5, 14.5, 3.2]]),
    d('Y8', 'Y', [[-6, 17, 0], [-5.0, 13.6, 1.5], [-4.7, 15.1, 3.1]]),
    d('Y9', 'Y', [[6, 17, 0], [1.8, 15.0, 1.8], [-2.9, 15.4, 3.1]]),
    d('Y10', 'Y', [[0, 22, 0], [-2.0, 18.4, 2.2], [-3.9, 15.7, 3.1]]),
    d('Y11', 'Y', [[-14, 18, 0], [-9.0, 16.0, 1.9], [-4.9, 14.2, 3.1]]),
  ],
  ball: [{ t: 0.15, to: 'B', air: 0.25 }],
  beats: [
    { t: -2.6, label: 'Start', text: 'Harvard has the second-half kickoff, and ten of its players start some twenty yards behind the ball, split into two groups near the sidelines. Only the kicker stands at the ball.' },
    { t: -1.4, label: 'Converge', text: 'Both groups sprint at an angle toward the ball and fold into a V, point first. The runner tucks in behind the point.' },
    { t: 0, label: 'Kick', text: 'The kicker taps the ball a few inches with his foot, which puts it in play under the rules of 1892, picks it up and tosses it back to the runner inside the wedge.' },
    { t: 0.9, label: 'Contact', text: 'The wedge reaches Yale at a full sprint. Nine men in step meet defenders who have had only a few strides to get going, and the front of Yale\'s line is driven back.' },
    { t: 2.2, label: 'Pile', text: 'Yale\'s men throw themselves at the legs of the wedge from both sides until it buckles. The runner keeps going while the V holds together around him.' },
  ],
  result: 'The wedge gained somewhere between fifteen and twenty yards, depending on whose account you read, before the runner went down. Yale still won the game 6 to 0, but by the next season other teams were running flying wedges of their own.',
};
