// The field guide's plates (Didactics field-guide.ts): a page of a ledger for
// each lesson, drawn in code with the course's own engine and figure helpers,
// so a plate costs no image file and never disagrees with the lesson. Five kinds:
//
// `chart`: a true chart, worked out from the engine (`model` names which:
// `years`, `horizon`, `mix`, `order`, `aca`, `torpedo`, `pia`, `portugal`,
// `estate`, `amt`, `coast`), or one of the lesson's own scale comparisons
// (`chart: "scale"` and that chart's options), drawn as the ledger's bars.
//
// `stack`: a federal return built up from the bottom, as lesson 7 draws it:
// the rates each kind of income meets, engraved by the rate, over bars of
// income by kind (`rows`, each a list of `blocks` of ordinary income or gains).
//
// `table`: rows of an account or a kind of income, each with a chip of its
// color and a cell per column; a cell's `tone` is a tax rate, engraved under
// its words, so bare paper is untaxed.
//
// `spans`: rows of spans on one axis, for what happens when: ages, years
// after stopping work, days around a sale, the shares of the poverty line.
//
// `still`: one of the course's stills, by name (lesson 2's table of success
// rates is redrawn here at the plate's width).
//
// The look is the course's (figures/look.ts): pale ledger green, money solid,
// what is done to money (a tax, a rate) engraved, colors as COL gives them.

import { svg } from 'didactics/dom';
import type { PlateDrawing } from 'didactics/field-guide';
import { sheet } from '../../../models/diagram-art/src/sheet';
import type { Pt } from '../../../models/diagram-art/src/lines';
import { RULES } from './engine/rules';
import { aca, amt, marginalRate, type Status } from './engine/tax';
import { pia } from './engine/social-security';
import { realSeries, simulate } from './engine/history';
import { COL, k, pct, usd } from './figures/kit';
import { chart as axes, rows as ledgerRows, rule, runsOf, stepsOf } from './figures/ledger';
import { engrave, INK, LOOK } from './figures/look';
import { yearsToEnough } from './figures/savings-rate';
import { horizon } from './figures/long-retirement';
import { glideSummary } from './figures/allocation';
import { coupleEstate } from './figures/washington';
import { ptPensionTaxUsd, usPensionTax } from './figures/portugal';
import { successGrid } from './figures/four-percent';
import { rulesTableStill } from './figures/flexible-spending';
import { lifetimeStill } from './figures/filling';
import { rateOutStill } from './figures/accounts';

const W = 360;
const L = 14;
const R = W - 14;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];

type Obj = Record<string, unknown>;
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object') : []);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
/** A palette key's color, or the course's ink. */
const color = (v: unknown, d: string = INK): string => (typeof v === 'string' && v in COL ? COL[v as keyof typeof COL] : d);
const lines = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? [v] : []);

const ground = (h: number, label: string, w = W) => {
  const art = sheet(w, h, ...LOOK.paper, LOOK.grain);
  art.svg.setAttribute('aria-label', label);
  return art;
};

// ---- chart ------------------------------------------------------------------

interface Model {
  label: string;
  h?: number;
  axes: Omit<Parameters<typeof axes>[0], 'x' | 'y' | 'w' | 'h'>;
  draw: (a: ReturnType<typeof axes>, o: Obj) => SVGElement[];
}

/** Words beside a point, in a palette color dark enough to read, on a paper edge. */
const say = (x: number, y: number, text: string, c: string, anchor: 'start' | 'middle' | 'end' = 'start') => ink(x, y, text, { anchor, color: deep(c), edge });

