// Branch M3, How many kinds of fungi? The world's fungi raised beside its
// plants until the two stand as they do in Britain and Ireland, the named ones
// a sliver at the foot, and how long naming the rest would take.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { big, COL, figure, slider } from './kit';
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

/** Britain and Ireland, where nearly everything has been looked for: fungi recorded, and native vascular plants. */
export const BRITAIN = { fungi: 12_000, plants: 2_000 } as const;

// What the reader should be able to feel: the fungi with names are a sliver.
// Where people have looked hardest, fungi stand six to every plant; the
// world's named fungi do not even match its plants. The reader raises the
// world's fungi until the world looks like Britain, sees how little of the
// tower is named, and then how long the rest would take.
export const howManyFigure = figure(['estimate'], (_ctx, t) => {
  const H = 334;
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  f.svg.append(g);
  let ratio = 0.5;
  let rate = 2500;
  let matched = false;
  const violet = LOOK.deep(COL.spore);
  const [FOOT, B, COLW] = [236, 14, 40]; // the floor, and one block: as tall as each place's plants
  const TALL = BRITAIN.fungi / BRITAIN.plants;
  /** A tower of blocks, `n` of them, the first `named` of them brown and the rest unnamed. */
  const tower = (x: number, n: number, named: number) => {
    const [h, k] = [n * B, Math.min(n, named) * B];
    return [
      svg('rect', { x, y: FOOT - h, width: COLW, height: h, fill: COL.hypha }),
      h > k + 2 ? stipple([x, FOOT - h + 1, COLW, h - k - 1], () => 0.32, '#5d4720', { size: 1.2, gap: 3.4, opacity: 0.6 }) : null,
      svg('rect', { x, y: FOOT - k, width: COLW, height: k, fill: COL.cap }),
      svg('path', { d: Array.from({ length: Math.ceil(n) - 1 }, (_, i) => `M${x},${FOOT - (i + 1) * B}h${COLW}`).join('') || 'M0,0', stroke: LOOK.paper[0], 'stroke-width': 1.2 }),
    ];
  };
  const plants = (x: number) => svg('rect', { x, y: FOOT - B, width: COLW, height: B, fill: COL.leaf });
  const paint = () => {
    // At the foot of its range the slider stands for the named fungi and no more.
    const share = ratio <= 0.5 ? NAMED / PLANTS : ratio;
    const est = estimate(share);
    const yrs = yearsLeft(est, rate);
    const [px, fx, wx, wf] = [22, 82, 206, 262];
    const mid = (x: number) => x + COLW / 2;
    const top = FOOT - share * B;
    redraw(g,
      LOOK.ink(12, 24, 'Britain and Ireland'), LOOK.soft(12, 40, 'searched for 200 years'),
      LOOK.ink(202, 24, 'The world'), LOOK.soft(202, 40, 'hardly searched'),
      svg('path', { d: `M190,14V${FOOT + 20}`, stroke: INK.ink, 'stroke-width': 0.8, opacity: 0.25 }),
      plants(px), ...tower(fx, TALL, TALL), plants(wx), ...tower(wf, share, NAMED / PLANTS),
      svg('path', { d: `M12,${FOOT}H180M202,${FOOT}H388`, stroke: INK.ink, 'stroke-width': 1.3 }),
      LOOK.soft(mid(px), FOOT + 17, 'plants', { anchor: 'middle' }), LOOK.soft(mid(fx), FOOT + 17, 'fungi', { anchor: 'middle' }),
      LOOK.soft(mid(wx), FOOT + 17, 'plants', { anchor: 'middle' }), LOOK.soft(mid(wf), FOOT + 17, 'fungi', { anchor: 'middle' }),
      LOOK.ink(mid(px), FOOT - B - 7, big(BRITAIN.plants), { anchor: 'middle' }), LOOK.ink(mid(fx), FOOT - TALL * B - 7, big(BRITAIN.fungi), { anchor: 'middle' }),
      LOOK.ink(mid(wx), FOOT - B - 7, big(PLANTS), { anchor: 'middle' }),
      LOOK.ink(ratio > 2.5 ? wf + COLW : mid(wf) + (ratio > 1.5 ? 0 : 3), top - 7, est >= 1e6 ? `${(est / 1e6).toFixed(1)} million` : big(est), { anchor: ratio > 2.5 ? 'end' : 'middle', edge: LOOK.paper[0] }),
      ...(ratio > 0.5 ? [LOOK.ink(wf + COLW + 8, FOOT - 21, 'named:'), LOOK.ink(wf + COLW + 8, FOOT - 6, big(NAMED))] : [LOOK.soft(wf + COLW + 14, FOOT - 6, 'all named')]),
      LOOK.soft(12, FOOT + 36, 'the plants of each place are drawn the same height'),
      ...(matched ? [
        svg('path', { d: `M${wf + COLW + 6},${FOOT - (RANGE[0] / PLANTS) * B}h6V${FOOT - (RANGE[1] / PLANTS) * B}h-6`, fill: 'none', stroke: violet, 'stroke-width': 1.8 }),
        ...['estimate', 'of 2017:', '2.2 to 3.8', 'million'].map((s, i) => LOOK.soft(wf + COLW + 17, FOOT - 130 + i * 15, s, { color: violet })),
        LOOK.ink(12, H - 21, `1 in ${Math.max(1, Math.round(est / NAMED))}`, { as: 'figure' }), LOOK.soft(12, H - 5, 'has a name'),
        LOOK.ink(150, H - 21, `${big(Math.round(yrs / 10) * 10)} years`, { as: 'figure' }), LOOK.soft(150, H - 5, `to name the rest, ${big(rate)} a year`),
      ] : []),
    );
    f.readout.textContent = !matched
      ? ratio <= 0.5
        ? 'Count only the fungi with names and the world has more plants than fungi. Raise its tower until the world looks like Britain and Ireland.'
        : `The world now has ${ratio === 1 ? 'one fungus' : `${ratio} fungi`} for every plant. ${ratio < TALL ? 'Britain and Ireland have more.' : 'Britain and Ireland have fewer.'}`
      : ratio >= 9 ? 'Some estimates from the DNA in soil point to ratios this high. The named part is the same sliver.'
        : ratio <= 2 ? 'Even with this few fungi to a plant, most of them would still have no name.'
          : rate >= 6000 ? `Even at ${big(rate)} new names a year, the work would take ${big(Math.round(yrs / 10) * 10)} years.`
            : 'The brown sliver at the foot is every fungus with a name. The rest of the tower has none. Now speed up the naming and see how soon it would be done.';
    if (matched && rate >= 6000) t.done();
  };
  const rs = slider('The world’s fungi, for each plant', 0.5, 12, 0.5, ratio, (v) => (v <= 0.5 ? 'under 1' : `${v}`), (v) => { ratio = v; paint(); }, 'hypha');
  const ps = slider('New kinds named each year', 1000, 10000, 500, rate, (v) => big(v), (v) => { rate = v; paint(); }, 'cap');
  // Only a height the reader stops at counts, not one passed on the way.
  rs.node.addEventListener('change', () => {
    if (matched || Math.abs(ratio - TALL) > 0.5) return;
    matched = true;
    ps.node.style.display = '';
    paint();
  });
  ps.node.style.display = 'none';
  f.controls.append(rs.node, ps.node);
  paint();
  return f.node;
});
