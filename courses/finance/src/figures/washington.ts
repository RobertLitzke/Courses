// Branch W, Washington: the state's tax on a year's long-term gains beside the
// federal tax on them; and its estate tax on a couple, with and without a
// trust at the first death.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { RULES } from '../engine/rules';
import { federalTax, washingtonEstate, washingtonGains } from '../engine/tax';
import { COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { bar, LEFT, named, RIGHT, rows, type Slip } from './ledger';
import { INK, LOOK } from './look';
import { pick } from './plot';

const W = 400;
const WIDE = RIGHT - LEFT;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];
const WA = RULES.washington;

const roundUp = (v: number, step: number) => Math.max(step, Math.ceil(v / step) * step);

/**
 * What the reader should be able to work out: Washington taxes only what is
 * over its deduction, so its share of the whole gain is small until gains are large.
 */
export const waGainsFigure = figure(['wa-gains'], (_ctx, t) => {
  const f = LOOK.frame(W, 264, 4);
  const g = svg('g');
  f.svg.append(g);
  let gains = 400_000;
  const seen = new Set<string>();
  const paint = () => {
    const fed = federalTax({ gains }, { status: 'joint' }).total;
    const wa = washingtonGains(gains);
    const max = roundUp(Math.max(fed, wa), 50_000);
    const { deduction, rate, topRate, topAbove } = WA.capitalGains;
    const per = gains ? WIDE / gains : 0;
    const known = open();
    const free = Math.min(gains, deduction);
    const at7 = Math.min(topAbove, gains - free);
    const parts: SVGElement[] = [
      ink(LEFT, 21, `A couple’s ${usd(gains)} of gains on shares, no other income`),
      svg('rect', { x: LEFT, y: 30, width: gains ? WIDE : 0, height: 22, fill: COL.gains }),
    ];
    if (known && gains) {
      parts.push(...bar(LEFT, 52, 14, [{ value: free, color: COL.tax, rate: 0 }, { value: at7, color: COL.tax, rate }, { value: gains - free - at7, color: COL.tax, rate: topRate }], per),
        svg('rect', { x: LEFT, y: 52, width: free * per, height: 14, fill: 'none', stroke: INK, 'stroke-width': 1 }));
      parts.push(soft(LEFT, 81, gains > deduction ? `${k(deduction)} deducted` : `all under the ${k(deduction)} deduction`));
      if (at7 > 0) {
        const mid = LEFT + (free + at7 / 2) * per;
        parts.push(ink(gains - free - at7 > 0 ? Math.max(150, mid) : RIGHT, 81, pct(rate, 0) + (gains - free - at7 > 0 ? '' : ' to Washington'), { anchor: gains - free - at7 > 0 ? 'middle' : 'end', color: deep(COL.tax) }));
      }
      if (gains - free - at7 > 0) parts.push(ink(RIGHT, 81, pct(topRate, 1), { anchor: 'end', color: deep(COL.tax) }));
    }
    const tax = (name: string, sub: string, v: number) => ({ name, sub, color: COL.tax, slips: [{ value: v, color: COL.tax, rate: gains ? v / gains : 0 }], say: `${usd(v)}, ${pct(gains ? v / gains : 0, 1)}` });
    redraw(g, ...parts,
      ...rows([
        tax('Federal', '0, 15 and 20%, and the 3.8% investment tax', fed),
        tax('Washington', `7%, and 9.9% above ${k(deduction + topAbove)}`, wa),
      ], { top: 106, max, step: 52, wide: 270, open: known }),
      soft(LEFT, 250, 'Percentages at the bars are shares of the whole gain.'),
    );
    if (!known) return;
    seen.add(gains <= WA.capitalGains.deduction ? 'under' : 'over');
    f.readout.textContent = gains <= WA.capitalGains.deduction
      ? `Below Washington's deduction of ${usd(WA.capitalGains.deduction)}, the state takes nothing. The federal tax is ${usd(fed)}.`
      : `Washington takes ${usd(wa)}, ${pct(wa / gains, 1)} of the whole gain, because the first ${usd(WA.capitalGains.deduction)} is deducted. The federal tax is ${usd(fed)}.`;
    if (seen.size >= 2) t.done();
  };
  const sG = slider('Long-term gains in the year', 0, 2_000_000, 10_000, gains, k, (v) => { gains = v; paint(); }, 'gains');
  f.controls.append(sG.node);
  const open = guessFirst(t, f, {
    ask: 'A Seattle couple sells shares in 2026 for a long-term gain of $400,000. Roughly how much is Washington’s capital gains tax?',
    options: ['Nothing', 'About $8,500', 'About $28,000'],
    answer: 1,
    sliders: [sG],
    after: () => paint(),
  });
  paint();
  return f.node;
});

