// Lesson 5: three fronts one above another, a still, each against the same
// right-handed offense (the tight end on the right): the 4-3 Over, the 4-3
// Under and the 3-4. Defensive linemen stand at their techniques, with the
// number beneath; linebackers behind them. Safeties and corners are left
// off, since the front is the men near the ball.

import { svg } from 'didactics/dom';
import { label } from 'didactics/draw';
import { drawBoard, K } from 'playboard/draw';
import { COL } from './kit';
import { LINE, def, lineup, off } from './lineups';
import type { PlayerDef } from 'playboard/play';

const VIEW = [-8.5, 8.5, -2.4, 6.4] as const;

export const FRONTS: { name: string; note: string; defense: PlayerDef[]; techs: [string, number][] }[] = [
  {
    name: '4-3 Over',
    note: '3-technique to the tight end',
    defense: [def('E1', 'E', -4.2, 1), def('T1', 'T', -0.6, 1), def('T2', 'T', 2.4, 1), def('E2', 'E', 6.0, 1), def('W', 'W', -3.6, 4.6), def('M', 'M', 0.6, 4.6), def('S', 'S', 5.4, 4.6)],
    techs: [['5', -4.2], ['1', -0.6], ['3', 2.4], ['9', 6.0]],
  },
  {
    name: '4-3 Under',
    note: '3-technique away; Sam on the line',
    defense: [def('E1', 'E', -4.2, 1), def('T1', 'T', -2.4, 1), def('T2', 'T', 0.6, 1), def('E2', 'E', 4.2, 1), def('S', 'S', 6.4, 1.6), def('W', 'W', -2.0, 4.6), def('M', 'M', 1.8, 4.6)],
    techs: [['5', -4.2], ['3', -2.4], ['1', 0.6], ['5', 4.2]],
  },
  {
    name: '3-4',
    note: 'a nose on the center, two-gap ends',
    defense: [def('E1', 'E', -3.6, 1), def('N', 'N', 0, 1), def('E2', 'E', 3.6, 1), def('O1', 'B', -6.4, 1.6), def('O2', 'B', 7.0, 1.6), def('I1', 'B', -1.8, 4.6), def('I2', 'B', 1.8, 4.6)],
    techs: [['4', -3.6], ['0', 0], ['4', 3.6]],
  },
];

export function frontsStill(): { node: HTMLElement } {
  const w = (VIEW[1] - VIEW[0]) * K, h = (VIEW[3] - VIEW[2]) * K;
  const GAP = 10, HEAD = 30;
  const W = w;
  const H = (h + HEAD) * FRONTS.length + GAP * (FRONTS.length - 1);
  const outer = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fig-svg', role: 'img' }) as SVGSVGElement;
  FRONTS.forEach((fr, i) => {
    const x = 0;
    const top = i * (h + HEAD + GAP);
    const inner = svg('svg', { x, y: top + HEAD, width: w, height: h }) as SVGSVGElement;
    drawBoard(inner, lineup(fr.name, [...LINE(), off('TE', 'Y', 5.4, -1), ...fr.defense], VIEW), 0, COL, { clock: false });
    const px = (xx: number) => (xx - VIEW[0]) * K, py = (yy: number) => (VIEW[3] - yy) * K;
    for (const [n, tx] of fr.techs) inner.append(label(px(tx), py(1) - 12, n, { anchor: 'middle', bold: true, size: 'small', fill: COL.first }));
    outer.append(
      inner,
      label(x + w / 2, top + 12, fr.name, { anchor: 'middle', bold: true }),
      label(x + w / 2, top + 25, fr.note, { anchor: 'middle', size: 'small', soft: true }),
    );
  });
  const node = document.createElement('div');
  node.className = 'fig-body fig-still';
  node.append(outer);
  return { node };
}
