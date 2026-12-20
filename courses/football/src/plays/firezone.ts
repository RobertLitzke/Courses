// Lesson 25: the fire zone. A 3-4 shows a blitz from the offense's left,
// the two linebackers on that side crowding the line. The quarterback's rule
// is to throw hot to the slot receiver's slant, behind the blitz. Against a
// man blitz the slant beats the inside linebacker chasing the slot. Against
// Dick LeBeau's zone blitz the same linebackers come, but the defensive end
// on that side drops into the slant window, three defenders sit under and
// three deep, and the hot throw goes to him.

import type { Key, Play, PlayerDef } from 'playboard/play';

type Paths = Record<string, Key[]>;

// The zone blitz: five rush (both left linebackers, the nose, the right end
// and the right outside linebacker); the left end, the right inside
// linebacker and the strong safety sit under; three deep. After the
// interception everyone turns toward the return.
const ZONE: Paths = {
  X: [[-14, -1, 0], [-14.2, 8, 1.0], [-14, 12.4, 1.45], [-12.6, 11, 2.0], [-11.4, 6, 2.6]],
  LT: [[-3.6, -1, 0], [-4.2, -2.0, 0.5], [-5.0, -3.0, 0.9], [-5.4, -3.6, 1.4], [-6.6, -5.0, 2.0], [-7.8, -6.4, 2.6]],
  LG: [[-1.8, -1, 0], [-1.8, -2.0, 0.5], [-1.2, -2.4, 1.0], [-2.4, -3.6, 1.6], [-4.6, -5.4, 2.6]],
  C: [[0, -1, 0], [0, -1.9, 0.5], [0.2, -2.3, 1.2], [-1.4, -3.6, 2.0], [-2.6, -4.6, 2.6]],
  RG: [[1.8, -1, 0], [2.4, -2.0, 0.5], [2.6, -2.4, 1.2], [1.4, -3.4, 2.0], [0.2, -4.2, 2.6]],
  RT: [[3.6, -1, 0], [4.6, -1.8, 0.5], [5.4, -2.2, 1.0], [4.6, -2.8, 1.6], [3.0, -3.6, 2.6]],
  Y: [[5.4, -1, 0], [5.8, 6, 0.9], [6.2, 10, 1.3], [5.4, 9, 1.8], [3.6, 6, 2.6]],
  QB: [[0, -2.4, 0], [0, -5.2, 0.55], [0, -5.4, 0.8], [-1.2, -5.8, 1.4], [-3.6, -6.6, 2.0], [-6.0, -7.6, 2.6]],
  H: [[-8, -2, 0], [-7.6, 2, 0.45], [-5.8, 4.0, 0.8], [-4.4, 5.2, 1.05], [-3.8, 5.6, 1.3], [-4.8, 3, 1.8], [-6.8, -1, 2.6]],
  RB: [[0, -6, 0], [-1.6, -4.6, 0.6], [-2.4, -3.8, 1.0], [-3.6, -4.6, 1.5], [-6, -6.6, 2.1], [-7.8, -7.6, 2.6]],
  Z: [[12, -2, 0], [12.1, 4, 0.6], [12.2, 10, 1.2], [11.4, 9, 1.6], [10, 7, 2.6]],
  LE: [[-4.4, 1, 0], [-4.6, 2.4, 0.4], [-4.8, 4.0, 0.75], [-4.8, 4.8, 1.1], [-5.0, 4.4, 1.25], [-5.8, 2.0, 1.55], [-7.2, -1.6, 1.9], [-9.0, -5.4, 2.3], [-10.4, -8.0, 2.6]],
  NT: [[0, 1, 0], [0.1, -0.9, 0.5], [0.4, -1.4, 1.2], [-1.4, -2.6, 2.0], [-2.8, -3.4, 2.6]],
  RE: [[4.4, 1, 0], [3.0, -1.0, 0.5], [2.8, -1.6, 1.2], [1.6, -2.4, 2.0], [0.4, -3.0, 2.6]],
  LO: [[-6.6, 1.4, 0], [-6.2, -1.4, 0.5], [-5.6, -3.0, 0.9], [-6.4, -4.4, 1.6], [-7.4, -5.4, 2.6]],
  LI: [[-2.2, 4.5, 0], [-2.6, 1.4, 0.4], [-2.8, -1.6, 0.7], [-2.6, -3.2, 1.0], [-3.8, -4.4, 1.6], [-5.2, -5.0, 2.6]],
  RO: [[7.6, 1.4, 0], [6.6, -1.2, 0.5], [5.8, -2.0, 1.0], [4.6, -2.6, 1.6], [2.8, -3.0, 2.6]],
  RI: [[2.2, 4.5, 0], [1.2, 7.2, 0.9], [0.4, 7.6, 1.3], [-2.0, 5.0, 1.8], [-4.4, 1.4, 2.6]],
  SS: [[6, 9, 0], [7.6, 7, 0.9], [8.6, 6.8, 1.3], [6.4, 4.6, 1.9], [3.6, 2.0, 2.6]],
  CL: [[-14, 7, 0], [-13.6, 10, 0.8], [-13.4, 13, 1.4], [-13.0, 10, 2.0], [-12.4, 6, 2.6]],
  FS: [[-1, 13, 0], [-0.6, 15, 0.9], [0, 15.2, 1.3], [-2.4, 12, 1.9], [-4.6, 8.6, 2.6]],
  CR: [[12, 7, 0], [11.8, 10, 0.8], [11.6, 13, 1.4], [10.8, 11.6, 2.0], [9.4, 9.0, 2.6]],
};

