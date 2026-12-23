// Lesson 6: the coverage explorer. Pills pick a coverage (Cover 0 to 4) and
// a pass pattern (four verticals, smash, flood). The board shows the
// defense before the snap with each zone defender's grass washed in red and
// each man defender joined to his receiver by a dashed line, the routes in
// white, and the soft spot the pattern finds in that coverage washed pale
// yellow. The readout says why that spot is open.
//
// The offense is a 2x2 set from the shotgun: a receiver split wide and a
// slot on each side. Zones are drawn where the defenders drop, as flat
// shapes; a real zone defender moves with the routes (lesson 31).

import { figure, frame, pills } from 'didactics/figure';
import type { DrawOptions } from 'playboard/draw';
import { playScene } from 'playboard/tilt';
import type { Key, PlayerDef } from 'playboard/play';
import { COL } from './kit';
import { LINE, def, lineup, off } from './lineups';

const VIEW = [-24, 24, -7, 20] as const;
const SIDE = 26.67;

type Pt = [number, number];
const box = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export const PATTERNS = ['Four verticals', 'Smash', 'Flood'] as const;
export const COVERS = ['Cover 0', 'Cover 1', 'Cover 2', 'Cover 3', 'Cover 4'] as const;

const R = (pts: [number, number][]): Key[] => pts.map(([x, y], i) => [x, y, i * 0.5]);

/** The offense with the pattern's routes. */
export function patternOffense(p: number): PlayerDef[] {
  const routes: Record<string, [number, number][]>[] = [
    { X: [[-15, -1], [-15, 18]], H: [[-9, -2.2], [-8, 4], [-7, 18]], Y: [[9, -1], [8, 4], [7, 18]], Z: [[15, -2.2], [15, 18]], RB: [[2.2, -5], [3.5, -2], [4.5, 1.5]] },
    { X: [[-15, -1], [-15, 5.5], [-14.4, 4.4]], H: [[-9, -2.2], [-9, 10], [-15.5, 15.5]], Y: [[9, -1], [9, 10], [15.5, 15.5]], Z: [[15, -2.2], [15, 5.5], [14.4, 4.4]], RB: [[2.2, -5], [1.0, -3.6]] },
    { X: [[-15, -1], [-15, 10], [-9, 15]], H: [[-9, -2.2], [-8, 5], [2, 9]], Y: [[9, -1], [9, 8], [17, 10]], Z: [[15, -2.2], [16, 18]], RB: [[2.2, -5], [6, -2.5], [15, 0]] },
  ];
  const r = routes[p];
  const move = (id: string, label: string) => ({ ...off(id, label, r[id][0][0], r[id][0][1]), path: R(r[id]), ...(id === 'RB' && p === 1 ? { end: 'block' as const } : {}) });
  return [move('X', 'X'), ...LINE(), move('Y', 'Y'), move('H', 'H'), move('Z', 'Z'), off('QB', 'QB', 0, -5), move('RB', 'RB')];
}

interface Coverage {
  defense: PlayerDef[];
  zones: Pt[][];
  links: [string, string][];
}

const FRONT = () => [def('LE', 'E', -5, 1), def('DT1', 'T', -1.5, 1), def('DT2', 'T', 2.2, 1), def('RE', 'E', 5.6, 1)];

export const COVERAGE: Coverage[] = [
  {
    // Cover 0: six rush (four linemen and both linebackers), five in man, nobody deep.
    defense: [...FRONT(), def('W', 'W', -2.6, 2.4), def('M', 'M', 2.4, 2.4), def('CL', 'C', -15, 2), def('SS', '$', -9, 4), def('N', 'N', 9, 4), def('CR', 'C', 15, 2), def('FS', 'F', 2.5, 5)],
    zones: [],
    links: [['CL', 'X'], ['SS', 'H'], ['N', 'Y'], ['CR', 'Z'], ['FS', 'RB']],
  },
  {
    // Cover 1: man under one deep safety, with a linebacker free as a "robber" in the middle.
    defense: [...FRONT(), def('W', 'W', 0, 6), def('M', 'M', 2.4, 4.5), def('CL', 'C', -15, 2), def('SS', '$', -9, 5), def('N', 'N', 9, 4.5), def('CR', 'C', 15, 2), def('FS', 'F', 0, 14)],
    zones: [box(-13, 13, 11, 20), box(-4, 4, 3.5, 9)],
    links: [['CL', 'X'], ['SS', 'H'], ['N', 'Y'], ['CR', 'Z'], ['M', 'RB']],
  },
  {
    // Cover 2: two deep halves, five underneath; the corners squat in the flats.
    defense: [...FRONT(), def('W', 'W', -4, 5), def('M', 'M', 1, 5), def('CL', 'C', -15, 2), def('SS', '$', -10, 13), def('N', 'N', 8.5, 5), def('CR', 'C', 15, 2), def('FS', 'F', 10, 13)],
    zones: [box(-SIDE, -0.3, 11, 20), box(0.3, SIDE, 11, 20), box(-SIDE, -12.3, 0, 9), box(-12, -5.2, 2, 10), box(-4.8, 4.8, 2, 10), box(5.2, 12, 2, 10), box(12.3, SIDE, 0, 9)],
    links: [],
  },
  {
    // Cover 3: three deep thirds (both corners and the free safety), four underneath.
    defense: [...FRONT(), def('W', 'W', -3, 5), def('M', 'M', 2, 5), def('CL', 'C', -15, 7), def('SS', '$', -9, 6), def('N', 'N', 9, 5), def('CR', 'C', 15, 7), def('FS', 'F', 0, 14)],
    zones: [box(-SIDE, -9.2, 10, 20), box(-8.8, 8.8, 10, 20), box(9.2, SIDE, 10, 20), box(-SIDE, -11.2, 0, 8.5), box(-10.8, -0.2, 2, 9.5), box(0.2, 10.8, 2, 9.5), box(11.2, SIDE, 0, 8.5)],
    links: [],
  },
  {
    // Cover 4 (Quarters): four deep quarters, three underneath.
    defense: [...FRONT(), def('W', 'W', -6, 4.5), def('M', 'M', 1, 5), def('CL', 'C', -15, 7), def('SS', '$', -8, 10), def('N', 'N', 8, 4.5), def('CR', 'C', 15, 7), def('FS', 'F', 8, 10)],
    zones: [box(-SIDE, -12.2, 10, 20), box(-11.8, -0.2, 10, 20), box(0.2, 11.8, 10, 20), box(12.2, SIDE, 10, 20), box(-SIDE, -6.2, 0, 9), box(-5.8, 5.8, 2, 9), box(6.2, SIDE, 0, 9)],
    links: [],
  },
];