const MODELS: Record<string, Model> = {
  // Lesson 1: years from nothing until savings cover spending, by the share saved.
  years: {
    label: 'Years until savings can pay for spending, by the share of take-home pay saved',
    axes: { xmin: 0.05, xmax: 0.75, ymin: 0, ymax: 70, xticks: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7], yticks: [0, 20, 40, 60], xfmt: (v) => pct(v, 0), ylabel: 'Years until savings cover spending', xlabel: 'share of take-home pay saved' },
    draw: (a) => {
      const f = (s: number) => yearsToEnough(s, 0.05, 0.04);
      const pts: Pt[] = Array.from({ length: 71 }, (_, i) => [0.05 + i * 0.01, f(0.05 + i * 0.01)]);
      const out: SVGElement[] = [a.path(pts, COL.balance)];
      for (const s of [0.1, 0.2, 0.5, 0.6]) {
        const low = s === 0.5;
        out.push(a.dot(s, f(s), COL.balance), say(a.X(s) + (low ? 0 : 7), a.Y(f(s)) + (low ? 20 : -7), `${Math.round(f(s))} years`, COL.balance, low ? 'middle' : 'start'));
      }
      out.push(soft(R, a.Y(62), '5% real return,', { anchor: 'end' }), soft(R, a.Y(62) + 15, 'spending 4% a year', { anchor: 'end' }));
      return out;
    },
  },
  // Lesson 4: the worst and the median start's safe rate as the horizon grows.
  horizon: {
    label: 'The highest steady withdrawal rate the worst and the median US start could sustain, by the years it had to last',
    axes: { xmin: 30, xmax: 50, ymin: 0.02, ymax: 0.07, xticks: [30, 35, 40, 45, 50], yticks: [0.02, 0.03, 0.04, 0.05, 0.06, 0.07], yfmt: (v) => pct(v, 0), ylabel: 'Highest steady withdrawal, 75% shares', xlabel: 'years the money has to last' },
    draw: (a) => {
      const hs = [30, 35, 40, 45, 50].map((y) => [y, horizon(y, 0.75)] as const);
      const worst: Pt[] = hs.map(([y, h]) => [y, h.worst.rate]);
      const mid: Pt[] = hs.map(([y, h]) => [y, h.median]);
      const at = (n: number) => hs.find(([y]) => y === n)![1];
      return [
        a.path([[30, 0.04], [50, 0.04]], INK, 1.2, '4 3'),
        a.path(mid, COL.stocks, 2, '6 4'), a.path(worst, COL.stocks),
        a.dot(30, at(30).worst.rate, COL.stocks), a.dot(50, at(50).worst.rate, COL.stocks),
        say(a.X(30) + 6, a.Y(at(30).worst.rate) + 20, `worst start ${pct(at(30).worst.rate)}`, COL.stocks),
        say(a.X(50), a.Y(at(50).worst.rate) + 18, pct(at(50).worst.rate), COL.stocks, 'middle'),
        say(a.X(50) - 2, a.Y(at(50).median) - 8, 'median start', COL.stocks, 'end'),
      ];
    },
  },
  // Lesson 6: the worst start's safe rate by the share held in shares.
  mix: {
    label: 'The highest steady withdrawal rate the worst 30-year US start could sustain, by the share held in shares',
    axes: { xmin: 0, xmax: 1, ymin: 0.02, ymax: 0.045, xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [0.02, 0.03, 0.04], xfmt: (v) => pct(v, 0), yfmt: (v) => pct(v, 0), ylabel: 'Worst 30-year start’s safe withdrawal', xlabel: 'share in shares, the rest in bonds' },
    draw: (a) => {
      const pts: Pt[] = Array.from({ length: 11 }, (_, i) => [i / 10, glideSummary(i / 10, i / 10).worst.rate]);
      const r = (s: number) => pts[Math.round(s * 10)][1];
      return [
        a.path([[0, 0.04], [1, 0.04]], INK, 1.2, '4 3'),
        a.path(pts, COL.stocks), ...[0, 0.5, 1].map((s) => a.dot(s, r(s), s ? COL.stocks : COL.bonds)),
        say(a.X(0) + 8, a.Y(r(0)) + 4, `all bonds ${pct(r(0))}`, COL.bonds),
        say(a.X(0.5), a.Y(r(0.5)) + 20, pct(r(0.5)), COL.stocks, 'middle'),
        say(a.X(1) - 2, a.Y(r(1)) + 20, pct(r(1)), COL.stocks, 'end'),
      ];
    },
  },
  // Lesson 3: the 1969 retiree's thirty real returns, in their order and backwards.
  order: {
    label: 'A 1969 retirement on 60/40 spending $40,000 a year: the same thirty returns as they happened and backwards',
    axes: { xmin: 0, xmax: 30, ymin: 0, ymax: 6_000_000, xticks: [0, 10, 20, 30], yticks: [0, 2_000_000, 4_000_000, 6_000_000], yfmt: k, ylabel: 'Balance after inflation, from $1M at 4%', xlabel: 'years since retiring in 1969' },
    draw: (a) => {
      const rs = realSeries(1969, 30, 0.6);
      const run = (returns: readonly number[]) => simulate({ start: 1969, years: 30, stocks: 0.6, rule: { kind: 'constant', rate: 0.04 }, returns });
      const real = run(rs);
      const back = run([...rs].reverse());
      const end = real.ranOut < 0 ? 30 : real.ranOut;
      const realPts: Pt[] = real.balance.slice(0, end + 1).map((b, t) => [t, b]);
      const backPts: Pt[] = back.balance.map((b, t) => [t, b]);
      return [
        a.path(backPts, COL.balance, 2, '6 4'), a.path(realPts, COL.balance),
        a.dot(end, 0, COL.bad),
        say(a.X(30) - 2, a.Y(back.balance[30]) + 18, 'backwards', COL.balance, 'end'),
        say(a.X(end) - 4, a.Y(1_500_000), 'as it happened:', COL.bad, 'end'), say(a.X(end) - 4, a.Y(1_500_000) + 15, `ran out in year ${end + 1}`, COL.bad, 'end'),
      ];
    },
  },
  // Lesson 11: a couple's cost for a benchmark plan by MAGI, with the cliff.
  aca: {
    label: 'A couple’s cost for a $24,000 benchmark plan by their income in 2026, with the cliff at 400 percent of the poverty line',
    axes: { xmin: 20_000, xmax: 110_000, ymin: 0, ymax: 26_000, xticks: [20_000, 50_000, 80_000, 110_000], yticks: [0, 10_000, 20_000], xfmt: k, yfmt: k, ylabel: 'A couple’s cost for the benchmark plan', xlabel: 'MAGI, the income the marketplace counts' },
    draw: (a, o) => {
      const bench = num(o.benchmark, 24_000);
      const cliff = RULES.aca.cliff * RULES.aca.povertyLine['2'];
      const low = RULES.aca.medicaidBelow * RULES.aca.povertyLine['2'];
      const pts: Pt[] = [];
      for (let m = 20_000; m <= 110_000; m += 250) pts.push([m, aca(m, 2, bench).net]);
      return [
        a.post(low, COL.good), a.post(cliff, COL.bad),
        a.path(pts, COL.health),
        say(a.X(low) + 5, a.Y(22_000), 'Medicaid', COL.good), say(a.X(low) + 5, a.Y(22_000) + 15, `below ${usd(Math.round(low / 1000) * 1000)}`, COL.good),
        say(a.X(cliff) - 5, a.Y(15_000), 'the cliff', COL.bad, 'end'), say(a.X(cliff) - 5, a.Y(15_000) + 15, usd(cliff), COL.bad, 'end'),
      ];
    },
  },
  // Lesson 12: the federal tax on the next $1,000 for a couple over 65, with and without Social Security.
  torpedo: {
    label: 'Federal tax on the next $1,000 of IRA withdrawals for a couple over 65, with $50,000 of Social Security and without',
    axes: { xmin: 0, xmax: 100_000, ymin: 0, ymax: 0.3, xticks: [0, 25_000, 50_000, 75_000, 100_000], yticks: [0, 0.1, 0.2, 0.3], xfmt: k, yfmt: (v) => pct(v, 0), ylabel: 'Tax on the next $1,000, a couple over 65', xlabel: 'IRA withdrawals in a year' },
    draw: (a, o) => {
      const ss = num(o.ss, 50_000);
      const who = { status: 'joint' as const, over65: 2 };
      const step = 1000;
      const rates = (s: number): [number, number][] => Array.from({ length: 100 }, (_, i) => [i * step, marginalRate({ pretax: i * step, ss: s }, 'pretax', who, step)]);
      const withSS = runsOf(rates(ss), step);
      // The torpedo: the widest run taxed above the bracket it sits in.
      const peak = withSS.filter((r) => r[2] > 0.15).reduce((m, r) => (r[1] - r[0] > m[1] - m[0] ? r : m));
      return [
        ...a.inked(withSS, COL.tax),
        a.path(stepsOf(withSS), deep(COL.tax), 1.6),
        a.path(stepsOf(runsOf(rates(0), step)), INK, 1.4, '4 3'),
        say(a.X(peak[1]) + 6, a.Y(peak[2]) + 4, `${pct(peak[2], 0)}: the torpedo`, COL.tax),
        say(a.X(0) + 6, a.Y(0.27), `engraved: with ${k(ss)} of`, COL.tax), say(a.X(0) + 6, a.Y(0.27) + 15, 'Social Security', COL.tax),
        soft(a.X(0) + 6, a.Y(0.27) + 30, 'dashed: none'),
      ];
    },
  },
  // Lesson 13: the benefit formula, its slices and bend points.
  pia: {
    label: 'The monthly Social Security benefit at full retirement age by average indexed monthly earnings, with its two bend points',
    axes: { xmin: 0, xmax: 15_000, ymin: 0, ymax: 4_500, xticks: [0, 5_000, 10_000, 15_000], yticks: [0, 1_500, 3_000, 4_500], xfmt: (v) => `$${(v / 1000).toFixed(0)}k`, yfmt: (v) => `$${v.toLocaleString('en-US')}`, ylabel: 'Monthly benefit at 67', xlabel: 'AIME, average indexed monthly earnings' },
    draw: (a) => {
      const [b1, b2] = RULES.socialSecurity.bendPoints;
      const [f1, f2, f3] = RULES.socialSecurity.factors;
      const pts: Pt[] = [[0, 0], [b1, pia(b1)], [b2, pia(b2)], [15_000, pia(15_000)]];
      const mid = (p: number, q: number) => (a.X(p) + a.X(q)) / 2;
      return [
        a.post(b1, INK), a.post(b2, INK),
        a.path(pts, COL.ss),
        say(a.X(b1) + 4, a.Y(4_300), `$${b1.toLocaleString('en-US')}`, INK), say(a.X(b2) + 4, a.Y(4_300), `$${b2.toLocaleString('en-US')}`, INK),
        say(a.X(b1) + 6, a.Y(pia(b1)) + 18, pct(f1, 0), COL.ss),
        say(mid(b1, b2), a.Y(pia((b1 + b2) / 2)) - 12, pct(f2, 0), COL.ss, 'middle'),
        say(mid(b2, 15_000), a.Y(pia((b2 + 15_000) / 2)) - 12, pct(f3, 0), COL.ss, 'middle'),
      ];
    },
  },
  // Portugal branch: tax on IRA withdrawals in Portugal and the US, for a couple.
  portugal: {
    label: 'Income tax on a year’s IRA withdrawals for a couple filing jointly, in Portugal and in the US',
    axes: { xmin: 0, xmax: 150_000, ymin: 0, ymax: 45_000, xticks: [0, 50_000, 100_000, 150_000], yticks: [0, 15_000, 30_000, 45_000], xfmt: k, yfmt: k, ylabel: 'Income tax, a couple filing jointly', xlabel: 'IRA and 401(k) withdrawals in a year' },
    draw: (a) => {
      const xs = Array.from({ length: 151 }, (_, i) => i * 1000);
      const at = 60_000;
      return [
        a.path(xs.map((x) => [x, usPensionTax(x, true)]), INK, 2),
        a.path(xs.map((x) => [x, ptPensionTaxUsd(x, true)]), COL.portugal),
        a.dot(at, ptPensionTaxUsd(at, true), COL.portugal), a.dot(at, usPensionTax(at, true), INK),
        say(a.X(at) - 6, a.Y(ptPensionTaxUsd(at, true)) - 6, `Portugal ${usd(Math.round(ptPensionTaxUsd(at, true) / 100) * 100)}`, COL.portugal, 'end'),
        say(a.X(at) - 6, a.Y(usPensionTax(at, true)) - 6, `US ${usd(usPensionTax(at, true))}`, INK, 'end'),
        soft(a.X(150_000) - 2, a.Y(usPensionTax(150_000, true)) - 10, 'US federal', { anchor: 'end' }),
      ];
    },
  },
  // Washington branch: the state estate tax on a couple, one exclusion used or both.
  estate: {
    label: 'Washington estate tax on a couple’s estate after both deaths, leaving everything to the survivor or using a trust at the first death',
    axes: { xmin: 3_000_000, xmax: 12_000_000, ymin: 0, ymax: 1_600_000, xticks: [3_000_000, 6_000_000, 9_000_000, 12_000_000], yticks: [0, 500_000, 1_000_000, 1_500_000], xfmt: k, yfmt: k, ylabel: 'Washington estate tax, both deaths', xlabel: 'the couple’s estate, deaths from July 2026' },
    draw: (a) => {
      const xs = Array.from({ length: 91 }, (_, i) => 3_000_000 + i * 100_000);
      const all = (e: number) => coupleEstate(e, false).second;
      const both = (e: number) => { const c = coupleEstate(e, true); return c.first + c.second; };
      return [
        a.path(xs.map((e) => [e, all(e)]), COL.tax), a.path(xs.map((e) => [e, both(e)]), COL.good),
        a.dot(6_000_000, all(6_000_000), COL.tax),
        say(a.X(6_000_000) + 8, a.Y(all(6_000_000)) + 16, `${k(all(6_000_000))} at $6M`, COL.tax),
        say(a.X(9_000_000) - 6, a.Y(all(9_000_000)) - 8, 'all to the survivor', COL.tax, 'end'),
        say(a.X(12_000_000) - 2, a.Y(both(12_000_000)) + 20, 'a trust at the first death', COL.good, 'end'),
      ];
    },
  },
  // Equity branch: the AMT a couple owes on top of regular tax, by the ISO spread exercised.
  amt: {
    label: 'The alternative minimum tax a couple with $300,000 of wages owes on top of their regular tax, by the incentive option spread they exercise',
    axes: { xmin: 0, xmax: 150_000, ymin: 0, ymax: 40_000, xticks: [0, 50_000, 100_000, 150_000], yticks: [0, 10_000, 20_000, 30_000, 40_000], xfmt: k, yfmt: k, ylabel: 'AMT on top of regular tax, $300k wages', xlabel: 'incentive option spread at exercise' },
    draw: (a, o) => {
      const wages = num(o.wages, 300_000);
      const f = (s: number) => amt(wages, s, 'joint').amt;
      const xs = Array.from({ length: 151 }, (_, i) => i * 1000);
      const free = xs.find((s) => f(s) > 0) ?? 0;
      return [
        a.path(xs.map((s) => [s, f(s)]), COL.tax),
        a.dot(free, 0, COL.tax), a.dot(100_000, f(100_000), COL.tax),
        say(a.X(free) + 2, a.Y(0) - 10, `none to about ${k(Math.floor(free / 5000) * 5000)}`, COL.tax),
        say(a.X(100_000) - 6, a.Y(f(100_000)) - 8, `${k(f(100_000))} at ${k(100_000)}`, COL.tax, 'end'),
      ];
    },
  },
  // Shapes branch: the coast number, the balance that grows to the target alone.
  coast: {
    label: 'The coast number by age: the balance that grows to $1.5 million at 60 by itself, at a 5 percent real return',
    axes: { xmin: 30, xmax: 60, ymin: 0, ymax: 1_600_000, xticks: [30, 40, 50, 60], yticks: [0, 500_000, 1_000_000, 1_500_000], yfmt: k, ylabel: 'Coast number for $1.5M at 60', xlabel: 'age' },
    draw: (a, o) => {
      const target = num(o.target, 1_500_000);
      const r = num(o.r, 0.05);
      const f = (age: number) => target / (1 + r) ** (60 - age);
      const xs = Array.from({ length: 31 }, (_, i) => 30 + i);
      return [
        a.path(xs.map((x) => [x, f(x)]), COL.balance),
        a.dot(40, f(40), COL.balance), a.dot(60, target, COL.balance),
        say(a.X(40) - 4, a.Y(f(40)) - 12, `${k(f(40))} at 40`, COL.balance, 'end'),
        say(a.X(60) - 8, a.Y(target) + 4, `${k(target)} at 60`, COL.balance, 'end'),
      ];
    },
  },
};

