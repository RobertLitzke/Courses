// Lesson 26: the run and shoot's option route. Four wide receivers, one
// back. The inside receiver on the right, ringed with the defender over
// him, runs six yards and then decides: against man coverage he breaks
// away from his man's leverage, here outside, because the defender lines up
// inside him; against zone he sits down in the hole between the
// underneath defenders. The quarterback has to read the same thing.

import type { Key, Play, PlayerDef } from 'playboard/play';

type Paths = Record<string, Key[]>;

const OFFENSE: Paths = {
  X: [[-14, -1, 0], [-14.2, 7, 0.9], [-14.2, 13, 1.6], [-13.8, 16, 2.6]],
  H: [[-8, -2, 0], [-7.8, 4, 0.7], [-7.4, 11, 1.5], [-7, 15.6, 2.6]],
  LT: [[-3.6, -1, 0], [-4.4, -2.0, 0.6], [-4.8, -2.6, 1.4], [-4.4, -3.0, 2.0], [-4.8, -3.2, 2.6]],
  LG: [[-1.8, -1, 0], [-1.8, -2.0, 0.5], [-1.4, -2.6, 1.4], [-2.0, -3.0, 2.0], [-1.6, -3.4, 2.6]],
  C: [[0, -1, 0], [0, -1.9, 0.5], [0.5, -2.5, 1.4], [-0.2, -2.9, 2.0], [0.3, -3.3, 2.6]],
  RG: [[1.8, -1, 0], [1.8, -2.0, 0.5], [1.4, -2.6, 1.4], [2.0, -3.0, 2.0], [1.6, -3.4, 2.6]],
  RT: [[3.6, -1, 0], [4.4, -2.0, 0.6], [4.8, -2.6, 1.4], [4.4, -3.0, 2.0], [4.8, -3.2, 2.6]],
  Z: [[14, -1, 0], [14.2, 7, 0.9], [14.2, 13, 1.6], [13.8, 16, 2.6]],
  RB: [[-2, -5.6, 0], [-2.6, -4.4, 0.6], [-3.4, -3.6, 1.1], [-5, -0.6, 1.7], [-5.6, 1.6, 2.6]],
};

const LINE: Paths = {
  LE: [[-5, 1, 0], [-5.2, -1.4, 0.6], [-5.4, -2.2, 1.4], [-5.0, -2.8, 2.0], [-5.4, -3.0, 2.6]],
  LDT: [[-1.2, 1, 0], [-1.0, -0.9, 0.5], [-0.8, -1.5, 1.4], [-1.4, -1.9, 2.0], [-1.0, -2.3, 2.6]],
  RDT: [[1.2, 1, 0], [1.0, -0.9, 0.5], [0.8, -1.5, 1.4], [1.4, -1.9, 2.0], [1.0, -2.3, 2.6]],
  RE: [[5, 1, 0], [5.2, -1.4, 0.6], [5.4, -2.2, 1.4], [5.0, -2.8, 2.0], [5.4, -3.0, 2.6]],
};

// Man coverage with a robber: the nickel back has the slot from inside.
const MAN: Paths = {
  QB: [[0, -2.4, 0], [0, -6.6, 0.95], [0, -6.4, 1.2], [0.6, -6.0, 1.9], [1.2, -5.4, 2.6]],
  Y: [[7.5, -2, 0], [7.7, 2, 0.45], [7.9, 5.6, 0.85], [10.4, 6.3, 1.2], [12.6, 6.6, 1.6], [13.6, 6.8, 1.85], [14.4, 9, 2.2], [14.8, 11, 2.6]],
  NB: [[6.6, 5, 0], [6.9, 5.6, 0.6], [7.8, 5.8, 0.95], [9.8, 6.2, 1.3], [11.8, 6.6, 1.7], [13, 7.6, 2.1], [14, 9.6, 2.6]],
  CL: [[-14, 6, 0], [-14.6, 8, 0.8], [-14.6, 13, 1.6], [-14.2, 15.6, 2.6]],
  SS: [[-7, 7, 0], [-7.2, 7.4, 0.6], [-7.0, 11.4, 1.5], [-6.6, 15, 2.6]],
  W: [[-2.4, 4.5, 0], [-1.6, 7, 0.8], [0, 8.6, 1.4], [3.0, 9.4, 2.0], [5.4, 10.4, 2.6]],
  M: [[2.4, 4.5, 0], [0.4, 3.4, 0.6], [-2.2, 2.0, 1.2], [-4.6, 0.6, 1.8], [-5.4, 1.8, 2.6]],
  FS: [[0, 14, 0], [0.4, 14.6, 0.8], [3, 14, 1.6], [7, 12.6, 2.6]],
  CR: [[14, 7, 0], [14.6, 9, 0.8], [14.6, 13, 1.6], [14.2, 15.6, 2.6]],
};

