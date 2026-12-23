// Branch M2: how far a creased strip of cloth springs back. A strip is folded
// in half and pressed under a weight, then released; the angle it opens back
// to (out of 180 degrees, flat) is the textile test called crease recovery.
// Round, typical values for dry cloth: cellulose fibres recover poorly,
// because the hydrogen bonds between their chains re-form in the bent shape;
// wool and polyester spring back; a durable-press finish, which ties
// cellulose chains together, brings cotton close to them.
// An everyday figure: the reader should be able to put the cloths in order by
// how far they spring back, and see the order follow the fiber. The strip
// opens like the lab's own test, and every cloth tried leaves its angle behind.
// Goal 'all': every cloth tried.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { COL, figure, pills } from './kit';
import { linen, LOOK, stitch, strand } from './look';

export const CLOTHS: readonly { name: string; angle: number; say: string }[] = [
  { name: 'Linen', angle: 60, say: 'Linen stays folded. Its long cellulose chains lie tightly packed, and when the fold bends them, the hydrogen bonds that hold neighboring chains together break and re-form in the bent position.' },
  { name: 'Cotton', angle: 90, say: 'Cotton recovers only half way. It is cellulose like linen, with chains a little less tightly packed, so the bent shape is partly held by re-formed hydrogen bonds.' },
  { name: 'Durable-press cotton', angle: 135, say: 'A resin finish ties neighboring cellulose chains together with chemical cross-links, which pull the fiber back to its first shape.' },
  { name: 'Wool', angle: 160, say: 'Wool springs back. Its protein chains are coiled like springs and tied by strong sulfur bonds that do not let go in a fold, at least while the wool is dry.' },
  { name: 'Polyester', angle: 165, say: 'Polyester springs back. At room temperature its chains are frozen in place, so a fold bends the fiber elastically and it straightens again. Only heat above about 80 °C lets the chains move and set a new shape.' },
];

const [W, H] = [400, 268];
const [CX, CY, R] = [248, 218, 128];
const at = (deg: number, r: number) => [CX + r * Math.cos((deg * Math.PI) / 180), CY - r * Math.sin((deg * Math.PI) / 180)] as const;
/** Where each cloth's name stands, off the end of its arm: nudged where two arms lie close. */
const NUDGE: Record<string, number> = { Wool: -9, Polyester: 9 };

export const creaseFigure = figure(['all'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  // The half circle the strip can open through, marked every 30 degrees.
  const rim = Array.from({ length: 61 }, (_, i) => at(i * 3, R + 6));
  f.svg.append(linen(W, H),
    svg('path', { d: `M${rim.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L')}Z`, fill: '#ffffff', opacity: 0.42 }),
    ...Array.from({ length: 7 }, (_, i) => { const [[x1, y1], [x2, y2]] = [at(i * 30, R + 1), at(i * 30, R + 7)]; return svg('line', { x1, y1, x2, y2, stroke: LOOK.color.soft, 'stroke-width': 1.2 }); }),
    LOOK.soft(CX + R + 6, CY + 24, 'folded, 0°', { anchor: 'end' }), LOOK.soft(CX - R - 6, CY + 24, 'flat again, 180°'), g);
  const seen = new Set<number>();
  let now = 0;
  let [from, to, shown] = [0, 0, 0];

  const draw = () => {
    const c = CLOTHS[now];
    const parts: SVGElement[] = [LOOK.ink(16, 25, `${c.name} opens to ${c.angle}°`, { as: 'title' })];
    for (const i of seen) {
      const { name, angle } = CLOTHS[i];
      const [x, y] = at(angle, R + 13);
      const on = i === now;
      if (!on) parts.push(stitch([[CX, CY], at(angle, R)], LOOK.color.soft, { opacity: 0.75 }));
      const words = name.startsWith('Durable') ? ['Durable-press', 'cotton'] : [name];
      const say = on ? LOOK.ink : LOOK.soft;
      const anchor = angle < 80 ? 'start' : angle < 100 ? 'middle' : 'end';
      if (on && shown < angle - 2) continue;
      const ly = y + (NUDGE[name] ?? 4) - (words.length - 1) * 12 - (anchor === 'middle' ? 2 : 0);
      words.forEach((w, k) => parts.push(say(x, ly + k * 14, k === words.length - 1 ? `${w} ${angle}°` : w, { anchor })));
    }
    const arc = Array.from({ length: 25 }, (_, i) => at((shown * i) / 24, 42).map((v) => v.toFixed(1)).join(',')).join('L');
    const [ex, ey] = at(shown, R);
    parts.push(svg('path', { d: `M${CX},${CY} L${arc} Z`, fill: COL.cloth, opacity: 0.16 }), svg('path', { d: `M${arc}`, fill: 'none', stroke: LOOK.deep(COL.cloth), 'stroke-width': 2.4 }),
      strand(`M${CX + R},${CY} L${CX},${CY} L${ex.toFixed(1)},${ey.toFixed(1)}`, 9, COL.cloth));
    redraw(g, ...parts);
  };
  const open = glide((k) => { shown = from + (to - from) * k; draw(); }, 0.6);

  const pick = (i: number) => {
    now = i;
    seen.add(i);
    [from, to] = [0, CLOTHS[i].angle];
    open();
    f.readout.textContent = CLOTHS[i].say;
    if (seen.size === CLOTHS.length) t.done();
  };
  f.controls.append(pills('Cloth', { options: CLOTHS.map((c) => c.name), value: 0, color: COL.cloth, onInput: pick }).node);
  pick(0);
  return f.node;
});
