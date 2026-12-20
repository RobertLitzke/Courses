// Branch lesson G5: the Philly Special, Super Bowl LII, February 4, 2018,
// drawn as a reconstruction. Fourth and goal at the New England 1 (y = 0
// here; the goal line is y = 1). Nick Foles walks up from the shotgun to
// stand behind the right tackle; the ball is snapped directly to Corey
// Clement, who runs left and tosses it to Trey Burton coming back the
// other way; Burton throws to Foles, alone in the right side of the end
// zone. Alignments of the other receivers and defenders are approximate.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const phillySpecial: Play = {
  id: 'philly-special',
  title: 'The Philly Special, reconstructed: a direct snap, a toss and a throw to the quarterback',
  era: 2017,
  motion: 1.2,
  duration: 4.4,
  goal: 1,
  view: [-20, 20, -10, 13],
  players: [
    o('X', 'X', [[-15, -1, 0], [-15, 2, 0.6], [-13.6, 5, 1.4], [-11.6, 7, 2.4], [-9.6, 8, 3.4], [-8.6, 8.4, 4.4]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.4, -0.4, 0.5], [-5, 0.2, 1.4], [-5.2, 0.4, 2.4], [-4.4, 0.6, 3.4], [-3.8, 0.8, 4.4]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.4, -0.4, 0.5], [-2.8, 0, 1.4], [-3, 0.2, 2.4], [-2.4, 0.4, 3.4], [-2, 0.6, 4.4]]),
    o('C', 'C', [[0, -1, 0], [-0.6, -0.4, 0.5], [-1, 0, 1.4], [-1, 0.2, 2.4], [-0.6, 0.4, 3.4], [-0.2, 0.6, 4.4]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.4, -0.4, 0.5], [1, 0, 1.4], [1, 0.2, 2.4], [1.4, 0.4, 3.4], [1.8, 0.6, 4.4]]),
    o('RT', 'RT', [[3.6, -1, 0], [3.2, -0.6, 0.5], [3, -0.2, 1.4], [3.4, 0, 2.4], [3.8, 0.2, 3.4], [4.2, 0.4, 4.4]]),
    o('Y', 'Y', [[5.6, -1, 0], [5.4, 1.4, 0.6], [4, 4, 1.4], [2, 5.6, 2.4], [0.4, 6.4, 3.4], [-0.6, 6.8, 4.4]]),
    { ...o('QB', 'QB', [[0.4, -5.2, -1.2], [1.8, -4.4, -0.8], [3.6, -3, -0.4], [4.6, -2.2, 0], [5, -2, 0.6], [6, -0.6, 1.4], [7.6, 1.6, 2.2], [9, 3.4, 2.9], [9.8, 4.2, 3.35], [10.2, 4.6, 3.8], [10.4, 4.8, 4.4]], 'none'), job: 'Nick Foles, the quarterback, who walks up to stand behind the right tackle and then slips into the end zone.' },
    { ...o('RB', 'RB', [[-1.6, -5, 0], [-2.6, -5, 0.4], [-3.8, -4.8, 0.9], [-4.6, -4.6, 1.2], [-5.2, -4, 1.6], [-5.4, -3, 2.2], [-5, -2, 3], [-4.6, -1.4, 4.4]], 'none'), job: 'Corey Clement, the running back, who takes the snap and runs left.' },
    { ...o('TE', 'TE', [[9, -2.2, -1.2], [4, -2.2, -0.6], [-1, -2.2, -0.15], [-2.2, -2.2, 0], [-3.2, -2.8, 0.4], [-3.6, -4, 0.9], [-3.6, -5.4, 1.3], [-1.6, -6.4, 1.8], [1.4, -6.6, 2.3], [3.6, -6, 2.7], [4.8, -5.2, 3.0], [5.4, -4.4, 3.4], [5.8, -3.6, 4.4]], 'none'), job: 'Trey Burton, a tight end who had been a quarterback in high school.' },
    o('Z', 'Z', [[14, -2, 0], [13.6, 2, 0.6], [12, 6, 1.4], [10, 8, 2.4], [8, 9, 3.4], [6.6, 9.4, 4.4]]),
    d('E1', 'E', [[-5, 1, 0], [-5.6, 0.4, 0.5], [-6.4, -1.4, 1.2], [-6.4, -3, 1.8], [-5.4, -4, 2.6], [-3.6, -4.4, 3.4], [-2.2, -4.4, 4.4]]),
    d('T1', 'T', [[-2.8, 1, 0], [-3, 0.6, 0.5], [-3.2, 0.4, 1.4], [-3.2, 0.2, 2.4], [-2.6, 0.2, 3.4], [-2, 0.2, 4.4]]),
    d('T2', 'T', [[-0.9, 1, 0], [-1, 0.6, 0.5], [-1.4, 0.4, 1.4], [-1.4, 0.4, 2.4], [-0.8, 0.4, 3.4], [-0.4, 0.4, 4.4]]),
    d('T3', 'T', [[0.9, 1, 0], [0.8, 0.6, 0.5], [0.6, 0.4, 1.4], [0.8, 0.4, 2.4], [1.2, 0.4, 3.4], [1.6, 0.4, 4.4]]),
    d('T4', 'T', [[2.8, 1, 0], [2.6, 0.6, 0.5], [2.4, 0.4, 1.4], [2.8, 0.4, 2.4], [3.4, 0.4, 3.4], [3.8, 0.4, 4.4]]),
    { ...d('E2', 'E', [[5.4, 1, 0], [4.6, 0.4, 0.5], [3, -1, 1.1], [1, -2.4, 1.6], [-0.6, -3.6, 2], [0.2, -3.8, 2.5], [1.4, -3.8, 2.9], [2.4, -3.4, 3.4], [3.2, -3, 4.4]], true), job: 'The end on Foles\'s side, who crashes inside toward Clement and leaves Foles unaccounted for.' },
    d('LB1', 'L', [[-4, 3.6, 0], [-5, 3, 0.5], [-6.4, 1.6, 1.2], [-7, 0.4, 1.8], [-6.4, -0.6, 2.6], [-5.4, -1, 3.4], [-4.6, -1, 4.4]]),
    d('LB2', 'L', [[0.6, 3.6, 0], [-0.4, 3.4, 0.5], [-2, 3, 1.2], [-3, 2.6, 1.8], [-1.6, 2.6, 2.6], [0.6, 2.8, 3.4], [1.8, 3, 4.4]]),
    d('LB3', 'L', [[4.4, 3.6, 0], [3.6, 3.4, 0.5], [2, 3, 1.2], [0.6, 2.8, 1.8], [1.6, 3, 2.6], [4, 3.6, 3.4], [6.2, 4, 4.4]]),
    d('CB1', 'C', [[-15, 3, 0], [-15, 4, 0.6], [-13.8, 5.6, 1.4], [-12, 7, 2.4], [-10.2, 7.6, 3.4], [-9.2, 7.8, 4.4]]),
    d('CB2', 'C', [[14, 3, 0], [13.8, 4, 0.6], [12.4, 5.8, 1.4], [10.6, 7.4, 2.4], [8.8, 8.2, 3.4], [7.6, 8.4, 4.4]]),
  ],
  ball: [{ t: 0, to: 'RB', air: 0.35 }, { t: 1.25, to: 'TE', air: 0.25 }, { t: 2.95, to: 'QB', air: 0.4 }],
  beats: [
    { t: -1.2, label: 'Walk-up', text: 'Fourth and goal at the 1, 38 seconds before halftime. Foles starts in the shotgun, then walks up beside the right tackle, calling out a signal as if checking the protection.' },
    { t: 0, label: 'Snap', text: 'The center snaps the ball straight to Clement, the running back. Burton, who went in motion across the formation, is moving left with him.' },
    { t: 1.25, label: 'Toss', text: 'Clement runs left and tosses the ball to Burton coming back the other way. The defense has flowed toward Clement.' },
    { t: 2.2, label: 'Leak', text: 'Foles, standing as a blocker a moment ago, has drifted into the right side of the end zone. The ringed end ran inside and nobody went with him.' },
    { t: 2.95, label: 'Throw', text: 'Burton throws a soft pass over the line, and Foles catches it alone.' },
  ],
  result: 'Touchdown. The extra point made it 22 to 12 at halftime, and Foles became the first player to throw and catch a touchdown pass in the same Super Bowl.',
};
