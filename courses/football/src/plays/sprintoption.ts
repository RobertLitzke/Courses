// Lesson 23: Sprint Right Option, the 49ers' call on "The Catch" (NFC
// championship, January 10, 1982), from the Dallas 6. Montana sprints right;
// Freddie Solomon in the slot runs a square out at the goal line, his first
// read; Dwight Clark, outside him, picks Solomon's defender and then runs
// across the back of the end zone, the second read. Earlier in the game the
// same play scored to Solomon; on third and 3 at the end, Solomon slipped,
// Dallas covered him, and Montana threw high to Clark. The end zone runs from
// y = 6 to y = 16.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const CLARK: Key[] = [[12.5, -1, 0], [10.8, 1.4, 0.6], [9.0, 7.0, 1.3], [5.0, 9.4, 1.9], [6.4, 11.0, 2.5], [6.8, 11.6, 2.9], [7.2, 12.0, 3.2]];

export const sprintOption: Play = {
  id: 'sprint-option',
  title: 'Sprint Right Option from the Dallas 6: the first read open, then The Catch',
  era: 1982,
  duration: 3.2,
  toGain: 3,
  goal: 6,
  view: [-12, 17, -8, 17],
  variantLabel: 'The out',
  players: [
    o('TE', 'Y', [[-5.4, -1, 0], [-5.0, 4.0, 1.0], [-2.0, 8.0, 2.0], [0.4, 9.6, 3.2]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-2.8, -2.2, 0.7], [-1.0, -2.8, 1.6], [0.6, -3.0, 3.2]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-0.8, -2.2, 0.7], [1.2, -2.6, 1.6], [2.8, -2.6, 3.2]]),
    o('C', 'C', [[0, -1, 0], [1.0, -2.0, 0.7], [2.8, -2.4, 1.6], [4.4, -2.4, 3.2]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.8, -1.8, 0.7], [4.6, -2.2, 1.6], [6.0, -2.2, 3.2]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.8, -1.6, 0.7], [6.4, -2.0, 1.6], [7.6, -2.2, 3.2]]),
    o('QB', 'QB', [[0, -2.4, 0], [3.0, -4.2, 0.7], [7.0, -4.4, 1.3], [10.0, -3.8, 2.0], [11.2, -3.2, 2.45], [11.6, -3.0, 3.2]], 'none'),
    o('RB', 'RB', [[-1.0, -5.0, 0], [3.4, -4.6, 0.6], [6.6, -2.8, 1.2], [8.6, -2.0, 1.8]], 'block'),
    o('FB', 'FB', [[1.4, -5.0, 0], [4.8, -3.2, 0.6], [7.6, -1.6, 1.2]], 'block'),
    o('S', 'H', [[8.4, -1.5, 0], [8.4, 5.6, 0.9], [12.0, 6.6, 1.3], [14.0, 6.8, 1.6], [15.0, 7.4, 2.2], [15.4, 8.4, 3.2]]),
    o('X', 'X', CLARK),
    d('LE', 'E', [[-5, 1, 0], [-3.4, -1.0, 0.9], [-0.6, -2.6, 1.8], [2.6, -3.8, 3.2]]),
    d('LDT', 'T', [[-1.5, 1, 0], [-0.2, -1.4, 0.8], [1.6, -2.0, 1.8], [3.4, -2.6, 3.2]]),
    d('RDT', 'T', [[2.2, 1, 0], [3.4, -1.2, 0.8], [5.4, -1.6, 1.8], [6.8, -1.8, 3.2]]),
    d('RE', 'E', [[6.6, 1, 0], [7.6, -1.4, 0.8], [9.6, -3.0, 1.8], [10.8, -3.8, 2.5], [11.2, -3.6, 3.2]], true),
    d('W', 'W', [[-4, 4.5, 0], [-2.6, 6.8, 1.0], [0.4, 8.0, 2.0], [2.0, 8.6, 3.2]]),
    d('M', 'M', [[0, 4.5, 0], [3.2, 4.8, 1.0], [6.0, 5.2, 2.0], [7.4, 5.8, 3.2]]),
    d('SL', 'S', [[6, 4.5, 0], [8.6, 1.4, 1.0], [10.2, -1.6, 1.9], [11.0, -2.6, 2.5], [11.2, -2.6, 3.2]]),
    d('CL', 'C', [[-12, 5, 0], [-10, 8, 1.2], [-6, 10, 2.4], [-4.4, 10.6, 3.2]]),
    d('CR', 'C', [[12.5, 5.0, 0], [11.4, 6.6, 0.8], [9.0, 8.6, 1.6], [6.8, 10.2, 2.4], [6.6, 11.0, 2.9], [6.8, 11.4, 3.2]]),
    d('N', 'N', [[9.4, 7.0, 0], [11.0, 6.4, 0.9], [13.0, 6.4, 1.4], [14.4, 7.0, 2.2], [15.0, 7.8, 3.2]]),
    d('FS', 'F', [[0, 11, 0], [1.6, 11.6, 1.0], [3.6, 12.0, 2.0], [5.2, 12.6, 3.2]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.2, to: 'S', air: 0.35 }],
  variants: [
    {
      id: 'open',
      label: 'Solomon open',
      players: {
        N: { path: [[9.4, 7.0, 0], [10.4, 5.4, 0.9], [11.6, 5.2, 1.4], [13.6, 6.0, 2.2], [14.6, 7.2, 3.2]] },
      },
      result: 'Clark\'s pick slowed the defender on Solomon for a step, and Solomon turned out to the sideline at the goal line with nobody between him and the ball. Montana threw on time and Solomon caught it in the end zone, the first read open, as it had been earlier in the game.',
    },
    {
      id: 'catch',
      label: 'Solomon covered',
      players: {
        S: { path: [[8.4, -1.5, 0], [8.4, 4.6, 0.8], [8.8, 4.4, 1.1], [10.2, 5.4, 1.8], [12.0, 6.2, 2.4], [13.0, 6.8, 3.2]] },
        N: { path: [[9.4, 7.0, 0], [9.6, 5.6, 0.8], [10.2, 5.4, 1.4], [11.4, 6.0, 2.0], [12.8, 6.6, 2.6], [13.4, 7.0, 3.2]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 2.45, to: 'X', air: 0.5 }],
      result: 'Solomon slipped coming out of his cut and the corner was on him, so Montana kept running right with three Cowboys chasing him toward the sideline. Clark had run across the back of the end zone and turned back toward his quarterback. Montana threw high, off his back foot, and Clark went up and caught it at the end line with his fingertips. 49ers 28, Cowboys 27.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Third and 3 at the Dallas 6, 58 seconds left, Dallas ahead 27 to 21. Solomon is in the slot on the right; Clark is outside him. The end zone is the ten yards beyond the goal line.' },
    { t: 0.6, label: 'Pick', text: 'Montana sprints right. Clark runs inside to cross the path of the man covering Solomon, then heads for the end zone.' },
    { t: 1.2, label: 'First read', text: 'Solomon breaks out toward the sideline at the goal line. If he is open, the ball goes now.' },
    { t: 2.0, label: 'Second read', text: 'Clark crosses the back of the end zone, turns, and comes back toward the sideline Montana is running to.' },
  ],
  read: {
    t: 1.15,
    ask: 'You are Montana, sprinting right with the ringed end chasing you. Solomon is breaking to the sideline. What do you do?',
    options: ['Throw to Solomon on the out', 'Hold it and keep running for Clark', 'Throw it away out of bounds'],
    answer: { open: 0, catch: 1 },
    why: {
      open: ['Right: the first read is open at the goal line; throw it on time.', 'Holding it when the first read is open gives the rush a chance to reach you.', 'Solomon is open for the touchdown; there is nothing to save.'],
      catch: ['The corner is all over him after his slip; a throw there is an interception.', 'Right: the first read is covered, so you keep moving and wait for the second.', 'It is third down with Clark still to come; throwing it away gives up the play.'],
    },
  },
};
