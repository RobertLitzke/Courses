// Branch T, taxable-account craft: which account should hold the bonds and
// which the shares; and what $1 million left in each kind of account is
// worth to an heir.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { COL, figure, k, pct, slider } from './kit';
import { bar, key, LEFT, RIGHT, rows, rule } from './ledger';
import { INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const { ink, soft } = LOOK;
const edge = LOOK.paper[0];

/** Returns for the location model: shares pay dividends and grow; bonds pay interest. */
export const LOCATION = { dividend: 0.02, growth: 0.05, bond: 0.045 };

/** The federal brackets a household might be in, with its rate on qualified dividends and long-term gains. */
export const BRACKETS: readonly { name: string; ordinary: number; qualified: number }[] = [
  { name: '12%', ordinary: 0.12, qualified: 0 },
  { name: '22%', ordinary: 0.22, qualified: 0.15 },
  { name: '24%', ordinary: 0.24, qualified: 0.15 },
  { name: '32%', ordinary: 0.32, qualified: 0.15 },
];

/**
 * After-tax value after `years` of equal amounts in a taxable and a pre-tax
 * account, half the whole in shares and half in bonds, with the bonds in the
 * pre-tax account (`bondsSheltered`) or the shares there. Everything is sold
 * or withdrawn at the end at the same rates.
 */
export function located(years: number, each: number, ordinary: number, qualified: number, bondsSheltered: boolean): number {
  const { dividend, growth, bond } = LOCATION;
  let taxable = each;
  let basis = each;
  let pretax = each;
  for (let y = 0; y < years; y++) {
    if (bondsSheltered) {
      const d = taxable * dividend * (1 - qualified);
      taxable = taxable * (1 + growth) + d;
      basis += d;
      pretax *= 1 + bond;
    } else {
      taxable *= 1 + bond * (1 - ordinary);
      basis = taxable;
      pretax *= 1 + dividend + growth;
    }
  }
  return taxable - (taxable - basis) * qualified + pretax * (1 - ordinary);
}

export interface Pot { bonds: number; shares: number; tax: number }

/**
 * The same model with `share` of the bonds in the IRA and the rest in the
 * taxable account, shares filling what is left of each: what every pot leaves
 * after `years`, and the tax taken at the end. `located` is this at 1 and at 0.
 */
export function pots(years: number, each: number, ordinary: number, qualified: number, share: number): { ira: Pot; taxable: Pot; total: number } {
  const { dividend, growth, bond } = LOCATION;
  const grown = (r: number) => (1 + r) ** years;
  // In the IRA everything grows untaxed and is taxed as income on the way out.
  const [iraBonds, iraShares] = [each * share * grown(bond), each * (1 - share) * grown(dividend + growth)];
  // In the taxable account the interest is taxed every year, and the shares' growth once, when they are sold.
  const txBonds = each * (1 - share) * grown(bond * (1 - ordinary));
  let [value, basis] = [each * share, each * share];
  for (let y = 0; y < years; y++) {
    const d = value * dividend * (1 - qualified);
    value = value * (1 + growth) + d;
    basis += d;
  }
  const gainTax = (value - basis) * qualified;
  const ira = { bonds: iraBonds * (1 - ordinary), shares: iraShares * (1 - ordinary), tax: (iraBonds + iraShares) * ordinary };
  const taxable = { bonds: txBonds, shares: value - gainTax, tax: gainTax };
  return { ira, taxable, total: ira.bonds + ira.shares + taxable.bonds + taxable.shares };
}

/** Millions to the nearest ten thousand, where the difference is what counts. */
const fine = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : k(v));

/**
 * What the reader should be able to feel: the same funds end as a larger pile
 * when each sits in the right account, and the gain is a slice of the pile, not
 * a multiple of it. The text has said which way round is right, so the reader
 * swaps the bonds from end to end in two brackets and finds where it matters more.
 */
