// Lesson 28: the zone read. Shotgun, the back beside the quarterback. The
// line zone-blocks to the left and leaves the backside end, ringed,
// unblocked. The quarterback puts the ball in the back's stomach and reads
// the end: if he stays home, give; if he crashes down on the back, keep and
// run where he was. The third variant is the defense's answer, the scrape
// exchange: the end crashes, which says keep, but the backside linebacker
// has run outside to meet the quarterback.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

const SNAP = { t: 0, to: 'QB', air: 0.1 };

const KEEP_QB: Key[] = [[0, -5, 0], [0.1, -4.6, 0.35], [0.2, -4.5, 0.6], [2.6, -4.0, 0.95], [5.4, -2.0, 1.3], [6.4, 1.6, 1.7], [6.8, 5.6, 2.1], [7.2, 9.0, 2.6]];
const FAKE_RB: Key[] = [[1.8, -5.2, 0], [0.6, -4.6, 0.35], [-0.6, -3.8, 0.6], [-1.0, -1.4, 0.9], [-1.2, 0.6, 1.25], [-1.6, 1.6, 1.7], [-2.0, 2.2, 2.6]];
const CRASH_RE: Key[] = [[5, 1, 0], [3.6, -1.0, 0.45], [1.6, -2.4, 0.8], [0.0, -1.8, 1.1], [-0.6, -0.4, 1.5], [-1.4, 0.8, 2.0], [-1.8, 1.4, 2.6]];

