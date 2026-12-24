// Branch E, equity pay: the gap between the 22 percent withheld on vesting
// shares and the tax they actually add; and the AMT on exercising incentive
// stock options and holding the shares.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { RULES } from '../engine/rules';
import { amt, federalTax } from '../engine/tax';
import { COL, figure, k, onStop, pct, slider, usd } from './kit';
import { key, LEFT, RIGHT, rows, rule } from './ledger';
import { INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];

/** The federal income tax a vest of RSUs adds, what is withheld from it at the flat rates, and the shortfall. */
export function rsuGap(salary: number, vest: number, joint: boolean): { owed: number; withheld: number; gap: number } {
  const status = joint ? 'joint' : 'single';
  const owed = federalTax({ wages: salary + vest }, { status }).total - federalTax({ wages: salary }, { status }).total;
  const w = RULES.federal.withholding;
  const withheld = w.supplemental * Math.min(vest, 1_000_000) + w.over1M * Math.max(0, vest - 1_000_000);
  return { owed, withheld, gap: owed - withheld };
}

/** What the reader should be able to work out: how far the flat 22 percent falls short of the tax a vest adds, and when it is enough. */
export const rsuFigure = figure(['rsu-gap'], (_ctx, t) => {
  const f = LOOK.frame(W, 226, 4);
  const g = svg('g');
  f.svg.append(g);
  let salary = 250_000;
  let vest = 150_000;
  let joint = false;
  const seen = new Set<string>();
  const paint = () => {
    const r = rsuGap(salary, vest, joint);
    const max = Math.max(50_000, Math.ceil(Math.max(r.owed, r.withheld) / 50_000) * 50_000);
    const covered = Math.min(r.owed, r.withheld);
    redraw(g,
      ink(LEFT, 21, `${usd(vest)} of shares vest on a ${k(salary)} salary, ${joint ? 'married' : 'single'}`),
      ...rows([
        { name: 'Withheld', sub: '22% flat', color: COL.tax, slips: [{ value: r.withheld, color: COL.tax, rate: r.withheld / vest }], say: usd(r.withheld) },
        { name: 'Tax it adds', sub: 'at the real brackets', color: COL.tax, slips: [{ value: covered, color: COL.tax, rate: r.owed / vest }, { value: r.owed - covered, color: COL.bad }], say: usd(r.owed) },
      ], { top: 46, max, step: 52, wide: 304 }),
      ...(r.gap > 0 ? key(192, [[LEFT, { text: `still owed in April: ${usd(r.gap)}`, color: COL.bad, box: true }]]) : [soft(LEFT, 192, 'The withholding covers it.')]),
      soft(LEFT, 213, 'Federal income tax only, not Social Security or Medicare.'),
    );
    seen.add(r.gap > 5_000 ? 'gap' : 'none');
    f.readout.textContent = r.gap > 0
      ? `The vest adds ${usd(r.owed)} of tax, ${pct(r.owed / vest, 0)} of it, but only ${usd(r.withheld)} is withheld: ${usd(r.gap)} is still owed in April, unless paid during the year.`
      : `Here 22 percent withheld covers the tax the vest adds (${usd(r.owed)}), so nothing extra is owed.`;
    if (seen.size >= 2) t.done();
  };
  const chips = pick(['Single', 'Married'], 0, (i) => { joint = i === 1; paint(); });
  const sS = slider('Salary', 50_000, 500_000, 10_000, salary, k, (v) => { salary = v; paint(); }, 'wages');
  const sV = slider('Shares vesting', 10_000, 600_000, 10_000, vest, k, (v) => { vest = v; paint(); }, 'gains');
  f.controls.append(chips.node, sS.node, sV.node);
  paint();
  return f.node;
});

/** The largest spread that adds no AMT at these wages, for a couple: where the minimum tax meets the regular one. */
export function freeSpread(wages: number): number {
  let [lo, hi] = [0, 1_000_000];
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (amt(wages, mid, 'joint').amt > 0) hi = mid;
    else lo = mid;
  }
  return lo;
}

/**
 * What the reader should be able to feel: tax can fall due when nothing was
 * sold, because a second tax is climbing up behind the first. The regular tax
 * stands still while options are exercised and the minimum tax grows; the room
 * left is the gap between two bars. The reader goes past it, to see tax owed on
 * shares nobody sold, and comes back to the last gain that is free.
 */