const chart: PlateDrawing = (o) => {
  if (o.chart === 'scale') return bars(o);
  const m = MODELS[str(o.model)];
  if (!m) throw new Error(`No chart model ${str(o.model)}`);
  const h = m.h ?? 262;
  const art = ground(h, m.label);
  const a = axes({ x: 50, y: 34, w: R - 50 - 6, h: h - 34 - 50, ...m.axes });
  art.svg.append(...a.parts.map((p) => fix(p)), ...m.draw(a, o));
  return art.node;
};

/** The chart's title starts at the course's left edge for a 400 wide drawing; here at this one's. */
function fix(p: SVGElement): SVGElement {
  if (p.tagName === 'text' && p.getAttribute('x') === '12.0') p.setAttribute('x', String(L));
  return p;
}

/**
 * A lesson's scale comparison (its "scale" chart's options: `title`, `items`
 * of `label`, `value`, `says`, `color`), drawn as the course's ledger of bars,
 * the name over each bar and the amount at its end.
 */
function bars(o: Obj): Element {
  const items = list(o.items);
  const most = Math.max(1, ...items.map((i) => num(i.value, 0)));
  // A round end to the scale, so its middle mark is round too.
  const unit = 10 ** Math.floor(Math.log10(most));
  const max = unit * ([1, 1.2, 1.5, 2, 3, 4, 5, 6, 8, 10].find((f) => f * unit >= most) ?? 10);
  const step = 44;
  const top = 46;
  const h = top + (items.length - 1) * step + 22 + 44;
  const art = ground(h, `${str(o.title)}: ${items.map((i) => `${str(i.label)} ${str(i.says)}`).join('; ')}`);
  const euros = str(o.unit).startsWith('euro');
  const money = (v: number) => (euros ? `€${Math.round(v / 1000)}k` : k(v));
  art.svg.append(ink(L, 20, str(o.title)), ...ledgerRows(items.map((i) => ({
    name: str(i.label),
    slips: [{ value: num(i.value, 0), color: color(i.color, LOOK.color.soft) }],
    say: str(i.says),
    color: color(i.color, INK),
  })), { top, max, step, wide: 236, money }));
  return art.node;
}

