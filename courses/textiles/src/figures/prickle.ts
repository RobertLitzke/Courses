// Branch M1: why some wool itches. A fleece holds fibres of many diameters,
// spread about its mean (here a coefficient of variation of 24 percent, a
// typical value). Fibre ends thicker than about 30 microns are stiff enough to
// press into the skin without bending, and people feel prickle once more than
// about 5 percent of the ends are that thick; the wool trade's "comfort
// factor" is the share of fibres finer than 30 microns.
// What it is for: feeling that a few thick fibers are enough to make a cloth
// itch, so the average has to sit well below the thickness that pokes. The
// reader swaps finer wool against the skin until it stops prickling: forty
// fiber ends stand on it, bending or poking, and the spread they come from is
// charted below, with the same area at every average.
// Goal 'soft': a prickly wool, then the coarsest that still feels soft, or
// within three microns of it.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { COL, figure, slider } from './kit';
import { linen, LOOK, stitch } from './look';

export const PRICKLE = 30;
export const CV = 0.24;
export const COMFORT = 0.95;

const erf = (x: number) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};

/** Share of fibres finer than the prickle threshold, for a fleece of this mean diameter in microns. */
export const comfort = (mean: number) => 0.5 * (1 + erf((PRICKLE - mean) / (CV * mean * Math.SQRT2)));

export const FLEECES: readonly [string, number][] = [['Cashmere', 16], ['Fine merino', 19], ['Jumper wool', 27], ['Carpet wool', 36]];

const [W, H] = [400, 330];
const HI = 60;
const ENDS = 40;
const SKIN = 104;

/** The diameters of `n` fibers that stand for the whole fleece: one from the middle of each equal share of it. */
export function sample(mean: number, n = ENDS): number[] {
  const share = (u: number) => 0.5 * (1 + erf((u - mean) / (CV * mean * Math.SQRT2)));
  return Array.from({ length: n }, (_, i) => {
    let [lo, hi] = [0, 120];
    for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (share(mid) < (i + 0.5) / n) lo = mid; else hi = mid; }
    return lo;
  });
}

export const prickleFigure = figure(['soft'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4);
  const g = svg('g');
  let mean = 36;
  const a = axes(LOOK, { x: 20, y: 168, w: 350, h: 100, across: { from: 0, to: HI, marks: [0, 10, 20, 30, 40, 50, [60, '60 µm']] }, up: { from: 0, to: 0.125, marks: [] } });
  f.svg.append(linen(W, H), ...a.ground,
    ...FLEECES.map(([name, um], i) => svg('g', {}, svg('path', { d: `M${a.X(um)},${290} v${i % 2 ? 20 : 6}`, stroke: LOOK.color.soft, 'stroke-width': 1.3 }), LOOK.soft(a.X(um), i % 2 ? 322 : 308, name, { anchor: i === 0 ? 'end' : 'middle' }))),
    g);
  const [red, wool] = [LOOK.deep(COL.bad), LOOK.deep(COL.fibre)];

  const paint = () => {
    const sd = CV * mean;
    const pdf = (u: number) => Math.exp(-((u - mean) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
    const run = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 2) + 1 }, (_, i) => [from + i / 2, pdf(from + i / 2)] as const);
    const flat = (from: number, to: number) => [[from, 0], [to, 0]] as const;
    const c = comfort(mean);
    const ok = c >= COMFORT;
    const thick = Math.round((1 - c) * 100);
    const ends = sample(mean);
    const poke = ends.filter((um) => um > PRICKLE).length;
    const parts: SVGElement[] = [
      LOOK.ink(16, 24, poke === 0 ? `None of ${ENDS} fiber ends poke` : `${poke} of ${ENDS} fiber ends poke`, { as: 'title', color: ok ? LOOK.color.ink : red }),
      LOOK.ink(384, 24, ok ? 'feels soft' : 'feels prickly', { anchor: 'end', color: ok ? LOOK.deep(COL.good) : red }),
      a.between(run(0, PRICKLE), flat(0, PRICKLE), COL.fibre, 0.45),
      a.between(run(PRICKLE, HI), flat(PRICKLE, HI), COL.bad, 0.6),
      a.curve(run(0, PRICKLE), wool), a.curve(run(PRICKLE, HI), COL.bad),
      stitch([[a.X(PRICKLE), 168], [a.X(PRICKLE), 268]], red),
      LOOK.ink(a.X(PRICKLE) + 7, 180, 'stiff enough to poke', { color: red }),
      LOOK.ink(a.X(PRICKLE) - 7, 180, 'bends', { anchor: 'end', color: wool }),
      svg('path', { d: `M${a.X(mean)},268 l-5.5,9 h11 Z`, fill: COL.you, stroke: '#ffffff', 'stroke-width': 1 }),
      // The skin, and the ends that meet it.
      LOOK.ink(16, 154, 'How thick this wool’s fibers are'),
      svg('path', { d: `M0,${SKIN} H${W} V${SKIN + 30} H0 Z`, fill: '#ecc3b0' }), svg('path', { d: `M0,${SKIN} H${W}`, stroke: '#b9806b', 'stroke-width': 1.3 }),
    ];
    // Spread so that thick and thin stand mixed: 17 and 40 share no factor.
    for (let i = 0; i < ENDS; i++) {
      const um = ends[(i * 17) % ENDS];
      const x = 20 + i * 9.23;
      const hard = um > PRICKLE;
      const wide = um * 0.13;
      parts.push(svg('path', { d: hard ? `M${x - 2},${SKIN - 60} L${x},${SKIN + 4}` : `M${x - 2},${SKIN - 60} C${x - 2},${SKIN - 26} ${x - 1},${SKIN - 3} ${x + 5.5},${SKIN - 3}`, fill: 'none', stroke: hard ? COL.bad : COL.fibre, 'stroke-width': wide.toFixed(1), 'stroke-linecap': hard ? 'butt' : 'round' }));
      if (hard) parts.push(svg('ellipse', { cx: x, cy: SKIN + 9, rx: 9, ry: 8, fill: COL.bad, opacity: 0.28 }), svg('path', { d: `M${x - 6},${SKIN + 5} q6,7 12,0`, fill: 'none', stroke: red, 'stroke-width': 1.6 }));
    }
    redraw(g, ...parts);
    f.readout.textContent = ok
      ? `This wool feels soft. Its fibers average ${mean} microns, and ${poke ? 'so few are stiff enough to poke that most people do not notice' : 'nearly all of them bend when they touch the skin'} (${thick < 1 ? 'under 1' : thick}%).${mean < 19 ? ' Coarser wool would still feel soft: how far up can you go?' : ''}`
      : `${thick}% of the fibers are thicker than 30 microns. They poke instead of bending, and most people feel it. ${mean <= PRICKLE ? 'The average fiber bends, but the thick ones still itch.' : 'Swap in finer wool.'}`;
    // It starts prickly, so the soft side is what is left to find.
    if (ok && mean >= 19) t.done();
  };

  const s = slider('Average fiber', { min: 14, max: 40, step: 1, value: mean, show: (v) => `${v} microns thick`, onInput: (v) => { mean = v; paint(); }, color: 'you' });
  f.controls.append(s.node);
  paint();
  return f.node;
});
