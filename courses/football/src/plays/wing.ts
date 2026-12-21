// Lessons 10 and 11: the single wing. The line is unbalanced to the right
// (both tackles on the right of the center), the tailback stands five
// yards back and takes the snap directly, the fullback sets beside him, the
// blocking back crouches behind the line on the strong side and the
// wingback stands just outside the right end.
//
// Lesson 10 runs Pop Warner's off-tackle power into a seven-man line with a
// diamond behind it, and asks the tailback to read the end the blocking
// back kicks out. Lesson 11 runs the same offense into a 6-2: the power
// first, then a pass off the run fake that finds the hole between two
// linebackers and a lone safety, then the same pass against a 5-3 that
// drops one more man into it.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

/** The single-wing offense running off-tackle power to the right. */
const powerOffense = (): PlayerDef[] => [
  o('LE', 'E', [[-3.6, -1, 0], [-2.9, 0.1, 0.6], [-2.8, 0.5, 2.8]], 'block'),
  o('LG', 'G', [[-1.8, -1, 0], [-1.6, -2.2, 0.3], [4.6, -1.8, 0.9], [7.0, 0.8, 1.3], [7.2, 6.0, 2.0]], 'block'),
  o('C', 'C', [[0, -1, 0], [-0.5, 0.2, 0.5], [-0.3, 0.6, 2.8]], 'block'),
  o('RG', 'G', [[1.8, -1, 0], [1.6, 0.3, 0.5], [1.8, 0.7, 2.8]], 'block'),
  o('LT', 'T', [[3.6, -1, 0], [3.5, 0.3, 0.5], [3.7, 0.6, 2.8]], 'block'),
  o('RT', 'T', [[5.4, -1, 0], [5.6, 0.4, 0.5], [5.0, 1.8, 1.2], [4.8, 2.5, 2.8]], 'block'),
  o('RE', 'E', [[7.2, -1, 0], [6.8, 0.4, 0.5], [5.9, 2.0, 1.2], [5.9, 2.7, 2.8]], 'block'),
  o('BB', 'BB', [[2.7, -2.2, 0], [6.6, -1.6, 0.6], [8.7, 0.0, 1.0]], 'block'),
  o('WB', 'WB', [[8.6, -2.0, 0], [9.6, 1.0, 0.6], [10.2, 5.4, 1.4]], 'block'),
  o('FB', 'FB', [[1.2, -4.6, 0], [4.6, -3.2, 0.6], [7.2, -0.8, 1.1], [7.0, 3.0, 1.5], [6.2, 5.4, 2.1], [6.0, 6.6, 2.8]], 'block'),
  o('TB', 'TB', [[-0.4, -5.4, 0], [1.8, -5.0, 0.5], [5.6, -2.8, 1.0], [7.2, 0.0, 1.35], [7.6, 4.0, 1.8], [8.4, 8.5, 2.4], [8.6, 10.5, 2.8]]),
];

/** The squeeze: the end crashes inside, the blocking back logs him in, and the tailback bounces outside. */
const SQUEEZE = {
  E2: { path: [[9.2, 1, 0], [8.2, 0.4, 0.6], [7.6, 0.0, 1.1], [7.4, 0.2, 1.6]] as Key[] },
  BB: { path: [[2.7, -2.2, 0], [6.6, -1.6, 0.6], [8.8, -0.4, 1.0], [8.8, 0.0, 1.6]] as Key[] },
  WB: { path: [[8.6, -2.0, 0], [9.4, 1.6, 0.6], [9.4, 6.0, 1.4]] as Key[] },
  HR: { path: [[10, 7.5, 0], [10.0, 7.0, 0.8], [9.8, 6.8, 1.4], [10.6, 8.6, 2.6]] as Key[] },
  TB: { path: [[-0.4, -5.4, 0], [1.8, -5.0, 0.5], [5.6, -2.8, 1.0], [8.4, -1.4, 1.3], [10.4, 0.8, 1.6], [11.2, 5.0, 2.1], [11.6, 8.8, 2.6], [11.6, 9.6, 2.8]] as Key[] },
  HL: { path: [[-7, 7.5, 0], [2.0, 10.0, 1.6], [11.0, 10.4, 2.8]] as Key[] },
};