export const locationFigure = figure(['location'], (_ctx, t) => {
  const f = LOOK.frame(W, 296, 5);
  const g = svg('g');
  f.svg.append(g);
  let years = 30;
  let b = 1;
  let share = 0.5;
  /** The brackets tried with all the bonds in the IRA and with none, over these years. */
  const ends = [new Set<number>(), new Set<number>()];
  const weighed = () => [...ends[0]].filter((x) => ends[1].has(x));
  /** The largest pile the reader has made at these years and this bracket. */
  let tide = { of: '', v: 0 };
  const paint = () => {
    const { ordinary, qualified } = BRACKETS[b];
    const p = pots(years, 500_000, ordinary, qualified, share);
    const of = `${years}:${b}`;
    if (tide.of !== of) tide = { of, v: 0 };
    tide.v = Math.max(tide.v, p.total);
    // One scale for every placement: the largest account there could be, or the largest total.
    const max = Math.max(...[0, 1].map((x) => { const q = pots(years, 500_000, ordinary, qualified, x); return Math.max(q.total, q.ira.shares + q.ira.tax, q.taxable.shares + q.taxable.tax); }));
    const wide = 376;
    const half = 182;
    const today = (x: number, name: string, bonds: number) => [
      ink(x, 41, name),
      ...bar(x, 48, 22, [{ value: bonds, color: COL.bonds }, { value: 1 - bonds, color: COL.stocks }], half),
      ...(bonds > 0.3 ? [ink(x + 7, 63.5, bonds > 0.6 ? `bonds ${k(bonds * 500_000)}` : 'bonds', { color: INK })] : []),
      ...(bonds < 0.7 ? [ink(x + half - 7, 63.5, bonds < 0.4 ? `shares ${k((1 - bonds) * 500_000)}` : 'shares', { anchor: 'end', color: '#ffffff' })] : []),
    ];
    const later = (y: number, name: string, q: Pot) => [
      ink(LEFT, y, name, { edge }),
      ...bar(LEFT, y + 6, 20, [{ value: q.bonds, color: COL.bonds }, { value: q.shares, color: COL.stocks }, { value: q.tax, color: COL.tax, rate: 0.3 }], wide / max),
    ];
    const end = LEFT + (p.total / max) * wide;
    redraw(g,
      ink(LEFT, 21, 'Today: $500,000 in each account'),
      ...today(LEFT, 'Traditional IRA', share), ...today(RIGHT - half, 'Taxable account', 1 - share),
      rule(LEFT, 84, RIGHT, 84, INK, '', 0.6),
      ink(LEFT, 103, `After ${years} years, on a smaller scale`),
      ...later(125, 'Traditional IRA', p.ira), ...later(170, 'Taxable account', p.taxable),
      ink(LEFT, 218, 'Theirs to spend, both together'),
      ...bar(LEFT, 224, 24, [{ value: p.total, color: COL.balance }], wide / max),
      ink(LEFT + 9, 241, fine(p.total), { as: 'title', color: '#ffffff' }),
      ...(tide.v > p.total * 1.0005 ? [rule(LEFT + (tide.v / max) * wide, 219, LEFT + (tide.v / max) * wide, 253, INK, '4 3', 1.6), ink(Math.min(RIGHT, end) - 7, 241, `${k(tide.v - p.total)} short of your best`, { anchor: 'end', color: '#ffffff' })] : []),
      ...key(270, [[LEFT, { text: 'lost to tax at the end', color: COL.tax, lines: true }]]), soft(RIGHT, 270, `${BRACKETS[b].name} bracket`, { anchor: 'end' }),
      soft(LEFT, 288, 'Shares return 7% a year, 2% of it dividends; bonds 4.5%.'),
    );
    const gain = (x: number) => pots(years, 500_000, BRACKETS[x].ordinary, BRACKETS[x].qualified, 1).total / pots(years, 500_000, BRACKETS[x].ordinary, BRACKETS[x].qualified, 0).total - 1;
    if (share === 0 || share === 1) ends[share].add(b);
    const both = weighed();
    f.readout.textContent = both.length >= 2 && (share === 0 || share === 1)
      ? `They keep ${fine(p.total)} with ${share ? 'all' : 'none'} of the bonds in the IRA. What the right placement added over ${years} years: ${both.sort((x, y) => x - y).map((x) => `${pct(gain(x), 1)} in the ${BRACKETS[x].name} bracket`).join(', ')}.`
      : share === 1
      ? `All the bonds are in the IRA, and this is the largest pile the ${BRACKETS[b].name} bracket allows: ${fine(p.total)}, ${pct(gain(b), 1)} more than with the shares there. `
        + (qualified === 0 ? 'Here the shares’ dividends and gains are taxed at 0 in the taxable account.' : 'The interest is sheltered, and the shares’ growth waits, at a lower rate.')
      : `With ${share ? k(share * 500_000) : 'none'} of the bonds in the IRA, they keep ${fine(p.total)} after tax. `
        + (share < 0.5 ? 'In the taxable account the bonds’ interest is taxed every year at the full ordinary rate.' : 'The same funds, in the same amounts, are in both accounts together. Only their places change.');
    if (both.length >= 2) t.done();
  };
  const sB = slider('Bonds held in the IRA', 0, 1, 0.1, share, (v) => k(v * 500_000), (v) => { share = Math.round(v * 10) / 10; paint(); }, 'bonds');
  const chips = pick(BRACKETS.map((x) => `${x.name} bracket`), b, (i) => { b = i; paint(); });
  const sY = slider('Years', 5, 40, 1, years, (v) => `${v} years`, (v) => { years = v; ends.forEach((x) => x.clear()); paint(); }, 'balance');
  f.controls.append(sB.node, chips.node, sY.node);
  paint();
  return f.node;
});

