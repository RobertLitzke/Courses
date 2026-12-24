// Branch F7: trickle-down fashion as a cycle. An elite wears a new style;
// the rest copy it at a speed that depends on how cheap clothes are (copying
// spreads like a rumour, logistically, at a rate inversely proportional to
// the relative price of clothes). Once half the population has copied it,
// the elite drops it and adopts a new one. A toy model in the spirit of
// Simmel (1904), not a fit to data.
// An everyday figure: the reader should be able to work out why cheap clothes
// speed fashion up: the curve of copying climbs faster to the half where the
// elite moves on, and each time it does a new style begins.
// Goal 'pace': a dear and a cheap price both tried.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL, figure, slider } from './kit';
import { linen, LOOK, stitch, woven } from './look';

export const YEARS = 20;
const DT = 0.05;
const START = 0.02;

/** Style worn by the elite and by most people at each step, the share of everyone else who have copied the elite's, and the number of new styles. */
export const simulate = (price: number) => {
  const r = 1.2 / price;
  let e = 0;
  let a = START;
  const elite: number[] = [];
  const mass: number[] = [];
  const copied: number[] = [];
  for (let t = 0; t < YEARS; t += DT) {
    a += r * a * (1 - a) * DT;
    if (a >= 0.5) { e += 1; a = START; }
    elite.push(e);
    copied.push(a);
    mass.push(a > 0.5 ? e : e - 1);
  }
  return { elite, mass, copied, styles: e };
};

const [W, H] = [400, 322];
const [X0, WIDE] = [44, 336];

export const trickleFigure = figure(['pace'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  const shades = [COL.cloth, blend(COL.cloth, '#ffffff', 0.35), blend(COL.cloth, '#ffffff', 0.66)];
  const cloths = shades.map((c) => woven(c, 3));
  const a = axes(LOOK, { x: X0, y: 184, w: WIDE, h: 96, across: { from: 0, to: YEARS, marks: [0, 5, 10, 15, [20, '20']], name: 'years' }, up: { from: 0, to: 60, marks: [0, 25, 50] } });
  f.svg.append(linen(W, H), ...cloths.map((c) => c.defs), ...a.ground, g);
  let price = 1;
  const seen = new Set<'dear' | 'cheap'>();

  const paint = () => {
    const sim = simulate(price);
    const x = (i: number) => X0 + (i / sim.elite.length) * WIDE;
    /** Each stretch of one style, as a length of its cloth. */
    const row = (vals: readonly number[], y: number): SVGElement[] => {
      const out: SVGElement[] = [svg('rect', { x: X0, y, width: WIDE, height: 28, fill: '#ffffff', opacity: 0.5 })];
      let from = 0;
      for (let i = 1; i <= vals.length; i++) {
        if (vals[i] === vals[from]) continue;
        const [v, w] = [vals[from], x(i) - x(from)];
        if (v >= 0) {
          out.push(svg('rect', { x: x(from) + 0.5, y, width: w - 1, height: 28, fill: cloths[v % 3].url }));
          if (w > 26) out.push(LOOK.ink(x(from) + w / 2, y + 19, `${v + 1}`, { anchor: 'middle', color: v % 3 ? LOOK.color.ink : '#ffffff', edge: shades[v % 3] }));
        } else if (w > 40) out.push(LOOK.soft(x(from) + w / 2, y + 18, w > 90 ? 'older styles' : 'older', { anchor: 'middle' }));
        from = i;
      }
      return out;
    };
    const every = YEARS / Math.max(1, sim.styles);
    const parts: SVGElement[] = [
      LOOK.ink(16, 25, `A new style every ${every.toFixed(1)} years`, { as: 'title' }), LOOK.soft(384, 25, `${sim.styles} in ${YEARS} years`, { anchor: 'end' }),
      LOOK.ink(X0, 48, 'The elite wear'), ...row(sim.elite, 54),
      ...row(sim.mass, 106),
    ];
    // Each style's own climb, from almost no one to the half where the elite drop it.
    let from = 0;
    for (let i = 1; i <= sim.elite.length; i++) {
      if (sim.elite[i] === sim.elite[from]) continue;
      const pts = Array.from({ length: i - from }, (_, k) => [((from + k) / sim.elite.length) * YEARS, sim.copied[from + k] * 100] as const);
      if (i < sim.elite.length) pts.push([(i / sim.elite.length) * YEARS, 50]);
      parts.push(a.curve(pts, LOOK.deep(COL.cloth), 2.2));
      if (i < sim.elite.length && sim.styles < 12) parts.push(svg('path', { d: `M${x(i)},${a.Y(50)} V82`, stroke: LOOK.color.ink, 'stroke-width': 1, 'stroke-dasharray': '1.5 3', opacity: 0.7 }), a.dot((i / sim.elite.length) * YEARS, 50, COL.you, 4));
      from = i;
    }
    parts.push(stitch([[X0, a.Y(50)], [X0 + WIDE, a.Y(50)]], LOOK.color.ink, { wide: 1.3 }), LOOK.soft(X0 + WIDE, a.Y(50) - 9, 'half: the elite move on', { anchor: 'end', edge: '#eef1ec' }),
      // Over the dotted lines, which run down past them.
      LOOK.ink(X0, 100, 'Most people wear', { edge: '#e9ece7' }), LOOK.ink(X0, 160, "Who has copied the elite's style, %", { edge: '#e6eae5' }));
    redraw(g, ...parts);
    f.readout.textContent = price >= 1.5
      ? 'When clothes are dear, copying is slow, and an elite style stays distinctive for years.'
      : price <= 0.5
        ? 'When clothes are cheap, everyone can copy quickly, so the elite must move on again and again. Each change of shade is a new style.'
        : 'Each shade is a style. The elite adopts it, most people copy it, and when half have it the elite moves on.';
    if (price >= 1.5) seen.add('dear');
    if (price <= 0.5) seen.add('cheap');
    if (seen.size === 2) t.done();
  };

  const s = slider('Relative price of clothes', { min: 0.25, max: 2, step: 0.25, value: price, show: (v) => `${v} ×`, onInput: (v) => { price = v; paint(); }, color: 'you' });
  f.controls.append(s.node);
  paint();
  return f.node;
});