// ---- stack ------------------------------------------------------------------

/**
 * A federal return from the bottom, counted in income before the standard
 * deduction: the ordinary brackets and the gains bands across the top, each
 * engraved by its rate, and below them a bar for each row of `blocks`
 * (`{ amount, color, label, gains }`), gains stacked after ordinary income.
 */
const stack: PlateDrawing = (o) => {
  const status = (str(o.status) === 'single' ? 'single' : 'joint') as Status;
  const fed = RULES.federal;
  const ded = fed.standardDeduction[status];
  const max = num(o.max, 250_000);
  const rows = list(o.rows);
  const [x0, x1] = [L, R];
  const X = (v: number) => x0 + (Math.min(v, max) / max) * (x1 - x0);
  const band = 26;
  const top = 34;
  const gains = o.gains !== false;
  const rowTop = top + (gains ? 2 : 1) * (band + 22) + 10;
  const h = rowTop + rows.length * 50 + 46;
  const art = ground(h, str(o.label, 'A federal return, from the bottom'));
  const out: SVGElement[] = [];
  const strip = (y: number, name: string, runs: [number, number, number][]) => {
    out.push(soft(x0, y - 6, name, { edge }));
    for (const [p, q, r] of runs) {
      if (X(q) - X(p) < 0.5) continue;
      out.push(svg('rect', { x: X(p), y, width: X(q) - X(p), height: band, fill: '#ffffff', opacity: 0.45 }));
      if (r > 0) out.push(engrave(X(p), y, X(q) - X(p), band, COL.tax, Math.min(0.85, r * 2), 0.8));
      out.push(svg('rect', { x: X(p), y, width: X(q) - X(p), height: band, fill: 'none', stroke: deep(COL.tax), 'stroke-width': 0.8 }));
      if (X(Math.min(q, max)) - X(p) > 26) out.push(ink((X(p) + X(Math.min(q, max))) / 2, y + band / 2 + 4.5, pct(r, 0), { anchor: 'middle', edge }));
    }
  };
  const br = fed.brackets[status];
  const ord: [number, number, number][] = [[0, ded, 0], ...br.map(([lo, r], i): [number, number, number] => [ded + lo, i + 1 < br.length ? ded + br[i + 1][0] : max, r])];
  strip(top + 16, 'Ordinary income meets', ord.filter(([p]) => p < max));
  const g0 = ded + fed.gains.zeroTop[status];
  const g1 = ded + fed.gains.fifteenTop[status];
  if (gains) strip(top + 16 + band + 22, 'Long-term gains on top meet', ([[0, g0, 0], [g0, g1, 0.15], [g1, max, 0.2]] as [number, number, number][]).filter(([p]) => p < max));
  for (const [v, c] of (gains ? [[ded, INK], [g0, COL.gains]] : [[ded, INK]]) as [number, string][]) {
    if (v < max) out.push(rule(X(v), top + 10, X(v), h - 30, deep(c), '4 3', 1));
  }
  rows.forEach((r, i) => {
    const y = rowTop + i * 50;
    out.push(ink(x0, y + 4, str(r.name), { edge }));
    if (r.say) out.push(ink(x1, y + 4, str(r.say), { color: deep(COL.tax), edge, anchor: 'end' }));
    let at = 0;
    for (const b of list(r.blocks)) {
      const amount = num(b.amount, 0);
      const c = color(b.color, COL.wages);
      out.push(svg('rect', { x: X(at), y: y + 11, width: X(at + amount) - X(at), height: 20, fill: c }));
      if (b.label && X(at + amount) - X(at) > 50) out.push(ink(X(at) + 6, y + 25, str(b.label), { color: '#ffffff' }));
      at += amount;
    }
  });
  // The scale, in income before the deduction.
  const sy = h - 26;
  out.push(rule(x0, sy, x1, sy, INK, '', 1.1));
  for (const t of (Array.isArray(o.ticks) ? o.ticks.map(Number) : [0, ded, max])) {
    out.push(rule(X(t), sy, X(t), sy + 5, INK, '', 1.1), soft(X(t), sy + 18, k(t), { anchor: t === 0 ? 'start' : t >= max ? 'end' : 'middle' }));
  }
  art.svg.append(ink(x0, 18, str(o.title, status === 'joint' ? 'A married couple’s federal return, 2026' : 'A single person’s federal return, 2026')), ...out);
  return art.node;
};

