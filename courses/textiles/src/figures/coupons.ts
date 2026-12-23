// Branch F6: a year of British clothes rationing, from June 1941. Every
// adult had 66 coupons for the year; each garment cost a set number of
// coupons as well as its price. Coupon values are those of the 1941 list as
// commonly quoted, rounded for the figure; they changed later in the war, and
// the allowance was cut.
// An everyday figure: the reader should be able to work out how few new clothes
// a year's coupons came to. Each purchase takes its coupons off the card in its
// own color, so a suit's bite can be compared with a blouse's.
// Goal 'year': coupons spent down to 6 or fewer, after a purchase was refused.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure } from './kit';
import { linen, LOOK } from './look';

export const ALLOWANCE = 66;
export const ITEMS: readonly [string, number][] = [
  ["Man's suit", 26],
  ["Woman's coat", 14],
  ['Dress', 11],
  ['Skirt', 7],
  ['Pair of shoes', 5],
  ['Shirt or blouse', 5],
  ['Pyjamas', 8],
  ['Pair of stockings', 2],
];

const [W, H] = [400, 232];
const DYES = [COL.indigo, COL.madder, COL.gold, COL.z, COL.iron, COL.yarn, COL.recycled, COL.unitB];
const PER_ROW = 22;

export const couponsFigure = figure(['year'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(linen(W, H), g);
  let bought: number[] = [];
  let refused = false;
  let last = '';

  const spent = () => bought.reduce((s, i) => s + ITEMS[i][1], 0);

  const paint = () => {
    const sp = spent();
    // Which purchase took each coupon.
    const taken = bought.flatMap((i, n) => Array.from({ length: ITEMS[i][1] }, (_, k) => ({ i, n, first: k === 0 })));
    const parts: SVGElement[] = [LOOK.ink(16, 25, `${ALLOWANCE - sp} of ${ALLOWANCE} coupons left`, { as: 'title' }), LOOK.soft(384, 25, 'one adult, one year', { anchor: 'end' })];
    for (let k = 0; k < ALLOWANCE; k++) {
      const [x, y] = [16 + (k % PER_ROW) * 16.75, 38 + Math.floor(k / PER_ROW) * 27];
      const by = taken[k];
      parts.push(svg('rect', { x, y, width: 15.2, height: 23, rx: 1.5, fill: by ? DYES[by.i] : '#ffffff', stroke: by ? 'none' : LOOK.color.soft, 'stroke-width': 1, 'stroke-dasharray': by ? '' : '2.4 1.8' }));
      if (by) parts.push(svg('path', { d: `M${x + 3.6},${y + 7.5} l8,8 m0,-8 l-8,8`, stroke: '#ffffff', 'stroke-width': 1.5, opacity: 0.55, 'stroke-linecap': 'round' }));
      else parts.push(svg('path', { d: `M${x + 4},${y + 8} h7.2 M${x + 4},${y + 12} h7.2 M${x + 4},${y + 16} h4.6`, stroke: LOOK.color.soft, 'stroke-width': 1, opacity: 0.6 }));
      // A break between one purchase and the next.
      if (by?.first && k) parts.push(svg('path', { d: `M${x - 0.8},${y - 2} v27`, stroke: LOOK.color.ink, 'stroke-width': 1.8 }));
    }
    parts.push(LOOK.ink(16, 137, 'Bought, in coupons'));
    if (last) parts.push(LOOK.ink(384, 137, last, { anchor: 'end', color: LOOK.deep(COL.bad) }));
    ITEMS.forEach(([name, cost], i) => {
      const n = bought.filter((x) => x === i).length;
      const [x, y] = [16 + Math.floor(i / 4) * 192, 158 + (i % 4) * 19];
      parts.push(svg('rect', { x, y: y - 10, width: 11, height: 11, rx: 2, fill: DYES[i], opacity: n ? 1 : 0.35 }), (n ? LOOK.ink : LOOK.soft)(x + 18, y, n > 1 ? `${n} × ${name}` : name), (n ? LOOK.ink : LOOK.soft)(x + 176, y, n ? `${n * cost}` : '0', { anchor: 'end' }));
    });
    redraw(g, ...parts);
    f.readout.textContent = sp === 0
      ? 'Buy clothes for the year. Each costs coupons as well as money, and the coupons cannot be topped up.'
      : `A man's suit alone took ${Math.round((26 / ALLOWANCE) * 100)}% of a year's coupons. ${refused ? 'Most families mended, altered and handed down clothes rather than buy new.' : 'Keep buying until the coupons run out.'}`;
    if (refused && ALLOWANCE - sp <= 6) t.done();
  };

  const buttons = ITEMS.map(([name, c], i) => el('button.chip', { type: 'button', onclick: () => {
    if (spent() + c > ALLOWANCE) { refused = true; last = `refused: ${name}, ${c}`; } else { bought = [...bought, i]; last = ''; }
    paint();
  } }, `${name} · ${c}`));
  const reset = el('button.btn.btn-small', { type: 'button', onclick: () => { bought = []; last = ''; paint(); } }, 'Start the year again');
  f.controls.append(el('div.row', { style: 'flex-wrap:wrap;gap:6px' }, ...buttons), el('div.row', {}, reset));
  paint();
  return f.node;
});