/** Where each pattern finds room against each coverage: [x, y, half width, half height] and why. */
export const OPEN: [number, number, number, number, string][][] = [
  [
    [0, 15, 7, 3.5, 'Cover 0 sends six and leaves nobody deep. Any vertical that wins at the line has a clear field behind it, but the quarterback must throw before the extra rushers arrive.'],
    [-14.6, 4.6, 3, 2.4, 'Against Cover 0 the hitches are the hot throws: the corners line up tight, nobody is behind them, and the ball comes out in a second and a half, before the blitz gets home.'],
    [15, 0, 3.5, 2.6, 'With six rushing, the running back in the flat is the quick answer. The free safety has him in man from the middle of the field and must run sideline to sideline to catch him.'],
  ],
  [
    [-15, 15, 4.5, 3.5, 'The free safety can help on only one side, so the outside verticals run one on one. The quarterback throws to the matchup his receiver is winning, away from where the safety turns.'],
    [-15.5, 14.5, 3.5, 2.8, 'Man coverage has no hole for smash to find: each receiver has a defender with him. The corner route against the slot defender is the best chance, if the receiver can beat him outward.'],
    [14, 0.5, 3.5, 2.5, 'Against man coverage the flood\'s levels mean nothing and it comes down to matchups. The one the offense wants is a linebacker chasing the running back to the flat.'],
  ],
  [
    [0, 13.5, 4.5, 3.5, 'Two verticals up the seams split each safety\'s half. The middle of the field between the safeties, behind the linebackers, is Cover 2\'s soft spot.'],
    [-15.5, 15, 3.5, 3, 'Smash is built for Cover 2. The corner sits on the hitch in the flat, the safety is too far inside, and the corner route lands in the hole between them along the sideline.'],
    [16, 10, 3.5, 2.6, 'The sail route settles behind the squatting corner and in front of the deep safety, the same sideline hole smash finds.'],
  ],
  [
    [7.5, 14, 3, 3.5, 'Four verticals against three deep defenders: the free safety can take one seam but not both, so the other seam is open.'],
    [-14.6, 4.6, 3, 2.4, 'The corners bail to their deep thirds at the snap, so the hitches sit down in front of them, open for an easy five or six yards.'],
    [16, 10, 3.5, 2.6, 'Flood puts three receivers on one side at three depths. The corner retreats to cover the deep one and the nickel back covers the flat, so the middle route, the sail, settles open between them.'],
  ],
  [
    [4.5, 1.5, 3, 2.4, 'Four deep defenders take all four verticals, so the deep throws are covered. The running back sitting down underneath is the throw, a short gain the defense is glad to give.'],
    [-14.6, 4.6, 3, 2.4, 'The corners play off, protecting their deep quarters, so the hitch underneath is open, the same short room Cover 3 gives.'],
    [15, 0, 3.5, 2.6, 'Quarters has only three underneath defenders and puts them inside, so the running back\'s flat route is open on the sideline.'],
  ],
];

export const coverageFigure = figure(['explore'], (_ctx, t) => {
  const seen = new Set<string>((t.kept as string[] | undefined) ?? []);
  let c = 3;
  let p = 0;
  let marks: DrawOptions = {};
  const board = () => lineup('coverage', [...patternOffense(p), ...COVERAGE[c].defense], VIEW);
  const scene = playScene(board(), COL, { marks: () => marks, trace: ['X', 'H', 'Y', 'Z', 'RB'] });
  const f = frame({ drawing: scene.node, lines: 4 });
  const render = () => {
    const cov = COVERAGE[c];
    const [x, y, hw, hh, why] = OPEN[c][p];
    marks = { zones: cov.zones, links: cov.links, space: [[x, y, hw, hh]] };
    scene.draw(board(), 0);
    f.readout.textContent = `${COVERS[c]}, ${PATTERNS[p].toLowerCase()}. ${why}`;
    seen.add(`${c}-${p}`);
    t.keep([...seen]);
    const covers = new Set([...seen].map((k) => k.split('-')[0]));
    if (seen.size >= 5 && covers.size >= 3) t.done();
  };
  const cp = pills('Coverage', { options: [...COVERS], value: c, onInput: (i) => ((c = i), render()), color: COL.defense });
  const pp = pills('Pattern', { options: [...PATTERNS], value: p, onInput: (i) => ((p = i), render()), color: COL.offense });
  f.controls.append(cp.node, pp.node);
  render();
  return f.node;
});
