// Lesson 13, Social Security, worked out: the benefit formula from years of
// earnings, and what claiming at 62, 67 or 70 adds up to by the age of death.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { aime, claimFactor, lifetime, pia } from '../engine/social-security';
import { RULES } from '../engine/rules';
import { COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { chart, key, LEFT } from './ledger';
import { engrave, INK, LOOK } from './look';

const W = 400;
const { ink, soft, deep } = LOOK;
const edge = LOOK.paper[0];

/**
 * What the reader should be able to work out: why a high earner's last working
 * years add little. The strip pays each dollar of earnings into the benefit;
 * the closer its lines, the more of the dollar is paid.
 */
export const formulaFigure = figure(['formula'], (_ctx, t) => {
  const f = LOOK.frame(W, 294, 5);
  const g = svg('g');
  f.svg.append(g);
  let earnings = 150_000;
  let years = 20;
  const seen = new Set<string>();
  const [b1, b2] = RULES.socialSecurity.bendPoints;
  const maxA = 16_000;
  const paint = () => {
    const known = open();
    const a = chart({ x: 40, y: 78, w: 334, h: 150, xmin: 0, xmax: maxA, ymin: 0, ymax: 4_500, xticks: [0, 4_000, 8_000, 12_000, 16_000], yticks: [0, 1_000, 2_000, 3_000, 4_000], xfmt: k, yfmt: (v) => `$${(v / 1000).toFixed(0)}k`, xlabel: 'average monthly earnings over 35 years (AIME)' });
    const pts: [number, number][] = [];
    for (let x = 0; x <= maxA; x += 100) pts.push([x, pia(x)]);
    const my = aime(earnings, years);
    const full = aime(earnings, 35);
    const plum = deep(COL.spending);
    const [r1, r2, r3] = RULES.socialSecurity.factors;
    const strip = ([[0, b1, r1, pct(r1, 0)], [b1, b2, r2, `${pct(r2, 0)} of each dollar`], [b2, maxA, r3, `${pct(r3, 0)} of each dollar`]] as const).flatMap(([p, q, r, words]) => [
      engrave(a.X(p), 28, a.X(q) - a.X(p), 24, COL.ss, r * 0.8),
      svg('rect', { x: a.X(p), y: 28, width: a.X(q) - a.X(p), height: 24, fill: 'none', stroke: INK, 'stroke-width': 0.8 }),
      ink((a.X(p) + a.X(q)) / 2, 44.5, words, { anchor: 'middle', edge }),
    ]);
    const right = my > 10_500;
    redraw(g, ink(LEFT, 20, 'What the formula pays on each slice of earnings'), ...strip,
      ...a.parts, ink(LEFT, 70, 'Monthly benefit at 67'),
      a.post(b1), a.post(b2),
      a.path(pts, COL.ss),
      ...(years < 35 ? [svg('circle', { cx: a.X(full), cy: a.Y(pia(full)), r: 5, fill: edge, stroke: deep(COL.ss), 'stroke-width': 1.6 }), soft(a.X(full) + (full > 12_000 ? 6 : 0), a.Y(pia(full)) + (known && full - my < 900 ? -12 : 21), '35 years', { anchor: 'middle', edge })] : []),
      ...(known ? [
        a.drop(my, pia(my), plum), a.dot(my, pia(my), COL.spending, 5),
        ink(a.X(my) + (right ? -8 : 9), a.Y(pia(my)) + (right ? -10 : 19), `${usd(pia(my))} a month`, { as: 'title', anchor: right ? 'end' : 'start', color: plum, edge }),
      ] : [ink(a.X(8_000), a.Y(900), '20 years: ?', { as: 'title', color: plum })]),
      soft(LEFT, 285, `Earning ${k(earnings)} a year for ${years} years, in today’s dollars`),
    );
    if (!known) return;
    seen.add(years >= 35 ? 'full' : years <= 15 ? 'short' : 'mid');
    const drop = 1 - pia(my) / pia(full);
    f.readout.textContent = `${years} years at ${k(Math.min(earnings, RULES.socialSecurity.taxableMax))} counted: ${usd(pia(my))} a month at 67`
      + (years < 35 ? `, ${pct(drop, 0)} less than working all 35 years, for ${pct(1 - years / 35, 0)} fewer years. ` + (full > b2 ? `The formula's top tier pays only 15 cents a dollar, so the last years of a high earner add little.` : `These earnings never reach the 15 cent tier, so each year left out costs more of the benefit.`) : '.');
    if (seen.has('full') && seen.has('short')) t.done();
  };
  const sE = slider('Earnings a year', 20_000, 250_000, 5_000, earnings, k, (v) => { earnings = v; paint(); }, 'wages');
  const sY = slider('Years worked', 10, 40, 1, years, (v) => `${v} years`, (v) => { years = v; paint(); }, 'ss');
  f.controls.append(sE.node, sY.node);
  const open = guessFirst(t, f, {
    ask: 'Someone earns $150,000 a year in today’s money and stops after 20 years instead of 35. Their benefit is based on the average of 35 years, so 15 count as zero. How much lower is their benefit than if they had worked all 35?',
    options: ['About 43 percent lower', 'About a quarter lower', 'About a tenth lower'],
    answer: 1,
    sliders: [sE, sY],
    after: () => paint(),
  });
  paint();
  return f.node;
});

const AGES = [62, 67, 70] as const;
const AGE_COL = [COL.bad, COL.ss, COL.good];

/** What the reader should be able to work out: how long you must live for waiting to have paid. */
export const claimFigure = figure(['claim'], (_ctx, t) => {
  const f = LOOK.frame(W, 272, 4);
  const g = svg('g');
  f.svg.append(g);
  let full = 3_000;
  let claim = 67;
  const tried = new Set<number>();
  const paint = () => {
    const top = Math.ceil((lifetime(full, 70, 100) * 1.05) / 400_000) * 400_000;
    const a = chart({ x: 48, y: 34, w: 338, h: 176, xmin: 62, xmax: 100, ymin: 0, ymax: top, xticks: [62, 70, 80, 90, 100], yticks: [0, top / 2, top], yfmt: k, xlabel: 'age at death', ylabel: 'Total benefits received, today’s dollars' });
    const curve = (c: number) => Array.from({ length: 39 }, (_, i) => [62 + i, lifetime(full, c, 62 + i)] as [number, number]);
    const lines = AGES.map((c, i) => a.path(curve(c), AGE_COL[i], c === claim ? 3 : 1.6, c === claim ? '' : '4 3'));
    const mine = AGES.includes(claim as 62 | 67 | 70) ? [] : [a.path(curve(claim), COL.spending, 3)];
    // Where 70 overtakes 62.
    let cross = 0;
    for (let d = 70.1; d <= 100; d += 0.1) if (lifetime(full, 70, d) >= lifetime(full, 62, d)) { cross = d; break; }
    redraw(g, ...a.parts, ...lines, ...mine,
      ...(cross ? [a.drop(cross, lifetime(full, 70, cross), INK), a.dot(cross, lifetime(full, 70, cross), INK, 4.4), ink(a.X(cross) + 6, a.Y(0) - 10, `70 passes 62 at ${cross.toFixed(1)}`, { edge })] : []),
      ...key(263, [...AGES.map((c, i) => [LEFT + i * 76, { text: `at ${c}`, color: AGE_COL[i], dash: c !== claim }] as const), ...(mine.length ? [[LEFT + 3 * 76, { text: `yours, at ${claim}`, color: COL.spending }] as const] : [])]),
    );
    tried.add(claim);
    const m = full * claimFactor(claim);
    f.readout.textContent = `Claiming at ${claim}: ${usd(m)} a month, ${pct(claimFactor(claim), 0)} of the full benefit, for life and rising with prices. `
      + `Waiting to 70 instead of claiming at 62 pays off for anyone who lives past about ${cross.toFixed(0)}.`;
    if (tried.size >= 3) t.done();
  };
  const sF = slider('Benefit at 67', 1_000, 5_000, 100, full, (v) => `${usd(v)} a month`, (v) => { full = v; paint(); }, 'ss');
  const sC = slider('Claim at', 62, 70, 1, claim, String, (v) => { claim = v; paint(); }, 'spending');
  f.controls.append(sF.node, sC.node);
  paint();
  return f.node;
});
