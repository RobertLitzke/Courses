// Lesson 5, Spending rules that bend: one start year run through five
// spending rules, spending above and balance below; and a table of how each
// rule did over every start.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { cycle, simulate, starts, type Path, type Rule } from '../engine/history';
import { COL, figure, k, pct, player, slider } from './kit';
import { chart, key, LEFT, RIGHT, rule } from './ledger';
import { INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];
const YEARS = 30;
const STOCKS = 0.6;
const START = 1_000_000;

export const RULES: readonly { name: string; short: string; rule: Rule; says: string }[] = [
  { name: 'Fixed 4%', short: 'Fixed', rule: { kind: 'constant', rate: 0.04 }, says: '4 percent of the first balance, raised with prices' },
  { name: '4% of balance', short: 'Percent', rule: { kind: 'percent', rate: 0.04 }, says: '4 percent of whatever the balance is each January' },
  { name: 'Guardrails', short: 'Guardrails', rule: { kind: 'guardrails', rate: 0.05, band: 0.2, cut: 0.1 }, says: 'start at 5 percent; cut 10 percent when spending passes 6 percent of the balance, raise 10 percent below 4' },
  { name: 'VPW', short: 'VPW', rule: { kind: 'vpw', assumed: 0.035 }, says: 'the payment that would empty the balance over the years left, at a 3.5 percent real return' },
  { name: 'Floor and ceiling', short: 'Floor', rule: { kind: 'floor', rate: 0.045, floor: 0.75, ceiling: 1.25 }, says: '4.5 percent of the balance, but never below 75 or above 125 percent of the first year' },
];

const lowest = (p: Path) => Math.min(...p.spending);
const mean = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/**
 * What the reader should be able to feel: a rule that can never run out can
 * still leave someone with too little to live on. The years are played, so the
 * reader lives through the long slide of the 1970s; then the other rules are
 * put through the same years.
 */
export const rulesFigure = figure(['rules'], (ctx, t) => {
  const f = LOOK.frame(W, 318, 5);
  const g = svg('g');
  f.svg.append(g);
  let which = 1;
  let start = 1966;
  /** The year of retirement being lived, from 1. */
  let now = 1;
  const seen = new Set<number>();
  const paint = () => {
    const r = RULES[which];
    const p = simulate({ start, years: YEARS, stocks: STOCKS, rule: r.rule }, START);
    const fixed = simulate({ start, years: YEARS, stocks: STOCKS, rule: RULES[0].rule }, START);
    const top = chart({ x: 46, y: 34, w: 340, h: 94, xmin: 0, xmax: YEARS, ymin: 0, ymax: 100_000, xticks: [], yticks: [0, 50_000, 100_000], yfmt: k, ylabel: 'To live on this year, today’s dollars' });
    const bot = chart({ x: 46, y: 164, w: 340, h: 94, xmin: 0, xmax: YEARS, ymin: 0, ymax: 3_000_000, xticks: [0, 5, 10, 15, 20, 25, 30], yticks: [0, 1_000_000, 2_000_000, 3_000_000], yfmt: k, xlabel: `years from January ${start}`, ylabel: 'Balance' });
    const step = (vals: readonly number[]) => vals.slice(0, now).flatMap((v, i) => [[i, v], [i + 1, v]] as const);
    const money = (vals: readonly number[]) => vals.slice(0, now + 1).map((b, i) => [i, b] as const);
    const lived = p.spending.slice(0, now);
    const [first, last] = [lived[0], lived[now - 1]];
    const low = Math.min(...lived);
    const lean = lived.indexOf(low) + 0.5;
    const out = p.ranOut >= 0 && p.ranOut < now ? p.ranOut + 1 : 0;
    const plum = deep(COL.spending);
    redraw(g, ...top.parts, ...bot.parts,
      ...(which ? [top.path(step(fixed.spending), COL.soft, 1.4, '4 3'), bot.path(money(fixed.balance), COL.soft, 1.4, '4 3')] : []),
      top.path(step(p.spending), COL.spending),
      bot.path(money(p.balance), out ? COL.bad : COL.balance),
      top.dot(now - 0.5, last, COL.spending, 5),
      bot.dot(now, p.balance[now], out ? COL.bad : COL.balance, 5),
      ...(low < first * 0.95 && now >= YEARS ? [top.dot(lean, low, COL.spending),
        // Nothing left to spend: the words stand before the drop, not on it.
        low < 1_000 ? ink(top.X(lean - 1.5) - 7, top.Y(low) - 6, `lowest ${k(low)}`, { anchor: 'end', color: plum, edge })
          : ink(Math.max(78, Math.min(354, top.X(lean))), low > 22_000 ? top.Y(low) + 17 : top.Y(low) - 11, `lowest ${k(low)}`, { anchor: 'middle', color: plum, edge })] : []),
      ...(out ? [bot.dot(out, 0, COL.bad, 5), ink(Math.min(348, bot.X(out)), bot.Y(0) - 11, `empty in year ${out}`, { anchor: 'middle', color: deep(COL.bad), edge })] : []),
      ...key(309, [[LEFT, { text: r.name, color: COL.spending }], ...(which ? [[250, { text: 'fixed 4%', color: COL.soft, dash: true }] as const] : [])]),
    );
    if (now >= YEARS) seen.add(which);
    f.readout.textContent = now >= YEARS
      ? `${r.name} (${r.says}), from ${start}: first year ${k(first)}, lowest ${k(low)}, average ${k(mean(p.spending))}`
        + (p.ranOut >= 0 ? `, and the money ran out in year ${p.ranOut + 1}.` : `, ending with ${k(p.balance[YEARS])}.`)
      : `${start + now - 1}, year ${now}: ${k(last)} to live on${now > 1 ? `, ${pct(last / first, 0)} of the first year’s` : ''}. The account holds ${k(p.balance[now - 1])}${p.balance[now - 1] > 0 ? '' : ', nothing at all'}.`;
    // The slide of the percent rule first, then what the others would have asked.
    if (seen.has(1) && seen.size >= 4) t.done();
  };
  const chips = pick(RULES.map((r) => r.short), which, (i) => { which = i; paint(); });
  const sN = slider('Year of retirement', 1, YEARS, 1, now, String, (v) => { now = v; paint(); }, 'spending');
  const sY = slider('Retired in', starts(YEARS)[0], starts(YEARS)[starts(YEARS).length - 1], 1, start, String, (v) => { start = v; paint(); }, 'balance');
  f.controls.append(player(sN, ctx, { seconds: 10 }).node, sN.node, chips.node, sY.node);
  paint();
  return f.node;
});

