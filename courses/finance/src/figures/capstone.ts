// Lesson 14, Build the plan: one household from the age it stops work to 95,
// with its taxes, health premiums, conversions and Social Security, run
// through every stretch of US market history long enough to cover it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { realSeries, starts } from '../engine/history';
import { runHousehold, totalOf, type Household, type Run, type Strategy } from '../engine/household';
import { RULES } from '../engine/rules';
import { figure, frame, k, placeable, slider } from './kit';
import { GOLD, LOOK, NOTE, PALE, SPENT } from './look';
import { pick } from './plot';
import { lamp, paintTerrain, spot, type Ridge, type View } from './terrain';

const W = 400;
const UNTIL = 95;
const STOCKS = 0.7;
const top12 = RULES.federal.brackets.joint[2][0];
const cliff = RULES.aca.povertyLine['2'] * RULES.aca.cliff;

export const CAP_PLANS: readonly { short: string; strategy: Strategy }[] = [
  { short: 'Taxable first', strategy: { kind: 'textbook' } },
  { short: 'Fill 12%', strategy: { kind: 'fill', top: top12 } },
  { short: 'ACA, then 12%', strategy: { kind: 'aca', magi: cliff - 500, top: top12 } },
];

export interface CapInput {
  stop: number;
  spending: number;
  pretax: number;
  taxable: number;
  plan: number;
}

export const capHousehold = (c: CapInput, returns: readonly number[]): Household => ({
  status: 'joint', people: 2, age: c.stop, until: UNTIL, spending: c.spending,
  accounts: { taxable: c.taxable, basis: c.taxable * 0.65, pretax: c.pretax, rothOpen: 100_000, rothGrowth: 0 },
  ss: 55_800, claimAge: 70, benchmark: 24_000, returns,
});

/** The household through every start with enough history. */
export function stressTest(c: CapInput): { start: number; run: Run }[] {
  const years = UNTIL - c.stop + 1;
  return starts(years).map((s) => ({ start: s, run: runHousehold(capHousehold(c, realSeries(s, years, STOCKS)), CAP_PLANS[c.plan].strategy) }));
}

const VIEW: View = { w: W, h: 326, left: 48, wide: 258, front: 234, depth: 112, skew: 48, sun: [290, 88, 70] };
/** The height a balance at the top of the ruler has, and the most any ridge may have. */
const [RULER, LID] = [44, 138];

/**
 * What the reader should be able to work out: which plans run short, in which
 * start years, and what moves them back from the edge. A marquee: each ridge
 * is the whole plan from one start year, and the reader picks one to follow.
 */
