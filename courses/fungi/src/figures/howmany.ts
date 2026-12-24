// Branch M3, How many kinds of fungi? An estimate from the ratio of fungi to
// plants, set against the kinds already named, and how long naming the rest
// would take at today's pace.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { big, COL, figure, guessFirst, slider } from './kit';
import { INK, LOOK, stipple } from './look';

const W = 400;

/** Kinds of fungi named so far, roughly. */
export const NAMED = 150_000;
/** Kinds of vascular plants known, roughly. */
export const PLANTS = 380_000;
/** The range of the 2017 estimate by Hawksworth and Lücking. */
export const RANGE: readonly [number, number] = [2_200_000, 3_800_000];

export const estimate = (perPlant: number) => perPlant * PLANTS;

/** Years to name the rest at `perYear` new kinds a year. */
export const yearsLeft = (total: number, perYear: number) => Math.max(0, (total - NAMED) / perYear);

export const howManyFigure = figure(['estimate'], (_ctx, t) => {
  const f = LOOK.frame(W, 262, 3);
  const g = svg('g');
  f.svg.append(g);
  let ratio = 6;
  let rate = 2500;
  const MAX = 5_000_000;
  const X = (n: number) => 14 + (Math.min(n, MAX) / MAX) * 366;
  const violet = LOOK.deep(COL.spore);
  const paint = () => {
    const est = estimate(ratio);
    const yrs = yearsLeft(est, rate);
    const show = open();
    const [top, floor] = [44, 168];
    redraw(g,
      svg('rect', { x: X(0), y: top, width: X(MAX) - X(0), height: floor - top, fill: '#ffffff', opacity: 0.4 }),
      ...[1, 2, 3, 4, 5].map((m) => svg('path', { d: `M${X(m * 1e6)},${top}V${floor}`, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.18 })),
      svg('rect', { x: X(RANGE[0]), y: top, width: X(RANGE[1]) - X(RANGE[0]), height: floor - top, fill: COL.spore, opacity: 0.15 }),
      svg('path', { d: `M${X(RANGE[0])},${top}V${floor}M${X(RANGE[1])},${top}V${floor}`, stroke: violet, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }),
      LOOK.ink((X(RANGE[0]) + X(RANGE[1])) / 2, 20, 'the 2017 estimate', { anchor: 'middle', color: violet }), LOOK.soft((X(RANGE[0]) + X(RANGE[1])) / 2, 35, '2.2 to 3.8 million', { anchor: 'middle', color: violet }),
      ...(show ? [svg('rect', { x: X(0), y: 58, width: X(NAMED) - X(0), height: 26, fill: COL.cap }), LOOK.ink(X(NAMED) + 7, 75, `named: about ${big(NAMED)}`, { edge: LOOK.paper[0] })] : [LOOK.ink(X(0) + 6, 75, 'named so far: ?')]),
      // The estimate, with the named share of it set in at the start.
      LOOK.ink(X(0) + 6, 108, `estimate: ${big(est)}`, { edge: LOOK.paper[0] }),
      svg('rect', { x: X(0), y: 114, width: X(est) - X(0), height: 26, fill: COL.hypha }),
      stipple([X(0), 115, X(est) - X(0), 24], () => 0.32, '#5d4720', { size: 1.2, gap: 3.4, opacity: 0.6 }),
      ...(show ? [svg('rect', { x: X(0), y: 114, width: X(NAMED) - X(0), height: 26, fill: COL.cap })] : []),
      LOOK.soft(X(0) + 6, 158, `${ratio} for each of ${big(PLANTS)} kinds of plant`, { edge: LOOK.paper[0] }),
      svg('path', { d: `M${X(0)},${floor}H${X(MAX)}`, stroke: INK.ink, 'stroke-width': 1.3 }),
      ...[0, 1, 2, 3, 4, 5].map((m) => LOOK.soft(m === 5 ? 388 : X(m * 1e6), floor + 18, m === 5 ? '5 million' : `${m}`, { anchor: m === 5 ? 'end' : m ? 'middle' : 'start' })),
      ...(show ? [
        LOOK.ink(14, 226, `${Math.round((NAMED / est) * 100)}%`, { as: 'figure' }), LOOK.soft(14, 243, 'of them named'),
        LOOK.ink(158, 226, `${big(Math.round(yrs / 10) * 10)} years`, { as: 'figure' }), LOOK.soft(158, 243, `to name the rest at ${big(rate)} a year`),
      ] : []),
    );
    if (!open()) return;
    f.readout.textContent = ratio <= 2
      ? `Even at ${ratio === 1 ? 'one fungus' : `${ratio} fungi`} for every plant, most fungi would still be unnamed.`
      : ratio >= 9
        ? `Some estimates from soil DNA point to ratios this high, giving ${big(Math.round(est / 100000) * 100000)} kinds or more.`
        : 'Britain has about six kinds of fungi for every kind of plant. Applied to all the plants known today, that gives over two million, nearly all still without a name.';
    if (rate >= 6000) t.done();
  };
  const rs = slider('Kinds of fungi for each kind of plant', 1, 12, 0.5, ratio, (v) => `${v}`, (v) => { ratio = v; paint(); }, 'hypha');
  const ps = slider('New kinds named each year', 1000, 10000, 500, rate, (v) => big(v), (v) => { rate = v; paint(); }, 'cap');
  f.controls.append(rs.node, ps.node);
  const open = guessFirst(t, f, {
    ask: 'About how many kinds of fungi have scientists named and described so far?',
    options: ['About 150,000', 'About 15,000', 'About 3 million'],
    answer: 0,
    sliders: [rs, ps],
    after: () => paint(),
  });
  paint();
  return f.node;
});