export interface RuleRow {
  name: string;
  first: number;
  fails: number;
  /** The lowest single year of spending in any start, per $1 of first balance. */
  worst: number;
  /** One start in ten had a lowest year at or below this. */
  tenth: number;
  medianAverage: number;
  medianEnd: number;
}

export function ruleTable(years = YEARS): RuleRow[] {
  const mid = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  return RULES.map((r) => {
    const runs = cycle({ years, stocks: STOCKS, rule: r.rule }, 1);
    const lows = runs.map((x) => lowest(x.path)).sort((a, b) => a - b);
    return {
      name: r.name,
      first: runs[0].path.spending[0],
      fails: runs.filter((x) => x.path.ranOut >= 0).length,
      worst: lows[0],
      tenth: lows[Math.floor(lows.length * 0.1)],
      medianAverage: mid(runs.map((x) => mean(x.path.spending))),
      medianEnd: mid(runs.map((x) => x.path.balance[years])),
    };
  });
}

export const rulesTableStill = () => {
  const s = LOOK.still(W, 256);
  const list = ruleTable();
  const n = starts(YEARS).length;
  const cols: readonly { head: readonly [string, string]; x: number; val: (r: RuleRow) => string; bad?: (r: RuleRow) => boolean }[] = [
    { head: ['first', 'year'], x: 166, val: (r) => k(r.first * START) },
    { head: ['ran', 'out'], x: 229, val: (r) => (r.fails ? `${r.fails} of ${n}` : 'never'), bad: (r) => r.fails > 0 },
    { head: ['worst', 'year'], x: 279, val: (r) => k(r.worst * START) },
    { head: ['typical', 'year'], x: 334, val: (r) => k(r.medianAverage * START) },
    { head: ['typical', 'end'], x: RIGHT, val: (r) => k(r.medianEnd * START) },
  ];
  const parts: SVGElement[] = [ink(LEFT, 22, `$1,000,000 in 60/40, every start ${starts(YEARS)[0]} to ${starts(YEARS)[n - 1]}`)];
  cols.forEach((c) => c.head.forEach((h, i) => parts.push(soft(c.x, 46 + i * 14, h, { anchor: 'end' }))));
  parts.push(rule(LEFT, 67, RIGHT, 67, INK, '', 1.2));
  list.forEach((r, i) => {
    const y = 87 + i * 28;
    parts.push(rule(LEFT, y + 9, RIGHT, y + 9, INK, '', i === list.length - 1 ? 1.2 : 0.4));
    parts.push(ink(LEFT, y, r.name));
    cols.forEach((c) => parts.push(c.bad?.(r) ? ink(c.x, y, c.val(r), { anchor: 'end', color: deep(COL.bad) }) : soft(c.x, y, c.val(r), { anchor: 'end', color: INK })));
  });
  parts.push(rule(LEFT, 87 + 4 * 28 + 12, RIGHT, 87 + 4 * 28 + 12, INK, '', 0.6));
  parts.push(soft(LEFT, 233, 'Typical: the middle start. Worst year: the lowest'), soft(LEFT, 248, 'single year of spending in any start.'));
  s.svg.append(...parts);
  return { node: s.node };
};
