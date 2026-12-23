// Lesson 12, Foxfire: the fungal light cycle (a still), and the decoy
// experiment, fake mushrooms lit green or left dark on a forest floor,
// counted night by night.
//
// The decoys are for: work out how many nights of counting it takes before
// the lit one's lead is more than chance. A marquee: the reader runs the
// nights, and every insect stays on the mushroom it stuck to.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { fade } from '../../../../models/diagram-art/src/paint';
import { stage, stir, type Ctx, type Stage } from '../../../../models/diagram-art/src/stage';
import { COL, figure, player, slider } from './kit';
import { DARK_X, LIT_X, paintDecoys, paintNight } from './glow-art';
import { INK, LOOK } from './look';
import { notes } from './pieces';

const W = 400;

// ---- The light cycle (still) -----------------------------------------------------------------------

export const cycleLightStill = () => {
  const s = LOOK.still(W, 306, LOOK.dusk);
  const [cx, cy, r] = [200, 150, 74];
  const at = (a: number, rr = r) => [cx + rr * Math.cos((a * Math.PI) / 180), cy + rr * Math.sin((a * Math.PI) / 180)] as const;
  const green = LOOK.lit(COL.glow);
  const arc = (from: number, to: number, color: string, w: number) => {
    const [[x1, y1], [x2, y2], [hx, hy]] = [at(from), at(to), at(to - 7)];
    const a = Math.atan2(y2 - hy, x2 - hx);
    const wing = (k: number) => `M${x2},${y2}l${-11 * Math.cos(a + k)},${-11 * Math.sin(a + k)}`;
    return svg('path', { d: `M${x1},${y1}A${r},${r} 0 0 1 ${x2},${y2}${wing(0.5)}${wing(-0.5)}`, stroke: color, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' });
  };
  // One molecule, drawn as a ring with what the enzymes have changed on it.
  const molecule = (a: number, fill: string, extra: SVGElement[] = []) => {
    const [x, y] = at(a);
    const hex = (q: number) => Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${(x + q * Math.sin((i * Math.PI) / 3)).toFixed(1)},${(y - q * Math.cos((i * Math.PI) / 3)).toFixed(1)}`).join('') + 'Z';
    return svg('g', {}, svg('path', { d: hex(13), fill, stroke: '#fbefe2', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }), ...extra);
  };
  const [lx, ly] = at(135, r);
  const id = 'fungi-foxfire';
  const [ox, oy] = at(90);
  s.svg.append(
    svg('defs', {}, svg('radialGradient', { id }, svg('stop', { offset: 0, 'stop-color': '#d9ffe6' }), svg('stop', { offset: 0.25, 'stop-color': COL.glow, 'stop-opacity': 0.75 }), svg('stop', { offset: 1, 'stop-color': COL.glow, 'stop-opacity': 0 }))),
    svg('circle', { cx: lx, cy: ly, r: 62, fill: `url(#${id})` }),
    arc(-66, -24, COL.hypha, 3), arc(24, 66, COL.hypha, 3), arc(114, 156, green, 3.6), arc(204, 246, COL.hypha, 3),
    molecule(-90, '#8d7355'), molecule(0, '#b9975b'),
    molecule(90, COL.glow, [svg('circle', { cx: ox + 13, cy: oy - 9, r: 5.5, fill: '#fbefe2' })]),
    molecule(180, '#6b5a5e'),
    LOOK.cream(cx, 30, 'caffeic acid', { as: 'title', anchor: 'middle' }), LOOK.pale(cx, 46, 'found in many plants and fungi', { anchor: 'middle' }),
    LOOK.cream(296, 155, 'hispidin', { as: 'title' }),
    LOOK.cream(cx + 24, 246, 'luciferin', { as: 'title', color: green }), ...notes(cx + 24, 262, ['the molecule', 'that will glow'], { dusk: true }),
    LOOK.cream(104, 148, 'spent', { as: 'title', anchor: 'end' }), LOOK.cream(104, 165, 'luciferin', { as: 'title', anchor: 'end' }),
    LOOK.cream(12, 262, 'with oxygen from', { color: green }), LOOK.cream(12, 277, 'the air: green light', { color: green }),
    ...notes(274, 206, ['an oxygen atom', 'goes on'], { dusk: true }),
    LOOK.pale(cx, cy - 4, 'four steps,', { anchor: 'middle' }), LOOK.pale(cx, cy + 11, 'four enzymes', { anchor: 'middle' }),
  );
  return { node: s.node };
};

// ---- The decoys -------------------------------------------------------------------------------------

/** Insects caught on one lit and one dark decoy on each night (a fixed, made-up run with the means below). */
const LIT = [3, 1, 4, 2, 0, 5, 2, 3, 1, 4, 2, 3, 6, 1, 2, 3, 2, 4, 1, 3];
const DARK = [1, 2, 0, 1, 0, 2, 1, 0, 3, 1, 0, 1, 2, 0, 1, 1, 0, 2, 1, 0];

export function decoys(nights: number): { lit: number; dark: number; litNights: number[]; darkNights: number[] } {
  const litNights = LIT.slice(0, nights);
  const darkNights = DARK.slice(0, nights);
  return { lit: litNights.reduce((a, b) => a + b, 0), dark: darkNights.reduce((a, b) => a + b, 0), litNights, darkNights };
}

/** Rough check: is the lit total clear of chance? (a sign test on nights where one side won) */
export function clearWin(litNights: readonly number[], darkNights: readonly number[]): boolean {
  let wins = 0;
  let n = 0;
  litNights.forEach((l, i) => { if (l !== darkNights[i]) { n++; if (l > darkNights[i]) wins++; } });
  if (n === 0) return false;
  // Two-sided 95%: wins must exceed n/2 by about 1.96 standard deviations.
  return wins - n / 2 > 1.96 * Math.sqrt(n) / 2;
}

/** Nights one decoy beat the other, how many of those the lit one won, and the wins chance alone would give 19 times in 20. */
function record(lit: readonly number[], dark: readonly number[]): { wins: number; n: number; from: number; to: number } {
  const told = lit.map((l, i) => l - dark[i]).filter((d) => d !== 0);
  const n = told.length;
  const half = (1.96 * Math.sqrt(n)) / 2;
  return { wins: told.filter((d) => d > 0).length, n, from: Math.max(0, Math.ceil(n / 2 - half)), to: Math.min(n, Math.floor(n / 2 + half)) };
}

export const decoyFigure = figure(['nights'], (ctx, t) => {
  let nights = 1;
  let run = 0;
  const H = 344;
  const art: Stage = stage(W, H, (c: Ctx) => {
    art.still(c, 'night', (s) => paintNight(s, W, H));
    const d = decoys(nights);
    paintDecoys(c, d.lit, d.dark, run);
    c.fillStyle = fade('#170c14', 0.84);
    c.beginPath(); c.roundRect(8, 214, 384, 122, 8); c.fill();
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  const moths = stir(art.node, ctx, (dt) => { run += dt; art.flow(); });
  const green = LOOK.lit(COL.glow);
  const paint = () => {
    const d = decoys(nights);
    const win = clearWin(d.litNights, d.darkNights);
    const r = record(d.litNights, d.darkNights);
    // Night by night: one square an insect, the lit decoy's up and the dark one's down.
    const mid = 276;
    const X = (i: number) => 60 + i * 16.4;
    const squares = (list: readonly number[], up: boolean, fill: string) => list.flatMap((n, i) => Array.from({ length: n }, (_, k) => svg('rect', { x: X(i), y: up ? mid - 8 - k * 7 : mid + 2 + k * 7, width: 11, height: 5.6, rx: 1.4, fill })));
    const Q = (n: number) => 206 + (n * 170) / 20;
    redraw(g,
      LOOK.cream(12, 32, nights === 1 ? '1 night' : `${nights} nights`, { as: 'figure' }),
      LOOK.cream(LIT_X, 207, `lit: ${d.lit} caught`, { anchor: 'middle', color: green, edge: '#160c13' }),
      LOOK.cream(DARK_X, 207, `dark: ${d.dark} caught`, { anchor: 'middle', edge: '#160c13' }),
      LOOK.pale(388, 24, 'sticky glue on each', { anchor: 'end' }),
      LOOK.cream(18, mid - 18, 'lit', { color: green }), LOOK.cream(18, mid + 16, 'dark'),
      ...squares(d.litNights, true, green), ...squares(d.darkNights, false, '#cdb6c0'),
      svg('path', { d: `M${X(0) - 4},${mid}H${X(20) - 2}`, stroke: INK.pale, 'stroke-width': 1.2 }),
      // The lit decoy's wins against what chance alone would give.
      LOOK.cream(18, 326, `lit won ${r.wins}, dark ${r.n - r.wins}, tied ${nights - r.n}`),
      svg('path', { d: `M${Q(0)},322H${Q(20)}`, stroke: INK.pale, 'stroke-width': 1, opacity: 0.6 }),
      svg('rect', { x: Q(r.from) - 4, y: 315, width: Q(r.to) - Q(r.from) + 8, height: 14, rx: 7, fill: '#8d7580', opacity: 0.75 }),
      LOOK.pale((Q(r.from) + Q(r.to)) / 2 < 236 ? 206 : (Q(r.from) + Q(r.to)) / 2, 311, 'by chance', { anchor: (Q(r.from) + Q(r.to)) / 2 < 236 ? 'start' : 'middle', edge: '#170c14' }),
      svg('circle', { cx: Q(r.wins), cy: 322, r: 6, fill: win ? green : '#fbefe2', stroke: '#170c14', 'stroke-width': 1.5 }),
    );
    art.paint();
    f.readout.textContent = nights < 3
      ? 'One or two nights prove nothing: a moth that happened past, or a gust of wind, decides the count.'
      : win
        ? `After ${nights} nights the lit decoy has won so often that chance is a poor explanation: insects are drawn to the glow.`
        : `After ${nights} nights the lit decoy is ahead, but not yet by more than chance could give. Keep counting.`;
    if (win && nights >= 10) t.done();
  };
  const ns = slider('Nights', 1, 20, 1, nights, (v) => `${v}`, (v) => { nights = v; paint(); moths.wake(); }, 'glow');
  const play = player(ns, ctx, { seconds: 12 });
  f.controls.append(play.node, ns.node);
  paint();
  return f.node;
});