/** Washington estate tax on a couple's estate at the two deaths, without and with a trust holding one exclusion's worth at the first. */
export function coupleEstate(estate: number, trust: boolean): { first: number; second: number } {
  const ex = WA.estate.exclusion;
  if (!trust) return { first: 0, second: washingtonEstate(estate) };
  const sheltered = Math.min(ex, estate);
  return { first: washingtonEstate(sheltered), second: washingtonEstate(estate - sheltered) };
}

/** An estate at the two deaths: what each exclusion covers, solid, and what is taxed, engraved by its average rate. */
export function estateSlips(estate: number, trust: boolean): Slip[] {
  const ex = WA.estate.exclusion;
  const first = Math.min(ex, estate);
  const second = trust ? Math.min(ex, estate - first) : 0;
  const taxed = estate - first - second;
  const { first: a, second: b } = coupleEstate(estate, trust);
  return [{ value: first, color: COL.balance }, { value: second, color: COL.roth }, { value: taxed, color: COL.tax, rate: taxed ? (a + b) / taxed : 0 }];
}

/**
 * What the reader should be able to work out: leaving everything to the
 * survivor wastes one exclusion, which is seen as a missing solid block.
 */
export const waEstateFigure = figure(['wa-estate'], (_ctx, t) => {
  const f = LOOK.frame(W, 236, 4);
  const g = svg('g');
  f.svg.append(g);
  let estate = 6_000_000;
  const tried = new Set<boolean>();
  let trust = false;
  const paint = () => {
    const plain = coupleEstate(estate, false);
    const shelter = coupleEstate(estate, true);
    const known = open();
    const per = WIDE / estate;
    const plan = (y: number, name: string, sub: string, slips: readonly Slip[], tax: number, on: boolean) => {
      const out = [named(LEFT, y, name, sub), ink(RIGHT, y, known ? `tax ${usd(tax)}` : 'tax ?', { as: 'title', anchor: 'end', color: deep(COL.tax) })];
      if (!known) return [...out, svg('rect', { x: LEFT, y: y + 9, width: WIDE, height: 30, fill: COL.balance }), ink(LEFT + 10, y + 28.5, k(estate), { color: '#ffffff' })];
      out.push(...bar(LEFT, y + 9, 30, slips, per));
      let at = LEFT;
      slips.forEach((s, i) => {
        const w = s.value * per;
        const text = [[`${['first', 'second'][i] ?? ''} exclusion ${k(s.value)}`, k(s.value)], [`second exclusion ${k(s.value)}`, k(s.value)], [`taxed ${k(s.value)}`, k(s.value)]][i].find((q) => w > q.length * 7 + 8);
        if (text) out.push(ink(at + w / 2, y + 28.5, text, { anchor: 'middle', ...(i < 2 ? { color: '#ffffff' } : { edge }) }));
        at += w;
      });
      if (on) out.push(svg('rect', { x: LEFT - 2.5, y: y + 6.5, width: WIDE + 5, height: 35, fill: 'none', stroke: INK, 'stroke-width': 2 }));
      return out;
    };
    redraw(g,
      ink(LEFT, 21, `A couple’s ${k(estate)} estate, after both have died`),
      ...plan(56, 'All to the survivor', known ? 'one exclusion used' : '', estateSlips(estate, false), plain.first + plain.second, !trust),
      ...plan(126, 'Trust at first death', known ? 'both used' : '', estateSlips(estate, true), shelter.first + shelter.second, trust),
      soft(LEFT, 205, `Deaths from July 2026: ${k(WA.estate.exclusion)} excluded a person, then`),
      soft(LEFT, 221, '10 to 20% on what is above it. No growth assumed.'),
    );
    if (!known) return;
    tried.add(trust);
    const saved = plain.second - shelter.second - shelter.first;
    f.readout.textContent = trust
      ? `With ${usd(WA.estate.exclusion)} placed in a trust at the first death, the heirs pay ${usd(shelter.first + shelter.second)}, ${usd(saved)} less than leaving everything to the survivor.`
      : `Leaving everything to the survivor wastes the first exclusion: the heirs pay ${usd(plain.second)} at the second death.`;
    if (tried.size >= 2) t.done();
  };
  const chips = pick(['All to the survivor', 'Trust at first death'], 0, (i) => { trust = i === 1; paint(); });
  const sE = slider('The couple’s estate', 1_000_000, 15_000_000, 250_000, estate, k, (v) => { estate = v; paint(); }, 'balance');
  f.controls.append(chips.node, sE.node);
  const open = guessFirst(t, f, {
    ask: 'A Washington couple owns $6 million, house and retirement accounts included. Each leaves everything to the other, and the survivor to their children. Roughly what Washington estate tax do the children pay?',
    options: ['Nothing: $6 million is two exclusions', 'About $390,000', 'About $1.2 million'],
    answer: 1,
    sliders: [sE],
    buttons: chips.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