/** Lesson 10: off-tackle power into a seven-man line with a diamond behind it (7-1-2-1). */
export const singleWing: Play = {
  id: 'single-wing',
  title: 'Single-wing off-tackle power against a seven-man line',
  era: 1912,
  duration: 2.8,
  toGain: 10,
  view: [-12, 16, -7, 15],
  variantLabel: 'The end',
  players: [
    ...powerOffense(),
    d('E1', 'E', [[-4.8, 1, 0], [-3.0, -2.2, 1.0], [1.5, -1.5, 2.0], [4.0, 0, 2.8]]),
    d('T1', 'T', [[-2.6, 1, 0], [-2.6, 1.4, 0.6], [-2.4, 1.9, 2.8]]),
    d('G1', 'G', [[-0.6, 1, 0], [-0.6, 1.2, 0.5], [-0.2, 1.6, 2.8]]),
    d('MC', 'C', [[1.4, 1, 0], [1.6, 1.2, 0.5], [2.0, 1.7, 2.8]]),
    d('G2', 'G', [[3.6, 1, 0], [3.4, 1.0, 0.5], [3.8, 1.6, 2.8]]),
    d('T2', 'T', [[6.3, 1, 0], [6.1, 1.2, 0.5], [5.5, 2.9, 1.2], [5.4, 3.6, 2.8]]),
    d('E2', 'E', [[9.2, 1, 0], [8.9, 0.6, 0.6], [9.8, 0.0, 1.2]], true),
    d('M', 'L', [[2.6, 4, 0], [4.6, 3.8, 0.8], [6.6, 4.4, 1.5]]),
    d('HL', 'H', [[-7, 7.5, 0], [2.0, 10.0, 1.6], [7.8, 11.4, 2.8]]),
    d('HR', 'H', [[10, 7.5, 0], [10.2, 6.8, 0.8], [10.4, 6.6, 1.4]]),
    d('S', 'S', [[1, 13, 0], [4.4, 9.6, 1.4], [6.6, 7.6, 2.0], [8.0, 10.2, 2.8]]),
  ],
  ball: [{ t: 0, to: 'TB', air: 0.35 }],
  variants: [
    {
      id: 'kicked',
      label: 'Kicked out',
      result: 'The end took the block and was driven toward the sideline, so the hole opened inside him. With two men on the tackle and a guard and the fullback leading through, the tailback was ten yards downfield before the halfback and the safety got to him.',
    },
    {
      id: 'squeezed',
      label: 'Squeezes in',
      players: SQUEEZE,
      result: 'The end crashed inside to close the hole, and the blocking back sealed him there instead. The tailback bounced outside the block and ran down the sideline until the far halfback forced him out about nine yards on.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The ball goes straight back five yards to the tailback. Both tackles line up right of the center, so the right side has four linemen and the wingback outside them.' },
    { t: 0.5, label: 'Blocks', text: 'The end and the tackle double-team the defensive tackle over the hole, the blocking back heads for the defensive end, and the left guard pulls behind the line to lead.' },
    { t: 1.0, label: 'Read', text: 'The tailback has the ball and a crowd of blockers ahead of him. Where he cuts depends on what the end did with the blocking back.' },
    { t: 1.4, label: 'Through', text: 'The pulling guard turns upfield through the hole and the fullback walls off the inside. The runner follows them.' },
  ],
  read: {
    t: 1.0,
    ask: 'You are the tailback with the ball. Watch the ringed defensive end. Do you cut inside the blocking back or bounce outside him?',
    options: ['Cut inside', 'Bounce outside'],
    answer: { kicked: 0, squeezed: 1 },
    why: {
      kicked: ['Right: the end was driven out toward the sideline, so the hole is inside him.', 'The end is out there with the blocking back on him; running outside runs into both.'],
      squeezed: ['The end has crashed into the hole; going inside runs into him.', 'Right: the blocking back has sealed the end inside, so the edge is open.'],
    },
  },
};

/** The single-wing pass off the power fake: the right end runs up behind the linebackers, the wingback to the flat. */
const PASS: Record<string, { path: Key[]; end?: PlayerDef['end'] }> = {
  RE: { path: [[7.2, -1, 0], [7.0, 4.0, 0.6], [5.0, 9.0, 1.2], [3.4, 11.0, 1.6], [3.0, 11.2, 2.2]], end: 'arrow' },
  WB: { path: [[8.6, -2.0, 0], [10.6, 0.6, 0.6], [13.4, 2.4, 1.4]], end: 'arrow' },
  RT: { path: [[5.4, -1, 0], [5.6, -2.2, 0.6]] },
  LG: { path: [[-1.8, -1, 0], [-1.6, -2.2, 0.6]] },
  BB: { path: [[2.7, -2.2, 0], [4.2, -2.6, 0.6]] },
  FB: { path: [[1.2, -4.6, 0], [3.0, -3.6, 0.6], [6.4, -2.6, 1.1]] },
  TB: { path: [[-0.4, -5.4, 0], [1.6, -5.2, 0.5], [3.0, -6.0, 1.0], [2.8, -6.6, 1.5]], end: 'none' },
  E2: { path: [[9.2, 1, 0], [8.0, -2.0, 0.8], [6.6, -3.0, 1.2], [6.4, -3.0, 2.0]] },
  T2: { path: [[6.3, 1, 0], [5.8, -1.0, 0.8], [5.6, -0.4, 1.5]] },
};