// The man blitz: six rush, the left end included; the right inside
// linebacker has the slot man to man and cannot run with him.
const MAN: Paths = {
  X: [[-14, -1, 0], [-14.2, 8, 1.0], [-14, 12.4, 1.45], [-13.6, 15.4, 2.0], [-13.0, 16.4, 2.6]],
  CL: [[-14, 7, 0], [-14.2, 9, 0.7], [-14.2, 13, 1.4], [-13.8, 15, 2.0], [-13.4, 16, 2.6]],
  LT: [[-3.6, -1, 0], [-4.0, -2.0, 0.6], [-4.4, -2.6, 1.4], [-4.0, -3.0, 2.0], [-4.4, -3.2, 2.6]],
  LE: [[-4.4, 1, 0], [-4.6, -1.2, 0.6], [-4.8, -1.8, 1.4], [-4.4, -2.2, 2.0], [-4.8, -2.4, 2.6]],
  LG: [[-1.8, -1, 0], [-2.2, -2.0, 0.5], [-2.6, -2.6, 1.2], [-2.2, -3.0, 2.0], [-2.6, -3.2, 2.6]],
  LI: [[-2.2, 4.5, 0], [-2.4, 1.4, 0.4], [-2.6, -1.0, 0.7], [-2.8, -1.8, 1.2], [-2.4, -2.2, 2.0], [-2.8, -2.4, 2.6]],
  C: [[0, -1, 0], [0, -1.9, 0.5], [0.4, -2.4, 1.2], [-0.2, -2.8, 2.0], [0.3, -3.2, 2.6]],
  NT: [[0, 1, 0], [0.1, -0.9, 0.5], [0.5, -1.4, 1.2], [-0.1, -1.8, 2.0], [0.4, -2.2, 2.6]],
  RG: [[1.8, -1, 0], [2.4, -2.0, 0.5], [2.8, -2.6, 1.2], [2.4, -3.0, 2.0], [2.8, -3.2, 2.6]],
  RE: [[4.4, 1, 0], [3.2, -1.0, 0.5], [3.4, -1.6, 1.2], [3.0, -2.0, 2.0], [3.4, -2.2, 2.6]],
  RT: [[3.6, -1, 0], [4.6, -1.8, 0.5], [5.4, -2.4, 1.2], [5.0, -2.8, 2.0], [5.4, -3.2, 2.6]],
  RO: [[7.6, 1.4, 0], [6.6, -1.0, 0.5], [6.2, -1.6, 1.2], [5.8, -2.0, 2.0], [6.2, -2.2, 2.6]],
  RB: [[0, -6, 0], [-3.2, -5.2, 0.6], [-4.6, -4.4, 0.9], [-5.0, -4.2, 1.6], [-4.6, -4.6, 2.6]],
  LO: [[-6.6, 1.4, 0], [-6.4, -1.4, 0.5], [-5.6, -3.6, 0.9], [-5.6, -3.4, 1.6], [-5.2, -3.8, 2.6]],
  QB: [[0, -2.4, 0], [0, -5.2, 0.55], [0, -5.4, 0.8], [0.2, -5.6, 1.6], [0.4, -5.4, 2.6]],
  H: [[-8, -2, 0], [-7.6, 2, 0.45], [-5.8, 4.0, 0.8], [-4.4, 5.2, 1.05], [-3.6, 5.8, 1.25], [-1.8, 8.8, 1.7], [-0.2, 11.6, 2.2], [0.6, 12.8, 2.6]],
  RI: [[2.2, 4.5, 0], [0.4, 4.6, 0.5], [-2.0, 5.0, 0.9], [-2.8, 6.0, 1.3], [-2.6, 7.0, 1.7], [-1.6, 9.2, 2.2], [-0.6, 11.2, 2.6]],
  FS: [[-1, 13, 0], [-0.6, 14, 0.8], [-0.4, 13.8, 1.4], [0.2, 13.2, 2.0], [0.8, 13.0, 2.6]],
  Y: [[5.4, -1, 0], [5.8, 6, 0.9], [6.2, 10, 1.3], [6.6, 13, 1.8], [7, 15, 2.6]],
  SS: [[6, 9, 0], [6.4, 8, 0.6], [6.6, 10.4, 1.3], [7, 12.6, 1.8], [7.4, 14.4, 2.6]],
  Z: [[12, -2, 0], [12.1, 4, 0.6], [12.2, 10, 1.2], [11.4, 9, 1.6], [11, 9.6, 2.6]],
  CR: [[12, 7, 0], [12.4, 9, 0.8], [12, 10.6, 1.3], [11.6, 10.2, 1.8], [11.2, 10.6, 2.6]],
};

