// Branch lesson G1: the Immaculate Reception, December 23, 1972, drawn as a
// reconstruction from the broadcast and later accounts. Pittsburgh has
// fourth and 10 at its own 40 (y = 0 here; Oakland's goal line is y = 60).
// Bradshaw scrambles right and throws from his own 29 toward Frenchy
// Fuqua; Jack Tatum arrives with the ball, it caroms back, and Franco
// Harris, trailing the play, catches it near the Oakland 44 and runs down
// the sideline. The routes of "66 Circle Option" are not recorded exactly.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const immaculate: Play = {
  id: 'immaculate',
  title: 'The Immaculate Reception, reconstructed: the scramble, the collision and Harris\'s run',
  era: 1972,
  duration: 11.6,
  toGain: 10,
  goal: 60,
  view: [-27, 27, -14, 62],
  players: [
    o('X', 'X', [[-16, -1, 0], [-16, 14, 1.9], [-14.6, 28, 3.8], [-13, 38, 5.4], [-13.4, 44, 7.6], [-14.4, 49, 9.6], [-15, 52, 11.6]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.6, 0.6], [-3.6, -3.4, 2.4], [-1.6, -3, 4.2], [-0.6, 1, 6.4], [-2, 8, 9.2], [-3, 11, 11.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2, -2.8, 0.6], [-1, -3.6, 2.4], [0.4, -3.4, 4.2], [0.6, 0.6, 6.4], [-0.6, 7, 9.2], [-1.4, 10, 11.6]]),
    o('C', 'C', [[0, -1, 0], [0, -2.6, 0.6], [1.2, -3.6, 2.4], [2.2, -3.8, 4.2], [2, 0, 6.4], [1, 6, 9.2], [0.4, 9, 11.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2, -2.8, 0.6], [3, -3.8, 2.4], [4, -4.4, 4.2], [3.6, -0.6, 6.4], [2.6, 5, 9.2], [2, 8, 11.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.6, 0.6], [5.6, -3.6, 2.4], [6.2, -5, 4.2], [5.4, -1.4, 6.4], [4.6, 4, 9.2], [4, 7, 11.6]]),
    { ...o('Y', 'Y', [[5.4, -1, 0], [5, 8, 1.4], [3, 15, 2.8], [0.4, 19, 4.2], [-2.4, 24, 5.6], [-5.4, 30, 7.2], [-8, 35.6, 8.6], [-8.6, 37, 9.6], [-9, 37.6, 11.6]]), job: 'John McMakin, the tight end, who ends up blocking Phil Villapiano downfield.' },
    o('QB', 'QB', [[0, -2.4, 0], [0, -8, 1.2], [1.4, -9.6, 2.2], [3.4, -10.8, 3.4], [3.6, -11, 4.2], [3.2, -9.6, 5.2], [2, -4, 7.6], [0.4, 2, 9.8], [-0.6, 5, 11.6]], 'none'),
    { ...o('HB', 'HB', [[-1.8, -5, 0], [-3.6, -1.6, 0.8], [-3, 6, 1.9], [-0.6, 14, 3.1], [1.2, 21, 4.4], [2, 24.8, 5.3], [2.4, 25.6, 5.7], [2.8, 26.2, 7], [3.2, 26.8, 9], [3.4, 27.2, 11.6]], 'none'), job: 'Frenchy Fuqua, the halfback, the target of the throw.' },
    { ...o('FB', 'FB', [[1.8, -5, 0], [2.4, -4, 0.6], [2.8, -3.8, 1.8], [2.4, 1, 3], [1.6, 9, 4.4], [1.2, 14.4, 5.4], [1.0, 16.6, 5.85], [-0.6, 22, 6.6], [-5, 31, 7.7], [-10, 40, 8.9], [-14, 47, 9.9], [-16.2, 53.4, 10.7], [-16.6, 59, 11.3], [-16.6, 61, 11.6]]), job: 'Franco Harris, the fullback, trailing the play after staying in to block.' },
    o('Z', 'Z', [[14, -2, 0], [14, 12, 1.6], [10.6, 20, 2.9], [6.4, 26, 4.2], [4.6, 29, 5.4], [1, 34, 7.2], [-3, 40, 8.8], [-6.4, 46, 10.4], [-7.6, 49, 11.6]]),
    d('LE', 'E', [[-5, 1, 0], [-5.6, -3, 0.8], [-4.6, -6.4, 1.8], [-1.6, -8.4, 3], [1, -9.4, 4.2], [1.6, -7, 5.6], [0.6, -2, 8], [-0.6, 3, 11.6]]),
    d('LT1', 'T', [[-1.6, 1, 0], [-1.6, -1.8, 0.8], [-0.8, -3, 2.4], [0.6, -3, 4.2], [0.8, 0, 6.4], [-0.6, 6, 9.2], [-1.6, 9, 11.6]]),
    d('RT1', 'T', [[2.2, 1, 0], [2.4, -1.8, 0.8], [3.4, -3, 2.4], [4.4, -3.6, 4.2], [4, 0, 6.4], [3, 6, 9.2], [2.4, 9, 11.6]]),
    d('RE', 'E', [[6.4, 1, 0], [7.4, -2.8, 0.8], [7, -6.6, 1.8], [5.8, -9.4, 3], [4.8, -10.6, 4.2], [4.4, -9, 5.4], [3.6, -4, 7.8], [2.6, 1, 11.6]]),
    d('WL', 'L', [[-5, 6, 0], [-6, 9, 1.2], [-6, 13, 2.6], [-4.6, 17, 4.2], [-3, 20, 5.6], [-4, 26, 6.8], [-6.6, 32, 7.9], [-8, 36.4, 8.7], [-8.4, 37.6, 9.6], [-8.6, 38.2, 11.6]]),
    d('ML', 'L', [[0, 6, 0], [0, 10, 1.2], [0.6, 14, 2.6], [1.2, 17, 4.2], [0.8, 18.6, 5.6], [-2, 24, 6.8], [-6, 32, 8.2], [-9, 40, 9.8], [-11, 45, 11.6]]),
    d('SL', 'L', [[5, 6, 0], [6, 10, 1.2], [6.4, 15, 2.6], [5.4, 19, 4.2], [4.4, 21, 5.6], [1, 27, 6.9], [-3, 35, 8.4], [-7, 42, 10], [-9, 46, 11.6]]),
    d('CBL', 'C', [[-16, 8, 0], [-16.4, 16, 1.9], [-15.4, 29, 3.9], [-14, 38, 5.6], [-13.6, 42, 7.2], [-14.6, 47, 9], [-15.8, 50.6, 10], [-17, 51.6, 10.6], [-17.6, 52.2, 11.6]]),
    d('CBR', 'C', [[14, 8, 0], [14.2, 15, 1.6], [11.6, 22, 2.9], [7.6, 27, 4.2], [5.4, 30, 5.4], [2, 36, 7.2], [-2.4, 43, 8.9], [-6, 49, 10.4], [-7.8, 52, 11.6]]),
    d('FS', 'F', [[-4, 18, 0], [-4.6, 24, 1.8], [-4, 30, 3.6], [-2.6, 33, 5.2], [-4.4, 38, 6.8], [-9, 46, 8.6], [-12.6, 53, 10.2], [-14, 56, 11.6]]),
    d('SS', '$', [[4, 16, 0], [3.4, 19, 1.6], [2.8, 22, 3.4], [2.6, 23.8, 4.6], [2.4, 24.8, 5.25], [2.8, 25.8, 5.8], [3, 26.6, 6.8], [1, 30, 8.4], [-2.4, 36, 10], [-4.6, 40, 11.6]], true),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 4.2, to: 'HB', air: 1.1 }, { t: 5.3, to: 'SS', air: 0.05 }, { t: 5.35, to: 'FB', air: 0.5 }],
  beats: [
    { t: 0, label: 'Fourth and 10', text: 'Pittsburgh trails 7 to 6 with 22 seconds left, fourth and 10 at its own 40. Oakland drops most of its defense into coverage to guard the first-down line.' },
    { t: 1.2, label: 'Pressure', text: 'Bradshaw sets at the end of his drop, and the ends close on him from both sides.' },
    { t: 2.4, label: 'Scramble', text: 'He escapes to his right and drifts back to his own 29, looking downfield. The intended receiver is covered.' },
    { t: 4.2, label: 'Throw', text: 'Bradshaw throws over the middle toward Fuqua, the halfback, near the Oakland 35. Tatum, the ringed safety, is closing on him.' },
    { t: 5.3, label: 'Collision', text: 'Tatum and the ball reach Fuqua at the same moment. The ball caroms backward, toward the Steelers\' end of the field.' },
    { t: 5.85, label: 'Harris', text: 'Harris, trailing the play, scoops the ball just above the turf at about the Oakland 44 and keeps running.' },
    { t: 8.6, label: 'Sideline', text: 'The tight end, John McMakin, blocks the linebacker chasing Harris, and Harris angles for the left sideline.' },
    { t: 10, label: 'Stiff-arm', text: 'At the sideline Harris stiff-arms the cornerback and runs into the end zone with five seconds left.' },
  ],
  result: 'The officials conferred, the referee phoned the league\'s supervisor of officials, and then signaled a touchdown. Pittsburgh won 13 to 7, its first playoff victory.',
};
