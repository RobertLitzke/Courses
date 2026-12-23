// Branch K4: how William Lee's stocking frame makes a row of loops. Each
// needle is a bearded needle: a hook whose springy tip (the beard) can be
// pressed into a groove in the shank to close it. One cycle, on every needle
// of the frame at once: yarn is laid across the needles and pushed into
// loops between them by thin plates (sinkers); the new loops are drawn under
// the beards; a presser bar closes the beards; the old loops are pushed over
// the closed beards and off, over the new loops; the beards spring open.
// Three needles stand for the hundreds of a frame. The old loops belong to
// the knitted cloth (cloth color); the new yarn is yarn color.
// An everyday figure on the dark ground: the reader should be able to work out
// why the beard has to close, because only then can the old loop slide off over
// the hook that holds the new one. One needle from the side shows the hook;
// three from the front show that the whole row moves at once.
// Goal 'cycle': every step seen.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { blend } from '../../../../models/diagram-art/src/tone';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { figure } from './kit';
import { LIT, LOOK, strand } from './look';
import { lit } from './pieces';

export const STEPS: readonly string[] = [
  'Each needle holds the last loop of the cloth on its shank, behind the open beard.',
  'Yarn is laid across all the needles, and thin plates called sinkers push it down between them into a row of new loops.',
  'The needles draw back, so the new loops slide under the beards, into the hooks.',
  'A presser bar comes down and closes every beard at once, tucking its tip into a groove in the shank.',
  'The old loops are pushed forward over the closed beards and off the needles, over the new loops. The new loops now hold the old ones.',
  'The presser lifts and the beards spring open. The new loops are now the last row of the cloth, and the cycle starts again.',
];

const [W, H] = [400, 342];
/** The needle from the side: its height, and along it where the cloth's loop rests, where the sinker works, and the inside of the hook. */
const [NY, REST, SINK, HOOK] = [92, 96, 176, 318];
/** Three needles from the front, end on, and how far down one row of cloth hangs from the next. */
const [FY, ROW] = [246, 19];
const FRONT = [92, 200, 308];

/** Where everything stands at the end of a step; the figure slides between them. */
interface Pose { old: number; fresh: number; made: number; sink: number; press: number }
const POSES: readonly Pose[] = [
  { old: 0, fresh: SINK, made: 0, sink: 0, press: 0 },
  { old: 0, fresh: SINK, made: 1, sink: 1, press: 0 },
  { old: 0, fresh: HOOK, made: 1, sink: 0, press: 0 },
  { old: 0, fresh: HOOK, made: 1, sink: 0, press: 1 },
  { old: 1, fresh: HOOK, made: 1, sink: 0, press: 1 },
  { old: 1, fresh: REST, made: 1, sink: 0, press: 0 },
];

