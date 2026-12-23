// Notre Dame at Army, November 1, 1913: Gus Dorais's touchdown pass to
// Knute Rockne. Rockne said he had limped back to the huddle after earlier
// plays until the Army halfback covering him "figured I wasn't worth
// watching"; on this play the halfback drifts in toward a fake plunge and
// Rockne runs past him down the left side. The record gives the pass as 25
// yards officially and about 35 in the air, caught on the run near the goal
// line; the line-up is drawn in general terms (seven on the line, the
// passer at least five yards back as the 1910 rules required, a 7-2-2
// defense with its two deep backs), and each man's path is ours. The what-if is the honest
// halfback, who stays deep with Rockne, so Dorais throws short to Joe
// Pliska in the flat instead.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

/** A lineman giving ground slowly in pass protection, and the rusher across from him. */
const blocker = (id: string, label: string, x: number): PlayerDef =>
  o(id, label, [[x, -1, 0], [x * 1.03, -1.7, 0.8], [x * 1.06, -2.3, 1.8], [x * 1.08, -2.9, 3.0], [x * 1.1, -3.4, 4.6]]);
const rusher = (id: string, label: string, x: number): PlayerDef =>
  d(id, label, [[x, 1, 0], [x * 1.03, 0, 0.8], [x * 1.06, -0.6, 1.8], [x * 1.08, -1.2, 3.0], [x * 1.1, -1.7, 4.6]]);

const PLISKA: Key[] = [[-2.6, -4.2, 0], [-4.6, -3.4, 0.6], [-7.4, -1.6, 1.3], [-9.4, 0.6, 2.0], [-10.6, 3.4, 2.6], [-11.2, 6.8, 3.4], [-11.4, 9.0, 4.0], [-11.5, 9.8, 4.6]];

