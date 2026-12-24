// Lesson 13, Social Security, worked out: the benefit formula from years of
// earnings, and what claiming at 62, 67 or 70 adds up to by the age of death.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { aime, claimFactor, lifetime, pia } from '../engine/social-security';
import { RULES } from '../engine/rules';
import { asked, COL, figure, guessFirst, k, pct, slider, usd } from './kit';
import { bar, chart, key, LEFT } from './ledger';
import { engrave, INK, LOOK } from './look';

const W = 400;
const { ink } = LOOK;
const edge = LOOK.paper[0];

/** The other person in the comparison, whose pay stays put. */
const OTHER = 60_000;

/**
 * What the reader should be able to see: missing years come off the top of a
 * person's earnings, and a high earner's top dollars buy the least. The strip
 * pays each dollar into the benefit, and the closer its lines the more is paid;
 * under it lies what each of two people loses, so the reader can judge whose
 * check suffers more before any benefit is given.
 */
export const formulaFigure = figure(['formula'], (_ctx, t) => {
  const f = LOOK.frame(W, 338, 5);
  const g = svg('g');
  f.svg.append(g);
  let earnings = 150_000;
  let years = 20;
  const seen = new Set<string>();
  const [b1, b2] = RULES.socialSecurity.bendPoints;
  const maxA = 16_000;
  const paint = () => {
    const known = open();
    const a = chart({ x: 40, y: 122, w: 334, h: 112, xmin: 0, xmax: maxA, ymin: 0, ymax: 4_500, xticks: [0, 4_000, 8_000, 12_000, 16_000], yticks: [0, 1_000, 2_000, 3_000, 4_000], xfmt: k, yfmt: (v) => `$${(v / 1000).toFixed(0)}k`, xlabel: 'average monthly earnings over 35 years (AIME)' });
    const pts: [number, number][] = [];
    for (let x = 0; x <= maxA; x += 100) pts.push([x, pia(x)]);
    const [r1, r2, r3] = RULES.socialSecurity.factors;
    const strip = ([[0, b1, r1, pct(r1, 0)], [b1, b2, r2, `${pct(r2, 0)} of each dollar`], [b2, maxA, r3, `${pct(r3, 0)} of each dollar`]] as const).flatMap(([p, q, r, words]) => [
      engrave(a.X(p), 27, a.X(q) - a.X(p), 22, COL.ss, r * 0.8),
      svg('rect', { x: a.X(p), y: 27, width: a.X(q) - a.X(p), height: 22, fill: 'none', stroke: INK, 'stroke-width': 0.8 }),
      ink((a.X(p) + a.X(q)) / 2, 42.5, words, { anchor: 'middle', edge }),
    ]);
    const people = [[earnings, COL.spending], [OTHER, INK]] as const;
    const gone = Math.max(0, 35 - years);
    redraw(g, ink(LEFT, 20, 'What the formula pays on each slice of earnings'), ...strip,
      ...a.parts, ink(LEFT, 112, 'Monthly benefit at 67', { edge }),
      a.post(b1), a.post(b2),
      a.path(pts, COL.ss),
      ...people.flatMap(([pay, color], i) => {
        const [full, my] = [aime(pay, 35), aime(pay, years)];
        const y = 56 + i * 18;
        const [l, r] = [a.X(my), a.X(full)];
        const name = `${k(pay)} earner`;
        const inside = r - l > 92;
        return [
          ...(gone ? [svg('rect', { x: l, y, width: Math.max(1, r - l), height: 14, fill: color }), ink(inside ? (l + r) / 2 : r + 6, y + 11.5, name, { anchor: inside ? 'middle' : 'start', color: inside ? '#ffffff' : INK, edge: inside ? color : edge })] : []),
          svg('circle', { cx: a.X(full), cy: a.Y(pia(full)), r: 4.5, fill: edge, stroke: color, 'stroke-width': 1.8 }),
          ...(known && gone ? [a.path([[my, pia(my)], ...(my < b2 && full > b2 ? [[b2, pia(b2)] as const] : []), ...(my < b1 && full > b1 ? [[b1, pia(b1)] as const] : []), [full, pia(full)]].sort((p, q) => p[0] - q[0]) as [number, number][], color, 4), a.dot(my, pia(my), color, 4.5)] : []),
        ];
      }),
      ...(gone ? [ink(LEFT, 67, 'Off the top:'), ink(LEFT, 85, `${gone} ${gone === 1 ? 'year' : 'years'}`)] : [ink(LEFT, 75, 'All 35 years worked: nothing missing')]),
      ink(LEFT, 285, 'What is left of each full check'),
      ...people.flatMap(([pay, color], i) => {
        const [full, my] = [pia(aime(pay, 35)), pia(aime(pay, years))];
        const y = 293 + i * 21;
        return [
          ink(LEFT, y + 12, k(pay)),
          svg('rect', { x: 58, y, width: 180, height: 15, fill: 'none', stroke: LOOK.color.soft, 'stroke-width': 1.1, 'stroke-dasharray': '4 3' }),
          ...(known ? [...bar(58, y, 15, [{ value: my / full, color }], 180), ink(244, y + 12.5, `${pct(my / full, 0)}, ${usd(my)} a month`)] : [ink(66, y + 12.5, '?')]),
        ];
      }),
    );
    if (!known) return;
    seen.add(years >= 35 ? 'full' : years <= 15 ? 'short' : 'mid');
    const loss = (pay: number) => 1 - pia(aime(pay, years)) / pia(aime(pay, 35));
    f.readout.textContent = gone
      ? `${years} years of work instead of 35, ${pct(gone / 35, 0)} fewer. The ${k(earnings)} earner’s check is ${pct(loss(earnings), 0)} smaller, the ${k(OTHER)} earner’s ${pct(loss(OTHER), 0)}. `
        + (aime(earnings, 35) > b2 ? (loss(OTHER) - loss(earnings) > 0.02 ? 'Most of the higher earner’s zeros come out of dollars that paid only 15 cents each; the other’s come out of the 32 cent slice.' : `${Math.abs(loss(OTHER) - loss(earnings)) <= 0.02 ? 'About even' : 'More, this time'}: the higher earner’s zeros now reach well into the 32 cent slice too.`) : 'The zeros always come off the top, where the formula pays least, so the check shrinks less than the years do.')
      : `With all 35 years worked, both checks are full: ${usd(pia(aime(earnings, 35)))} and ${usd(pia(aime(OTHER, 35)))} a month at 67. Working past 35 years at the same pay adds nothing.`;
    if (seen.has('full') && seen.has('short')) t.done();
  };
  const sE = slider('First person’s earnings', 20_000, 250_000, 5_000, earnings, k, (v) => { earnings = v; paint(); }, 'spending');
  const sY = slider('Years worked, both', 10, 40, 1, years, (v) => `${v} years`, (v) => { years = v; paint(); }, 'ss');
  f.controls.append(sE.node, sY.node);
  const open = guessFirst(asked(t, 3), f, {
    ask: 'Two people stop after 20 years, not 35, so each loses the same share of their earnings: the bars under the strip. Whose monthly check shrinks by the larger share?',
    options: ['The $150,000 earner’s', 'The $60,000 earner’s', 'The same share'],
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
