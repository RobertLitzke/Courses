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
import { label, line, still } from 'didactics/draw';
import { figure, frame, guessFirst, slider } from 'didactics/figure';
import { drawBoard, K } from 'playboard/draw';
import type { PlayerDef } from 'playboard/play';
import { COL } from './kit';
import { LINE, def, lineup, off } from './lineups';

const GAP_VIEW = [-8.4, 8.4, -3.6, 4.6] as const;

export const TECHNIQUES: [string, number][] = [['0', 0], ['1', 0.6], ['2i', 1.2], ['2', 1.8], ['3', 2.4], ['4i', 3.0], ['4', 3.6], ['5', 4.2], ['7', 4.8], ['6', 5.4], ['9', 6.0]];

export function gapsStill(): { node: HTMLElement } {
  const v = { w: 16.8 * K, h: 8.2 * K, px: (x: number) => (x - GAP_VIEW[0]) * K, py: (y: number) => (GAP_VIEW[3] - y) * K };
  const s = still(v.w, v.h);
  const players = [...LINE(), off('TEL', 'Y', -5.4, -1), off('TE', 'Y', 5.4, -1)];
  drawBoard(s.svg, lineup('gaps', players, GAP_VIEW), 0, COL, { clock: false });
  const extra: SVGElement[] = [];
  // Gaps, lettered on the line between the blockers.
  const gaps: [string, number][] = [['A', 0.9], ['B', 2.7], ['C', 4.5], ['D', 6.9]];
  for (const [g, x] of gaps) for (const sx of [-1, 1]) extra.push(label(v.px(sx * x), v.py(-2.5) + 4, g, { anchor: 'middle', bold: true, fill: COL.first, size: 'small' }));
  // Techniques, on the right side, on two rows so the shades and the head-up spots don't collide.
  extra.push(label(v.px(-8.1), v.py(3.4) + 3, 'technique', { size: 'small', fill: '#ffffff' }));
  TECHNIQUES.forEach(([n, x], i) => {
    const y = i % 2 ? 1.5 : 3.1;
    extra.push(line(v.px(x), v.py(0.15), v.px(x), v.py(y - 0.5), '#ffffff', 0.8, { 'stroke-opacity': 0.6 }));
    extra.push(svg('circle', { cx: v.px(x), cy: v.py(y), r: 6.4, fill: COL.defense, stroke: '#fff', 'stroke-width': 0.8 }));
    extra.push(label(v.px(x), v.py(y) + 3, n, { anchor: 'middle', bold: true, fill: '#ffffff', attrs: { 'font-size': n.length > 1 ? 6.5 : 8 } }));
  });
  s.svg.append(...extra);
  return { node: s.node };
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
  off('RB', 'RB', 1.6, -5, [[0.2, -2.6, 0.5], [-0.6, 1.5, 1.0], [-0.8, 5.5, 1.6]]),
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
  const v = { w: 32 * K, h: 22 * K };
  const f = frame(v.w, v.h, 4);
  f.svg.classList.add('pb-board');
  const render = (box: number) => {
    drawBoard(f.svg, lineup('box', [...offense(), ...boxDefense(box)], [-16, 16, -8, 14]), 0, COL, { clock: false });
    const px = (x: number) => (x + 16) * K, py = (y: number) => (14 - y) * K;
    const rect = svg('rect', { x: px(BOX.x0), y: py(BOX.y1), width: (BOX.x1 - BOX.x0) * K, height: (BOX.y1 - BOX.y0) * K, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
    const tag = label(px(BOX.x1) + 4, py(BOX.y1) + 10, `box: ${box}`, { fill: '#ffffff', bold: true, size: 'small' });
    f.svg.querySelector('.pb-players')?.before(rect, tag);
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
  render(6);
  return f.node;
});