const o = (id: string, label: string, end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path: ZONE[id], ...(end ? { end } : {}) });
const d = (id: string, label: string, key?: boolean): PlayerDef => ({ id, side: 'defense', label, path: ZONE[id], ...(key ? { key } : {}) });

export const fireZone: Play = {
  id: 'fire-zone',
  title: 'Third and 6 against a blitz from the left: man behind it, then a zone blitz',
  era: 1995,
  duration: 2.6,
  toGain: 6,
  view: [-17, 17, -9, 17],
  variantLabel: 'The blitz',
  players: [
    o('X', 'X'), o('LT', 'LT'), o('LG', 'LG'), o('C', 'C'), o('RG', 'RG'), o('RT', 'RT'),
    o('Y', 'Y'), o('QB', 'QB', 'none'), o('H', 'H'), o('RB', 'RB'), o('Z', 'Z'),
    d('LE', 'E', true), d('NT', 'N'), d('RE', 'E'), d('LO', 'L'), d('LI', 'M'),
    d('RO', 'L'), d('RI', 'M'), d('SS', '$'), d('CL', 'C'), d('FS', 'F'), d('CR', 'C'),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.8, to: 'LE', air: 0.45 }],
  variants: [
    {
      id: 'man',
      label: 'Man',
      players: Object.fromEntries(Object.entries(MAN).map(([id, path]) => [id, { path }])),
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 0.8, to: 'H', air: 0.45 }],
      result: 'Six came, the left end with them, and six blocked. The slot receiver\'s slant was the hot throw, and the inside linebacker trying to cover him man to man was a step behind from the snap. The ball arrived as the slot cut inside, and he ran to the 13 before the free safety caught him.',
    },
    {
      id: 'zone',
      label: 'Zone',
      result: 'The same two linebackers came, but the left end, the ringed man the quarterback had counted as a rusher, stepped back into the slant window at five yards. The quarterback threw hot, as he had been coached, and the end intercepted it and ran the other way. He could have held the ball: with five rushing against six blockers, he had time to find the curl on the right.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Third and 6. Both linebackers on the offense\'s left are crowding the line. The quarterback\'s rule against a blitz from that side: throw hot to the slot receiver\'s slant, behind it.' },
    { t: 0.35, label: 'Snap', text: 'Both left linebackers come. Watch the ringed end beside them.' },
  ],
  read: {
    t: 0.5,
    ask: 'You are the quarterback. Both linebackers on the left are blitzing. Throw the hot slant?',
    options: ['Throw the slant to the slot now', 'Hold the ball and look to the right', 'Throw it away'],
    answer: { man: 0, zone: 1 },
    why: {
      man: ['Right: six rush, the end with them, and the slot has only a linebacker chasing him. The slant is open.', 'Six rush against six blockers; hold the ball and the man who beats his block is on you before the curl opens.', 'The slant is open and it is third down; throwing it away gives up the series.'],
      zone: ['The ringed end is not rushing. He is stepping back into the slant window, and the throw goes to him.', 'Right: only five rush against six blockers, so you have time, and the zone has left the curl on the right open.', 'You have time and an open receiver on the right; throwing it away wastes the down.'],
    },
  },
};
