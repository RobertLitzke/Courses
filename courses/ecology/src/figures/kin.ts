// Branch N2, Why work for someone else's children?: a gene for helping
// relatives, spreading or vanishing by Hamilton's rule, rB > C.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { chart, deep, path, spot } from './chart';
import { COL, figure, pick, sig, slider } from './kit';
import { LOOK } from './look';

const W = 400;

export const KIN = [
  { name: 'Sister (ants)', r: 0.75 },
  { name: 'Brother or sister', r: 0.5 },
  { name: 'Cousin', r: 0.125 },
  { name: 'Stranger', r: 0 },
] as const;

export const GENERATIONS = 200;

/**
 * Share of the population carrying a gene that makes its bearer give up `cost`
 * young of its own to raise `benefit` extra young of a relative who shares
 * the gene with chance `r`. Its fitness edge is (rB - C), scaled small, as in
 * Hamilton's rule. Starts at 5%. A model.
 */
export function helping(r: number, benefit: number, cost: number): number[] {
  let p = 0.05;
  const s = 0.05 * (r * benefit - cost);
  const out = [p];
  for (let gen = 1; gen <= GENERATIONS; gen++) {
    p = Math.min(1, Math.max(0, p + s * p * (1 - p)));
    out.push(p);
  }
  return out;
}

/** One young: a ring filled as far round as the chance it carries the gene. */
const young = (x: number, y: number, share: number, color: string, whole = 1): SVGElement[] => {
  const r = 6.2;
  const turn = share * 2 * Math.PI;
  const to = `${(x + r * Math.sin(turn)).toFixed(2)},${(y - r * Math.cos(turn)).toFixed(2)}`;
  return [
    svg('circle', { cx: x, cy: y, r, fill: '#ffffff', 'fill-opacity': 0.7, stroke: color, 'stroke-width': 1.3, ...(whole < 1 ? { 'stroke-dasharray': '3 2' } : {}) }),
    ...(share >= 1 ? [spot(x, y, r, color)] : share > 0 ? [path(`M${x},${y} L${x},${y - r} A${r},${r} 0 ${share > 0.5 ? 1 : 0} 1 ${to} Z`, color)] : []),
  ];
};

/**
 * What the reader should be able to work out: helping pays when the extra
 * young, each counted for the chance it carries the gene, outnumber the young
 * given up. The two rows are that sum, and the curve is what comes of it.
 */
export const kinFigure = figure(['cousin'], (_ctx, t) => {
  const f = LOOK.frame(W, 268, 4);
  const g = svg('g');
  f.svg.append(g);
  const { ink, soft } = LOOK;
  let at = 1;
  let benefit = 3;
  let cost = 1;
  const a = chart({ x: 38, y: 30, w: 346, h: 100, across: { from: 0, to: GENERATIONS, marks: [0, 50, 100, 150, 200], name: 'generations' }, up: { from: 0, to: 100, marks: [0, 50, 100], name: 'Carry the helping gene, %' } });
  const paint = () => {
    const r = KIN[at].r;
    const run = helping(r, benefit, cost);
    const gain = r * benefit;
    const color = gain > cost ? COL.good : COL.bad;
    redraw(g,
      ...a.ground,
      a.level(5, LOOK.color.soft),
      soft(383, a.Y(5) - 5, 'start: 5%', { anchor: 'end', edge: LOOK.paper[0] }),
      ...a.ridge(run.map((p, i) => [i, p * 100] as const), color, { fill: 0.4 }),
      soft(8, 192, 'Extra young raised'),
      ...Array.from({ length: benefit }, (_, i) => young(152 + i * 14.2, 188, r, COL.good)).flat(),
      soft(8, 216, 'Own young given up'),
      ...Array.from({ length: Math.ceil(cost) }, (_, i) => young(152 + i * 14.2, 212, cost - i >= 1 ? 1 : cost - i, COL.bad, cost - i)).flat(),
      ink(392, 192, `r × B = ${sig(gain, 3)}`, { anchor: 'end', color: deep(COL.good), edge: LOOK.paper[0] }),
      ink(392, 216, `C = ${cost}`, { anchor: 'end', color: deep(COL.bad) }),
      ink(8, 240, `${r === 0.125 ? '1/8' : sig(r)} × ${benefit} = ${sig(gain, 3)}, ${gain > cost ? 'more than' : gain === cost ? 'the same as' : 'less than'} ${cost}: the gene ${gain > cost ? 'spreads' : gain === cost ? 'holds' : 'fades'}`),
      soft(8, 259, 'filled: the share that counts, r for each extra young'),
    );
    const end = run[run.length - 1];
    f.readout.textContent = gain > cost
      ? `The gene spreads, to ${Math.round(end * 100)}% after ${GENERATIONS} generations: the extra young raised, weighted by the chance they carry it, outnumber the young given up.`
      : gain === cost
        ? 'Exactly even: the gene neither spreads nor shrinks.'
        : `The gene fades, to ${end < 0.001 ? 'almost nothing' : `${sig(end * 100)}%`}: the help given doesn't make up for the young given up.`;
    if (at === 2 && gain > cost) t.done();
  };
  const who = pick(KIN.map((k) => `${k.name}: r = ${k.r === 0.125 ? '1/8' : k.r}`), at, (i) => { at = i; paint(); });
  const bs = slider('Extra young the relative raises (B)', 0, 12, 1, benefit, (v) => String(v), (v) => { benefit = v; paint(); }, 'good');
  const cs = slider('Own young given up (C)', 0.5, 3, 0.5, cost, (v) => String(v), (v) => { cost = v; paint(); }, 'bad');
  f.controls.append(who.node, bs.node, cs.node);
  paint();
  return f.node;
});
