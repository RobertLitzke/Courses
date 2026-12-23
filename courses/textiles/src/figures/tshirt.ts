// Lesson 25: where the price of a T-shirt goes, and what a pay rise for the
// people who sew it would do to that price. The split is a rounded version of
// the breakdowns campaigners and researchers publish for a €29 branded
// T-shirt. Brands and shops usually price as a multiple of what they paid, so
// a cost rise at the factory can be passed on with their markup on top.
// An everyday figure: the reader should be able to work out that the sewers'
// share is so small that tripling it barely moves the price, whichever way the
// cost is passed on. Every part is a bar of yarn on one scale of euros; what
// the raise adds is in weld orange, the reader's own hand.
// Goal 'triple': sewing wages at three times or more, seen with both kinds of
// markup.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, pills, slider } from './kit';
import { linen, LOOK, stitch, threads } from './look';

export const PRICE = 29;
export const SHARES: readonly { part: string; share: number; color: string }[] = [
  { part: 'Shop', share: 0.59, color: COL.britain },
  { part: 'Brand', share: 0.12, color: COL.unitB },
  { part: 'Cloth', share: 0.13, color: COL.fibre },
  { part: 'Transport and duties', share: 0.09, color: COL.soft },
  { part: 'Factory costs and profit', share: 0.064, color: COL.iron },
  { part: 'Sewing wages', share: 0.006, color: COL.overseas },
];
const WAGES = SHARES.at(-1)!.share * PRICE;
/** What the factory charges: cloth, factory costs and wages. */
const FACTORY = (SHARES[2].share + SHARES[4].share + SHARES[5].share) * PRICE;

/** The shop price when sewing wages are multiplied by k, with markups that are a fixed sum or a percentage of cost. */
export function priceWith(k: number, markup: 'fixed' | 'percent'): number {
  const extra = WAGES * (k - 1);
  return markup === 'fixed' ? PRICE + extra : PRICE * (1 + extra / FACTORY);
}

const [W, H] = [400, 320];
const [X0, X1] = [16, 384];
/** Units to a euro: in the whole price, and in the parts below it. */
const WHOLE = 5.6;
const PART = 18.6;
const euro = (v: number) => `€${v.toFixed(2)}`;

export const tshirtFigure = figure(['triple'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const fills = SHARES.map((s) => threads(s.color, 4.4));
  const more = threads(COL.you, 4.4);
  const g = svg('g');
  f.svg.append(linen(W, H), ...fills.map((x) => x.defs), more.defs, g);
  let k = 1;
  let markup: 'fixed' | 'percent' = 'fixed';
  const seen = new Set<string>();

  const paint = () => {
    const p = priceWith(k, markup);
    const r = markup === 'percent' ? (FACTORY + WAGES * (k - 1)) / FACTORY : 1;
    const today = SHARES.map((s) => s.share * PRICE);
    const after = today.map((a, i) => (i === SHARES.length - 1 ? a * k : i === 0 || i === 1 || i === 3 ? a * r : a));
    const bar = (x: number, y: number, w: number, fill: string, edge: string) => svg('rect', { x, y, width: Math.max(1.4, w), height: 13.2, fill, stroke: LOOK.deep(edge), 'stroke-width': 0.8 });
    /** The whole price, its parts end to end: today's length of each, then what the raise adds. */
    const whole = (y: number, name: string, amounts: number[], price: number) => {
      const out: SVGElement[] = [LOOK.ink(X0, y + 11, name)];
      let x = 86;
      amounts.forEach((a, i) => {
        out.push(bar(x, y, today[i] * WHOLE, fills[i].url, SHARES[i].color));
        if (a - today[i] > 0.02) out.push(bar(x + today[i] * WHOLE, y, (a - today[i]) * WHOLE, more.url, COL.you));
        x += a * WHOLE;
      });
      const up = ((price - PRICE) / PRICE) * 100;
      return [...out, LOOK.ink(x + 7, y + 11, `${euro(price)}${up > 0.01 ? `, +${up.toFixed(1)}%` : ''}`, { as: 'title' })];
    };
    const parts: SVGElement[] = [
      LOOK.ink(X0, 24, 'The price in the shop', { as: 'title' }),
      ...whole(36, 'Today', today, PRICE),
      ...whole(59, `Wages ×${k}`, after, p),
      svg('line', { x1: X0, y1: 86, x2: X1, y2: 86, stroke: LOOK.color.ink, 'stroke-width': 1, opacity: 0.35 }),
      LOOK.ink(X0, 105, 'Who gets it', { as: 'title' }),
    ];
    if (k > 1) parts.push(svg('rect', { x: 254, y: 95, width: 11, height: 11, rx: 2, fill: COL.you }), LOOK.soft(X1, 105, 'added by the raise', { anchor: 'end' }));
    SHARES.forEach((s, i) => {
      const y = 125 + i * 32.4;
      const [a, b] = [today[i], after[i]];
      const grew = b - a > 0.004;
      parts.push(LOOK.ink(X0, y, s.part, i === 5 ? { color: LOOK.deep(COL.overseas) } : {}),
        LOOK.ink(X1, y, grew ? `${euro(a)} → ${euro(b)}` : euro(a), { anchor: 'end', color: grew ? LOOK.deep(COL.you) : LOOK.color.ink }),
        svg('rect', { x: X0, y: y + 5, width: X1 - X0, height: 13.2, fill: '#ffffff', opacity: 0.45 }),
        bar(X0, y + 5, a * PART, fills[i].url, s.color));
      if (grew) parts.push(bar(X0 + a * PART, y + 5, (b - a) * PART, more.url, COL.you), stitch([[X0 + a * PART, y + 3], [X0 + a * PART, y + 21]], LOOK.color.ink, { wide: 1.2 }));
    });
    redraw(g, ...parts);
    const pct = `${(((p - PRICE) / PRICE) * 100).toFixed(1)}%`;
    f.readout.textContent = k === 1
      ? `The people who sew the shirt get ${euro(WAGES)} of its ${euro(PRICE)}, well under 1%. Raise their pay and see what happens to the price.`
      : markup === 'fixed'
        ? `Wages go from ${euro(WAGES)} to ${euro(WAGES * k)} a shirt. If the brand and shop pass on only the extra cost, the shirt costs ${euro(p - PRICE)} more, a rise of ${pct}.`
        : `Brands and shops usually price as a multiple of cost, so the extra ${euro(WAGES * (k - 1))} at the factory becomes ${euro(p - PRICE)} in the shop, a rise of ${pct} in the price.`;
    if (k >= 3) seen.add(markup);
    if (seen.size === 2) t.done();
  };

  const s = slider('Sewing wages', { min: 1, max: 5, step: 0.5, value: 1, show: (v) => `×${v}`, onInput: (v) => { k = v; paint(); }, color: 'you' });
  const m = pills('Markup', { options: ['Same euros', 'Same percentage'], value: 0, color: COL.unitB, onInput: (i) => { markup = i === 0 ? 'fixed' : 'percent'; paint(); } });
  f.controls.append(s.node, m.node);
  paint();
  return f.node;
});