export const capstoneFigure = figure(['capstone'], (_ctx, t) => {
  const c: CapInput = { stop: 50, spending: 80_000, pretax: 1_300_000, taxable: 700_000, plan: 2 };
  let sawShort = false;
  let sawSafe = false;
  let runs = stressTest(c);
  let mine = 1966;
  let scale = 1;
  let ridges: Ridge[] = [];
  const saved = () => c.pretax + c.taxable + 100_000;
  const at = spot(VIEW);
  const row = () => Math.max(0, Math.min(runs.length - 1, mine - runs[0].start));
  const depth = () => row() / (runs.length - 1);
  const art: Stage = stage(VIEW.w, VIEW.h, (p) => {
    const own = { ...ridges[row()], at: depth() };
    paintTerrain(p, art, VIEW, ridges, own);
    const last = Math.min(own.end ?? own.h.length - 1, own.h.length - 1);
    lamp(p, at.x(own.at, last / (own.h.length - 1)), at.y(own.at, own.h[last]), own.end === undefined ? GOLD : SPENT);
  }, 0.4);
  const f = frame({ drawing: art.node, lines: 5 });
  const g = svg('g');
  const [sx, sw, sy] = [22, 356, 298];
  const across = (i: number) => sx + (i / (runs.length - 1)) * sw;
  const grab = svg('rect', { x: 0, y: sy - 24, width: W, height: VIEW.h - sy + 24, fill: 'transparent' });
  art.svg.append(g, grab);
  const { cream, pale } = LOOK;
  const edge = LOOK.dusk[0];

  /** The land for these runs, on a ruler that fits nine starts in ten. */
  const raise = () => {
    const peaks = runs.map((r) => Math.max(...r.run.rows.map((q) => totalOf(q.end)))).sort((p, q) => p - q);
    const high = peaks[Math.floor(peaks.length * 0.9)];
    scale = [5e6, 10e6, 20e6, 40e6, 80e6, 160e6].find((v) => high <= v * (LID / RULER) * 0.85) ?? 320e6;
    ridges = runs.map((r) => ({
      h: [saved(), ...r.run.rows.map((q) => totalOf(q.end))].map((v) => Math.min(LID, (v / scale) * RULER)),
      ...(r.run.shortAt >= 0 ? { end: r.run.shortAt - c.stop + 1 } : {}),
    }));
  };
  const letter = () => {
    const bad = runs.filter((r) => r.run.shortAt >= 0).length;
    const me = runs[row()];
    const n = runs.length;
    const own = depth();
    const U = (age: number) => (age - c.stop) / (UNTIL + 1 - c.stop);
    const parts: SVGElement[] = [
      cream(14, 34, `${bad} of ${n}`, { as: 'figure', ...(bad ? { color: SPENT } : {}) }),
      pale(14, 51, 'starts ran short of the spending', { edge }),
      cream(14, 69, `Retired in ${me.start}: ${me.run.shortAt >= 0 ? `short at ${me.run.shortAt}` : `${k(totalOf(me.run.rows[me.run.rows.length - 1].end))} left at ${UNTIL}`}`, { color: GOLD, edge }),
    ];
    const x = at.x(0, 0) - 5;
    parts.push(svg('path', { d: `M${x} ${at.y(0)}v${-RULER}` + [0, 0.5, 1].map((v) => `M${x - 4} ${at.y(0, v * RULER)}h4`).join(''), stroke: PALE, 'stroke-width': 1, fill: 'none' }),
      ...[0, 1].map((v) => pale(x - 6, at.y(0, v * RULER) + 4, k(v * scale), { anchor: 'end' })));
    // Ages along the front, with the two that change the plan.
    const ages = [45, 50, 55, 60, 65, 70, 75, 85, 95].filter((v) => v >= c.stop && (v === c.stop || v >= 65 || v === 55 && c.stop < 50));
    for (const v of ages.includes(c.stop) ? ages : [c.stop, ...ages]) parts.push(svg('path', { d: `M${at.x(0, U(v))} ${VIEW.front + 2}v4`, stroke: PALE, 'stroke-width': 1 }), pale(at.x(0, U(v)), VIEW.front + 18, v === c.stop && U(65) > 0.2 ? `age ${v}` : String(v), { anchor: 'middle' }));
    parts.push(pale(at.x(0, U(67.5)) - 5, VIEW.front + 33, 'Medicare', { anchor: 'end', edge }), pale(at.x(0, U(67.5)) + 5, VIEW.front + 33, 'Social Security', { edge }));
    // Start years, going back.
    for (const y of [1880, 1900, 1920, 1940, 1960]) {
      const a = (y - runs[0].start) / (n - 1);
      if (a <= 1 && Math.abs(a - own) > 0.12) parts.push(pale(at.x(a, 1) + 7, at.y(a) + 4, String(y)));
    }
    parts.push(cream(at.x(own, 1) + 7, at.y(own) + 4, String(me.start), { color: GOLD }));
    // The strip of start years, which is also where a finger picks one.
    runs.forEach((r, i) => {
      const out = r.run.shortAt >= 0;
      parts.push(svg('rect', { x: across(i) - 1.1, y: out ? sy - 9 : sy - 3, width: 2.2, height: out ? 13 : 7, fill: out ? SPENT : NOTE, opacity: out ? 1 : 0.55 }));
    });
    for (const y of [1880, 1900, 1920, 1940, 1960]) if (y - runs[0].start < n) parts.push(pale(across(y - runs[0].start), VIEW.h - 9, String(y), { anchor: 'middle' }));
    parts.push(svg('path', { d: `M${across(row())} ${sy - 8}v16`, stroke: GOLD, 'stroke-width': 2.4 }), svg('circle', { cx: across(row()), cy: sy - 10, r: 4.6, fill: GOLD, stroke: edge, 'stroke-width': 1.2 }));
    redraw(g, ...parts);
  };
  const choose = (i: number) => {
    mine = runs[0].start + Math.max(0, Math.min(runs.length - 1, i));
    letter();
    art.paint();
  };
  const fromStrip = (x: number) => Math.round(((x - sx) / sw) * (runs.length - 1));
  grab.addEventListener('pointerdown', (e) => {
    const r = art.svg.getBoundingClientRect();
    if (r.width) choose(fromStrip(((e.clientX - r.left) / r.width) * W));
  });
  placeable(art.svg, grab, (x, y) => choose(y > VIEW.front + 8 ? fromStrip(x) : Math.round(((VIEW.front - y) / VIEW.depth) * (runs.length - 1))), (d) => choose(row() + d)).enable(true);

  const paint = () => {
    runs = stressTest(c);
    raise();
    letter();
    art.paint();
    const bad = runs.filter((r) => r.run.shortAt >= 0);
    const sorted = (xs: number[]) => xs.sort((p, q) => p - q);
    const tax = sorted(runs.map((r) => r.run.lifetimeTax + r.run.lifetimeHealth));
    const ends = sorted(runs.map((r) => r.run.afterTaxEnd));
    if (bad.length) sawShort = true;
    else sawSafe = true;
    const savings = saved();
    f.readout.textContent = `Stopping at ${c.stop} with ${k(savings)}, spending ${k(c.spending)} (${(100 * c.spending / savings).toFixed(1)}% of savings): `
      + (bad.length ? `${bad.length} of ${runs.length} starts ran short, the first from ${bad[0].start}. ` : `every one of ${runs.length} starts lasted to ${UNTIL}. `)
      + `Typical tax and income-linked premiums ${k(tax[tax.length >> 1])} over the whole plan; typical after-tax estate at ${UNTIL}, ${k(ends[ends.length >> 1])}.`;
    if (sawShort && sawSafe) t.done();
  };
  const chips = pick(CAP_PLANS.map((p) => p.short), c.plan, (i) => { c.plan = i; paint(); });
  const sStop = slider('Stop work at', 45, 62, 1, c.stop, String, (v) => { c.stop = v; paint(); }, 'balance');
  const sSpend = slider('Spending', 40_000, 150_000, 5_000, c.spending, k, (v) => { c.spending = v; paint(); }, 'spending');
  const sPre = slider('Pre-tax savings', 0, 3_000_000, 100_000, c.pretax, k, (v) => { c.pretax = v; paint(); }, 'pretax');
  const sTax = slider('Taxable savings', 0, 2_000_000, 50_000, c.taxable, k, (v) => { c.taxable = v; paint(); }, 'taxable');
  f.controls.append(chips.node, sStop.node, sSpend.node, sPre.node, sTax.node);
  paint();
  return f.node;
});
