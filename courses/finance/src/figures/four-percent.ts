// Lesson 2, Where 4 percent came from: Bengen's method run on every start
// since 1871 (the cycling figure, which later lessons reuse with more
// controls), and a grid of success rates in the manner of the Trinity study.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { cycle, starts, type Plan, type Rule } from '../engine/history';
import { FRONT, H, paintLand, place, W, type Row } from './cycling-art';
import { COL, figure, frame, pct, placeable, slider } from './kit';
import { engrave, GOLD, INK, LOOK, NOTE, PALE, SPENT } from './look';

export interface CycleView {
  years: number;
  rule: Rule;
  stocks: number | ((t: number) => number);
  fee: number;
  income?: Plan['income'];
  extra?: Plan['extra'];
}

export interface CycleSummary {
  runs: ReturnType<typeof cycle>;
  failed: number[];
  /** Median real ending balance, as a multiple of the start. */
  medianEnd: number;
  /** Share of starts that ended with more than they began with. */
  grew: number;
  /** The lowest year of spending in any run, as a share of the first year's. */
  worstSpend: number;
}

export function summarise(v: CycleView): CycleSummary {
  const runs = cycle({ years: v.years, rule: v.rule, stocks: v.stocks, fee: v.fee, income: v.income, extra: v.extra }, 1);
  const failed = runs.filter((r) => r.path.ranOut >= 0).map((r) => r.start);
  const ends = runs.map((r) => r.path.balance[r.path.balance.length - 1]).sort((a, b) => a - b);
  const worstSpend = Math.min(...runs.map((r) => Math.min(...r.path.spending) / r.path.spending[0]));
  return { runs, failed, medianEnd: ends[Math.floor(ends.length / 2)], grew: ends.filter((e) => e > 1).length / ends.length, worstSpend };
}

const YEARS = 30;

/**
 * What the reader should be able to work out: which retirements a withdrawal
 * and a mix would have sunk, and that they sit together in time, because
 * neighbors share most of their returns. A marquee and a playground: the
 * lines of the landscape are the data, and the reader picks one to follow.
 */
export const cyclingFigure = figure(['cycle'], (_ctx, t) => {
  let rate = 0.04;
  let stocks = 0.6;
  let fee = 0;
  let touched = 0;
  let own = 1966 - starts(YEARS)[0];
  const work = () => summarise({ years: YEARS, rule: { kind: 'constant', rate }, stocks, fee });
  let s = work();
  const n = s.runs.length;
  const year = (row: number) => s.runs[0].start + row;
  const rows: Row[] = s.runs.map((r) => ({ now: r.path.balance.slice(), out: r.path.ranOut }));
  const art: Stage = stage(W, H, (c) => paintLand(c, art, rows, own), 0.4);
  const f = frame({ drawing: art.node, lines: 4 });
  const at = place(n, YEARS);
  const g = svg('g');
  const { cream, pale } = LOOK;

  // The strip of start years, which is also where a finger picks one.
  const [sx, sw, sy] = [22, 356, 317];
  const across = (row: number) => sx + (row / (n - 1)) * sw;
  const grab = svg('rect', { x: 0, y: sy - 32, width: W, height: H - sy + 32, fill: 'transparent' });
  art.svg.append(g, grab);

  const letter = () => {
    const mine = s.runs[own].path;
    const fails = s.failed.length;
    const right = (row: number) => at.x(row, YEARS) + 7;
    const parts: SVGElement[] = [
      cream(14, 34, `${fails} of ${n}`, { as: 'figure' }),
      pale(14, 51, 'retirements ran out of money'),
      cream(14, 71, `Retired in ${year(own)}: ${mine.ranOut >= 0 ? `empty in year ${mine.ranOut + 1}` : `${mine.balance[YEARS].toFixed(1)}× left after 30 years`}`, { color: GOLD, edge: LOOK.dusk[0] }),
    ];
    // The ruler for balances, at the front.
    const x = at.x(0, 0) - 5;
    parts.push(svg('path', { d: `M${x} ${at.y(0)}V${at.y(0, 4)}` + [0, 1, 2, 3, 4].map((b) => `M${x - 4} ${at.y(0, b)}h4`).join(''), stroke: PALE, 'stroke-width': 1, fill: 'none' }),
      ...[0, 2, 4].map((b) => pale(x - 7, at.y(0, b) + 4, `${b}×`, { anchor: 'end' })), pale(4, at.y(0, 4) - 24, 'balance,'), pale(4, at.y(0, 4) - 11, '× start'));
    // Years into retirement, along the front.
    for (const v of [0, 10, 20, 30]) parts.push(svg('path', { d: `M${at.x(0, v)} ${FRONT + 2}v4`, stroke: PALE, 'stroke-width': 1 }), pale(at.x(0, v), FRONT + 18, v === 30 ? '30 years in' : v ? String(v) : 'year 0', { anchor: 'middle' }));
    // Start years, going back.
    for (const y of [1880, 1900, 1920, 1940, 1960, 1980]) {
      const r = y - year(0);
      if (Math.abs(r - own) > 11) parts.push(pale(right(r), at.y(r) + 4, String(y)));
    }
    parts.push(cream(right(own), at.y(own) + 4, String(year(own)), { color: GOLD }));
    s.runs.forEach((r, i) => {
      const out = r.path.ranOut >= 0;
      parts.push(svg('rect', { x: across(i) - 1.1, y: out ? sy - 9 : sy - 3, width: 2.2, height: out ? 13 : 7, fill: out ? SPENT : NOTE, opacity: out ? 1 : 0.55 }));
    });
    parts.push(pale(sx, sy - 21, 'Start years: tall red ran out. Drag to follow one.'));
    for (const y of [1880, 1900, 1920, 1940, 1960, 1980]) parts.push(pale(across(y - year(0)), H - 8, String(y), { anchor: 'middle' }));
    parts.push(svg('path', { d: `M${across(own)} ${sy - 8}v16`, stroke: GOLD, 'stroke-width': 2.4 }), svg('circle', { cx: across(own), cy: sy - 10, r: 4.6, fill: GOLD, stroke: LOOK.dusk[0], 'stroke-width': 1.2 }));
    redraw(g, ...parts);
  };
  const say = () => {
    const fails = s.failed.length;
    f.readout.textContent = `${pct(rate, 2)} a year, raised with prices, ${pct(stocks, 0)} in shares${fee ? `, ${pct(fee, 1)} fees` : ''}: `
      + (fails ? `${fails} of ${n} starts ran out${fails > 1 ? `, all between ${s.failed[0]} and ${s.failed[fails - 1]}` : `, ${s.failed[0]}`}. ` : `every one of ${n} starts lasted 30 years. `)
      + `The middle start ended with ${s.medianEnd.toFixed(1)} times its first balance.`;
    if (touched === 3) t.done();
  };

  // The land rises and sinks to its new shape from wherever it is.
  let from = rows.map((r) => r.now.slice());
  const move = glide((k) => {
    rows.forEach((r, i) => s.runs[i].path.balance.forEach((b, y) => { r.now[y] = from[i][y] + (b - from[i][y]) * k; }));
    art.paint();
  });
  const paint = () => {
    s = work();
    from = rows.map((r) => r.now.slice());
    rows.forEach((r, i) => { r.out = s.runs[i].path.ranOut; });
    letter();
    say();
    move();
  };
  const choose = (row: number) => {
    own = Math.max(0, Math.min(n - 1, row));
    letter();
    art.paint();
  };
  // A tap on the strip counts too, not only a drag along it.
  grab.addEventListener('pointerdown', (e) => {
    const r = art.svg.getBoundingClientRect();
    if (r.width) choose(Math.round((((e.clientX - r.left) / r.width) * W - sx) / sw * (n - 1)));
  });
  placeable(art.svg, grab, (x, y) => choose(y > FRONT + 8 ? Math.round(((x - sx) / sw) * (n - 1)) : at.row(y)), (d) => choose(own + d)).enable(true);

  const sR = slider('Withdrawal', 0.03, 0.06, 0.0025, rate, (v) => pct(v, 2), (v) => { rate = v; touched |= 1; paint(); }, 'spending');
  const sS = slider('Shares', 0, 1, 0.05, stocks, (v) => `${pct(v, 0)} shares, ${pct(1 - v, 0)} bonds`, (v) => { stocks = v; touched |= 2; paint(); }, 'stocks');
  const sF = slider('Fees', 0, 0.015, 0.001, fee, (v) => pct(v, 1), (v) => { fee = v; paint(); }, 'tax');
  f.controls.append(sR.node, sS.node, sF.node);
  letter();
  say();
  return f.node;
});

