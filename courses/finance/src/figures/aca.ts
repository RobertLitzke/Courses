// Lesson 11, Health insurance before 65: what a couple pays for the
// benchmark marketplace plan as their income (MAGI) rises, and the combined
// rate of federal tax and lost premium credit on the next $1,000.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { stage, type Stage } from '../../../../models/diagram-art/src/stage';
import { RULES } from '../engine/rules';
import { aca, federalTax } from '../engine/tax';
import { COL, figure, frame, k, pct, slider, usd } from './kit';
import { GOLD, LOOK, NOTE, PALE, SPENT } from './look';
import { lamp, paintTerrain, spot, type Ridge, type View } from './terrain';

const PEOPLE = 2;

/** Net premium plus federal tax for a couple whose whole MAGI is ordinary income. */
export const healthAndTax = (magi: number, benchmark: number) =>
  aca(magi, PEOPLE, benchmark).net + federalTax({ pretax: magi }, { status: 'joint' }).total;

const MAX = 120_000;
const STEP = 1_000;
const VIEW: View = { w: 400, h: 356, left: 46, wide: 268, front: 208, depth: 66, skew: 42, sun: [118, 92, 70] };
/** Drawing units for a dollar of premium. */
const UNIT = 78 / 36_000;

/**
 * What the reader should be able to work out: what a little more income costs
 * a couple on a marketplace plan, before and at the 400 percent line. A
 * marquee and a playground: each ridge is a plan at one price, so the land
 * climbs alike for all of them and then steps up to the full price.
 */