/** Lesson 11: the same offense against a 6-2, running and then passing, and the pass against a 5-3. */
export const sixTwo: Play = {
  id: 'six-two',
  title: 'The single wing against the 6-2: the power, the pass, and the pass against a 5-3',
  era: 1935,
  duration: 2.8,
  toGain: 10,
  view: [-12, 16, -8, 16],
  variantLabel: 'The play',
  players: [
    ...powerOffense(),
    d('E1', 'E', [[-4.6, 1, 0], [-3.0, -2.2, 1.0], [1.5, -1.5, 2.0]]),
    d('T1', 'T', [[-2.0, 1, 0], [-2.2, 1.4, 0.6]]),
    d('G1', 'G', [[0.9, 1, 0], [0.8, 1.2, 0.5]]),
    d('G2', 'G', [[3.6, 1, 0], [3.4, 1.0, 0.5], [3.8, 1.6, 2.8]]),
    d('T2', 'T', [[6.3, 1, 0], [6.1, 1.2, 0.5], [5.5, 2.9, 1.2], [5.4, 3.6, 2.8]]),
    d('E2', 'E', [[9.2, 1, 0], [8.9, 0.6, 0.6], [9.8, 0.0, 1.2]]),
    d('LB1', 'L', [[0.6, 4.2, 0], [3.4, 3.8, 0.8], [5.2, 3.2, 1.4]]),
    d('LB2', 'L', [[5.6, 4.2, 0], [7.0, 2.6, 0.9], [7.4, 1.6, 1.3]]),
    d('HL', 'H', [[-8, 8, 0], [0.0, 8.6, 1.6], [6.0, 4.0, 2.4]]),
    d('HR', 'H', [[11, 8, 0], [10.6, 6.6, 0.8], [10.4, 6.6, 1.4]]),
    d('S', 'S', [[1, 14, 0], [4.4, 10.4, 1.4], [6.4, 6.0, 2.2]]),
  ],
  ball: [{ t: 0, to: 'TB', air: 0.35 }],
  variants: [
    {
      id: 'run',
      label: 'Power, 6-2',
      players: {
        TB: { path: [[-0.4, -5.4, 0], [1.8, -5.0, 0.5], [5.6, -2.8, 1.0], [7.2, 0.0, 1.35], [7.4, 1.8, 1.7], [7.4, 2.4, 2.0]] },
        LB2: { path: [[5.6, 4.2, 0], [7.0, 3.0, 0.9], [7.4, 3.0, 1.4]] },
      },
      result: 'The second linebacker, lined up right over the hole, filled it as the tailback arrived. A seven-man line gave the tailback one defender too few at the point of attack; the 6-2 gives him one too many, and the play gains two yards.',
    },
    {
      id: 'pass',
      label: 'Pass, 6-2',
      players: {
        ...PASS,
        LB1: { path: [[0.6, 4.2, 0], [3.4, 3.0, 0.8], [5.0, 1.4, 1.4]] },
        LB2: { path: [[5.6, 4.2, 0], [7.0, 2.6, 0.9], [7.2, 1.4, 1.4]] },
        S: { path: [[1, 14, 0], [1.6, 14.4, 1.0], [2.6, 13.4, 1.8], [3.0, 12.4, 2.4]] },
        HR: { path: [[11, 8, 0], [12.0, 6.0, 1.0], [13.2, 3.4, 1.8]] },
      },
      ball: [{ t: 0, to: 'TB', air: 0.35 }, { t: 1.5, to: 'RE', air: 0.6 }],
      result: 'Both linebackers bit on the run fake and came up to the line. Behind them only the safety was left in the middle of the field, and the end caught the ball eleven yards downfield, right between them.',
    },
    {
      id: 'five',
      label: 'Pass, 5-3',
      players: {
        ...PASS,
        G1: { path: [[-1.2, 3.6, 0], [0.6, 6.6, 0.6], [2.6, 9.8, 1.4], [3.0, 10.6, 2.0]] },
        LB1: { path: [[0.6, 4.2, 0], [3.4, 3.0, 0.8], [5.0, 1.4, 1.4]] },
        LB2: { path: [[5.6, 4.2, 0], [7.0, 2.6, 0.9], [7.2, 1.4, 1.4]] },
        S: { path: [[1, 14, 0], [1.6, 14.4, 1.0], [2.6, 13.4, 1.8], [3.0, 12.4, 2.4]] },
        HR: { path: [[11, 8, 0], [12.0, 6.0, 1.0], [13.2, 3.4, 1.8]] },
      },
      ball: [{ t: 0, to: 'TB', air: 0.35 }, { t: 1.5, to: 'G1', air: 0.6 }],
      result: 'With one lineman taken off the line and stood up as a third linebacker, someone was left in the middle when the other two bit on the fake. He dropped straight back into the throwing lane and caught the pass himself.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'The defense has six on the line and two linebackers behind them, with two halfbacks and a safety deep. The single wing snaps the ball to its tailback.' },
    { t: 0.6, label: 'Fake', text: 'The play starts like the power: the line blocks, the backs head for the off-tackle hole, and the defense reacts to what it sees.' },
    { t: 1.5, label: 'Decide', text: 'The tailback still has the ball, five yards behind the line, so he can throw it. Watch what the linebackers did.' },
  ],
};