export const zoneRead: Play = {
  id: 'zone-read',
  title: 'The zone read: give, keep, and the scrape exchange',
  era: 2006,
  duration: 2.6,
  toGain: 10,
  view: [-17, 17, -8, 15],
  variantLabel: 'The end',
  players: [
    o('X', 'X', [[-14, -1, 0], [-14, 5, 0.8], [-13.6, 10, 1.6], [-13.2, 12, 2.6]]),
    o('Y', 'Y', [[-5.4, -1, 0], [-5.8, 0.2, 0.5], [-6.2, 0.8, 1.2], [-6.0, 1.2, 2.6]], 'block'),
    o('LT', 'LT', [[-3.6, -1, 0], [-4.0, 0.6, 0.6], [-3.2, 2.8, 1.1], [-2.6, 3.4, 1.6], [-2.8, 3.6, 2.6]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.2, -0.2, 0.5], [-2.4, 0.2, 1.2], [-2.2, 0.4, 2.6]]),
    o('C', 'C', [[0, -1, 0], [-0.4, 0.0, 0.5], [-0.2, 0.8, 1.2], [0.4, 1.6, 1.8], [0.0, 2.2, 2.6]]),
    o('RG', 'RG', [[1.8, -1, 0], [1.4, 0.0, 0.5], [1.6, 0.4, 1.2], [1.4, 0.8, 2.6]]),
    o('RT', 'RT', [[3.6, -1, 0], [3.0, 0.2, 0.5], [2.8, 1.8, 1.0], [2.6, 3.0, 1.6], [2.4, 3.4, 2.6]]),
    o('QB', 'QB', [[0, -5, 0], [0.1, -4.6, 0.35], [0.1, -4.5, 0.6], [1.2, -4.8, 0.9], [3.4, -4.4, 1.4], [5, -3, 2.0], [5.6, -2, 2.6]], 'none'),
    o('RB', 'RB', [[1.8, -5.2, 0], [0.6, -4.6, 0.35], [-0.6, -3.8, 0.6], [-1.0, -1.4, 0.9], [-1.0, 1.6, 1.25], [-0.8, 4.6, 1.7], [-0.6, 6.4, 2.1], [-0.4, 7.2, 2.6]]),
    o('H', 'H', [[8, -2, 0], [8.4, 2.6, 0.6], [9.0, 3.8, 1.0], [9.4, 4.4, 1.8], [9.0, 6.2, 2.6]], 'block'),
    o('Z', 'Z', [[14, -1, 0], [14.2, 6, 0.9], [14.2, 13, 1.8], [14, 15, 2.6]]),
    d('LE', 'E', [[-6.4, 1, 0], [-6.4, 0.2, 0.5], [-6.6, 0.6, 1.2], [-6.4, 1.0, 2.6]]),
    d('LDT', 'T', [[-1.2, 1, 0], [-1.8, 0.6, 0.5], [-2.0, 1.0, 1.2], [-1.8, 1.4, 2.6]]),
    d('RDT', 'T', [[2.0, 1, 0], [1.6, 1.0, 0.5], [1.8, 1.4, 1.2], [1.6, 1.8, 2.6]]),
    d('RE', 'E', [[5, 1, 0], [5.2, -0.6, 0.5], [5.2, -1.8, 0.9], [4.6, -1.6, 1.4], [3.0, 0.4, 2.0], [1.4, 2, 2.6]], true),
    d('M', 'M', [[-1.6, 4.5, 0], [-2.2, 3.8, 0.6], [-2.6, 3.6, 1.1], [-2.8, 4.0, 1.6], [-3.0, 4.4, 2.6]]),
    d('S', 'S', [[2.2, 4.5, 0], [1.4, 4.2, 0.5], [0.6, 4.4, 1.0], [0.0, 5.2, 1.5], [-0.2, 6.4, 2.0], [-0.2, 7.0, 2.6]]),
    d('NB', 'N', [[7, 5, 0], [8.2, 4.4, 0.5], [9.2, 4.6, 1.2], [9.6, 5.4, 1.8], [9.0, 7, 2.6]]),
    d('CL', 'C', [[-14, 6, 0], [-14.2, 8, 0.8], [-13.8, 11.6, 1.6], [-13.4, 13, 2.6]]),
    d('CR', 'C', [[14, 6, 0], [14.4, 8, 0.8], [14.4, 12.6, 1.8], [14.2, 14.4, 2.6]]),
    d('SL', '$', [[-6, 12, 0], [-5, 11, 0.6], [-3, 9.4, 1.3], [-1.4, 8, 2.0], [-0.6, 7.6, 2.6]]),
    d('SR', 'F', [[6, 12, 0], [6.2, 11, 0.8], [6.6, 10.4, 1.6], [6.0, 9.4, 2.6]]),
  ],
  ball: [SNAP, { t: 0.6, to: 'RB' }],
  variants: [
    {
      id: 'sits',
      label: 'Stays home',
      result: 'The end stayed outside, ready for the quarterback, so the quarterback gave. The zone block moved the front to the left, the back cut up inside the left guard, and the safeties met him seven yards downfield. The quarterback carried out his fake to the right anyway, which held the end outside.',
    },
    {
      id: 'crashes',
      label: 'Crashes',
      players: {
        RE: { path: CRASH_RE },
        QB: { path: KEEP_QB },
        RB: { path: FAKE_RB },
        S: { path: [[2.2, 4.5, 0], [1.0, 4.0, 0.5], [-0.6, 3.6, 0.9], [1.0, 4.2, 1.4], [4.4, 6.2, 2.0], [7.0, 8.4, 2.6]] },
        SR: { path: [[6, 12, 0], [6.2, 11, 0.8], [6.8, 9.8, 1.6], [7.0, 9.4, 2.6]] },
      },
      ball: [SNAP],
      result: 'The end crashed down the line after the back, so the quarterback pulled the ball and ran where the end had been. The linebackers had flowed with the zone block to the left, the slot receiver walled off the nickel back, and the quarterback ran for nine yards before the safety came down to tackle him.',
    },
    {
      id: 'scrape',
      label: 'Scrape exchange',
      players: {
        RE: { path: CRASH_RE },
        RB: { path: FAKE_RB },
        QB: { path: [[0, -5, 0], [0.1, -4.6, 0.35], [0.2, -4.5, 0.6], [2.6, -4.0, 0.95], [5.4, -2.0, 1.3], [5.8, -1.2, 1.5], [6.2, -0.6, 1.8], [6.4, -0.2, 2.2], [6.6, 0.2, 2.6]] },
        S: { path: [[2.2, 4.5, 0], [3.4, 3.6, 0.4], [5.2, 2.0, 0.8], [6.0, 0.6, 1.2], [5.9, -0.9, 1.5], [6.3, -0.4, 1.8], [6.5, 0, 2.2], [6.7, 0.4, 2.6]], key: true },
      },
      ball: [SNAP],
      result: 'The end crashed again, and the quarterback kept, as his read told him to. But this time the end and the backside linebacker had agreed before the snap to swap jobs: the end took the back, and the linebacker ran around the outside to take the quarterback. He met him at the line of scrimmage.',
    },
  ],
  beats: [
    { t: 0, label: 'Set', text: 'Shotgun, the back beside the quarterback. The line will zone-block to the left. Nobody blocks the end on the right, ringed.' },
    { t: 0.35, label: 'Mesh', text: 'The quarterback puts the ball in the back\'s stomach as he crosses, eyes on the unblocked end.' },
    { t: 0.6, label: 'Decide', text: 'He gives the ball or pulls it, by what the end did.' },
  ],
  read: {
    t: 0.45,
    ask: 'You are the quarterback, the ball in the back\'s stomach. What did the ringed end tell you?',
    options: ['Give it to the back', 'Pull it and run outside the end'],
    answer: { sits: 0, crashes: 1, scrape: 1 },
    why: {
      sits: ['Right: he stayed outside for you, so the back has one fewer man to beat inside.', 'He is waiting for you outside; keep it and he tackles you.'],
      crashes: ['He crashed down the line to take the back; give it and he makes the tackle.', 'Right: he left the outside empty, so keep it and run there.'],
      scrape: ['He crashed down on the back, so the give runs into him.', 'Right by the read: he crashed, so you keep. But the linebacker swapped jobs with him and is already outside waiting. That is the scrape exchange, the defense\'s answer to the read.'],
    },
  },
};
