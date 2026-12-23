// Branch K3: tapestry weaving against embroidery, as a still. In tapestry
// weaving, each colored weft goes back and forth only across its own patch
// of the design, turning back where the color changes, and is packed down so
// that it hides the warp: the picture is the cloth. In embroidery, a needle
// adds stitches on top of a cloth that already exists. The Bayeux hanging
// uses two stitches: stem stitch for outlines and letters, and laid and
// couched work, in which long threads are laid side by side and then tied
// down by threads crossing them, for filling.

import { svg } from 'didactics/dom';
import { COL } from './kit';
import { LOOK, strand, woven } from './look';
// The reader should be able to see the difference at a glance: in the first
// the colored yarn is the cloth, in the other two it lies on top of one.

const [W, H] = [400, 268];
const [TOP, WIDE, TALL] = [52, 116, 156];
const [RED, BLUE] = ['#cf5148', '#4f78c4'];

export function stitchedStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H, LOOK.dusk);
  const linen = woven('#ddd3ba', 5);
  s.append(linen.defs, LOOK.cream(16, 23, 'Woven in', { as: 'title' }), LOOK.cream(150, 23, 'Stitched on', { as: 'title' }));
  const foot = (x: number, name: string, ...notes: string[]) => s.append(LOOK.cream(x, TOP + TALL + 20, name), ...notes.map((n, i) => LOOK.pale(x, TOP + TALL + 35 + i * 14, n)));

  // 1. Tapestry weave: warp ends show above and below; each weft turns back where the color changes.
  const x1 = 16;
  for (let i = 0; i < 9; i++) s.append(strand(`M${x1 + 6 + i * 13},${TOP - 14} V${TOP + TALL + 5}`, 4, '#e6dcc2'));
  for (let r = 0; r < 13; r++) {
    const y = TOP + 6 + r * 12;
    const split = x1 + 34 + r * 3.8;
    s.append(strand(`M${x1 - 1},${y - 3} H${split} a3,3 0 0 1 0,6 H${x1 - 1}`, 5.6, RED), strand(`M${x1 + WIDE},${y - 3} H${split + 10} a3,3 0 0 0 0,6 H${x1 + WIDE}`, 5.6, BLUE));
  }
  foot(x1, 'Tapestry', 'each weft turns back', 'at its color');

  // 2. Stem stitch: slanted stitches, each starting beside the middle of the last, along a curve.
  const x2 = 150;
  s.append(svg('rect', { x: x2, y: TOP, width: WIDE, height: TALL, fill: linen.url }));
  const at = (u: number): [number, number] => [x2 + 14 + u * 88, TOP + 128 - Math.sin(u * Math.PI) * 96];
  for (let i = 0; i < 15; i++) {
    const [ax, ay] = at(i / 16);
    const [bx, by] = at((i + 1.75) / 16);
    // Leaning a little across the line of the curve.
    const len = Math.hypot(bx - ax, by - ay);
    const [nx, ny] = [(-(by - ay) / len) * 2.6, ((bx - ax) / len) * 2.6];
    s.append(strand(`M${(ax + nx).toFixed(1)},${(ay + ny).toFixed(1)} L${(bx - nx).toFixed(1)},${(by - ny).toFixed(1)}`, 5.4, RED));
  }
  foot(x2, 'Stem stitch', 'overlapping stitches:', 'outlines and letters');

  // 3. Laid and couched work: long threads side by side, held by threads across them, tied down at intervals.
  const x3 = 284;
  s.append(svg('rect', { x: x3, y: TOP, width: 100, height: TALL, fill: linen.url }));
  for (let r = 0; r < 21; r++) s.append(strand(`M${x3 + 11},${TOP + 17 + r * 6.1} H${x3 + 89}`, 5.8, BLUE));
  for (let k = 0; k < 4; k++) {
    const x = x3 + 20 + k * 20;
    s.append(strand(`M${x},${TOP + 11} V${TOP + TALL - 11}`, 4.6, COL.gold));
    for (let j = 0; j < 6; j++) s.append(strand(`M${x - 4},${TOP + 23 + j * 22} h8`, 3.4, RED));
  }
  foot(x3, 'Laid and couched', 'long threads, tied', 'down: filling');
  return { node };
}
