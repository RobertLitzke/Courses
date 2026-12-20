// Lesson 32: the two-high shell and the rotation. Both safeties stand deep
// before the snap. In the first variant they stay there and play Quarters,
// carrying the slot's seam and doubling the post, and the offense has to
// take the check-down. In the second the right safety spins to the deep
// middle and the left one drops to the hook: Cover 3 from the same look,
// which leaves the seam behind the rotating safety open for a moment.

import type { Key, Play, PlayerDef } from 'playboard/play';
import { quarters } from './quarters';

const SNAP = { t: 0, to: 'QB', air: 0.1 };
const ROTATE: Record<string, Key[]> = {
  SR: [[6, 10, 0], [4.8, 11.4, 0.5], [2.4, 13.6, 1.1], [0.8, 14.8, 1.6], [2.0, 14.8, 1.9], [4.2, 15.0, 2.2], [6.6, 15.4, 2.6]],
  SL: [[-6, 10, 0], [-5.4, 8.8, 0.5], [-4.4, 7.4, 1.0], [-3.6, 7.0, 1.6], [-2.4, 7.6, 2.1], [-0.6, 8.6, 2.6]],
  CL: [[-15, 7, 0], [-14.6, 9, 0.6], [-13.6, 12, 1.4], [-13, 14, 2.0], [-12.6, 15, 2.6]],
  CR: [[15, 7, 0], [14.6, 9, 0.6], [13.6, 12, 1.4], [12.6, 13.6, 2.0], [11, 14.2, 2.6]],
  NB: [[5.6, 4.5, 0], [6.8, 5.6, 0.5], [8.6, 6.6, 1.0], [9.4, 7.4, 1.5], [8.8, 9.6, 2.0], [8.6, 12, 2.6]],
  M: [[0.4, 4.5, 0], [1.0, 7, 0.8], [2.0, 8.4, 1.4], [4.8, 10.4, 2.0], [6.8, 12.4, 2.6]],
  H: [[8, -2, 0], [8.2, 4, 0.6], [8.4, 11, 1.4], [8.5, 13.2, 1.7], [8.6, 13.8, 1.8], [8.6, 15, 2.2], [8.4, 15.6, 2.6]],
  QB: [[0, -2.4, 0], [0, -7, 1.0], [0, -6.8, 1.2], [0.4, -6.4, 1.8], [0.8, -6, 2.6]],
};

const keyed = new Set(['SL', 'SR']);

export const rotation: Play = {
  id: 'rotation',
  title: 'Two deep before the snap: Quarters, then a rotation to Cover 3',
  era: 2019,
  duration: 2.6,
  toGain: 10,
  view: quarters.view,
  variantLabel: 'The safeties',
  players: quarters.players.map((p): PlayerDef => ({ ...p, key: keyed.has(p.id) || undefined })),
  ball: quarters.ball,
  variants: [
    {
      id: 'stay',
      label: 'Stay deep',
      result: 'Both safeties stayed deep and read the slot receivers. The right one carried the slot up the seam, and the corner and safety together took the post. Nothing was open past ten yards, so the quarterback checked the ball down to the back, and the nickel tackled him after a short gain. The defense allowed a short gain to take away the deep throw.',
    },
    {
      id: 'rotate',
      label: 'Rotate',
      players: Object.fromEntries(Object.entries(ROTATE).map(([id, path]) => [id, { path, key: keyed.has(id) || undefined }])),
      ball: [SNAP, { t: 1.0, to: 'H', air: 0.8 }],
      result: 'At the snap the right safety turned and ran for the middle of the field and the left one came down to the hook: Cover 3, from the same two-deep look. For a moment the seam behind the rotating safety was empty. The quarterback saw the spin and threw the slot\'s seam into it, and the slot ran to the 15 before the safety got back to him.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Two safeties deep, ringed, and a light box: six defenders near the line. The offense runs four routes with a check-down to the back.' },
    { t: 0.4, label: 'Snap', text: 'Watch the two ringed safeties. Their first steps tell the quarterback which coverage this really is.' },
  ],
  read: {
    t: 0.5,
    ask: 'You are the quarterback at the top of your drop. What did the ringed safeties do, and where does the ball go?',
    options: ['Check it down to the back', 'Throw the seam to the slot'],
    answer: { stay: 0, rotate: 1 },
    why: {
      stay: ['Right: both stayed deep, so the seam is carried and the post is doubled. Take the short throw.', 'The right safety is running with the slot; the throw is into his hands.'],
      rotate: ['The back is open, but the seam is open too and worth far more: the right safety has left for the middle.', 'Right: the right safety spun to the middle, and the seam behind him is empty for a moment.'],
    },
  },
};