// ---- table ------------------------------------------------------------------

/**
 * Rows under column heads. A row: `name` (one or two lines), `color` (a
 * palette key for its chip), `cells`. A cell: `text` (one or two lines) and
 * `tone`, the share of tax it stands for, engraved under the words.
 */
const table: PlateDrawing = (o) => {
  const cols = lines(o.cols);
  const rows = list(o.rows);
  const nameW = num(o.nameW, 124);
  const rh = num(o.rowH, 46);
  const head = cols.length ? 44 : 14;
  const notes = lines(o.note);
  const h = head + rows.length * rh + 8 + notes.length * 15 + (notes.length ? 10 : 0);
  const art = ground(h, str(o.label, 'A table'));
  const cw = (R - L - nameW) / Math.max(1, cols.length);
  const out: SVGElement[] = [];
  if (o.title) out.push(ink(L, 18, str(o.title)));
  cols.forEach((c, j) => out.push(soft(L + nameW + j * cw + 6, head - 8, c)));
  rows.forEach((r, i) => {
    const y = head + i * rh;
    out.push(rule(L, y, R, y, INK, '', i ? 0.4 : 1.2));
    const c = color(r.color, LOOK.color.soft);
    out.push(svg('rect', { x: L, y: y + 8, width: 6, height: rh - 16, fill: c }));
    const nl = lines(r.name);
    nl.forEach((t, n) => out.push(ink(L + 13, y + rh / 2 + 4.5 + (n - (nl.length - 1) / 2) * 15, t)));
    list(r.cells).forEach((cell, j) => {
      const x = L + nameW + j * cw;
      const tone = num(cell.tone, 0);
      if (tone > 0) out.push(engrave(x + 2, y + rh - 9, cw - 4, 6, COL.tax, Math.min(0.85, tone), 0.8));
      const tl = lines(cell.text);
      tl.forEach((t, n) => out.push((cell.strong ? ink : soft)(x + 6, y + rh / 2 + (n - (tl.length - 1) / 2) * 14, t, { color: cell.strong ? deep(color(cell.color)) : INK })));
    });
  });
  const end = head + rows.length * rh;
  out.push(rule(L, end, R, end, INK, '', 1.2));
  notes.forEach((t, n) => out.push(soft(L, end + 22 + n * 15, t)));
  art.svg.append(...out);
  return art.node;
};

