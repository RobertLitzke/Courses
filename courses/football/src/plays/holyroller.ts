// Branch lesson G2: the Holy Roller, September 10, 1978, drawn as a
// reconstruction. Oakland has the ball at San Diego's 14 (y = 0 here; the
// goal line is y = 14) with ten seconds left, trailing 20 to 14. Woodrow
// Lowe reaches Ken Stabler at the 24, the ball goes forward, Pete Banaszak
// pushes it on toward the goal line, and Dave Casper bats and kicks it
// into the end zone and falls on it. The two pills give the same motion
// under the rules of 1978 and under the rule written in 1979.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const holyRoller: Play = {
  id: 'holy-roller',
  title: 'The Holy Roller, reconstructed: the ball goes forward three times',
  era: 1978,
  duration: 5.6,
  goal: 14,
  view: [-24, 24, -13, 25],
  variantLabel: 'The rule book',
  players: [
    o('X', 'X', [[-17, -1, 0], [-17, 6, 1], [-16, 14, 2.2], [-13, 18, 3.4], [-10, 18.6, 4.6], [-8, 18.4, 5.6]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.2, -2.6, 0.6], [-4, -4.4, 1.8], [-3.2, -6.2, 2.8], [-2.6, -4.6, 4], [-2, -1.6, 5.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2, -2.8, 0.6], [-2.2, -3.6, 1.8], [-1.8, -4.8, 2.8], [-1.2, -3, 4], [-0.8, 0, 5.6]]),
    o('C', 'C', [[0, -1, 0], [0, -2.6, 0.6], [0.4, -3.4, 1.8], [0.8, -3.8, 2.8], [1, -1.6, 4], [1.2, 1.4, 5.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2, -2.8, 0.6], [2.4, -3.6, 1.8], [2.6, -3.8, 2.8], [2.6, -1.4, 4], [2.8, 1.6, 5.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.2, -2.6, 0.6], [4.8, -3.6, 1.8], [4.6, -4.6, 2.8], [4.2, -2.4, 4], [4, 0.8, 5.6]]),
    { ...o('Y', 'Y', [[5.4, -1, 0], [5.6, 5, 1], [5, 10.4, 1.9], [3.6, 9.6, 2.8], [2.6, 9.8, 3.6], [2, 11.4, 4.2], [1.6, 14.4, 4.7], [1.4, 15.4, 5], [1.2, 15.8, 5.6]], 'none'), job: 'Dave Casper, the tight end, who knocks the ball into the end zone and falls on it.' },
    o('QB', 'QB', [[0, -2.4, 0], [0, -7.6, 1.2], [-0.6, -9, 1.9], [-1, -10, 2.6], [-1.4, -10.6, 3], [-1.8, -10.8, 4], [-2, -10.6, 5.6]], 'none'),
    { ...o('RB', 'RB', [[1.8, -5, 0], [3, -3, 0.8], [3.4, -0.4, 1.6], [2.4, 1, 2.4], [1.2, 1.6, 3.2], [0.8, 2.4, 3.5], [0.8, 4.6, 4.2], [1, 7.6, 5], [1.2, 9, 5.6]], 'none'), job: 'Pete Banaszak, the running back, who pushes the ball on toward the goal line.' },
    o('FB', 'FB', [[-1.8, -5, 0], [-2.6, -4.6, 0.6], [-2.4, -5.6, 1.6], [-1.6, -7, 2.4], [-1, -6.4, 3.6], [-0.6, -3.4, 5.6]]),
    o('Z', 'Z', [[15, -2, 0], [15.4, 6, 1], [13.6, 14.6, 2.2], [10.4, 18.4, 3.4], [7.4, 18.8, 4.6], [5.4, 18.4, 5.6]]),
    d('LE', 'E', [[-5, 1, 0], [-5.4, -2.4, 0.8], [-4.8, -5.4, 1.8], [-3.6, -7.6, 2.8], [-3, -7, 4], [-2.4, -4, 5.6]]),
    d('LDT', 'T', [[-1.6, 1, 0], [-1.8, -1.8, 0.8], [-2, -3, 1.8], [-1.8, -4, 2.8], [-1, -2.4, 4], [-0.4, 0.6, 5.6]]),
    d('RDT', 'T', [[2.2, 1, 0], [2.4, -1.8, 0.8], [2.6, -2.8, 1.8], [2.4, -3, 2.8], [2, -0.6, 4], [1.8, 2.8, 5.6]]),
    d('RE', 'E', [[6.6, 1, 0], [7.2, -2.6, 0.8], [6.8, -5.6, 1.8], [5.4, -7, 2.8], [4.6, -5.4, 4], [3.6, -2, 5.6]]),
    d('WLB', 'L', [[-4, 4.5, 0], [-4.4, 4, 0.6], [-3.4, 1, 1.4], [-2.6, -3, 2], [-1.6, -7, 2.4], [-1.2, -9.4, 2.7], [-1.4, -10, 3.2], [-1.6, -10.2, 4], [-1.6, -10, 5.6]], true),
    d('MLB', 'L', [[0, 4.5, 0], [0.2, 5.6, 0.8], [0.6, 5.8, 1.8], [0.8, 4.4, 2.8], [0.4, 4, 3.4], [0.2, 6.6, 4.2], [0.4, 10.6, 5], [0.6, 12.4, 5.6]]),
    d('SLB', 'L', [[5, 4.5, 0], [5.6, 6.4, 0.8], [5.4, 8.4, 1.8], [4.4, 8.8, 2.8], [3.4, 9.6, 3.6], [2.8, 12, 4.4], [2.4, 14.4, 5], [2.2, 15.4, 5.6]]),
    d('CL', 'C', [[-16, 6, 0], [-16.4, 9, 1], [-15.6, 13.6, 2.2], [-12.6, 16.6, 3.4], [-9.6, 17.2, 4.6], [-7.6, 17, 5.6]]),
    d('CR', 'C', [[14, 6, 0], [14.6, 9, 1], [13.2, 13.6, 2.2], [10.2, 16.6, 3.4], [7.2, 17.4, 4.6], [5, 17.2, 5.6]]),
    d('FS', 'F', [[-3, 12, 0], [-3.6, 14, 1], [-2.6, 16, 2.2], [-1, 16.4, 3.4], [-0.2, 16.8, 4.6], [0.2, 17.4, 5.6]]),
    d('SS', '$', [[4, 11, 0], [4.8, 13.4, 1], [5.2, 15, 2.2], [3.8, 14, 3.4], [2.8, 13.6, 4.2], [2.2, 14.6, 4.8], [1.8, 15.4, 5.6]]),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 2.7, to: 'RB', air: 0.7 }, { t: 3.5, to: 'Y', air: 1.2 }],
  variants: [
    {
      id: 'then',
      label: 'In 1978',
      result: 'The officials ruled a fumble by Stabler, recovered in the end zone by Casper, and said they could not tell whether Banaszak and Casper had moved the ball on purpose. Touchdown, and Errol Mann\'s extra point won it 21 to 20.',
    },
    {
      id: 'since',
      label: 'Since 1979',
      result: 'Under the rule written the next spring, only the player who fumbles may advance the ball on fourth down or in the last two minutes of a half. Casper\'s recovery would bring the ball back to the spot of the fumble at the 24, and the clock would have run out. San Diego wins 20 to 14.',
    },
  ],
  beats: [
    { t: 0, label: 'Ten seconds', text: 'Oakland trails 20 to 14 with ten seconds left, at the San Diego 14. One more play, maybe two.' },
    { t: 1.2, label: 'Drop', text: 'Stabler drops back. The ringed linebacker, Woodrow Lowe, has come free up the middle.' },
    { t: 2.7, label: 'Forward', text: 'Lowe wraps him up at the 24, and the ball comes out of Stabler\'s hand going forward.' },
    { t: 3.5, label: 'Banaszak', text: 'Banaszak reaches it at the 12 and, instead of falling on it, pushes it on toward the goal line.' },
    { t: 4.2, label: 'Casper', text: 'Casper bats the bouncing ball and kicks it into the end zone, then falls on it as time runs out.' },
  ],
};
