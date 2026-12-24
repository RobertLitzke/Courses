// Lesson 12, Which account to spend first: the sample couple from lesson 10
// run from 60 to 95 under five orders of withdrawal, year by year; and the
// tax on the next dollar once Social Security starts being taxed.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { runHousehold, type Strategy } from '../engine/household';
import { RULES } from '../engine/rules';
import { marginalRate, taxableSocialSecurity } from '../engine/tax';
import { COL, figure, guessFirst, k, pct, slider } from './kit';
import { chart, key, LEFT, runsOf, stepsOf } from './ledger';
import { engrave, LOOK } from './look';
import { pick } from './plot';
import { SAMPLE } from './filling';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];
const top12 = RULES.federal.brackets.joint[2][0];
const top22 = RULES.federal.brackets.joint[3][0];
const cliff = RULES.aca.povertyLine['2'] * RULES.aca.cliff;

export const ORDERS: readonly { name: string; short: string; strategy: Strategy }[] = [
  { name: 'taxable first, then pre-tax, then Roth', short: 'Taxable first', strategy: { kind: 'textbook' } },
  { name: 'pre-tax first, then taxable, then Roth', short: 'Pre-tax first', strategy: { kind: 'pretax-first' } },
  { name: 'fill to the top of 12% every year', short: 'Fill 12%', strategy: { kind: 'fill', top: top12 } },
  { name: 'fill to the top of 22% every year', short: 'Fill 22%', strategy: { kind: 'fill', top: top22 } },
  { name: 'under the ACA cliff until 65, then fill 12%', short: 'ACA, then 12%', strategy: { kind: 'aca', magi: cliff - 500, top: top12 } },
];