export const dorais: Play = {
  id: 'dorais-rockne',
  title: 'Dorais to Rockne, Notre Dame at Army, 1913',
  era: 1913,
  duration: 4.6,
  goal: 25,
  view: [-16, 16, -10, 31],
  variantLabel: 'The halfback',
  players: [
    o('LE', 'E', [[-6, -1, 0], [-7.0, -0.4, 0.5], [-7.6, 1.6, 0.9], [-8.0, 4.4, 1.4], [-8.6, 11, 2.2], [-9.6, 18, 3.0], [-10.1, 24, 3.7], [-10.2, 28.5, 4.3], [-10.2, 29.5, 4.6]]),
    blocker('LT', 'T', -4),
    blocker('LG', 'G', -2),
    blocker('C', 'C', 0),
    blocker('RG', 'G', 2),
    blocker('RT', 'T', 4),
    blocker('RE', 'E', 6),
    o('QB', 'QB', [[0, -4.5, 0], [0, -6.5, 0.8], [0.1, -7.5, 1.6], [0, -7.6, 2.4], [-0.6, -7.0, 3.2], [-1.2, -6.4, 4.6]], 'none'),
    o('LH', 'HB', PLISKA),
    o('FB', 'FB', [[1.2, -3, 0], [2.6, -2.8, 0.5], [3.2, -2.5, 1.2], [2.0, -4.2, 2.2], [1.0, -5.0, 3.2], [0.8, -5.2, 4.6]], 'none'),
    o('RH', 'HB', [[2.6, -4.2, 0], [1.6, -5.6, 0.8], [-1.6, -6.2, 1.6], [-2.6, -6.0, 2.4], [-2.9, -5.8, 3.2], [-3.4, -6.2, 4.6]], 'block'),
    d('DEL', 'E', [[-6.6, 1, 0], [-5.8, 0.0, 0.5], [-5.0, -1.6, 1.0], [-4.4, -3.4, 1.6], [-4.0, -4.6, 2.4], [-3.9, -4.6, 3.2], [-3.9, -4.4, 4.6]]),
    rusher('DTL', 'T', -4),
    rusher('DGL', 'G', -2),
    rusher('DC', 'C', 0),
    rusher('DGR', 'G', 2),
    rusher('DTR', 'T', 4),
    rusher('DER', 'E', 6),
    d('LBL', 'B', [[-2.5, 4, 0], [-1.6, 2.8, 0.7], [-2.8, 4.4, 1.6], [-4.6, 7.0, 2.6], [-6.0, 9.0, 3.6], [-6.6, 10, 4.6]]),
    d('LBR', 'B', [[2.5, 4, 0], [2.9, 2.6, 0.7], [2.4, 3.6, 1.6], [0.5, 6.0, 2.6], [-1.0, 8.0, 3.6], [-1.8, 9.2, 4.6]]),
    d('HL', 'HB', [[-9, 8, 0], [-8.4, 7.2, 0.8], [-6.6, 6.4, 1.6], [-6.6, 8.0, 2.3], [-7.8, 14, 3.1], [-8.6, 20, 3.9], [-9.0, 23.5, 4.6]], true),
    d('HR', 'HB', [[3, 14, 0], [2.4, 15, 1.0], [0, 17.4, 2.0], [-3.0, 20.4, 2.9], [-5.4, 23.4, 3.6], [-7.2, 26.6, 4.6]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.3 }, { t: 2.4, to: 'LE', air: 1.3 }],
  variants: [
    {
      id: 'limp',
      label: 'Drifts in',
      result: 'The halfback, no longer taking the limping Rockne seriously, had stepped up to help on the fake plunge, and by the time he turned to run with Rockne he was five yards behind. Dorais threw to a spot near the goal line and Rockne caught the ball in stride, about 35 yards from where it left Dorais\'s hand, and ran it in.',
    },
    {
      id: 'deep',
      label: 'Stays deep',
      players: {
        HL: { path: [[-9, 8, 0], [-9.0, 9.6, 0.8], [-9.0, 13, 1.6], [-8.8, 17.5, 2.4], [-8.8, 22, 3.1], [-8.9, 25.5, 3.7], [-9.0, 27.5, 4.6]] },
        HR: { path: [[3, 14, 0], [2.0, 15, 1.0], [-0.6, 17, 2.0], [-2.8, 19, 2.9], [-4.4, 21, 3.6], [-5.6, 22.6, 4.6]] },
        LBL: { path: [[-2.5, 4, 0], [-1.6, 2.8, 0.7], [-3.6, 3.6, 1.6], [-7.4, 6.0, 2.6], [-10.0, 8.6, 3.6], [-10.6, 10.4, 4.6]] },
      },
      ball: [{ t: 0, to: 'QB', air: 0.3 }, { t: 1.9, to: 'LH', air: 0.5 }],
      beats: [
        { t: 0, label: 'Snap', text: 'Notre Dame, on Army\'s 25. Dorais takes the snap five yards deep, as the rules of the time required of a passer. Rockne is the left end.' },
        { t: 0.6, label: 'Fake', text: 'The fullback plunges into the line as if carrying the ball, and Rockne limps off the line. Watch the Army halfback on his side, ringed in white.' },
        { t: 1.6, label: 'Rockne', text: 'Rockne sprints down the left side, but this halfback ignores the fake and runs with him. Pliska swings out into the flat.' },
        { t: 1.9, label: 'Throw', text: 'Dorais takes what the defense leaves him and throws short to Pliska, before the defender behind the line can get across.' },
      ],
      result: 'The halfback ran with Rockne all the way, so Dorais threw short to Pliska, who had swung out into the flat with nobody near him. Pliska turned upfield and gained about eight yards before the defender behind the line caught him.',
    },
  ],
  beats: [
    { t: 0, label: 'Snap', text: 'Notre Dame, on Army\'s 25. Dorais takes the snap five yards deep, as the rules of the time required of a passer. Rockne is the left end.' },
    { t: 0.6, label: 'Fake', text: 'The fullback plunges into the line as if carrying the ball, and Rockne limps off the line as he has all afternoon. Watch the Army halfback on his side, ringed in white.' },
    { t: 1.6, label: 'Rockne', text: 'Rockne stops limping and sprints down the left side. Pliska swings out into the flat as a second target.' },
    { t: 2.4, label: 'Throw', text: 'Dorais lets the ball go before Rockne has turned to look for it, aiming at the spot where he will be.' },
  ],
  read: {
    t: 1.6,
    ask: 'You are Dorais. Watch the ringed halfback, then choose where to throw.',
    options: ['Deep to Rockne, ahead of him', 'Short to Pliska in the flat', 'Nowhere: run it'],
    answer: { limp: 0, deep: 1 },
    why: {
      limp: ['Right: the halfback stepped up for the fake, and the only other deep defender started on the far side of the field.', 'Pliska is open too, but Rockne has a step on everyone with 25 yards to the goal.', 'A run into seven linemen gains little; there is an open receiver.'],
      deep: ['The halfback is still deeper than Rockne and turning to run with him; a deep throw is a gamble against a defender who is looking for it.', 'Right: the halfback took Rockne, and the defender behind the line on that side is still inside, so nobody covers Pliska.', 'There is an open receiver in the flat.'],
    },
  },
};
