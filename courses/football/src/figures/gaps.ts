// Lesson 3: the gaps and the box.
//
// `gaps` is a still: the offensive line and tight end with the gaps
// lettered between them (A next to the center, out to D outside the tight
// end) and, on the right side, the technique numbers a defensive lineman's
// alignment is called by: even numbers head up on a blocker, odd numbers
// on his outside shoulder, 2i and 4i on the inside shoulder, and 7 inside
// the tight end. The numbering is the common modern one; staffs vary it.
//
// `box` counts. An 11-personnel offense (six blockers: five linemen and the
// tight end) runs at a defense with six, seven or eight in the box; the
// reader guesses first how many in the box outnumbers the run, then slides
// the safeties down and watches the unblocked defenders appear.

import { svg } from 'didactics/dom';
import { figure, frame, guessFirst, slider } from 'didactics/figure';
import type { PlayerDef } from 'playboard/play';
import { path, playScene, tiltedScene } from 'playboard/tilt';
import { words } from '../../../../models/diagram-art/src/type';
import { COL } from './kit';
import { LINE, def, lineup, off } from './lineups';

const GAP_VIEW = [-7.6, 7.6, -4.2, 5.4] as const;

export const TECHNIQUES: [string, number][] = [['0', 0], ['1', 0.6], ['2i', 1.2], ['2', 1.8], ['3', 2.4], ['4i', 3.0], ['4', 3.6], ['5', 4.2], ['7', 4.8], ['6', 5.4], ['9', 6.0]];

export function gapsStill(): { node: HTMLElement } {
  const play = lineup('gaps', [...LINE(), off('TEL', 'Y', -5.4, -1), off('TE', 'Y', 5.4, -1)], GAP_VIEW);
  const scene = tiltedScene(play, COL, {
    view: GAP_VIEW, h: 262, far: 0.95, trace: [], disc: 1.45, lines: false,
    under: ({ view: v }) => {
      // Each gap is a lane through the line, in the same color on both sides of the center.
      const lanes: [string, number, number][] = [['A', 0.45, 1.35], ['B', 2.25, 3.15], ['C', 4.05, 4.95], ['D', 5.85, 7.5]];
      return lanes.flatMap(([g, x0, x1]) => [-1, 1].flatMap((side) => {
        const [cx, cy] = v.at((side * (x0 + x1)) / 2, -3.1);
        return [
          svg('path', { d: `${path(v, [[side * x0, -3.7], [side * x0, 0], [side * x1, 0], [side * x1, -3.7]])}Z`, fill: COL.first, opacity: 0.22 }),
          words(cx, cy + 6, g, { as: 'title', anchor: 'middle', color: COL.first }),
        ];
      }));
    },
    notes: ({ view: v }) => TECHNIQUES.flatMap(([n, x], i) => {
      // On two rows, so the shoulders and the head-up spots don't collide: head up in the far row, a shoulder in the near one.
      const y = i % 2 ? 1.75 : 3.7;
      const [cx, cy] = v.at(x, y);
      const [lx, ly] = v.at(x, 0.05);
      return [
        svg('line', { x1: cx, y1: cy, x2: lx, y2: ly, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.55 }),
        svg('circle', { cx, cy: cy + 2, r: 11.5, fill: '#7a221c' }),
        svg('circle', { cx, cy, r: 11.5, fill: COL.defense, stroke: '#ffd9d2', 'stroke-width': 1 }),
        words(cx, cy + 4.6, n, { as: 'name', anchor: 'middle', edge: 'none', color: '#ffffff' }),
      ];
    }).concat([
      words(12, 30, 'Where a defender stands', { as: 'title' }),
      words(12, 49, 'even: head up on a blocker', { as: 'note' }),
      words(12, 65, 'odd: outside shoulder', { as: 'note' }),
      words(12, 81, 'i, and 7: inside shoulder', { as: 'note' }),
      words(12, 254, 'gaps between the blockers', { as: 'note', color: COL.first }),
    ]),
  });
  scene.draw(play, 0);
  return { node: scene.node };
}

/** The box: from just outside the tight end on one side to the same on the other, up to about seven yards deep. */
const BOX = { x0: -7, x1: 7.2, y0: 0.2, y1: 7.2 };

