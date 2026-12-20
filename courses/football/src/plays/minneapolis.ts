// Branch lesson G6: the Minneapolis Miracle, January 14, 2018, drawn as a
// reconstruction. Minnesota has third and 10 at its own 39 (y = 0 here;
// New Orleans's goal line is y = 61) with ten seconds left and no
// timeouts, trailing 24 to 23. Case Keenum throws to Stefon Diggs near the
// right sideline at the New Orleans 34; safety Marcus Williams dives at
// him, misses and takes out cornerback Ken Crawley, and Diggs runs the
// rest of the way. The other routes of "Seven Heaven" are approximate.

import type { Key, Play, PlayerDef } from 'playboard/play';

const o = (id: string, label: string, path: Key[], end?: PlayerDef['end']): PlayerDef => ({ id, side: 'offense', label, path, ...(end ? { end } : {}) });
const d = (id: string, label: string, path: Key[], key?: boolean): PlayerDef => ({ id, side: 'defense', label, path, ...(key ? { key } : {}) });

export const minneapolis: Play = {
  id: 'minneapolis',
  title: 'The Minneapolis Miracle, reconstructed: the sideline throw and the missed tackle',
  era: 2017,
  duration: 8.4,
  toGain: 10,
  goal: 61,
  view: [-27, 27, -10, 66],
  players: [
    o('X', 'X', [[-20, -1, 0], [-20, 10, 1.4], [-19, 22, 2.8], [-17, 30, 4], [-12, 36, 5.6], [-6, 42, 7], [-2, 46, 8.4]]),
    o('LT', 'LT', [[-3.6, -1, 0], [-5, -3.2, 0.7], [-5.4, -5, 1.8], [-5, -6, 2.6], [-3.4, -3, 4.4], [-1, 3, 6.6], [0.4, 6, 8.4]]),
    o('LG', 'LG', [[-1.8, -1, 0], [-2.2, -2.8, 0.6], [-2.4, -4, 1.8], [-2.2, -4.6, 2.6], [-0.8, -1.6, 4.4], [1.4, 4, 6.6], [2.6, 7, 8.4]]),
    o('C', 'C', [[0, -1, 0], [0, -2.6, 0.6], [0, -3.8, 1.8], [0.2, -4.4, 2.6], [1.4, -1.4, 4.4], [3.4, 4, 6.6], [4.6, 7, 8.4]]),
    o('RG', 'RG', [[1.8, -1, 0], [2.2, -2.8, 0.6], [2.4, -4, 1.8], [2.6, -4.6, 2.6], [3.6, -1.6, 4.4], [5.6, 4, 6.6], [6.8, 7, 8.4]]),
    o('RT', 'RT', [[3.6, -1, 0], [5, -3.2, 0.7], [5.4, -5, 1.8], [5.4, -6, 2.6], [6, -3, 4.4], [8, 3, 6.6], [9, 6, 8.4]]),
    o('Y', 'Y', [[-5.6, -1, 0], [-6.6, 6, 1.1], [-7, 14, 2.4], [-5, 22, 3.8], [-1, 30, 5.4], [3, 37, 7], [5, 40, 8.4]]),
    o('QB', 'QB', [[0, -5, 0], [0, -7.6, 1], [0.4, -8.2, 1.8], [0.6, -8, 2.5], [1.4, -6.4, 3.6], [4, -2, 5.6], [6.4, 2, 8.4]], 'none'),
    o('RB', 'RB', [[-2, -5, 0], [-1.4, -5.2, 0.6], [-0.4, -6, 1.6], [0.6, -5.6, 2.6], [2.6, -2.6, 4], [5.6, 3, 6.2], [7.4, 6, 8.4]]),
    o('H', 'H', [[-12, -2, 0], [-12, 10, 1.6], [-10, 22, 3.2], [-6, 30, 4.6], [-1, 37, 6.2], [3, 43, 7.6], [4.6, 45, 8.4]]),
    { ...o('Z', 'Z', [[18, -1.6, 0], [18.6, 8, 1.2], [20, 18, 2.4], [21.4, 24, 3.1], [22.2, 26.6, 3.5], [22.4, 28.6, 3.8], [22.2, 32, 4.3], [21.8, 40, 5.2], [21.4, 50, 6.3], [21.2, 60, 7.4], [21, 64, 7.9], [20.8, 65, 8.4]], 'none'), job: 'Stefon Diggs, running a sideline route toward the first-down marker and field goal range.' },
    d('LE', 'E', [[-5.4, 1, 0], [-6.2, -2.6, 0.7], [-6.4, -5.6, 1.6], [-5.4, -7.2, 2.4], [-4, -7, 3.4], [-1.6, -3, 5], [1.4, 3, 7], [3, 6, 8.4]]),
    d('DT1', 'T', [[-1.4, 1, 0], [-1.6, -1.8, 0.7], [-1.8, -3.6, 1.8], [-1.8, -4.4, 2.6], [-0.4, -1.8, 4.4], [1.8, 3.6, 6.6], [3, 6.4, 8.4]]),
    d('DT2', 'T', [[1.6, 1, 0], [1.8, -1.8, 0.7], [2, -3.6, 1.8], [2, -4.4, 2.6], [3, -1.8, 4.4], [5, 3.6, 6.6], [6, 6.4, 8.4]]),
    d('RE', 'E', [[6.2, 1, 0], [7.2, -2.6, 0.7], [7.2, -5.6, 1.6], [6, -7.6, 2.4], [5.4, -6.4, 3.4], [6.8, -1.6, 5], [9.4, 4, 7], [10.6, 7, 8.4]]),
    d('LB1', 'L', [[-4, 6, 0], [-5.4, 10, 1.2], [-6, 15, 2.6], [-4.4, 21, 3.8], [-1, 27, 5.2], [3, 33, 6.8], [5.4, 36, 8.4]]),
    d('LB2', 'L', [[4, 6, 0], [5.4, 10, 1.2], [7, 14, 2.6], [10, 18, 3.6], [14, 25, 4.8], [16.4, 33, 6.4], [17.4, 38, 8.4]]),
    d('CL', 'C', [[-20, 8, 0], [-20.6, 12, 1.2], [-19.4, 22, 2.8], [-17.4, 30, 4], [-12.4, 35.4, 5.6], [-6.6, 41, 7], [-2.8, 45, 8.4]]),
    { ...d('CR', 'C', [[18, 8, 0], [18.4, 12, 1.2], [19.6, 18.6, 2.4], [20.6, 23, 3.2], [21.2, 24.6, 3.5], [21.4, 25.2, 3.75], [21.2, 25.4, 4.2], [20.6, 25.6, 5.2], [19.8, 26.2, 8.4]]), job: 'Ken Crawley, the cornerback, taken off his feet by his own teammate.' },
    d('NB', 'N', [[-12, 8, 0], [-12.4, 12, 1.2], [-10.6, 21, 3], [-6.8, 28.6, 4.6], [-2, 35, 6.2], [2, 41, 7.6], [3.6, 43.4, 8.4]]),
    d('SS', '$', [[-6, 22, 0], [-6.6, 26, 1.4], [-5.6, 30, 2.8], [-2, 34, 4.2], [4, 40, 5.6], [10, 46, 7], [13, 50, 8.4]]),
    { ...d('FS', 'F', [[6, 22, 0], [8, 24, 1], [12, 25.6, 2], [16.4, 26.4, 2.8], [19.6, 26.4, 3.35], [20.8, 25.8, 3.65], [21, 25.2, 3.9], [21.2, 24.6, 4.4], [20.8, 24.2, 5.4], [20, 24.6, 8.4]], true), job: 'Marcus Williams, the safety, who dives at Diggs and misses.' },
  ],
  ball: [{ t: 0, to: 'QB', air: 0.3 }, { t: 2.5, to: 'Z', air: 1.0 }],
  beats: [
    { t: 0, label: 'Ten seconds', text: 'Minnesota trails 24 to 23, third and 10 at its own 39 with ten seconds left and no timeouts. A catch near the sideline and a step out of bounds would set up a long field goal.' },
    { t: 1.2, label: 'Drop', text: 'Keenum drops back. Diggs runs up the right sideline toward the New Orleans 35, with a cornerback underneath and the ringed safety coming across from the middle.' },
    { t: 2.5, label: 'Throw', text: 'Keenum throws high toward the sideline, so that only Diggs can reach it.' },
    { t: 3.5, label: 'Catch', text: 'Diggs leaps and catches it at the New Orleans 34. The safety, trying to tackle him low, dives, misses and knocks his own cornerback off his feet.' },
    { t: 4.3, label: 'Balance', text: 'Diggs stumbles, puts a hand toward the turf, keeps his feet and stays in bounds. Nobody is left between him and the end zone.' },
    { t: 7.4, label: 'Touchdown', text: 'He scores as the clock runs out.' },
  ],
  result: 'A 61-yard touchdown with no time left, the first NFL playoff game to end on a winning touchdown on the last play of regulation. Minnesota won 29 to 24.',
};
