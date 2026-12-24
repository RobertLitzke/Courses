// One pass play and the four coverages that can meet it, all lined up in the
// same two-high shell. The line-ups and the routes are play data, as on the
// course's boards, so the same rules check them. What a defender does after
// the snap is a job (a deep zone, an underneath zone, a man, a rush), which
// pocket-sim.ts carries out.

import type { Key, Play, PlayerDef } from 'playboard/play';

export type Job =
  /** Stay over the top of whoever comes deep between x0 and x1, no shallower than y; `home` is where he lines his feet up, the middle of it by default. */
  | { do: 'deep'; x0: number; x1: number; y: number; home?: number }
  /** Drop to a spot and lean toward the nearest receiver within `reach`. */
  | { do: 'under'; x: number; y: number; reach: number }
  /** Run with one receiver, starting on his `side` (yards toward the middle). */
  | { do: 'man'; who: string; side: number }
  /** Go after the passer: `pace` is how fast the blocker lets him come, yards a second, until he is past him at `free`. */
  | { do: 'rush'; x: number; pace: number; free: number };

export interface Coverage {
  id: string;
  name: string;
  /** What the two safeties did first, for the text after the play. */
  tell: string;
  /** The throw it leaves open, and how much room (worked out once by the model, and checked against it in the test). */
  answer: { to: Receiver; t: number; room: number };
  jobs: Readonly<Record<string, Job>>;
}

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, x: number, y: number, key?: boolean): PlayerDef => ({ id, side: 'defense', label, path: [[x, y, 0]], ...(key ? { key } : {}) });

/** The offense: a go and a seam on the left, a cross and a curl from the right, the back to the flat. */
const OFFENSE: PlayerDef[] = [
  o('X', 'X', [[-15, -1, 0], [-15.6, 4, 0.9], [-16.8, 9.4, 1.55], [-18, 18, 2.6], [-18.4, 27, 3.7], [-18.6, 42, 5.5], [-18.6, 62, 7.9]]),
  o('H', 'H', [[-9, -2.2, 0], [-8.7, 2.4, 0.85], [-8, 7.6, 1.5], [-7.2, 16, 2.5], [-6.8, 25, 3.6], [-6.8, 41, 5.5], [-6.8, 61, 7.9]]),
  o('Y', 'Y', [[9, -1, 0], [8.8, 2.2, 0.7], [7.2, 4.4, 1.1], [1.4, 5.6, 1.9], [-6, 6.4, 2.85], [-14, 7.4, 3.85], [-22, 10, 5.0], [-23.4, 28, 7.9]]),
  o('Z', 'Z', [[15, -2.2, 0], [15.2, 2.4, 0.9], [15.2, 6.6, 1.45], [14.9, 8.2, 1.8], [14.2, 7.2, 2.1], [13.6, 6.8, 2.6], [12, 6.8, 3.6], [9, 7, 5.2]]),
  o('RB', 'B', [[2.2, -5, 0], [3.6, -4.9, 0.5], [7.6, -2.6, 1.2], [11.4, -0.2, 1.8], [15.4, 1, 2.5], [17.6, 1.8, 3.2], [18.6, 3, 4.2], [19, 6, 5.4], [19, 20, 7.9]]),
  o('LT', '', [[-3.7, -1, 0]]), o('LG', '', [[-1.85, -1, 0]]), o('C', '', [[0, -1, 0]]), o('RG', '', [[1.85, -1, 0]]), o('RT', '', [[3.7, -1, 0]]),
  o('QB', 'QB', [[0, -5, 0], [0, -6.8, 1.1], [0, -6.6, 1.6], [0.2, -6.3, 2.4], [0.1, -6.2, 5.4]], 'none'),
];

/** The defense before the snap, the same for every coverage: both safeties deep and six near the line. */
const SHELL: PlayerDef[] = [
  d('LE', '', -4.9, 0.9), d('LDT', '', -1.5, 0.9), d('RDT', '', 1.9, 0.9), d('RE', '', 4.9, 0.9),
  d('W', 'W', -5.6, 4.8), d('M', 'M', 0.8, 4.8), d('NB', 'N', 8.2, 4.8),
  d('CL', 'C', -15, 7), d('CR', 'C', 15, 7), d('SL', 'S', -7, 12.5, true), d('SR', 'S', 7, 12.5, true),
];

