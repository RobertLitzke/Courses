// Branch W, Washington: the state's tax on a year's long-term gains beside the
// federal tax on them; and its estate tax on a couple, with and without a
// trust at the first death.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { RULES } from '../engine/rules';
import { federalTax, washingtonEstate, washingtonGains } from '../engine/tax';
import { asked, COL, figure, guessFirst, k, lock, lockIn, pct, slider, usd, verdict } from './kit';
import { bar, LEFT, named, RIGHT, rows, rule } from './ledger';
import { engrave, INK, LOOK } from './look';
import { pick, toggles } from './plot';

const W = 400;
const WIDE = RIGHT - LEFT;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];
const WA = RULES.washington;

const roundUp = (v: number, step: number) => Math.max(step, Math.ceil(v / step) * step);

/** The year's three sales in the figure: only the first is Washington's to tax. The shares' gain is the reader's to set. */
const SALES = [
  { name: 'Shares', gain: 400_000, no: '' },
  { name: 'The house', gain: 500_000, no: 'exempt: real estate' },
  { name: 'Funds in an IRA', gain: 300_000, no: 'never counted: inside an IRA' },
] as const;
/** The right taps, one bit a sale. */
const COUNTS = 1;

/**
 * What the reader should be able to judge: which of a year's sales Washington's
 * tax can reach, from the rule in the text, and then that even those pay only
 * past a large deduction, so most gains never reach it.
 */
export const waGainsFigure = figure(['wa-gains'], (_ctx, t) => {
  const f = LOOK.frame(W, 304, 4);
  const g = svg('g');
  f.svg.append(g);
  let gains: number = SALES[0].gain;
  let tapped = [false, false, false];
  let known = false;
  const seen = new Set<string>();
  const task = asked(t, 8, 20);
  const paint = () => {
    const fed = federalTax({ gains }, { status: 'joint' }).total;
    const wa = washingtonGains(gains);
    const max = roundUp(Math.max(fed, wa), 50_000);
    const { deduction, rate, topRate, topAbove } = WA.capitalGains;
    const per = WIDE / Math.max(gains, 500_000);
    const free = Math.min(gains, deduction);
    const at7 = Math.min(topAbove, gains - free);
    const top = gains - free - at7;
    const parts: SVGElement[] = [ink(LEFT, 21, 'One couple’s sales this year, and the gain in each')];
    SALES.forEach((s, i) => {
      const y = 32 + i * 42;
      const gain = i ? s.gain : gains;
      const counts = known ? i === 0 : tapped[i];
      parts.push(named(LEFT, y + 10, `${s.name}, ${k(gain)}`, known ? s.no : counts ? 'taxed, you say' : ''));
      if (known && i === 0) {
        // Bare paper up to the deduction, then engraved by the rate.
        parts.push(svg('rect', { x: LEFT, y: y + 16, width: gain * per, height: 9, fill: COL.gains }),
          ...bar(LEFT, y + 25, 9, [{ value: free, color: COL.tax, rate: 0 }, { value: at7, color: COL.tax, rate: rate * 2 }, { value: top, color: COL.tax, rate: topRate * 2 }], per));
        if (gain > deduction) parts.push(rule(LEFT + deduction * per, y + 12, LEFT + deduction * per, y + 39, INK, '', 2));
      } else if (known) parts.push(svg('rect', { x: LEFT, y: y + 16, width: gain * per, height: 18, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.1, 'stroke-dasharray': '4 3' }));
      else {
        parts.push(svg('rect', { x: LEFT, y: y + 16, width: gain * per, height: 18, fill: COL.gains }));
        if (counts) parts.push(engrave(LEFT, y + 16, gain * per, 18, INK, 0.25), svg('rect', { x: LEFT, y: y + 16, width: gain * per, height: 18, fill: 'none', stroke: INK, 'stroke-width': 2 }));
      }
    });
    const tax = (name: string, sub: string, v: number) => ({ name, sub, color: COL.tax, slips: [{ value: v, color: COL.tax, rate: gains ? v / gains : 0 }], say: `${usd(v)}, ${pct(gains ? v / gains : 0, 1)}` });
    redraw(g, ...parts,
      rule(LEFT, 160, RIGHT, 160, INK, '', 0.6),
      ...rows([
        tax('Federal tax on the shares', '', fed),
        tax('Washington’s', known ? `7%, and 9.9% above ${k(deduction + topAbove)}` : '', wa),
      ], { top: 180, max, step: 46, wide: 270, open: known }),
      soft(LEFT, 296, known ? 'Percentages are shares of the whole gain on the shares.' : 'All the gains are long-term.'),
    );
    if (!known) return;
    seen.add(gains <= deduction ? 'under' : 'over');
    f.readout.textContent = gains <= deduction
      ? `The gain stops short of Washington’s deduction of ${usd(deduction)}, so the state takes nothing. The federal tax is ${usd(fed)}.`
      : `The black line is Washington’s deduction, ${usd(deduction)}. Only the gain past it is taxed: ${usd(wa)}, ${pct(wa / gains, 1)} of the whole. The federal tax is ${usd(fed)}.`;
    if (seen.size >= 2) t.done();
  };
  const taps = toggles(SALES.map((s) => s.name), tapped, (on) => { tapped = on; go.disabled = !on.some(Boolean); paint(); });
  const answer = () => {
    if (known) return;
    known = true;
    const mask = tapped.reduce((m, on, i) => m + (on ? 1 << i : 0), 0);
    task.keep(mask);
    const right = mask === COUNTS;
    taps.node.replaceWith(verdict(right, right ? 'You were right: only the shares count.' : `Only the shares count. You chose ${SALES.filter((_, i) => tapped[i]).map((s) => s.name.toLowerCase()).join(' and ')}.`));
    go.remove();
    lock([sG], false);
    paint();
  };
  const go = lockIn('Lock it in', answer);
  go.disabled = true;
  const sG = slider('Gain on the shares', 0, 2_000_000, 10_000, gains, k, (v) => { gains = v; paint(); }, 'gains');
  lock([sG], true);
  f.controls.append(taps.node, go, sG.node);
  f.readout.textContent = 'All three were sold at a gain. Tap each one whose gain Washington’s tax can reach.';
  paint();
  if (typeof task.kept === 'number' && task.kept > 0) {
    const mask = task.kept;
    tapped = SALES.map((_, i) => !!(mask & (1 << i)));
    answer();
  }
  return f.node;
});