// ---- spans ------------------------------------------------------------------

/**
 * Rows of spans on one axis (`from`, `to`, `ticks` with their words in
 * `tickWords`, `unit` under it). A row: `name`, `spans` (`from`, `to`,
 * `color`, `dash` for waiting rather than doing, `tone` for a lighter fill),
 * `dots` (points on the axis). `marks` are dashed lines down the whole plate.
 */
const spans: PlateDrawing = (o) => {
  const from = num(o.from, 0);
  const to = num(o.to, 10);
  const rows = list(o.rows);
  const rh = num(o.rowH, 40);
  const top = o.title ? 34 : 14;
  const h = top + rows.length * rh + 52;
  const art = ground(h, str(o.label, 'What happens when'));
  const X = (v: number) => L + ((v - from) / (to - from)) * (R - L);
  const out: SVGElement[] = [];
  if (o.title) out.push(ink(L, 18, str(o.title)));
  const floor = top + rows.length * rh + 6;
  for (const m of list(o.marks)) {
    const x = X(num(m.at, from));
    const c = color(m.color);
    out.push(rule(x, top - 4, x, floor, deep(c), '4 3', 1));
  }
  rows.forEach((r, i) => {
    const y = top + i * rh;
    for (const s of list(r.spans)) {
      const c = color(s.color);
      const [a, b] = [X(num(s.from, from)), X(num(s.to, to))];
      if (s.dash) out.push(svg('rect', { x: a, y: y + 20, width: b - a, height: 12, fill: '#ffffff', 'fill-opacity': 0.5, stroke: c, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }));
      else out.push(svg('rect', { x: a, y: y + 20, width: b - a, height: 12, fill: c, 'fill-opacity': num(s.tone, 1) }));
    }
    for (const d of list(r.dots)) out.push(svg('circle', { cx: X(num(d.at, from)), cy: y + 26, r: 4.4, fill: color(d.color), stroke: '#ffffff', 'stroke-width': 1.4 }));
    const nx = r.nameAt === undefined ? L : X(num(r.nameAt, from));
    const anchor = (str(r.anchor) || 'start') as 'start' | 'middle' | 'end';
    out.push(ink(nx, y + 14, str(r.name), { edge, anchor, ...(r.color ? { color: deep(color(r.color)) } : {}) }));
  });
  out.push(rule(L, floor, R, floor, INK, '', 1.2));
  const words = (o.tickWords ?? {}) as Record<string, string>;
  for (const t of (Array.isArray(o.ticks) ? o.ticks.map(Number) : [from, to])) {
    const x = X(t);
    out.push(rule(x, floor, x, floor + 5, INK, '', 1.1), soft(x, floor + 18, words[String(t)] ?? String(t), { anchor: x < L + 10 ? 'start' : x > R - 10 ? 'end' : 'middle' }));
  }
  if (o.unit) out.push(soft(R, floor + 36, str(o.unit), { anchor: 'end' }));
  art.svg.append(...out);
  return art.node;
};