export const acaFigure = figure(['aca'], (_ctx, t) => {
  let magi = 60_000;
  let benchmark = 24_000;
  let crossed = false;
  let under = false;
  const line400 = RULES.aca.povertyLine['2'] * RULES.aca.cliff;
  const line138 = RULES.aca.povertyLine['2'] * RULES.aca.medicaidBelow;
  const land = (b: number) => Array.from({ length: MAX / STEP + 1 }, (_, i) => aca(i * STEP, PEOPLE, b).net * UNIT);
  const brink = Math.floor(line400 / STEP);
  const hot = (i: number) => i === brink || i === brink + 1;
  const deepness = (b: number) => (b - 12_000) / 24_000;
  const ridges: Ridge[] = Array.from({ length: 13 }, (_, i) => ({ h: land(12_000 + i * 2_000), hot }));
  const own = { h: land(benchmark), at: deepness(benchmark), hot };
  const at = spot(VIEW);
  const u = (v: number) => v / MAX;
  const art: Stage = stage(VIEW.w, VIEW.h, (c) => {
    paintTerrain(c, art, VIEW, ridges, own);
    const r = aca(magi, PEOPLE, 12_000 + own.at * 24_000);
    lamp(c, at.x(own.at, u(magi)), at.y(own.at, r.net * UNIT), r.zone === 'cliff' ? SPENT : GOLD);
  }, 0.4);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const { cream, pale } = LOOK;
  const edge = LOOK.dusk[0];

  const letter = () => {
    const now = aca(magi, PEOPLE, benchmark);
    const foot = VIEW.front;
    const parts: SVGElement[] = [
      cream(14, 36, usd(now.net), { as: 'figure', color: now.zone === 'cliff' ? SPENT : GOLD }),
      pale(14, 53, 'a year for the benchmark plan', { edge }),
      pale(14, 69, now.zone === 'medicaid' ? 'Medicaid instead of a credit' : now.zone === 'cliff' ? 'no credit' : `and ${k(now.credit)} from the credit`, { edge }),
    ];
    // The ruler, at the front.
    const x = at.x(0, 0) - 5;
    parts.push(svg('path', { d: `M${x} ${foot}V${foot - 24_000 * UNIT}` + [0, 12_000, 24_000].map((v) => `M${x - 4} ${foot - v * UNIT}h4`).join(''), stroke: PALE, 'stroke-width': 1, fill: 'none' }),
      ...[0, 12_000, 24_000].map((v) => pale(x - 6, foot - v * UNIT + 4, k(v), { anchor: 'end' })));
    // The price of the plan, going back; the reader's own in gold.
    const plan = (b: number, words: string, color?: string) => (color ? cream : pale)(at.x(deepness(b), 1) + 7, at.y(deepness(b)) + 4, words, color ? { color } : {});
    for (const b of [12_000, 24_000, 36_000]) if (Math.abs(b - benchmark) > 5_500) parts.push(plan(b, `${k(b)}${b === 12_000 ? ' plan' : ''}`));
    parts.push(plan(benchmark, `${k(benchmark)}${benchmark < 17_000 ? ' plan' : ''}`, GOLD));
    // Income, along the front, and the two lines the rules turn on.
    for (const v of [0, 20_000, 40_000, 60_000, 80_000, 100_000, 120_000]) parts.push(svg('path', { d: `M${at.x(0, u(v))} ${foot + 2}v4`, stroke: PALE, 'stroke-width': 1 }), pale(at.x(0, u(v)), foot + 18, k(v), { anchor: 'middle' }));
    const post = (v: number, color: string, y1: number, y2: number) => svg('path', { d: `M${at.x(0, u(v))} ${y1}V${y2}`, stroke: color, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' });
    parts.push(pale(at.x(0, u(line138 / 2)), foot + 34, 'Medicaid', { anchor: 'middle', color: NOTE }), cream(at.x(0, u(line400)), foot + 34, `400%: ${usd(line400)}`, { anchor: 'middle', color: SPENT, edge }));

    // The rate on the next $1,000, on the same scale of income.
    const low = axes(LOOK, { x: VIEW.left, y: 270, w: VIEW.wide, h: 60, dusk: true, across: { from: 0, to: MAX, marks: [] }, up: { from: 0, to: 0.6, marks: [[0, '0%'], [0.3, '30%'], [0.6, '60%']] } });
    const gap = brink * STEP;
    const rate = (from: number, to: number): [number, number][] => {
      const out: [number, number][] = [];
      for (let m = from; m < to; m += 500) out.push([m, Math.min(0.6, (healthAndTax(m + STEP, benchmark) - healthAndTax(m, benchmark)) / STEP)]);
      return out;
    };
    const jump = healthAndTax(gap + STEP, benchmark) - healthAndTax(gap, benchmark);
    parts.push(cream(14, 261, 'Tax plus premium on the next $1,000', { edge }), ...low.ground,
      low.curve(rate(0, line138 - 1000), LOOK.lit(COL.tax)), low.curve(rate(Math.ceil(line138 / 1000) * 1000, line400 - 1000), LOOK.lit(COL.tax)), low.curve(rate(line400 + 500, MAX), LOOK.lit(COL.tax)),
      svg('path', { d: `M${low.X(line400)} 330V272m-4 6l4 -7l4 7`, stroke: SPENT, 'stroke-width': 2, fill: 'none' }),
      svg('path', { d: `M${low.X(magi)} ${magi > line400 && magi < line400 + 45_000 ? 290 : 270}V330`, stroke: GOLD, 'stroke-width': 1.3 }),
      cream(low.X(line400) + 8, 284, `${k(jump)} at the line`, { color: SPENT, edge }),
      post(line138, NOTE, foot + 2, foot + 22), post(line138, NOTE, 270, 330),
      pale(14, 348, 'Across: income (MAGI). Each ridge: a plan at one price.'));
    redraw(g, ...parts);
  };
  const say = () => {
    if (magi > line400) crossed = true;
    if (magi <= line400 && magi > line138) under = true;
    const now = aca(magi, PEOPLE, benchmark);
    const next = healthAndTax(magi + STEP, benchmark) - healthAndTax(magi, benchmark);
    f.readout.textContent = `At ${k(magi)}, ${pct(now.multiple, 0).replace('%', '')} percent of the poverty line: `
      + (now.zone === 'medicaid' ? 'eligible for Medicaid instead of a marketplace credit. ' : now.zone === 'cliff' ? `no credit at all; the couple pays the full ${usd(benchmark)}. ` : `the couple pays ${usd(now.net)}, and the credit pays ${usd(now.credit)}. `)
      + (magi <= line400 && magi + STEP > line400 ? `The next $1,000 of income would cost ${usd(next)} in tax and lost credit.` : `The next $1,000 of income costs ${usd(next)} in tax and premium.`);
    if (crossed && under) t.done();
  };
  // The reader's ridge walks to its new place when the plan's price changes.
  let [was, stood] = [own.h.slice(), own.at];
  const move = glide((q) => {
    const to = land(benchmark);
    own.h.forEach((_, i) => { own.h[i] = was[i] + (to[i] - was[i]) * q; });
    own.at = stood + (deepness(benchmark) - stood) * q;
    art.paint();
  });
  const sM = slider('Income (MAGI)', 20_000, MAX, 1_000, magi, k, (v) => { magi = v; letter(); say(); art.paint(); }, 'pretax');
  const sB = slider('Benchmark plan', 12_000, 36_000, 1_000, benchmark, k, (v) => { benchmark = v; [was, stood] = [own.h.slice(), own.at]; letter(); say(); move(); }, 'health');
  f.controls.append(sM.node, sB.node);
  letter();
  say();
  return f.node;
});
