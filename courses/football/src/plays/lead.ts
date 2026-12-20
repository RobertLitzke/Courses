// Lesson 1: a plain run on first and 10, to show the board and how a down
// ends. The offense is in the I formation (the fullback and tailback lined
// up behind the quarterback); the fullback leads through the gap between
// the right guard and the right tackle and blocks the middle linebacker,
// and the tailback follows him. Two defenders meet the runner four yards on.

import type { Play } from 'playboard/play';
import { fourThree, moving } from './defense';

export const firstDown: Play = {
  id: 'first-down',
  title: 'A lead run from the I formation, first and 10',
  duration: 3,
  toGain: 10,
  players: [
    { id: 'SE', side: 'offense', label: 'X', path: [[-14, -1, 0], [-13.4, 6.5, 1.3]], end: 'block' },
    { id: 'LT', side: 'offense', label: 'LT', path: [[-3.6, -1, 0], [-4.3, 0.2, 0.5]] },
    { id: 'LG', side: 'offense', label: 'LG', path: [[-1.8, -1, 0], [-1.6, 0.1, 0.5]] },
    { id: 'C', side: 'offense', label: 'C', path: [[0, -1, 0], [-0.4, 0.1, 0.6]] },
    { id: 'RG', side: 'offense', label: 'RG', path: [[1.8, -1, 0], [2.0, 0.1, 0.5]] },
    { id: 'RT', side: 'offense', label: 'RT', path: [[3.6, -1, 0], [4.2, 0.4, 0.5], [5.0, 2.4, 1.0]] },
    { id: 'TE', side: 'offense', label: 'Y', path: [[5.4, -1, 0], [6.3, 0.1, 0.5]], end: 'block' },
    { id: 'QB', side: 'offense', label: 'QB', path: [[0, -2.4, 0], [0.7, -4.2, 0.55], [-0.6, -5.2, 1.1]], end: 'none' },
    { id: 'FB', side: 'offense', label: 'FB', path: [[0, -4.6, 0], [2.6, -1, 0.65], [2.2, 2.5, 1.05]], end: 'block' },
    { id: 'TB', side: 'offense', label: 'TB', path: [[0, -7, 0], [0.6, -5.1, 0.7], [2.7, -1, 1.4], [2.8, 2, 1.95], [2.5, 4, 2.6]] },
    { id: 'FL', side: 'offense', label: 'Z', path: [[12, -2, 0], [12, 6, 1.1], [11.8, 8.2, 1.5]], end: 'block' },
    ...moving(fourThree(), {
      LE: [[-4.8, 0.6, 0.5]],
      LDT: [[-1.4, 0.7, 0.5]],
      RDT: [[2.1, 0.8, 0.5]],
      RE: [[6.4, 0.7, 0.5]],
      W: [[-1.2, 4.6, 1.0], [1.6, 4.4, 2.6]],
      M: [[1.4, 3.6, 0.8], [2.0, 3.0, 1.05]],
      S: [[5.3, 3.1, 1.0]],
      CL: [[-13.3, 7.8, 1.3]],
      CR: [[12, 8.5, 1.4]],
      SS: [[3.4, 6.4, 1.9], [2.9, 4.7, 2.6]],
      FS: [[-1, 9.5, 2.6]],
    }),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.7, to: 'TB' }],
  beats: [
    { t: 0, label: 'Set', text: 'First and 10 at the offense\'s own 25. The blue line is the line of scrimmage and the yellow line, ten yards on, is the line to gain. White lines are each offensive player\'s job: a run or route ends in an arrow, a block in a T.' },
    { t: 0.1, label: 'Snap', text: 'The center snaps the ball to the quarterback. Every lineman fires into the man in front of him, and the fullback starts for the gap between the right guard and right tackle.' },
    { t: 0.7, label: 'Handoff', text: 'The quarterback turns and hands the ball to the tailback, who follows the fullback toward the gap. The gold ring marks whoever has the ball.' },
    { t: 1.4, label: 'The hole', text: 'The fullback meets the middle linebacker in the hole. The tailback runs through it, past the line of scrimmage.' },
    { t: 2.3, label: 'Tackle', text: 'The weak-side linebacker and the strong safety close on him from both sides.' },
  ],
  result: 'He goes down four yards past the line. The officials mark the ball where he fell, the yellow line stays where it was, and it is second and 6 from the offense\'s own 29.',
};
