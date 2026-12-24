// Lesson 16: does a spinning jenny pay? The logic of Robert Allen's argument,
// with round, illustrative numbers. A jenny saves a household a number of
// days of hand spinning a year; those days are worth the spinner's daily
// earnings. Against that, the jenny costs money to buy and wears out. The
// return is the yearly saving, less wear, as a share of the price. Where
// spinners earn little, or machines cost a lot, the jenny does not pay.
// Presets set the wage to the direction of each argument; they are not the
// historians' own estimates.
// An everyday chart: the reader should be able to work out that the same
// machine pays or not depending on what a day of spinning is worth. The
// saving and what it has to cover are two bars on one scale of shillings; the
// return stands below, with the places already looked at left on the line.
// Goal 'compare': the reader has looked at all four presets.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, slider } from './kit';
import { linen, LOOK, stitch, threads, woven } from './look';

/** Days of hand spinning a jenny saves a household in a year (spinning was part-time work). */
export const DAYS_SAVED = 70;
/** Share of the price lost each year to wear. */
export const WEAR = 0.1;
/** The return an investment had to beat, for interest and risk. */
export const HURDLE = 0.1;

/** The yearly return on a jenny: wage in pence a day, price in shillings. */
export const jennyReturn = (wage: number, priceShillings: number) => (DAYS_SAVED * wage - WEAR * priceShillings * 12) / (priceShillings * 12);

export const PRESETS: readonly { name: string; wage: number; price: number; say: string }[] = [
  { name: 'Lancashire (Allen)', wage: 6, price: 70, say: 'Allen takes Lancashire spinners to have earned relatively well, so the days a jenny saved were worth a lot, and the jenny paid handsomely.' },
  { name: 'Lancashire (Humphries and Schneider)', wage: 3, price: 70, say: 'Humphries and Schneider find hand spinners earned far less than Allen assumed. The jenny still pays, but by much less, so high wages alone may not explain it.' },
  { name: 'France', wage: 3, price: 90, say: 'With lower wages and dearer machines, the jenny saves slightly less than it must earn back. French spinning was mechanized later, often with British machines and mechanics.' },
  { name: 'Bengal', wage: 1, price: 70, say: 'Where spinners earned very little, the days saved were worth less than the jenny wore out. Buying one did not pay.' },
];

const [W, H] = [400, 290];
const [X0, X1] = [16, 384];
/** Shillings to a unit: the two bars share one scale, wide enough for the dearest and best paid. */
const TOP = 48;
const sh = (v: number) => ((X1 - X0) * v) / TOP;
const [LO, HI] = [-0.1, 1.1];
const xr = (r: number) => X0 + 10 + ((Math.max(LO, Math.min(HI, r)) - LO) / (HI - LO)) * (X1 - X0 - 20);
const SHORT = ['Allen', 'H & S', 'France', 'Bengal'];