/** The offense: 11 personnel in the shotgun, with each blocker's assignment drawn. */
const offense = (): PlayerDef[] => [
  off('X', 'X', -14, -1),
  off('LT', 'LT', -3.6, -1, [[-4.2, 0.3, 0.5]]),
  off('LG', 'LG', -1.8, -1, [[-1.4, 0.3, 0.5]]),
  off('C', 'C', 0, -1, [[-1.8, 3.4, 0.9]]),
  off('RG', 'RG', 1.8, -1, [[2.2, 0.3, 0.5]]),
  off('RT', 'RT', 3.6, -1, [[2.6, 3.4, 0.9]]),
  off('Y', 'Y', 5.4, -1, [[4.9, 0.3, 0.5]]),
  off('H', 'H', 9.5, -2.2),
  off('Z', 'Z', 14, -2.2),
  off('QB', 'QB', 0, -5),
  off('RB', 'RB', 2.2, -5, [[0.2, -2.6, 0.5], [-0.6, 1.5, 1.0], [-0.8, 5.5, 1.6]]),
].map((p) => (['LT', 'LG', 'C', 'RG', 'RT', 'Y'].includes(p.id) ? { ...p, end: 'block' as const } : p));

/** The defense with `box` men in the box (6, 7 or 8): the safeties walk down one at a time. */
export function boxDefense(box: number): PlayerDef[] {
  return [
    def('LE', 'E', -4.4, 1),
    def('DT1', 'T', -1.2, 1),
    def('DT2', 'T', 2.4, 1),
    def('RE', 'E', 4.6, 1),
    def('W', 'W', -2.2, 4.5),
    def('M', 'M', 2.4, 4.5),
    def('N', 'N', 9.5, 5),
    def('CL', 'C', -14, 6.5),
    def('CR', 'C', 14, 6.5),
    box >= 7 ? { ...def('SS', '$', 5.6, 5.8), key: true } : def('SS', '$', 6, 12),
    box >= 8 ? { ...def('FS', 'F', -5.4, 6.4), key: true } : def('FS', 'F', box >= 7 ? 0 : -6, box >= 7 ? 13 : 12),
  ];
}

export const BLOCKERS = 6;

export function sayBox(box: number): string {
  const free = box - BLOCKERS;
  if (free <= 0) return `Six blockers against six in the box. Every defender near the ball has a blocker and both safeties are still deep, so the defense has no spare man near the ball: hand it off.`;
  if (free === 1) return `Six blockers against seven in the box. One defender, ringed, is left unblocked, and he is free to tackle the runner. The run is outnumbered unless the offense finds another blocker or makes him wrong.`;
  return `Six blockers against eight in the box: two defenders go free and nobody is deep. The three receivers have a defender each and no safety behind them, so this is the look that tells a quarterback to throw.`;
}

export const boxFigure = figure(['count'], (_ctx, t) => {
  let box = 6;
  let told = () => false;
  const board = () => lineup('box', [...offense(), ...boxDefense(box)], [-16, 16, -8, 14]);
  const scene = playScene(board(), COL, {
    h: 278, top: 34,
    under: ({ view: v }) => [svg('path', { d: `${path(v, [[BOX.x0, BOX.y0], [BOX.x1, BOX.y0], [BOX.x1, BOX.y1], [BOX.x0, BOX.y1]])}Z`, fill: '#ffffff', 'fill-opacity': 0.1, stroke: '#ffffff', 'stroke-width': 1.8, 'stroke-dasharray': '7 5' })],
    notes: ({ view: v }) => {
      const free = Math.max(0, box - BLOCKERS);
      return [
        svg('rect', { x: 0, y: 0, width: v.w, height: 30, fill: '#1a2a30' }),
        words(10, 20, `${box} in the box`, { as: 'title' }),
        words(200, 20, `${BLOCKERS} blockers`, { as: 'name', anchor: 'middle' }),
        words(390, 20, !told() ? '? unblocked' : free ? `${free} unblocked` : 'nobody free', { as: 'name', anchor: 'end', color: free ? COL.ball : '#ffffff' }),
      ];
    },
  });
  const f = frame({ drawing: scene.node, lines: 4 });
  const render = (n: number) => {
    box = n;
    scene.draw(board(), 0);
    if (open()) f.readout.textContent = sayBox(box);
    if (box === 8) t.done();
  };
  const s = slider('Defenders in the box', { min: 6, max: 8, step: 1, value: 6, show: (n) => String(n), onInput: render, color: COL.defense });
  f.controls.append(s.node);
  const open = guessFirst(t, f, {
    ask: 'The offense has six blockers. At what count in the box is the run outnumbered?',
    options: ['Six in the box', 'Seven in the box', 'Eight in the box'],
    answer: 1,
    why: [
      'Six against six gives every defender a blocker; the runner meets the safeties first.',
      'Right: the seventh man has nobody to block him, and one free tackler is enough to stop a run.',
      'Eight is two too many, but the run is already in trouble at seven.',
    ],
    sliders: [s],
    after: () => render(Number(s.input.value)),
  });
  told = open;
  render(6);
  return f.node;
});