/** What the reader should be able to work out: when each order pays its tax, and that a smaller bill is not always more left at the end. */
export const orderOfWithdrawalFigure = figure(['withdraw'], (_ctx, t) => {
  const f = LOOK.frame(W, 280, 5);
  const g = svg('g');
  f.svg.append(g);
  let which = 0;
  let pretax = 1_200_000;
  const seen = new Set<number>();
  const paint = () => {
    const h = { ...SAMPLE, accounts: { ...SAMPLE.accounts, pretax } };
    const run = runHousehold(h, ORDERS[which].strategy);
    const a = chart({ x: 42, y: 34, w: 346, h: 168, xmin: 60, xmax: 96, ymin: 0, ymax: 60_000, xticks: [], yticks: [0, 20_000, 40_000, 60_000], yfmt: k, ylabel: 'Federal tax and income-linked premiums, each year' });
    const bw = 346 / 36;
    const bars: SVGElement[] = [];
    for (const r of run.rows) {
      const x = a.X(r.age) + 1;
      const tx = Math.min(60_000, r.tax);
      const hl = Math.min(60_000 - tx, r.health);
      const h = a.Y(0) - a.Y(tx);
      if (h > 0.3) bars.push(engrave(x, a.Y(tx), bw - 2, h, COL.tax, 0.6), svg('rect', { x, y: a.Y(tx), width: bw - 2, height: h, fill: 'none', stroke: deep(COL.tax), 'stroke-width': 0.8 }));
      if (hl > 0) bars.push(svg('rect', { x, y: a.Y(tx + hl), width: bw - 2, height: a.Y(tx) - a.Y(tx + hl), fill: COL.health }));
      if (r.tax + r.health > 60_000) bars.push(svg('path', { d: `M${x} 33l${bw / 2 - 1} -7l${bw / 2 - 1} 7z`, fill: deep(COL.tax) }));
    }
    const over = run.rows.some((r) => r.tax + r.health > 60_000);
    redraw(g, ...a.parts, ...bars,
      a.post(67), a.post(75),
      ...[60, 67, 75, 80, 85, 90, 95].map((v) => soft(a.X(v + 0.5), 220, String(v), { anchor: 'middle' })),
      soft(a.X(67) + 4, 47, 'Social', { edge }), soft(a.X(67) + 4, 61, 'Security', { edge }),
      soft(a.X(75) + 4, 47, 'required', { edge }), soft(a.X(75) + 4, 61, 'withdrawals', { edge }),
      ...key(248, [[LEFT, { text: 'federal tax', color: COL.tax, lines: true }], [122, { text: 'ACA premium or Medicare surcharge', color: COL.health, box: true }]]),
      soft(LEFT, 271, `${pretax === SAMPLE.accounts.pretax ? 'The couple from lesson 10' : `That couple with ${k(pretax)} pre-tax`}, by age; ${over ? 'arrows: over $60k' : '4% real, today’s dollars'}`),
    );
    if (!open()) return;
    seen.add(which);
    f.readout.textContent = `${ORDERS[which].short} (${ORDERS[which].name}): ${k(run.lifetimeTax)} of federal tax and ${k(run.lifetimeHealth)} of income-linked premiums over 36 years; `
      + `${k(run.afterTaxEnd)} left at 95 after the tax still owed on pre-tax money.`;
    if (seen.size >= 4) t.done();
  };
  const chips = pick(ORDERS.map((o) => o.short), which, (i) => { which = i; paint(); });
  const sP = slider('Pre-tax at 60', 400_000, 3_000_000, 100_000, pretax, k, (v) => { pretax = v; paint(); }, 'pretax');
  f.controls.append(chips.node, sP.node);
  const open = guessFirst(t, f, {
    ask: 'Lesson 10’s couple spends the same $80,000 a year from 60 to 95 whichever account they draw on. Which order leaves the most at 95, after the tax still owed on their pre-tax money?',
    options: ['Taxable first, the usual advice', 'Pre-tax accounts first', 'Fill the 22% bracket every year'],
    answer: 1,
    sliders: [sP],
    buttons: chips.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});

/**
 * What the reader should be able to work out: where an extra dollar costs more
 * than its bracket, because it also makes up to 85 cents of benefits taxable.
 * The engraved part is what Social Security adds.
 */
export const torpedoFigure = figure(['torpedo'], (_ctx, t) => {
  const f = LOOK.frame(W, 276, 5);
  const g = svg('g');
  f.svg.append(g);
  let ss = 50_000;
  let at = 20_000;
  let found = false;
  const max = 150_000;
  const who = { status: 'joint' as const, over65: 2 };
  const paint = () => {
    const a = chart({ x: 38, y: 34, w: 348, h: 178, xmin: 0, xmax: max, ymin: 0, ymax: 0.5, xticks: [0, 25_000, 50_000, 75_000, 100_000, 125_000], yticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5], xfmt: k, yfmt: (v) => pct(v, 0), xlabel: 'other income: pre-tax withdrawals, pensions, interest', ylabel: 'Federal tax on the next dollar of that income' });
    const rates = (s: number) => Array.from({ length: max / 1000 }, (_, i): [number, number] => [i * 1000, marginalRate({ pretax: i * 1000, ss: s }, 'pretax', who, 1000)]);
    const [none, some] = [rates(0), rates(ss)];
    const m = marginalRate({ pretax: at, ss }, 'pretax', who, 1000);
    const violet = deep(COL.pretax);
    // The reading goes on the side where the line stands lower.
    const near = (from: number, to: number) => Math.max(...[...some, ...none].filter(([x]) => x >= from && x <= to).map((p) => p[1]), m);
    const [before, after] = [near(at - 20_000, at), near(at, at + 20_000)];
    const left = at > 115_000 || (at >= 18_000 && before < after);
    // Cut where either line steps, so each patch has one rate above and one below.
    const extra = some.map(([x, r], i): [number, number, number, number] => [x, x + 1000, r, none[i][1]]).reduce<[number, number, number, number][]>((out, p) => {
      const q = out[out.length - 1];
      if (q && Math.abs(q[2] - p[2]) < 0.002 && Math.abs(q[3] - p[3]) < 0.002) q[1] = p[1];
      else out.push(p);
      return out;
    }, []);
    redraw(g, ...a.parts,
      ...extra.filter(([, , hi, lo]) => hi > lo + 0.002).map(([p, q, hi, lo]) => engrave(a.X(p), a.Y(hi), a.X(q) - a.X(p), a.Y(lo) - a.Y(hi), COL.tax, Math.min(0.8, hi * 1.6), 0.8)),
      a.path(stepsOf(runsOf(none, 1000)), COL.ink, 1.3, '4 3'),
      a.path(stepsOf(runsOf(some, 1000)), COL.ss),
      a.drop(at, m, violet),
      a.dot(at, m, COL.pretax, 5),
      ink(a.X(at) + (left ? -8 : 8), a.Y(left ? before : after) - 9, pct(m, 1), { as: 'title', anchor: left ? 'end' : 'start', color: violet, edge }),
      ...key(268, [[LEFT, { text: `${k(ss)} of Social Security, both over 65`, color: COL.ss }], [292, { text: 'none', color: COL.ink, dash: true }]]),
    );
    const dashed = marginalRate({ pretax: at }, 'pretax', who, 1000);
    // More of the benefits becomes taxable here, or all that can be already is.
    const drawn = taxableSocialSecurity(at + 1000, ss, 'joint') > taxableSocialSecurity(at, ss, 'joint');
    if (ss > 0 && m > dashed + 0.05) found = true;
    f.readout.textContent = `With ${k(at)} of other income, the next $1,000 costs ${pct(m, 1)} in federal tax`
      + (ss > 0 && m > dashed + 0.03 ? `, against ${pct(dashed, 0)} without Social Security: ${drawn ? 'each extra dollar also makes up to 85 cents of benefits taxable' : 'the benefits already taxed have pushed this income up the brackets'}.` : '.');
    if (found) t.done();
  };
  const sA = slider('Other income', 0, max, 1_000, at, k, (v) => { at = v; paint(); }, 'pretax');
  const sS = slider('Social Security', 0, 90_000, 5_000, ss, k, (v) => { ss = v; paint(); }, 'ss');
  f.controls.append(sA.node, sS.node);
  paint();
  return f.node;
});