/** What $1 million left in each kind of account is worth to an heir with these rates. */
export function inherited(ordinary: number, qualified: number): [string, string, number][] {
  return [
    ['Roth IRA', 'withdrawn untaxed', 1_000_000],
    ['Taxable, held to death', 'basis steps up', 1_000_000],
    ['Taxable, given in life', '$300k basis carries over', 1_000_000 - 700_000 * qualified],
    ['Traditional IRA', 'taxed as income', 1_000_000 * (1 - ordinary)],
  ];
}

/** What the reader should be able to work out: which accounts are worth most to an heir, and which to leave to a charity, which pays no income tax. */
export const heirsFigure = figure(['heirs'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 4);
  const g = svg('g');
  f.svg.append(g);
  let b = 3;
  const seen = new Set<number>();
  const rates = [...BRACKETS, { name: '37%', ordinary: 0.37, qualified: 0.2 }];
  const paint = () => {
    const { ordinary, qualified } = rates[b];
    redraw(g,
      ink(LEFT, 21, `$1 million left to an heir in the ${rates[b].name} bracket`),
      ...rows(inherited(ordinary, qualified).map(([name, sub, v]) => {
        const color = name.startsWith('Roth') ? COL.roth : name.startsWith('Taxable') ? COL.taxable : COL.pretax;
        return { name, sub, say: '', inside: k(v), slips: [{ value: v, color }, { value: 1_000_000 - v, color: COL.tax, rate: 1 - v / 1_000_000 }] };
      }), { top: 45, max: 1_000_000, step: 45, wide: RIGHT - LEFT, scale: false }),
      ...key(233, [[LEFT, { text: 'lost to income tax', color: COL.tax, lines: true }]]),
      soft(LEFT, 251, 'To a charity, every account is worth the full $1 million.'),
    );
    seen.add(b);
    f.readout.textContent = `The same million is worth ${k(1_000_000 * (1 - ordinary))} to this heir as a traditional IRA and the full $1M as a Roth or as shares held until death. `
      + 'Leave the pre-tax money to charity and the rest to people, and nobody pays the income tax.';
    if (seen.size >= 2) t.done();
  };
  const chips = pick(rates.map((x) => x.name), b, (i) => { b = i; paint(); });
  f.controls.append(chips.node);
  paint();
  return f.node;
});