export const beardFigure = figure(['cycle'], (_ctx, t) => {
  const f = LOOK.frame(W, H, 4, LOOK.dusk);
  const g = svg('g');
  const steel = lit('#aab4c8');
  f.svg.append(steel.defs, g);
  let step = 0;
  let max = 0;
  let [from, to]: [Pose, Pose] = [POSES[0], POSES[0]];

  /** The cloth from the side: a chain of loops hanging from (x, y). */
  const chain = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => strand(`M${x},${y + i * 17} c-7,6 -7,17 0,23 c7,-6 7,-17 0,-23`, 4.4, LIT.cloth));

  const draw = (k: number) => {
    const p = Object.fromEntries(Object.keys(from).map((key) => [key, from[key as keyof Pose] + (to[key as keyof Pose] - from[key as keyof Pose]) * k])) as unknown as Pose;
    const last = step === 5;
    const parts: SVGElement[] = [
      LOOK.cream(16, 23, 'One needle from the side', { as: 'title' }), LOOK.cream(384, 23, `step ${step + 1} of ${STEPS.length}`, { anchor: 'end' }),
    ];
    // Shank, hook and beard. Pressed, the tip lies in the groove.
    const tip = NY - 20 + 17 * p.press;
    parts.push(svg('rect', { x: 0, y: NY - 4, width: 340, height: 8, fill: steel.url }), svg('rect', { x: 246, y: NY - 4.5, width: 20, height: 4.5, rx: 2, fill: '#1b2352' }),
      svg('path', { d: `M338,${NY} C360,${NY} 360,${NY - 22} 338,${NY - 20} L254,${tip}`, fill: 'none', stroke: '#56617c', 'stroke-width': 6, 'stroke-linecap': 'round' }),
      svg('path', { d: `M338,${NY - 1} C359,${NY - 1} 359,${NY - 22.5} 338,${NY - 20.8} L254,${tip - 0.8}`, fill: 'none', stroke: '#cdd5e4', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    // The old loop: along the shank, over the closed beard and off the end, to hang on the new one.
    const u = p.old;
    const off = u > 0.72 ? (u - 0.72) / 0.28 : 0;
    const ox = u <= 0.72 ? REST + (u / 0.72) * (366 - REST) : 366 + (HOOK - 366) * off;
    const oy = NY - 8 - (ox > 236 && off === 0 ? Math.min(18, (ox - 236) * 0.35) : off < 1 ? 18 : 0) + off * 50;
    // The new yarn: a loop over the needle, sunk between it and the next.
    const drop = 10 + 26 * p.made;
    const rose = last ? blend(LIT.yarn, LIT.cloth, Math.min(1, k)) : LIT.yarn;
    const loop = (x: number, y: number, long: number, color: string) => strand(`M${x},${y} c-8,8 -7,${long} 0,${long} c7,0 8,${8 - long} 0,${-long}`, 5, color);
    if (last) parts.push(...chain(p.fresh, NY + 26, 3), loop(p.fresh, NY - 8, 40, rose));
    else {
      if (u < 1) parts.push(...chain(ox, oy + (u ? 24 : 26), 3), loop(ox, oy, 32, LIT.cloth));
      if (step > 0) parts.push(loop(p.fresh, NY - 8, drop + 6, rose));
      if (u >= 1) parts.push(...chain(ox, NY + 26, 3));
    }
    if (p.sink > 0.02) parts.push(svg('path', { d: `M${SINK + 9},${NY - 58 + 26 * p.sink} h15 v34 l-7,9 h-8 Z`, fill: '#d8b88e', opacity: Math.min(1, p.sink * 2) }), LOOK.cream(SINK + 30, NY - 28, 'sinker'));
    const py = NY - 52 + 34 * p.press;
    if (p.press > 0.02) parts.push(svg('rect', { x: 272, y: py - 16, width: 20, height: 22, rx: 3, fill: '#d8b88e', opacity: Math.min(1, p.press * 2) }), LOOK.cream(264, py - 4, 'presser bar', { anchor: 'end' }));
    if (step === 0) parts.push(LOOK.cream(300, NY - 30, 'beard, open', { anchor: 'middle' }), LOOK.pale(256, NY + 20, 'groove', { anchor: 'middle' }), LOOK.pale(20, NY - 12, 'shank'), LOOK.pale(REST + 18, NY + 44, 'cloth already made', { color: LOOK.lit(LIT.cloth) }), LOOK.pale(366, NY - 8, 'hook'));
    if (step === 1) parts.push(LOOK.cream(SINK + 14, NY + 28, 'new yarn', { color: LOOK.lit(LIT.yarn) }));

    // From the front: the same moment on three needles.
    parts.push(svg('line', { x1: 16, y1: 184, x2: 384, y2: 184, stroke: LOOK.color.pale, 'stroke-width': 0.8, opacity: 0.3 }), LOOK.cream(16, 206, 'Three needles from the front', { as: 'title' }));
    const row = (y: number, sag: number, color: string) => {
      let d = `M20,${y + sag}`;
      FRONT.forEach((x, i) => { d += ` C${x - 34},${y + sag} ${x - 26},${y - 12} ${x},${y - 12} S${x + 34},${y + sag} ${i === 2 ? 380 : x + 54},${y + sag}`; });
      return strand(d, 5.4, color);
    };
    const held = u < 1 && !last;
    const lower = last ? ROW : u * ROW;
    parts.push(...[2, 1].map((r) => row(FY + lower + r * ROW, 20, LIT.cloth)));
    parts.push(row(FY + lower, 20, LIT.cloth));
    parts.push(...FRONT.flatMap((x) => [svg('circle', { cx: x, cy: FY, r: 7.5, fill: '#56617c' }), svg('circle', { cx: x - 1, cy: FY - 1, r: 5.6, fill: '#cdd5e4' })]));
    if (step > 0) parts.push(row(FY - (held ? 7 : 0), 1 + 19 * p.made, rose));
    if (p.sink > 0.02) for (const x of [146, 254]) parts.push(svg('path', { d: `M${x - 8},${FY - 34} h16 v${26 * p.sink} l-8,7 l-8,-7 Z`, fill: '#d8b88e', opacity: Math.min(1, p.sink * 2) }));
    if (p.press > 0.02) parts.push(svg('rect', { x: 20, y: FY - 48 + 22 * p.press, width: 360, height: 10, rx: 3, fill: '#d8b88e', opacity: Math.min(1, p.press * 2) }));
    redraw(g, ...parts);
  };
  const move = glide(draw, 0.8);

  const go = (next: number) => {
    // The end of a cycle is the start of the next: nothing has to move.
    [from, to] = next === 0 ? [POSES[0], POSES[0]] : [POSES[next > step ? next - 1 : next], POSES[next]];
    step = next;
    move();
    f.readout.textContent = STEPS[step] + (step === 1 ? ' Every needle across the frame works at once.' : '');
    max = Math.max(max, step);
    if (max === STEPS.length - 1) t.done();
  };
  f.controls.append(el('div.row', {},
    el('button.btn.btn-small', { type: 'button', onclick: () => go(Math.max(0, step - 1)) }, 'Back'),
    el('button.btn.btn-small', { type: 'button', onclick: () => go((step + 1) % STEPS.length) }, 'Next step')));
  go(0);
  return f.node;
});