/** A grid of 30-year success rates by withdrawal rate and share of stocks, in the Trinity study's manner, from this course's data. */
export function successGrid(years = 30): { rates: number[]; shares: number[]; cells: number[][] } {
  const rates = [0.03, 0.035, 0.04, 0.045, 0.05, 0.06];
  const shares = [0, 0.25, 0.5, 0.75, 1];
  const cells = shares.map((sh) => rates.map((r) => {
    const runs = cycle({ years, rule: { kind: 'constant', rate: r }, stocks: sh }, 1);
    return runs.filter((x) => x.path.ranOut < 0).length / runs.length;
  }));
  return { rates, shares, cells };
}

/**
 * What the reader should be able to work out: how far a rate can rise before
 * starts begin to fail, and how the mix moves that line. The ink on a cell is
 * the share of starts that ran out, so bare paper never did.
 */
export const gridStill = () => {
  const s = LOOK.still(W, 252);
  const { ink, soft } = LOOK;
  const { rates, shares, cells } = successGrid(30);
  const [x0, y0, cw, ch] = [94, 62, 49, 32];
  const parts: SVGElement[] = [ink(12, 22, 'Share of 30-year starts that lasted, 1871 to 1993'), soft(12, 50, 'withdrawal')];
  rates.forEach((r, j) => parts.push(ink(x0 + j * cw + cw / 2, 50, pct(r, 1), { anchor: 'middle' })));
  shares.forEach((sh, i) => {
    parts.push(ink(12, y0 + i * ch + ch / 2 + 4.5, pct(sh, 0)), soft(12 + (sh >= 1 ? 40 : sh ? 33 : 25), y0 + i * ch + ch / 2 + 4.5, 'shares'));
    rates.forEach((_, j) => {
      const v = cells[i][j];
      const [x, y] = [x0 + j * cw, y0 + i * ch];
      parts.push(svg('rect', { x, y, width: cw, height: ch, fill: '#ffffff', opacity: 0.45 }));
      // Under the number, never through it: one fine line across a number reads as crossed out.
      if (v < 1) parts.push(engrave(x, y + 18, cw, ch - 18, COL.bad, 1 - v, 0.9));
      parts.push(svg('rect', { x, y, width: cw, height: ch, fill: 'none', stroke: INK, 'stroke-width': 0.8 }));
      parts.push(ink(x + cw / 2, y + 14, `${Math.round(v * 100)}%`, { anchor: 'middle' }));
    });
  });
  parts.push(soft(12, 244, 'Red lines: the closer they stand, the more starts ran out'));
  s.svg.append(...parts);
  return { node: s.node };
};

/** For tests and the lesson: how a 4 percent, 60/40 plan fares, as the figure's guess has it. */
export const fourPercent = () => summarise({ years: 30, rule: { kind: 'constant', rate: 0.04 }, stocks: 0.6, fee: 0 });