// Three deep, four under: the slot sits between the nickel and the hook.
const ZONE: Paths = {
  QB: [[0, -2.4, 0], [0, -6.6, 0.95], [0, -6.4, 1.2], [0.6, -6.0, 1.9], [1.2, -5.4, 2.6]],
  Y: [[7.5, -2, 0], [7.7, 2, 0.45], [7.9, 5.6, 0.85], [8.2, 6.4, 1.1], [8.0, 6.0, 1.4], [8.0, 6.0, 1.6], [9, 8.4, 2.0], [9.8, 10.4, 2.6]],
  NB: [[6.6, 5, 0], [9.4, 4.6, 0.5], [11.4, 5.2, 1.0], [11.6, 6.2, 1.6], [10.6, 9, 2.6]],
  CL: [[-14, 6, 0], [-13.4, 9, 0.8], [-12.4, 13, 1.6], [-11.6, 15, 2.6]],
  SS: [[-7, 7, 0], [-8.4, 6.4, 0.8], [-9.4, 7.4, 1.5], [-8.6, 9.4, 2.6]],
  W: [[-2.4, 4.5, 0], [-3.4, 7.4, 0.9], [-3.6, 8.4, 1.5], [-2.6, 8.8, 2.0], [-0.4, 9.6, 2.6]],
  M: [[2.4, 4.5, 0], [3.2, 7, 0.8], [4.4, 7.6, 1.3], [7, 7.8, 1.9], [9.2, 9.8, 2.6]],
  FS: [[0, 14, 0], [0, 15, 0.9], [1.2, 15, 1.6], [4.6, 13.6, 2.6]],
  CR: [[14, 7, 0], [13.4, 9.6, 0.8], [13, 13, 1.6], [12.6, 14.4, 2.6]],
};

const ALL: Paths = { ...OFFENSE, ...LINE, ...MAN };
const o = (id: string, label: string, end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path: ALL[id], ...(end ? { end } : {}) });
const d = (id: string, label: string, key?: boolean): PlayerDef => ({ id, side: 'defense', label, path: ALL[id], ...(key ? { key } : {}) });

export const choiceRoute: Play = {
  id: 'choice-route',
  title: 'Run and shoot: the inside receiver\'s option route against man, then zone',
  era: 1990,
  duration: 2.6,
  toGain: 7,
  view: [-17, 17, -9, 17],
  variantLabel: 'Coverage',
  players: [
    o('X', 'X'), o('H', 'H'), o('LT', 'LT'), o('LG', 'LG'), o('C', 'C'), o('RG', 'RG'), o('RT', 'RT'),
    o('QB', 'QB', 'none'), o('RB', 'RB'), { ...o('Y', 'Y'), key: true }, o('Z', 'Z'),
    d('LE', 'E'), d('LDT', 'T'), d('RDT', 'T'), d('RE', 'E'), d('W', 'W'), d('M', 'M'),
    d('NB', 'N', true), d('SS', '$'), d('CL', 'C'), d('FS', 'F'), d('CR', 'C'),
  ],
  ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.15, to: 'Y', air: 0.7 }],
  variants: [
    {
      id: 'man',
      label: 'Man',
      result: 'The nickel back stayed on the slot receiver and kept his inside position, so the receiver broke away from him, to the outside, at six yards. The quarterback saw the same leverage and threw to the sideline as the receiver came out of the break. He caught it at the 7 and turned upfield before the nickel caught him.',
    },
    {
      id: 'zone',
      label: 'Zone',
      players: Object.fromEntries(Object.entries(ZONE).map(([id, path]) => [id, { path }])),
      ball: [{ t: 0, to: 'QB', air: 0.1 }, { t: 1.1, to: 'Y', air: 0.55 }],
      result: 'At the snap the nickel back widened toward the flat and the linebacker inside him dropped to his hook: zone. The slot receiver stopped at six yards in the space between them and turned to face the quarterback, who had seen the same thing and threw at once. The linebacker closed and made the tackle after a gain of ten.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Four wide receivers and one back. The ringed slot receiver on the right has an option route; the ringed nickel back lines up over him, a yard inside.' },
    { t: 0.4, label: 'Stem', text: 'The slot runs straight up the field for six yards, watching the nickel back and the linebacker inside him.' },
    { t: 1.0, label: 'Choice', text: 'The receiver has made his choice, and the quarterback has to make the same one.' },
  ],
  read: {
    t: 0.75,
    ask: 'You are the slot receiver, almost six yards up the field. Where do you go?',
    options: ['Break outside, away from the nickel back', 'Break inside, across the field', 'Stop in the hole between the defenders'],
    answer: { man: 0, zone: 2 },
    why: {
      man: ['Right: he is following you and sitting inside, so outside is where he isn\'t.', 'He is a yard inside you and following you; breaking inside runs into him.', 'Against man coverage, stopping lets the man covering you stop with you.'],
      zone: ['The nickel back has widened to the flat; breaking outside runs right into his zone.', 'Inside is the linebacker\'s hook zone; you would run to him.', 'Right: they dropped to zones, and the hole between them is yours. Sit down and face the quarterback.'],
    },
  },
};
