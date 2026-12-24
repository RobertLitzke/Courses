// Branch W2: how a kimono uses a whole bolt with no waste, as a still. A bolt
// (tan) about 38 cm wide and 12 m long is cut straight across into five
// lengths: two body panels running over the shoulders from front hem to back
// hem, two sleeves (each folded at the top), and a last length split down the
// middle, one half giving the two front overlaps, the other the collar and its cover.
// Lengths are typical for an adult and rounded. The bolt is drawn to scale in
// two runs, one below the other, and the kimono at twice that scale, so the
// reader should be able to match each piece to its place and see that the
// pieces use the bolt up.

import { svg } from 'didactics/dom';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL } from './kit';
import { linen, LOOK } from './look';
import { weaveOver } from './pieces';

export const PIECES: readonly { name: string; cm: number; /** Cut from half the width. */ half?: boolean; shade: number }[] = [
  { name: 'Body', cm: 340, shade: 0.9 },
  { name: 'Body', cm: 340, shade: 0.9 },
  { name: 'Sleeve', cm: 110, shade: 0.65 },
  { name: 'Sleeve', cm: 110, shade: 0.65 },
  // Half the width each, side by side along the last of the bolt.
  { name: 'Front overlap', cm: 155, half: true, shade: 0.45 },
  { name: 'Front overlap', cm: 155, half: true, shade: 0.45 },
  { name: 'Collar', cm: 210, half: true, shade: 0.3 },
  { name: 'Its cover', cm: 100, half: true, shade: 0.3 },
];

const [W, H] = [400, 372];
/** Units to a centimeter: along and across the bolt, and in the kimono. */
const BOLT = 0.53;
const WORN = 1.06;
const CM = 38;
const X0 = 16;
/** The top of the second run of the bolt. */
const SECOND = 95;
const dye = (shade: number) => blend('#dfe6f2', COL.indigo, shade);

export function kimonoStill(): { node: HTMLElement } {
  const { node, svg: s } = LOOK.still(W, H);
  const total = PIECES.reduce((a, p) => a + p.cm / (p.half ? 2 : 1), 0);
  const weave = weaveOver(2.4);
  const cut = (d: string, shade: number) => [svg('path', { d, fill: dye(shade) }), svg('path', { d, fill: weave.url }), svg('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-linejoin': 'round' })];
  const box = (x: number, y: number, w: number, h: number) => `M${x},${y} h${w} v${h} h${-w} Z`;
  s.append(linen(W, H), weave.defs, LOOK.ink(X0, 24, `One bolt, ${CM} cm wide and about ${Math.round(total / 100)} m long`, { as: 'title' }));

  // The bolt in two runs: the body from the first, everything else from the second.
  const run = (y: number, pieces: readonly (typeof PIECES)[number][]) => {
    let x = X0;
    for (const p of pieces) {
      const [w, h] = [p.cm * BOLT, CM * BOLT];
      s.append(...cut(box(x, y, w, h), p.shade), LOOK.soft(x + w / 2, y + h + 15, w < 60 ? p.name : `${p.name}, ${p.cm / 100} m`, { anchor: 'middle' }));
      x += w;
    }
    return x;
  };
  const end = run(38, PIECES.slice(0, 2));
  // Where the first run goes on into the second.
  s.append(svg('path', { d: `M${end + 4},38 v20 M${X0 - 4},${SECOND} v20`, stroke: LOOK.color.ink, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }));
  const from = run(SECOND, PIECES.slice(2, 4));
  // The last length, split down the middle: named above and below, since the two halves are cut differently.
  [PIECES.slice(4, 6), PIECES.slice(6)].forEach((half, i) => {
    let x = from;
    for (const p of half) {
      const [w, h] = [p.cm * BOLT, (CM * BOLT) / 2];
      s.append(...cut(box(x, SECOND + i * h, w, h), p.shade));
      if (i) s.append(LOOK.soft(x + w / 2, SECOND + 2 * h + 15, p.name, { anchor: 'middle' }));
      x += w;
    }
  });
  s.append(LOOK.soft(from + 155 * BOLT, SECOND - 6, 'Two front overlaps', { anchor: 'middle' }));

  // The kimono from the front, the wearer's left side over the right.
  const cx = 200;
  const top = 146;
  const wide = 32 * WORN;
  const tall = 150 * WORN;
  const [sw, sh] = [34 * WORN, 50 * WORN];
  const shade = (n: string) => PIECES.find((p) => p.name === n)!.shade;
  const big = 1.25;
  const [bw, bh, ww, wh] = [wide * big, tall * big, sw * big, sh * big];
  const lap = 15 * WORN * big;
  s.append(
    ...cut(box(cx - bw - ww, top, ww, wh), shade('Sleeve')), ...cut(box(cx + bw, top, ww, wh), shade('Sleeve')),
    ...cut(box(cx - bw, top, bw, bh), shade('Body')), ...cut(box(cx, top, bw, bh), shade('Body')),
    ...cut(`M${cx},${top + 62} L${cx - lap - 4},${top + 88} V${top + bh} H${cx} Z`, shade('Front overlap')));
  const collar = `M${cx - 13},${top} L${cx + 1},${top + 40} M${cx + 13},${top} L${cx - lap - 4},${top + 96}`;
  s.append(svg('path', { d: collar, stroke: '#ffffff', 'stroke-width': 13 }), svg('path', { d: collar, stroke: dye(shade('Collar')), 'stroke-width': 10 }));
  s.append(...LOOK.tag([cx - bw - ww * 0.6, top + wh * 0.8], [58, top + wh + 34], 'Sleeve', ['folded at the top'], { anchor: 'middle' }),
    ...LOOK.tag([cx - lap * 0.5, top + 140], [62, top + 172], 'Front overlap', ['half a width'], { anchor: 'middle' }),
    ...LOOK.tag([cx + bw * 0.6, top + 130], [286, top + 132], 'Body', ['front hem to back', 'hem, no shoulder', 'seam']),
    ...LOOK.tag([cx - 9, top + 62], [286, top + 96], 'Collar'),
    LOOK.soft(286, top + 192, 'spare width is'), LOOK.soft(286, top + 206, 'folded into seams'));
  return { node };
}