export const jennyPaysFigure = figure(['compare'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const [saved, need, money] = [threads(COL.household), threads('#7d8494'), woven('#a9afbb')];
  const g = svg('g');
  f.svg.append(linen(W, H), saved.defs, need.defs, money.defs, g);
  let wage = 6;
  let price = 70;
  let say = '';
  const seen = new Set<number>();

  const paint = () => {
    const r = jennyReturn(wage, price);
    const pays = r > HURDLE;
    const [worth, wear, hurdle] = [(DAYS_SAVED * wage) / 12, WEAR * price, HURDLE * price];
    const s1 = (v: number) => `${v.toFixed(v % 1 > 0.04 && v % 1 < 0.96 ? 1 : 0)} s`;
    const verdict = pays ? 'It pays' : r > 0 ? 'Barely worth it' : 'It loses money';
    const good = LOOK.deep(pays ? COL.good : COL.bad);
    const parts: SVGElement[] = [
      LOOK.ink(X0, 25, `${verdict}: ${`${Math.round(r * 100)}% a year`.replace('-', '−')}`, { as: 'title', color: good }),
      LOOK.soft(X1, 25, 'in shillings (s) a year', { anchor: 'end' }),
      LOOK.ink(X0, 50, `Worth of the spinning it saves: ${s1(worth)}`),
      svg('rect', { x: X0, y: 57, width: Math.max(2, sh(worth)), height: 22, fill: saved.url, stroke: LOOK.deep(COL.household), 'stroke-width': 1 }),
      LOOK.soft(X0, 94, `${DAYS_SAVED} days at ${wage} ${wage === 1 ? 'penny' : 'pence'}, 12 pence to the shilling`),
      LOOK.ink(X0, 122, `What it must earn back: ${s1(wear + hurdle)}`),
      svg('rect', { x: X0, y: 129, width: sh(wear), height: 22, fill: need.url, stroke: '#4d5466', 'stroke-width': 1 }),
      svg('rect', { x: X0 + sh(wear), y: 129, width: sh(hurdle), height: 22, fill: money.url, stroke: '#4d5466', 'stroke-width': 1 }),
      LOOK.soft(X0, 166, `${s1(wear)} for wear, then ${s1(hurdle)} for the ${price} s spent on it`),
      // Where the saving has to reach.
      stitch([[X0 + sh(wear + hurdle), 54], [X0 + sh(wear + hurdle), 82]], LOOK.color.ink, { wide: 2 }),
    ];
    // The return, with each place already looked at left on the line.
    const y = 224;
    parts.push(LOOK.ink(X0, 196, 'Return on the price'), svg('rect', { x: xr(HURDLE), y: y - 5, width: xr(HI) - xr(HURDLE), height: 10, fill: COL.good, opacity: 0.25 }),
      LOOK.soft(xr(HI), 196, 'above 10%: worth buying', { anchor: 'end' }), svg('line', { x1: xr(LO), y1: y, x2: xr(HI), y2: y, stroke: LOOK.color.ink, 'stroke-width': 1.3 }));
    for (const [v, name] of [[0, '0%'], [HURDLE, ''], [0.5, '50%'], [1, '100%']] as const) parts.push(svg('line', { x1: xr(v), y1: y - 5, x2: xr(v), y2: y + 7, stroke: LOOK.color.ink, 'stroke-width': 1.2 }), LOOK.soft(xr(v), y + 20, name, { anchor: 'middle' }));
    for (const k of seen) {
      const p = PRESETS[k];
      const x = xr(jennyReturn(p.wage, p.price));
      const low = k === 2 ? 52 : 38;
      parts.push(svg('line', { x1: x, y1: y + 6, x2: x, y2: y + (k === 3 ? 8 : low - 11), stroke: LOOK.color.soft, 'stroke-width': 1, opacity: 0.6 }), svg('circle', { cx: x, cy: y, r: 4, fill: '#ffffff', stroke: LOOK.color.ink, 'stroke-width': 1.5 }),
        LOOK.soft(k === 3 ? x + 8 : k === 1 ? x - 6 : x, y + low, SHORT[k], { anchor: k === 3 ? 'end' : k === 1 ? 'start' : 'middle' }));
    }
    parts.push(svg('path', { d: `M${xr(r)},${y - 8} l-7,-12 h14 Z`, fill: COL.you, stroke: '#ffffff', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
    redraw(g, ...parts);
    f.readout.textContent = say || `Seventy days of spinning are worth ${s1(worth)}. The jenny loses ${s1(wear)} a year to wear, and its price could have earned about ${s1(hurdle)} elsewhere. ${pays ? 'The saving covers both.' : r > 0 ? 'The saving covers the wear but not both.' : 'The saving does not even cover the wear.'}`;
    if (seen.size === PRESETS.length) t.done();
  };

  const free = () => { say = ''; for (const b of row.children) b.classList.remove('on'); paint(); };
  const w = slider("Spinner's earnings", { min: 0.5, max: 8, step: 0.5, value: wage, show: (v) => `${v} ${v === 1 ? 'penny' : 'pence'} a day`, onInput: (v) => { wage = v; free(); }, color: 'household' });
  const p = slider('Price of a jenny', { min: 40, max: 160, step: 10, value: price, show: (v) => `${v} shillings`, onInput: (v) => { price = v; free(); }, color: 'soft' });
  const row = el('div.chips', {}, ...PRESETS.map((x, i) => el('button.chip', { type: 'button', onclick: (e: Event) => {
    w.set(x.wage);
    p.set(x.price);
    [wage, price] = [x.wage, x.price];
    free();
    (e.currentTarget as HTMLElement | null)?.classList.add('on');
    say = x.say;
    seen.add(i);
    paint();
  } }, x.name)));
  f.controls.append(row, w.node, p.node);
  paint();
  return f.node;
});