/** The play as data, for the course's rules to check. */
export const pocketPlay: Play = {
  id: 'pocket',
  title: 'A go, a seam, a cross, a curl and a flat from the shotgun against a two-high shell',
  era: 2021,
  duration: 5.4,
  toGain: 10,
  players: [...OFFENSE, ...SHELL],
  ball: [{ t: 0, to: 'QB', air: 0.3 }],
  beats: [],
};

export const RECEIVERS = ['X', 'H', 'Y', 'Z', 'RB'] as const;
export type Receiver = (typeof RECEIVERS)[number];
/** Each man's letter on the board, and what to call him in a sentence. */
export const ROUTE: Readonly<Record<Receiver, { letter: string; name: string }>> = {
  X: { letter: 'X', name: 'X on the go route' },
  H: { letter: 'H', name: 'H up the seam' },
  Y: { letter: 'Y', name: 'Y on the cross' },
  Z: { letter: 'Z', name: 'Z on the curl' },
  RB: { letter: 'B', name: 'the back in the flat' },
};

const FOUR = {
  LE: { do: 'rush', x: -1, pace: 2.4, free: 2.35 }, LDT: { do: 'rush', x: -0.6, pace: 1.3, free: 3.6 }, RDT: { do: 'rush', x: 0.7, pace: 1.2, free: 3.9 }, RE: { do: 'rush', x: 1, pace: 2.3, free: 2.6 },
} as const satisfies Record<string, Job>;
const SIDE = 26.67;

export const COVERAGES: readonly Coverage[] = [
  {
    id: 'cover2', name: 'Cover 2', tell: 'Both safeties turned and ran for their halves',
    answer: { to: 'X', t: 1.6, room: 3 },
    jobs: { ...FOUR,
      SL: { do: 'deep', x0: -SIDE, x1: 0, y: 16, home: -8.5 }, SR: { do: 'deep', x0: 0, x1: SIDE, y: 16, home: 9 },
      CL: { do: 'under', x: -14.6, y: 6, reach: 6 }, CR: { do: 'under', x: 16, y: 6, reach: 6 },
      W: { do: 'under', x: -7, y: 7.5, reach: 5 }, M: { do: 'under', x: 0, y: 8, reach: 6 }, NB: { do: 'under', x: 8, y: 7, reach: 5 } },
  },
  {
    id: 'cover3', name: 'Cover 3', tell: 'The left safety spun to the middle and the right one came down',
    answer: { to: 'H', t: 1.8, room: 10 },
    jobs: { ...FOUR,
      SL: { do: 'deep', x0: -4, x1: 9, y: 18 }, SR: { do: 'under', x: 8, y: 6.5, reach: 6 },
      CL: { do: 'deep', x0: -SIDE, x1: -11, y: 15 }, CR: { do: 'deep', x0: 9, x1: SIDE, y: 15 },
      W: { do: 'under', x: -11, y: 6, reach: 5 }, M: { do: 'under', x: -2, y: 7, reach: 6 }, NB: { do: 'under', x: 15, y: 4, reach: 7 } },
  },
  {
    id: 'cover1', name: 'Cover 1', tell: 'The right safety ran for the middle and the left one came down on the slot',
    answer: { to: 'Y', t: 1.6, room: 6 },
    jobs: { ...FOUR,
      W: { do: 'rush', x: -1.6, pace: 3, free: 1.55 },
      SR: { do: 'deep', x0: -10, x1: 10, y: 18 }, SL: { do: 'man', who: 'H', side: 0.6 },
      CL: { do: 'man', who: 'X', side: 0.8 }, CR: { do: 'man', who: 'Z', side: 0.6 }, NB: { do: 'man', who: 'Y', side: -0.4 }, M: { do: 'man', who: 'RB', side: 0.8 } },
  },
  {
    id: 'quarters', name: 'Quarters', tell: 'Both safeties sat, then backed straight up',
    answer: { to: 'RB', t: 1.8, room: 6 },
    jobs: { ...FOUR,
      SL: { do: 'deep', x0: -12, x1: 0, y: 13 }, SR: { do: 'deep', x0: 0, x1: 14.5, y: 13 },
      CL: { do: 'deep', x0: -SIDE, x1: -12, y: 14 }, CR: { do: 'deep', x0: 12, x1: SIDE, y: 14 },
      W: { do: 'under', x: -7, y: 7, reach: 6 }, M: { do: 'under', x: 0.5, y: 8, reach: 6 }, NB: { do: 'under', x: 11, y: 6.5, reach: 7 } },
  },
];