export const amtFigure = figure(['amt'], (_ctx, t) => {
  const f = LOOK.frame(W, 292, 4);
  const g = svg('g');
  f.svg.append(g);
  let wages = 300_000;
  let spread = 0;
  let found = false;
  /** Whether the reader has stopped where tax is owed. */
  let owed = false;
  const paint = () => {
    const r = amt(wages, spread, 'joint');
    const max = Math.max(75_000, Math.ceil((Math.max(r.regular, r.tentative) * 1.02) / 25_000) * 25_000);
    const free = freeSpread(wages);
    const S = (v: number) => LEFT + (Math.min(v, 300_000) / 300_000) * (RIGHT - LEFT - 14);
    const y = 218;
    const over = r.amt > 0;
    const wide = 290;
    const mark = LEFT + (r.regular / max) * wide;
    redraw(g,
      ink(LEFT, 21, `A couple earning ${k(wages)} exercise options, and sell nothing`),
      ...rows([
        { name: 'Regular tax', sub: 'doesn’t count the options', color: COL.tax, slips: [{ value: r.regular, color: COL.tax, rate: r.regular / wages }], say: usd(r.regular) },
        { name: 'Minimum tax', sub: 'counts them', color: COL.tax, slips: [{ value: Math.min(r.regular, r.tentative), color: COL.tax, rate: r.tentative / (wages + spread) }, { value: r.amt, color: COL.bad }], say: over ? `+${usd(r.amt)}` : '' },
      ], { top: 46, max, step: 52, wide }),
      // What they pay anyway: the line the minimum tax has to pass.
      rule(mark, 53, mark, 131, INK, '4 3', 1.4),
      ...(!over && r.regular > r.tentative ? [ink(mark + 7, 121, `${usd(r.regular - r.tentative)} below it`, { edge })] : []),
      ink(LEFT, 201, 'Gain on the options exercised', { edge }),
      ...(found ? [svg('rect', { x: S(0), y, width: S(free) - S(0), height: 14, fill: COL.gains }), ink(RIGHT, 201, `no AMT up to ${k(Math.floor(free / 1000) * 1000)}`, { anchor: 'end', color: deep(COL.gains), edge })] : []),
      svg('rect', { x: S(0), y, width: S(300_000) - S(0), height: 14, fill: 'none', stroke: INK, 'stroke-width': 1 }),
      rule(S(spread), y - 5, S(spread), y + 19, over ? COL.bad : INK, '', 3),
      ...[0, 100_000, 200_000, 300_000].map((v) => soft(S(v), y + 32, k(v), { anchor: v === 0 ? 'start' : v === 300_000 ? 'end' : 'middle' })),
      soft(LEFT, 268, 'They pay the larger. 2026 AMT exemption $140,200 for'), soft(LEFT, 283, 'a couple, then 26 and 28 percent.'),
    );
    f.readout.textContent = over
      ? `They sold nothing, and still owe ${usd(r.amt)} more this year: the minimum tax, ${usd(r.tentative)}, has passed the regular one. Much of the extra comes back later as a credit.`
      : spread > 0 && free - spread < 5_000
        ? `The minimum tax has just about caught up. A gain of ${k(spread)} is as much as they can exercise this year without paying more.${owed ? '' : ' Now go well past it, and see what they owe.'}`
        : `${spread ? `Exercising a gain of ${k(spread)} costs no extra tax` : 'Nothing exercised yet'}. The minimum tax is ${usd(r.regular - r.tentative)} below the regular tax, so there is room before it catches up.`;
  };
  const check = () => {
    const free = freeSpread(wages);
    if (amt(wages, spread, 'joint').amt > 5_000) owed = true;
    if (spread > 0 && spread <= free && free - spread < 5_000) { found = true; paint(); }
    if (found && owed) t.done();
  };
  const sP = slider('Gain exercised', 0, 300_000, 5_000, spread, k, (v) => { spread = v; paint(); }, 'gains');
  const sW = slider('Wages', 100_000, 800_000, 10_000, wages, k, (v) => { wages = v; paint(); }, 'wages');
  for (const x of [sP, sW]) onStop(x, check);
  f.controls.append(sP.node, sW.node);
  paint();
  return f.node;
});
