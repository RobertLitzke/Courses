// Branch M4: pile cloths beside a plain weave, as a still cut along the warp.
// The reader should be able to see that both have an extra warp the plain
// weave lacks, and that velvet is a pile cut where towelling is left in loops.

import { svg } from 'didactics/dom';
import { LIT, LOOK, strand } from './look';
import { lit } from './pieces';

const [W, H] = [400, 344];
const [X0, STEP, N] = [28, 24.6, 15];

export function pileStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H, LOOK.dusk);
  const end = lit(LIT.weft);
  s.append(end.defs);
  /** The ground cloth: wefts seen end on, and a warp thread passing over and under them. */
  const ground = (y: number, odd = 0): SVGElement[] => {
    let d = `M${X0 - 16},${y}`;
    for (let i = 0; i < N; i++) { const x = X0 + i * STEP; const up = (i + odd) % 2 ? 1 : -1; d += ` C${x - STEP / 2 + 5},${y + up * 13} ${x + STEP / 2 - 5},${y + up * 13} ${x + STEP / 2},${y}`; }
    return [...Array.from({ length: N }, (_, i) => svg('circle', { cx: X0 + i * STEP, cy: y, r: 6.4, fill: end.url })), strand(d, 5, LIT.warp)];
  };
  const head = (y: number, name: string, note: string) => { s.append(LOOK.cream(16, y, name, { as: 'title' }), LOOK.pale(16, y + 16, note)); };
  const rule = (y: number) => s.append(svg('line', { x1: 16, y1: y, x2: 384, y2: y, stroke: LOOK.color.pale, 'stroke-width': 0.8, opacity: 0.3 }));

  head(24, 'Plain weave', 'two sets of threads: warp, and weft seen end on');
  s.append(...ground(66));
  rule(88);

  head(110, 'Towelling', 'an extra warp, pushed up into loops on both faces');
  let d = '';
  for (let i = 0; i < N - 1; i++) {
    const x = X0 + (i + 0.5) * STEP;
    const up = i % 2 ? 1 : -1;
    d += `${i ? 'L' : 'M'}${x - 4},176 C${x - 19},${176 + up * 46} ${x + 19},${176 + up * 46} ${x + 4},176 `;
  }
  s.append(strand(d, 4.6, LIT.yarn), ...ground(176));
  rule(222);

  head(244, 'Velvet', 'an extra warp, cut into tufts that stand up on one face');
  // Each tuft goes down on one side of a weft, under it, and up the other.
  for (let i = 0; i < N; i++) {
    const x = X0 + i * STEP;
    s.append(strand(`M${x - 10.5},276 C${x - 10},300 ${x - 10},326 ${x},326 S${x + 10},300 ${x + 10.5},276`, 4.6, LIT.yarn));
  }
  s.append(...ground(316, 1));
  return { node };
}
