// Money That Lasts: the course's look, banknote and ledger engraving.
//
// 1. Light ground (LOOK.paper), pale ledger green: tax bands, balances, charts. Most figures.
// 2. Dark ground (LOOK.dusk), the cover's claret: marquees, where many futures are seen at once.
// 3. The material is the engraved line: fine parallel lines whose closeness is the tone, never a
//    flat tint. The tone always measures something. In a tax figure ink goes by the rate, so
//    bare paper is untaxed and 24 percent is twice as dark as 12.
// 4. Weights: engraved lines 0.6 to 0.9, axes and rules 1, the line being read 2.4.
// 5. Money itself (a balance, an income) is solid color; what is done to it (tax, a rate) is engraved.
// 6. Colors are COL's. On claret, gold (GOLD) is the reader's own money and nothing else, a plan
//    that ran out is coral (SPENT) and also stops at a dot, all other lines are pale green (NOTE).
// 7. A marquee is a set of real results laid out as an engraved landscape, every line a data
//    series drawn to one scale, with a ruler. A guilloche (rosette) may stand faintly in the sky.
// 8. Avoid: coins, bills, dollar signs as decoration, guilloche behind a chart, gold on the light
//    ground, hatching under small words without a paper edge.

import { svg } from 'didactics/dom';
import { look } from '../../../../models/diagram-art/src/look';
import { fade } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

/** The words' colors, for the lines and marks that go with them. */
export const INK = '#2a1a22';
export const PALE = '#dcc6c8';

export const LOOK = look({
  paper: ['#e9f0e0', '#d3e0ca'],
  dusk: ['#240a16', '#5b2439'],
  ink: INK,
  soft: '#4f5a4d',
  cream: '#f3f0dc',
  pale: PALE,
  grain: 0.4,
});

/** On the dark ground: the reader's own money, a plan that ran out, and everyone else's. */
export const GOLD = '#f2c464';
export const SPENT = '#ff8d6b';
export const NOTE = '#d3e6cf';

/** A box filled with engraved lines that cover `tone` (0 to 1) of it, so twice the tone is twice as dark. */
export function engrave(x: number, y: number, w: number, h: number, color: string, tone: number, weight = 0.9): SVGElement {
  const gap = weight / Math.max(0.01, tone);
  const n = Math.max(1, Math.round(h / gap));
  let d = '';
  for (let i = 0; i < n; i++) d += `M${x.toFixed(1)} ${(y + ((i + 0.5) * h) / n).toFixed(2)}h${w.toFixed(1)}`;
  return svg('path', { d, stroke: color, 'stroke-width': weight, fill: 'none' });
}

/** A guilloche rosette, as on a banknote: one curve wound round a center `turns` times. */
export function rosette(c: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  c.save();
  c.strokeStyle = fade(color, alpha);
  c.lineWidth = 0.5;
  for (const [lobes, inner, phase] of [[13, 0.56, 0], [13, 0.56, 0.5], [21, 0.8, 0]] as const) {
    for (let ring = 0; ring < 6; ring++) {
      const size = r * (inner + (1 - inner) * (ring / 6));
      c.beginPath();
      for (let i = 0; i <= 240; i++) {
        const a = (i / 240) * Math.PI * 2;
        const q = size * (1 + 0.13 * Math.sin(lobes * a + phase * 6.28 + ring * 0.42));
        c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
      }
      c.stroke();
    }
  }
  c.restore();
}
