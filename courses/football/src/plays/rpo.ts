// Lesson 30: a run-pass option. The line run-blocks inside zone to the
// right; the slot receiver runs a quick slant. The quarterback reads the
// nickel back, ringed, who has both the run gap inside and the slot: if he
// steps in to stop the run, the ball goes to the slant behind him; if he
// stays with the slot, the back gets the handoff against a box one man
// short. The throw comes before the linemen are a yard downfield.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const SNAP = { t: 0, to: 'QB', air: 0.1 };

export const rpo: Play = {
  id: 'rpo',
  title: 'Inside zone with a slant: reading the nickel back',
  era: 2017,
  duration: 2.6,
  toGain: 6,
  view: [-17, 17, -8, 15],
  variantLabel: 'The nickel',
  players: [
    o('X', 'X', [[-14, -1, 0], [-14, 5, 0.8], [-13.6, 11, 1.6], [-13.2, 14, 2.6]]),
    o('Y', 'Y', [[-5.4, -1, 0], [-5.6, 0.0, 0.5], [-5.4, 0.4, 1.4], [-5.8, 0.6, 2.6]], 'block'),
    o('LT', 'LT', [[-3.6, -1, 0], [-3.0, -0.4, 0.4], [-2.6, 0.0, 1.0], [-2.4, 0.2, 1.6], [-2.6, 0.4, 2.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-1.2, -0.2, 0.4], [-0.8, 0.2, 1.0], [-0.4, 0.8, 1.6], [-0.6, 1.4, 2.6]]),
    o('C', 'C', [[0, -1, 0], [0.6, -0.2, 0.4], [1.2, 0.2, 1.0], [1.6, 0.8, 1.6], [1.4, 1.6, 2.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.4, -0.2, 0.4], [2.8, 0.2, 1.0], [3.2, 1.0, 1.6], [3.0, 1.8, 2.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [4.4, -0.2, 0.4], [5.0, 0.2, 1.0], [5.2, 0.8, 1.6], [5.0, 1.4, 2.6]]),
    o('QB', 'QB', [[0, -5, 0], [-0.2, -4.8, 0.3], [-0.1, -4.8, 0.55], [0.4, -5, 1.2], [1.4, -4.6, 2.0], [2.2, -4.0, 2.6]], 'none'),
    o('RB', 'RB', [[-1.6, -5.2, 0], [-0.6, -4.8, 0.3], [0.6, -3.6, 0.6], [1.4, -1.2, 1.0], [1.8, 0.6, 1.5], [2.0, 1.4, 2.6]]),
    o('H', 'H', [[9, -2, 0], [9.2, 1, 0.3], [8.0, 3.0, 0.6], [7.0, 4.2, 0.9], [5.8, 7, 1.3], [5.4, 10, 1.8], [5.4, 12, 2.3], [5.6, 12.6, 2.6]]),
    o('Z', 'Z', [[15, -1, 0], [15, 5, 0.8], [14.8, 11, 1.6], [14.4, 14, 2.6]]),
    d('LE', 'E', [[-6.4, 1, 0], [-6.2, 0.6, 0.5], [-5.8, 1.2, 1.4], [-6.0, 1.4, 2.6]]),
    d('LDT', 'T', [[-1.2, 1, 0], [-0.8, 0.8, 0.4], [-0.6, 1.0, 1.0], [-0.2, 1.6, 1.6], [-0.4, 2.2, 2.6]]),
    d('RDT', 'T', [[2.0, 1, 0], [2.4, 0.8, 0.4], [2.8, 1.0, 1.0], [3.2, 1.8, 1.6], [3.0, 2.6, 2.6]]),
    d('RE', 'E', [[5, 1, 0], [5.6, 0.6, 0.4], [5.8, 1.0, 1.0], [5.6, 1.6, 1.6], [5.2, 2.4, 2.6]]),
    d('W', 'W', [[-2, 4.5, 0], [-1, 4.0, 0.5], [0.4, 3.6, 1.0], [1.2, 3.8, 1.6], [2.0, 5.0, 2.2], [2.6, 6.2, 2.6]]),
    d('M', 'M', [[1.6, 4.5, 0], [2.4, 3.8, 0.5], [2.8, 3.2, 1.0], [3.0, 3.6, 1.6], [3.2, 5.4, 2.2], [3.3, 6.8, 2.6]]),
    d('NB', 'N', [[6, 4.5, 0], [5.4, 3.8, 0.3], [4.4, 2.8, 0.6], [3.6, 2.2, 0.9], [4.0, 3.6, 1.3], [4.8, 6.4, 1.8], [5.2, 9.4, 2.6]], true),
    d('CL', 'C', [[-14, 6, 0], [-14.2, 8, 0.8], [-13.8, 11.6, 1.6], [-13.4, 14, 2.6]]),
    d('CR', 'C', [[15, 6, 0], [15.2, 8, 0.8], [15, 12, 1.6], [14.6, 14.6, 2.6]]),
    d('SL', '$', [[-6, 12, 0], [-5, 11.4, 0.8], [-3, 10.4, 1.6], [-1, 9.6, 2.6]]),
    d('SR', 'F', [[6, 12, 0], [7.0, 11, 0.7], [6.4, 10.4, 1.4], [5.6, 11.6, 2.1], [5.6, 12.6, 2.6]]),
  ],
  ball: [SNAP, { t: 0.55, to: 'H', air: 0.35 }],
  variants: [
    {
      id: 'fits',
      label: 'Plays the run',
      result: 'The nickel back saw the line run-blocking and stepped inside to fill his gap against the run. The quarterback pulled the ball from the back\'s stomach and threw the slant into the space the nickel had left, before any lineman was a yard downfield. The slot receiver ran to the 12 before the safety caught him.',
    },
    {
      id: 'widens',
      label: 'Stays wide',
      players: {
        NB: { path: [[6, 4.5, 0], [7.2, 4.6, 0.4], [8.2, 4.4, 0.8], [8.6, 4.8, 1.2], [7.6, 6.0, 1.8], [5.8, 7.6, 2.6]], key: true },
        H: { path: [[9, -2, 0], [9.2, 1, 0.3], [8.0, 3.0, 0.6], [7.2, 4.6, 0.9], [6.4, 6.4, 1.3], [5.6, 8.4, 1.8], [5.0, 9.4, 2.6]] },
        QB: { path: [[0, -5, 0], [-0.2, -4.8, 0.3], [-0.4, -4.9, 0.5], [-2.0, -5.2, 1.0], [-4.4, -4.6, 1.6], [-6, -3.6, 2.2], [-6.8, -3, 2.6]] },
        RB: { path: [[-1.6, -5.2, 0], [-0.6, -4.8, 0.3], [0.6, -3.6, 0.6], [1.4, -1.2, 1.0], [2.2, 1.6, 1.4], [2.8, 4.6, 1.8], [3.2, 6.6, 2.2], [3.4, 7.4, 2.6]] },
        SR: { path: [[6, 12, 0], [5.6, 11, 0.8], [4.4, 9.4, 1.6], [3.6, 7.8, 2.6]] },
      },
      ball: [SNAP, { t: 0.5, to: 'RB' }],
      result: 'The nickel back stayed outside with the slot receiver, so the slant was covered and the box had one fewer defender. The quarterback handed off, the line\'s blocks held against six, and the back ran for seven yards before a linebacker and the safety met him.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Shotgun, the back on the quarterback\'s left. The line will block inside zone to the right. The slot on the right runs a quick slant. The ringed nickel back stands between them.' },
    { t: 0.3, label: 'Mesh', text: 'The line fires out to run-block. The quarterback holds the ball in the back\'s stomach and watches only the nickel.' },
    { t: 0.55, label: 'Decide', text: 'Hand off or throw, and if he throws, before a lineman is more than a yard downfield.' },
  ],
  read: {
    t: 0.4,
    ask: 'You are the quarterback, the ball in the back\'s stomach. What is the ringed nickel back doing, and where does the ball go?',
    options: ['Hand it off', 'Pull it and throw the slant', 'Keep it and run'],
    answer: { fits: 1, widens: 0 },
    why: {
      fits: ['He is stepping inside to take the run; hand off and the box has enough to stop it.', 'Right: he has come inside for the run, so the slant behind him is open.', 'There is no keep on this play: every defender on your side is blocked or chasing the back, and the slant is open.'],
      widens: ['Right: he is staying with the slot, so the box is one man short against the run.', 'He is sitting on the slant; throw it and he breaks on the ball.', 'There is no keep on this play; the back has the blocked lanes and the box is a man short.'],
    },
  },
};