/** Washington estate tax on a couple's estate at the two deaths, without and with a trust holding one exclusion's worth at the first. */
export function coupleEstate(estate: number, trust: boolean): { first: number; second: number } {
  const ex = WA.estate.exclusion;
  if (!trust) return { first: 0, second: washingtonEstate(estate) };
  const sheltered = Math.min(ex, estate);
  return { first: washingtonEstate(sheltered), second: washingtonEstate(estate - sheltered) };
}

/**
 * What the reader should be able to see: an exclusion is a tray that only its
 * owner's money can fill, at their death. When everything moves to the survivor
 * the first tray is left empty and the second runs over.
 */
export const waEstateFigure = figure(['wa-estate'], (_ctx, t) => {
  const f = LOOK.frame(W, 280, 4);
  const g = svg('g');
  f.svg.append(g);
  let estate = 6_000_000;
  const tried = new Set<boolean>();
  let trust = false;
  const ex = WA.estate.exclusion;
  const [foot, wide] = [196, 96];
  const [xa, xb] = [44, 244];
  const paint = () => {
    const known = open();
    const plans = [false, true].map((x) => { const c = coupleEstate(estate, x); return c.first + c.second; });
    const per = 118 / Math.max(estate, ex);
    const H = (v: number) => v * per;
    const half = estate / 2;
    /** What each tray holds, and what runs over the second. */
    const first = known ? (trust ? Math.min(ex, half) : 0) : half;
    const second = known ? estate - first : half;
    const held = known ? Math.min(ex, second) : second;
    const over = second - held;
    const solid = (x: number, from: number, v: number, color: string, words: string) => (v > 0 ? [svg('rect', { x, y: foot - H(from + v), width: wide, height: H(v), fill: color }), ...(H(v) > 15 ? [ink(x + wide / 2, foot - H(from + v / 2) + 4.5, words, { anchor: 'middle', color: '#ffffff' })] : [])] : []);
    const tray = (x: number) => svg('path', { d: `M${x - 6} ${foot - H(ex)}V${foot + 4}H${x + wide + 6}V${foot - H(ex)}`, fill: 'none', stroke: INK, 'stroke-width': 2.4 });
    const moves = half - (known ? first : 0);
    redraw(g,
      ink(LEFT, 21, `${k(estate)} between them, half each`),
      ink(xa + wide / 2, 46, 'First to die', { anchor: 'middle' }), ink(xb + wide / 2, 46, 'The survivor', { anchor: 'middle' }),
      ...solid(xa, 0, first, COL.balance, known ? `trust ${k(first)}` : k(first)),
      ...solid(xb, 0, held, known ? COL.roth : COL.balance, k(held)),
      ...(over > 0 ? [engrave(xb, foot - H(second), wide, H(over), COL.tax, 0.32), svg('rect', { x: xb, y: foot - H(second), width: wide, height: H(over), fill: 'none', stroke: deep(COL.tax), 'stroke-width': 1.2 }),
        ...(H(over) > 15 ? [ink(xb + wide / 2, foot - H(held + over / 2) + 4.5, `taxed ${k(over)}`, { anchor: 'middle', edge })] : [])] : []),
      tray(xa), tray(xb),
      ...(known && !trust && H(ex) > 18 ? [ink(xa + wide / 2, foot - H(ex) / 2 + 4.5, 'empty', { anchor: 'middle', color: deep(COL.bad) })] : []),
      // What the first to die leaves to the other.
      ...(moves > 0 ? [svg('path', { d: `M${xa + wide + 14} 112H${xb - 20}m-9 -6l9 6-9 6`, fill: 'none', stroke: INK, 'stroke-width': 1.8 }), ink((xa + wide + xb) / 2 - 3, 102, k(moves), { anchor: 'middle', edge }), soft((xa + wide + xb) / 2 - 3, 130, 'untaxed', { anchor: 'middle', edge })] : []),
      soft(xa + wide / 2, foot + 20, `exclusion ${k(ex)}`, { anchor: 'middle' }), soft(xb + wide / 2, foot + 20, `exclusion ${k(ex)}`, { anchor: 'middle' }),
      ...(known ? [ink(LEFT, 244, `Estate tax ${usd(plans[Number(trust)])}`, { as: 'title', color: deep(COL.tax) }), soft(RIGHT, 244, `${trust ? 'all to the survivor' : 'with a trust'}: ${usd(plans[Number(!trust)])}`, { anchor: 'end' })]
        : [ink(LEFT, 244, 'Estate tax ?', { as: 'title' })]),
      soft(LEFT, 268, 'Deaths from July 2026: 10 to 20% above the exclusion'),
    );
    if (!known) return;
    tried.add(trust);
    const [plain, shelter] = plans;
    f.readout.textContent = trust
      ? (plain > shelter ? `The trust keeps ${usd(first)} in the first tray, so both exclusions are used. The children pay ${usd(shelter)}, ${usd(plain - shelter)} less than if everything had gone to the survivor.`
        : 'At this size the trust makes no difference: the survivor’s own exclusion covers everything.')
      : over > 0 ? `The first tray stands empty and the survivor’s runs over by ${k(over)}. The children pay ${usd(plain)} at the second death.`
        : 'The first tray stands empty, but the survivor’s holds everything, so nothing is taxed.';
    if (tried.size >= 2) t.done();
  };
  const chips = pick(['All to the survivor', 'Trust at first death'], 0, (i) => { trust = i === 1; paint(); });
  const sE = slider('The couple’s estate', 1_000_000, 15_000_000, 250_000, estate, k, (v) => { estate = v; paint(); }, 'balance');
  f.controls.append(chips.node, sE.node);
  const open = guessFirst(asked(t, 3), f, {
    ask: 'Each tray is one person’s exclusion: what it holds when they die goes to the children untaxed. If the first to die leaves everything to the other, whose exclusion is wasted?',
    options: ['The first to die’s', 'The survivor’s', 'Neither'],
    answer: 0,
    sliders: [sE],
    buttons: chips.buttons,
    after: () => paint(),
  });
  paint();
  return f.node;
});
