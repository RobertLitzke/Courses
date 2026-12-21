// Super Bowl III: Joe Namath checking at the line, drawn in general terms
// from the Jets' plan for January 12, 1969. Split backs, George Sauer split
// wide on the left and Winston Hill at left tackle. Before the snap the
// Colts show their call. If they shift their strength toward the tight end,
// Namath checks to Matt Snell running left behind Hill, with Emerson Boozer
// leading. If they bring a linebacker and the free safety up on the left,
// the run there meets too many men, and Lenny Lyles is alone on Sauer with
// nobody deep, so Namath checks to a quick out.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const D = 3.0;
const M0 = -1.2;
const SET = -0.2;
const SNAP = { t: 0, to: 'QB', air: 0.1 };

/** The run to the left, against a defense shifted toward the tight end. */
export const namathCheck: Play = {
  id: 'namath-check',
  title: 'Super Bowl III: Namath checks at the line',
  era: 1968,
  motion: 1.2,
  duration: D,
  toGain: 10,
  view: [-19, 15, -8, 15],
  variantLabel: 'The Colts show',
  players: [
    o('SE', 'E', [[-14, -1, 0], [-13.6, 3, 0.8], [-12.8, 5.2, 1.6], [-12.0, 5.8, 2.4], [-11.4, 6.0, D]], 'block'),
    o('LT', 'T', [[-3.6, -1, 0], [-4.6, -0.4, 0.5], [-5.0, -0.6, 1.0], [-5.3, -0.5, D]], 'block'),
    o('LG', 'G', [[-1.8, -1, 0], [-2.2, -0.6, 0.5], [-2.1, -0.8, 1.0], [-2.0, -0.6, 2.0], [-1.7, -0.3, D]], 'block'),
    o('C', 'C', [[0, -1, 0], [0.2, 0.8, 0.5], [-0.2, 2.4, 1.0], [-0.9, 2.8, 1.6], [-1.4, 3.0, D]], 'block'),
    o('RG', 'G', [[1.8, -1, 0], [1.4, -0.6, 0.5], [0.6, -0.4, 1.4], [0.0, -0.2, D]], 'block'),
    o('RT', 'T', [[3.6, -1, 0], [4.4, -1.4, 0.5], [4.0, -1.8, 1.4], [3.4, -2.0, D]], 'block'),
    o('TE', 'TE', [[5.4, -1, 0], [5.8, 1.2, 0.6], [5.4, 2.4, 1.4], [4.6, 3.0, D]], 'block'),
    o('FL', 'FL', [[12, -2, 0], [12, 3, 0.9], [11.6, 5.0, 1.6], [11.0, 5.6, D]], 'block'),
    o('QB', 'QB', [[0, -2.4, 0], [-0.4, -3.2, 0.45], [-0.3, -3.4, 0.6], [0.6, -4.6, 1.2], [2.0, -5.8, 2.0], [2.6, -6.2, D]], 'none'),
    o('HB', 'HB', [[-1.6, -5, 0], [-2.2, -3.2, 0.35], [-3.0, -0.6, 0.7], [-3.6, 2.2, 1.05], [-3.4, 2.4, 1.6], [-3.1, 2.6, D]], 'none'),
    o('FB', 'FB', [[1.6, -5, 0], [0.4, -4.6, 0.4], [-1.0, -4.0, 0.6], [-2.4, -1.8, 0.95], [-3.4, 0.6, 1.3], [-4.2, 3.2, 1.75], [-4.6, 6.0, 2.2], [-4.9, 7.6, 2.6], [-5.0, 8.2, D]]),
    d('LE', 'E', [[-5, 1, 0], [-5.4, 0.2, 0.5], [-5.8, 0.0, 1.0], [-6.2, 0.2, D]]),
    d('LDT', 'T', [[-1.5, 1, 0], [-1.7, 0.2, 0.5], [-1.4, 0.0, 1.0], [-1.2, 0.3, 2.0], [-0.9, 0.7, D]]),
    d('RDT', 'T', [[2.2, 1, 0], [1.6, 0.2, 0.6], [0.8, 0.4, 1.4], [0.2, 0.8, D]]),
    d('RE', 'E', [[6.6, 1, 0], [5.8, 0.0, 0.6], [4.8, -0.6, 1.4], [4.0, -0.8, D]]),
    d('W', 'W', [[-4, 4.5, M0], [-2.8, 4.4, SET], [-2.8, 4.4, 0], [-3.0, 3.4, 0.6], [-3.0, 3.2, 1.05], [-2.6, 3.4, 1.6], [-2.2, 3.6, D]]),
    d('M', 'M', [[0, 4.5, M0], [1.6, 4.4, SET], [1.6, 4.4, 0], [1.0, 4.2, 0.5], [-0.2, 3.8, 1.0], [-0.6, 3.8, 1.6], [-1.0, 4.0, D]]),
    d('S', 'S', [[6, 4.5, 0], [5.8, 3.4, 0.6], [5.0, 3.6, 1.4], [4.0, 4.2, D]]),
    d('CL', 'C', [[-14, 7, 0], [-13.8, 7.4, 0.6], [-12.8, 6.6, 1.6], [-11.6, 6.9, 2.4], [-10.6, 7.4, D]]),
    d('CR', 'C', [[12, 7, 0], [12.2, 7.6, 0.6], [11.4, 7.0, 1.6], [10.0, 7.2, D]]),
    d('SS', '$', [[5, 11, M0], [8.4, 4.6, SET], [8.4, 4.6, 0], [8.0, 4.2, 0.5], [6.0, 4.6, 1.4], [3.0, 6.0, 2.2], [1.0, 7.4, D]], true),
    d('FS', 'F', [[-4, 12, M0], [-1, 12.5, SET], [-1, 12.5, 0], [-2.0, 11.0, 0.8], [-3.6, 9.4, 1.8], [-4.4, 8.8, 2.5], [-4.6, 8.9, D]]),
  ],
  ball: [SNAP, { t: 0.6, to: 'FB' }],
  variants: [
    {
      id: 'strong',
      label: 'Strength to the tight end',
      result: 'Namath checked to the run. Hill drove the end to the outside, Boozer turned the linebacker in, and Snell ran through the hole between them for eight yards before the free safety, coming down from the middle, brought him down.',
      beats: [
        { t: 0.6, label: 'Handoff', text: 'Namath hands to Snell, who follows Boozer to the left. Hill takes the end outside and the left guard takes the tackle inside.' },
        { t: 1.3, label: 'The hole', text: 'Boozer meets the linebacker and turns him in. Snell runs past him on the outside.' },
      ],
    },
    {
      id: 'weak',
      label: 'Pressure on the left',
      players: {
        W: { path: [[-4, 4.5, M0], [-6.4, 1.6, SET], [-6.4, 1.6, 0], [-6.0, -1.0, 0.5], [-5.6, -2.6, 0.85], [-5.6, -2.8, D]] },
        FS: { path: [[-4, 12, M0], [-4.4, 5.0, SET], [-4.4, 5.0, 0], [-5.6, 6.4, 0.6], [-7.4, 8.0, 1.3], [-9.6, 9.4, 2.0], [-11.6, 10.4, 2.6], [-12.6, 10.8, D]], key: true },
        SS: { path: [[5, 11, M0], [1, 13, SET], [1, 13, 0], [1.0, 14, 0.8], [-1.4, 13.6, 1.8], [-4.6, 13.2, 2.6], [-6, 13.2, D]], key: false },
        M: { path: [[0, 4.5, M0], [-1.0, 4.5, SET], [-1.0, 4.5, 0], [-1.4, 6.4, 0.8], [-2.0, 7.6, 1.6], [-3.6, 8.4, 2.4], [-4.6, 8.6, D]] },
        S: { path: [[6, 4.5, 0], [6.2, 6, 0.7], [5.8, 7.0, 1.3], [5.0, 7.0, 1.8], [4.2, 7.2, 2.4], [3.4, 7.4, D]] },
        LE: { path: [[-5, 1, 0], [-4.8, -0.4, 0.5], [-4.4, -1.4, 1.0], [-4.2, -1.8, D]] },
        LDT: { path: [[-1.5, 1, 0], [-1.6, -0.6, 0.6], [-1.8, -1.4, 1.4], [-1.9, -1.9, 2.4], [-1.9, -2.1, D]] },
        RDT: { path: [[2.2, 1, 0], [2.0, -0.6, 0.6], [1.9, -1.4, 1.4], [1.9, -1.9, 2.4], [2.0, -2.1, D]] },
        RE: { path: [[6.6, 1, 0], [6.4, -1.0, 0.6], [5.8, -2.6, 1.3], [5.4, -3.4, 2.0], [5.2, -3.6, D]] },
        CL: { path: [[-14, 7, 0], [-14.2, 8.6, 0.8], [-14.4, 9.8, 1.3], [-16.0, 10.2, 1.8], [-17.0, 11.8, 2.4], [-17.2, 12.4, D]] },
        CR: { path: [[12, 7, 0], [12.4, 9.0, 1.0], [12.6, 12.0, 1.75], [12.2, 12.6, 2.2], [11.8, 12.8, D]] },
        SE: { path: [[-14, -1, 0], [-14, 4, 0.6], [-14, 8.4, 1.15], [-15.6, 9.0, 1.45], [-17.0, 9.2, 1.8], [-17.6, 11.4, 2.4], [-17.6, 13.0, D]], end: 'arrow' },
        LT: { path: [[-3.6, -1, 0], [-4.0, -1.8, 0.5], [-3.8, -2.4, 1.0], [-3.7, -2.6, D]] },
        LG: { path: [[-1.8, -1, 0], [-1.9, -2.0, 0.5], [-1.9, -2.6, 1.2], [-2.0, -3.0, 2.2], [-2.0, -3.2, D]] },
        C: { path: [[0, -1, 0], [-0.2, -1.9, 0.5], [-0.3, -2.5, 1.2], [-0.2, -2.9, 2.2], [-0.1, -3.1, D]] },
        RG: { path: [[1.8, -1, 0], [1.9, -2.0, 0.5], [2.0, -2.6, 1.2], [2.1, -3.0, 2.2], [2.2, -3.2, D]] },
        RT: { path: [[3.6, -1, 0], [4.4, -2.0, 0.5], [4.6, -2.6, 1.2], [4.6, -3.0, 2.2], [4.4, -3.3, D]] },
        TE: { path: [[5.4, -1, 0], [5.6, 4, 0.7], [5.6, 7.6, 1.3], [5.0, 8.4, 1.8], [4.2, 8.6, 2.4], [3.6, 8.8, D]], end: 'arrow' },
        FL: { path: [[12, -2, 0], [12.4, 6, 1.0], [12.6, 10.8, 1.75], [12.0, 10.4, 2.2], [11.6, 10.4, 2.6], [11.4, 10.6, D]], end: 'arrow' },
        QB: { path: [[0, -2.4, 0], [0, -4.4, 0.5], [0, -5.6, 1.0], [-0.2, -5.8, 1.2], [-0.2, -5.6, 2.0], [-0.3, -5.4, D]] },
        HB: { path: [[-1.6, -5, 0], [-3.4, -4.4, 0.5], [-4.3, -3.7, 0.85], [-4.3, -4.0, 1.6], [-4.4, -4.3, D]] },
        FB: { path: [[1.6, -5, 0], [3.0, -4.6, 0.5], [4.2, -4.2, 1.0], [4.4, -4.4, D]], end: 'block' },
      },
      ball: [SNAP, { t: 1.2, to: 'SE', air: 0.6 }],
      result: 'Namath checked to the pass. Boozer picked up the blitzing linebacker, and Sauer broke toward the sideline ten yards downfield. Lyles, playing off him with nobody deep behind, could only close after the catch, and Sauer turned up for three more before he was pushed out of bounds.',
      beats: [
        { t: 0.5, label: 'Blitz', text: 'The linebacker comes off the edge and Boozer picks him up. Both backs stay in to block.' },
        { t: 1.2, label: 'Throw', text: 'Namath takes three steps and throws as Sauer breaks toward the sideline.' },
      ],
    },
  ],
  beats: [
    { t: M0, label: 'Set', text: 'The Jets: George Sauer split wide on the left, Winston Hill at left tackle, the tight end on the right and two backs, Emerson Boozer on the left and Matt Snell on the right. Watch the Colts move before the snap.' },
    { t: 0, label: 'Snap', text: 'Namath has already made his call at the line.' },
  ],
  read: {
    t: 0,
    ask: 'You are Namath at the line, and you can change the play. Run Snell to the left, or throw to Sauer?',
    options: ['Run Snell to the left', 'Throw to Sauer'],
    answer: { strong: 0, weak: 1 },
    why: {
      strong: ['Right: the strong safety and the middle linebacker moved toward the tight end, leaving the left side to Hill, the left guard and Boozer.', 'The free safety moved to the middle, where he can help Lyles deep, and the defense has given you the left side to run at.'],
      weak: ['A linebacker and the free safety came up on the left, more men than the Jets can block there.', 'Right: the free safety came down into the box, so Lyles is alone on Sauer with nobody deep behind him.'],
    },
  },
};
