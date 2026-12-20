// Branch lesson G4: the Helmet Catch, Super Bowl XLII, February 3, 2008,
// drawn as a reconstruction. The Giants have third and 5 at their own 44
// (y = 0 here) with 1:15 left, trailing 14 to 10. Eli Manning, in the
// shotgun, is grabbed by Richard Seymour and Jarvis Green, spins free,
// retreats to about his 34 and throws deep down the middle, where David
// Tyree, with Rodney Harrison on him, pins the ball to his helmet at the
// New England 24. Routes other than Tyree's are approximate.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const helmet: Play = {
  id: 'helmet',
  title: 'The Helmet Catch, reconstructed: the escape and the throw to Tyree',
  era: 2007,
  duration: 7.4,
  toGain: 5,
  view: [-27, 27, -14, 38],
  players: [
    o('X', 'X', [[-20, -1, 0], [-20, 10, 1.4], [-19, 22, 2.9], [-17, 30, 4.2], [-14, 34, 5.6], [-10, 35, 7.4]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-5, -3.2, 0.7], [-5.6, -5, 1.8], [-4.4, -6.6, 3], [-3.4, -7.4, 4.4], [-2.4, -5, 6], [-1.8, -2, 7.4]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.2, -2.8, 0.6], [-2.4, -4.2, 1.8], [-1.6, -5.8, 3], [-1, -6.4, 4.4], [-0.6, -4, 6], [-0.4, -1, 7.4]]),
    o('C', 'C', [[0, -1, 0], [0, -2.6, 0.6], [0.4, -4, 1.8], [0.8, -5.2, 3], [1.4, -5.8, 4.4], [1.2, -3.4, 6], [1, -0.6, 7.4]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.2, -2.8, 0.6], [2.6, -4, 1.8], [3, -5.4, 3], [3.4, -6, 4.4], [3, -3.6, 6], [2.8, -1, 7.4]]),
    o('RT', 'RT', [[3.6, -1, 0], [5, -3.2, 0.7], [5.8, -5, 1.8], [5.4, -6.8, 3], [4.8, -7.6, 4.4], [4.2, -5, 6], [3.8, -2, 7.4]]),
    o('Y', 'Y', [[5.6, -1, 0], [6.4, 6, 1.1], [8, 12, 2.2], [9, 13, 3.4], [6, 16, 4.6], [3, 22, 5.8], [1.4, 26, 7.4]]),
    o('QB', 'QB', [[0, -5, 0], [0, -7.4, 0.9], [0.4, -8.2, 1.6], [-0.4, -8.6, 2.2], [-0.6, -9.2, 2.9], [-1.2, -10.2, 3.6], [-1.4, -10.4, 4.3], [-1.8, -10.2, 4.6], [-2.4, -10.6, 5.2], [-2.6, -10.8, 7.4]], 'none'),
    o('RB', 'RB', [[2, -5, 0], [2.6, -5.2, 0.6], [3.4, -5.6, 1.4], [3.2, -6.6, 2.4], [2.2, -7.6, 3.4], [1.4, -6.6, 4.8], [0.8, -3.6, 6.2], [0.6, -1.4, 7.4]]),
    { ...o('H', 'H', [[-9, -2, 0], [-9, 8, 1.2], [-7.6, 16, 2.3], [-5, 20, 3.1], [-4, 22, 3.7], [-3, 26, 4.6], [-1.6, 29.6, 5.4], [-1, 31.4, 5.85], [-0.6, 32.4, 6.3], [-0.4, 32.8, 7.4]], 'none'), job: 'David Tyree, a receiver known mostly for special teams, who had caught four passes in the regular season.' },
    o('Z', 'Z', [[14, -2, 0], [14.6, 10, 1.4], [14, 22, 2.9], [12, 30, 4.2], [8, 34, 5.6], [4, 36, 7.4]]),
    d('LE', 'E', [[-5.4, 1, 0], [-6.2, -2.6, 0.7], [-6.2, -5.6, 1.6], [-4.6, -7.6, 2.6], [-3.6, -8.4, 3.4], [-3.4, -9.2, 4.4], [-3, -8.4, 5.6], [-2.6, -6, 7.4]]),
    { ...d('DT1', 'T', [[-1.4, 1, 0], [-1.6, -1.8, 0.7], [-1.6, -4.4, 1.6], [-1, -6.8, 2.2], [-0.8, -8, 2.9], [-1.2, -9, 3.6], [-0.8, -8.4, 4.6], [0, -6, 7.4]]), job: 'Jarvis Green, who has Manning by the shoulder.' },
    { ...d('DT2', 'T', [[1.6, 1, 0], [1.8, -1.8, 0.7], [1.6, -4.4, 1.6], [0.8, -7.2, 2.2], [0.2, -8.4, 2.9], [-0.4, -9.6, 3.6], [0, -9.4, 4.4], [0.6, -8, 5.6], [1, -6, 7.4]]), job: 'Richard Seymour, who grabs the back of Manning\'s jersey.' },
    d('RE', 'E', [[6.2, 1, 0], [7.2, -2.6, 0.7], [7.2, -5.6, 1.6], [5.6, -7.8, 2.6], [4.4, -9, 3.4], [3.2, -10, 4.4], [2.4, -9.4, 5.6], [2, -7, 7.4]]),
    { ...d('OLB', 'L', [[-7.4, 1.4, 0], [-8, -2.6, 0.8], [-7, -6.4, 1.8], [-5.2, -9.4, 3], [-4, -10.8, 4], [-3, -11, 4.6], [-2.8, -11, 5.2], [-2.6, -10.6, 7.4]]), job: 'Mike Vrabel, who knocks Manning down just after the throw.' },
    d('LB', 'L', [[0.4, 6, 0], [0, 8, 0.8], [-1, 11, 1.8], [-2.4, 14, 3], [-2.8, 17, 4.2], [-2.4, 22, 5.4], [-1.6, 27, 6.4], [-1.2, 29.6, 7.4]]),
    d('CL', 'C', [[-20, 6, 0], [-20.6, 10, 1.2], [-19.6, 22, 2.9], [-17.6, 30, 4.2], [-14.4, 33.4, 5.6], [-10.6, 34, 7.4]]),
    d('CR', 'C', [[14, 6, 0], [14.6, 11, 1.4], [14, 23, 2.9], [12, 31, 4.2], [8.4, 35, 5.6], [5, 37, 7.4]]),
    d('NB', 'N', [[-8.4, 5, 0], [-8.6, 9, 1.2], [-7.4, 16.6, 2.3], [-5.6, 21.4, 3.2], [-4.6, 24, 4], [-3.4, 27, 4.8], [-2.4, 29, 5.6], [-1.8, 30.4, 7.4]]),
    { ...d('SS', '$', [[4, 14, 0], [2.4, 17, 1.2], [0.4, 21, 2.4], [-1, 25, 3.6], [-1.6, 28.6, 4.8], [-1.2, 30.6, 5.5], [-0.6, 31.6, 5.85], [-0.2, 32.6, 6.3], [0.2, 33.2, 7.4]], true), job: 'Rodney Harrison, the safety, covering Tyree.' },
    d('FS', 'F', [[-4, 16, 0], [-4.6, 20, 1.2], [-5.6, 25, 2.6], [-6, 29, 4], [-4.6, 32, 5.4], [-3, 33.4, 6.4], [-2.4, 33.8, 7.4]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.3 }, { t: 4.4, to: 'H', air: 1.45 }],
  beats: [
    { t: 0, label: 'Third and 5', text: 'The Giants trail 14 to 10 with 1:15 left, third and 5 at their own 44. Manning is in the shotgun with four receivers out.' },
    { t: 1.6, label: 'Collapse', text: 'New England\'s rush collapses the pocket. Two linemen get to Manning at once, one by the shoulder and one by the back of his jersey.' },
    { t: 2.9, label: 'Escape', text: 'Manning twists and pulls free, and backs out of the pile to about his own 34.' },
    { t: 4.4, label: 'Throw', text: 'He sets and throws high down the middle toward Tyree, who has Harrison, the ringed safety, on his back. Vrabel knocks Manning down a moment later.' },
    { t: 5.85, label: 'Helmet', text: 'Tyree leaps, Harrison swipes at the ball, and Tyree pins it against the crown of his helmet with one hand as they fall at the New England 24.' },
  ],
  result: 'A 32-yard gain and a first down with 59 seconds left. Four plays later Manning threw to Plaxico Burress for the winning touchdown, and the Giants won 17 to 14.',
};