// ---- still ------------------------------------------------------------------

const STILLS: Record<string, () => { node: HTMLElement }> = {
  'rules-table': rulesTableStill,
  lifetime: lifetimeStill,
  'rate-out': rateOutStill,
};

/**
 * Lets a still drawn `w` wide keep its words at 11 px or more on a phone,
 * where its own sheet would let them shrink a little below.
 */
function legible(node: Element, w: number): Element {
  const drawing = node.querySelector('svg');
  if (!drawing) return node;
  const g = svg('g');
  g.append(...Array.from(drawing.childNodes));
  drawing.append(g);
  const fit = () => {
    const cw = (node as HTMLElement).clientWidth;
    if (!cw) return;
    const scale = cw / w;
    const usual = Math.min(1.04, (11.5 + Math.max(0, Math.min(1, (cw - 366) / 330)) * 3) / (12.5 * scale));
    g.style.setProperty('--type', Math.max(usual, 11.2 / (12.5 * scale)).toFixed(3));
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(node);
  return node;
}

/** Lesson 2's table of success rates, redrawn to this plate's width: red engraving is the share of starts that ran out. */
function successTable(): Element {
  const { rates, shares, cells } = successGrid(30);
  const [x0, y0, cw, ch] = [62, 56, (R - 62) / rates.length, 30];
  const h = y0 + shares.length * ch + 30;
  const art = ground(h, 'Share of 30-year starts from 1871 to 1993 that lasted, by withdrawal rate and share in shares');
  const out: SVGElement[] = [ink(L, 20, 'Share of 30-year starts that lasted'), soft(L, 44, 'shares'), soft(R, 20, 'withdrawal', { anchor: 'end' })];
  rates.forEach((r, j) => out.push(ink(x0 + j * cw + cw / 2, 44, pct(r, 1), { anchor: 'middle' })));
  shares.forEach((sh, i) => {
    const y = y0 + i * ch;
    out.push(ink(L, y + ch / 2 + 4.5, pct(sh, 0)));
    rates.forEach((_, j) => {
      const v = cells[i][j];
      const x = x0 + j * cw;
      out.push(svg('rect', { x, y, width: cw, height: ch, fill: '#ffffff', opacity: 0.45 }));
      if (v < 1) out.push(engrave(x, y + 19, cw, ch - 19, COL.bad, 1 - v, 0.9));
      out.push(svg('rect', { x, y, width: cw, height: ch, fill: 'none', stroke: INK, 'stroke-width': 0.8 }), ink(x + cw / 2, y + 14, `${Math.round(v * 100)}%`, { anchor: 'middle' }));
    });
  });
  out.push(soft(L, h - 10, 'Red lines: the closer, the more starts ran out'));
  art.svg.append(...out);
  return art.node;
}

const still: PlateDrawing = (o) => {
  if (str(o.still) === 'success-grid') return successTable();
  const make = STILLS[str(o.still)];
  if (!make) throw new Error(`No still called ${str(o.still)}`);
  const { node } = make();
  return legible(node.querySelector('.fig-drawing') ?? node, 400);
};

/** Every plate drawing, by the id a lesson's "plate" names in "draw". */
export const PLATES: Readonly<Record<string, PlateDrawing>> = { chart, stack, table, spans, still };
