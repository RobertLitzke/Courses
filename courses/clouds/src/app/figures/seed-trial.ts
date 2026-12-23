// Did seeding work? What the reader should work out: storms differ so much by
// themselves that one winter cannot show a 15% gain, many winters can, and
// letting the seeder pick the storms makes a gap that is not the seeding.

import { judge, runTrial, STORMS_PER_WINTER, TRUE_EFFECT } from '../../core/cold-cloud';
import { el, svg } from 'didactics/dom';
import { line, redraw } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { COL, figure, slider } from './kit';
import { INK, LOOK, bands } from './look';
import { JUST_RIGHT, TOO_MUCH } from './seed-art';

export const trialFigure = figure(['clear'], (_ctx, t) => {
  const [W, H, X0, X1] = [400, 324, 88, 380];
  const f = LOOK.frame(W, H, 5);
  let winters = 1;
  let random = true;
  let deal = 0; // which run of winters: "New winters" deals another
  let truth = false;
  const [ice, soft, green] = [LOOK.deep(COL.ice), INK.soft, '#1f6b45'];
  const snow = axes(LOOK, { x: X0, y: 40, w: X1 - X0, h: 136, across: { from: 1.5, to: 45, log: true, marks: [2, 5, 10, 20, 40] }, up: { from: 0, to: 1, marks: [] } });
  const ROW = { seeded: 73, other: 143 };
  // The result: how many times the snow, 0.5 to 2.5.
  const RY = 256;
  const R = (v: number) => X0 + ((Math.min(2.5, Math.max(0.5, v)) - 0.5) / 2) * (X1 - X0);
  const live = svg('g');
  f.svg.append(
    bands(W, H), ...snow.ground, line(X0, 108, X1, 108, INK.ink, 0.8, { opacity: 0.25 }),
    LOOK.soft(X0 - 6, 194, 'mm of water', { anchor: 'end' }),
    svg('rect', { x: X0, y: RY - 15, width: X1 - X0, height: 30, fill: '#ffffff', opacity: 0.4 }), line(X0, RY + 15, X1, RY + 15, INK.ink, 1.3),
    ...[0.5, 1, 1.5, 2, 2.5].flatMap((k) => [line(R(k), RY + 15, R(k), RY + 20, INK.ink, 1.2), LOOK.soft(R(k), RY + 33, `${k}×`, { anchor: 'middle' })]),
    line(R(1), RY - 18, R(1), RY + 15, INK.ink, 1.4, { 'stroke-dasharray': '4 3' }), LOOK.soft(R(1), RY - 23, 'no difference', { anchor: 'middle' }),
    LOOK.ink(X0 - 6, RY - 2, 'seeded ÷', { anchor: 'end' }), LOOK.ink(X0 - 6, RY + 13, 'not seeded', { anchor: 'end' }),
    live);
  const paint = () => {
    // The same storms each time, so more winters only add to what was seen.
    const storms = runTrial(winters, random, (random ? 1 : 2) + deal * 10);
    const v = judge(storms);
    const jitter = makeRng(5);
    const middle = (list: number[]) => Math.exp(list.reduce((a, m) => a + Math.log(m), 0) / Math.max(1, list.length));
    const seededMm = middle(storms.filter((s) => s.seeded).map((s) => s.mm));
    const otherMm = middle(storms.filter((s) => !s.seeded).map((s) => s.mm));
    const picked = middle(storms.filter((s) => s.seeded).map((s) => s.natural));
    const bar = (mm: number, y: number, color: string) => line(snow.X(mm), y - 30, snow.X(mm), y + 30, color, 3.4);
    redraw(live,
      LOOK.ink(12, 17, `${storms.length} storms, a dot for each one’s snow`), LOOK.soft(12, 32, 'thick line: the middle of each group'),
      ...storms.map((s) => svg('circle', { cx: Math.max(X0, Math.min(X1, snow.X(s.mm))).toFixed(1), cy: ((s.seeded ? ROW.seeded : ROW.other) + (jitter() - 0.5) * 50).toFixed(1), r: winters > 12 ? 2.2 : 3.2, fill: s.seeded ? COL.ice : '#8a7fa6', opacity: 0.6 })),
      bar(seededMm, ROW.seeded, ice), bar(otherMm, ROW.other, INK.ink),
      ...(random ? [LOOK.ink(X0 - 6, ROW.seeded + 4, 'seeded', { anchor: 'end', color: ice })] : [
        LOOK.ink(X0 - 6, ROW.seeded - 3, 'picked,', { anchor: 'end', color: ice }), LOOK.ink(X0 - 6, ROW.seeded + 12, 'seeded', { anchor: 'end', color: ice }),
        line(snow.X(picked), ROW.seeded - 30, snow.X(picked), ROW.seeded + 30, ice, 2, { 'stroke-dasharray': '4 4' }),
        LOOK.ink(X1 - 4, 20, 'dashed: the same', { anchor: 'end', color: ice }), LOOK.ink(X1 - 4, 34, 'storms, unseeded', { anchor: 'end', color: ice }),
      ]),
      LOOK.ink(X0 - 6, ROW.other + 4, 'not seeded', { anchor: 'end', color: soft }),
      // The verdict: how many times the snow, and the range luck allows.
      ...(random ? [svg('rect', { x: R(v.low), y: RY - 7, width: R(v.high) - R(v.low), height: 14, rx: 7, fill: v.low > 1 ? JUST_RIGHT : TOO_MUCH, stroke: v.low > 1 ? green : LOOK.deep(COL.env), 'stroke-width': 1.4 }), LOOK.soft(X1, RY - 23, 'bar: the range luck allows', { anchor: 'end' })] : []),
      svg('circle', { cx: R(v.ratio), cy: RY, r: 5.6, fill: COL.ice, stroke: '#ffffff', 'stroke-width': 1.4 }),
      ...(v.ratio > 2.5 ? [LOOK.ink(X1 - 12, RY + 4, `${v.ratio.toFixed(1)}× →`, { anchor: 'end', color: ice })] : []),
      ...(truth ? [line(R(TRUE_EFFECT), RY - 15, R(TRUE_EFFECT), RY + 15, green, 3), LOOK.ink(X0, RY + 53, 'the truth (green line): seeding adds 15%', { color: green })] : []),
    );
    const times = `${v.ratio.toFixed(2)} times`;
    const range = `Luck alone could have put it anywhere from ${v.low.toFixed(2)} to ${v.high.toFixed(2)} times.`;
    f.readout.textContent = !random
      ? `The picked storms brought ${times} the snow of the others. Unseeded, they would still have brought ${(picked / otherMm).toFixed(2)} times as much: the seeder picked storms that were going to snow anyway. Most of the gap is the pick, not the seeding.`
      : v.low > 1
        ? `Seeded storms brought ${times} the snow of the others. ${range} The whole range is above 1: after ${winters} winters, seeding has made a difference, and a small one.`
        : `Seeded storms brought ${times} the snow of the others. ${range} That range includes 1, “no difference”, so ${winters === 1 ? 'one winter' : `${winters} winters`} can’t tell.`;
    if (t.goal === 'clear' && random && v.low > 1) t.done();
  };
  const seg = el('div.seg', {}, ...([['Coin toss', true], ['Seeder’s pick', false]] as const).map(([text, r]) => el('button', {
    type: 'button',
    className: r === random ? 'on' : '',
    onclick: (e: MouseEvent) => {
      random = r;
      seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
      paint();
    },
  }, text)));
  f.controls.append(
    slider('Winters', 1, 30, 1, winters, (v) => `${v} (${v * STORMS_PER_WINTER} storms)`, (v) => { winters = v; paint(); }, 'ice').node,
    el('label.fig-slider', {}, el('span', {}, 'Seeded by'), seg),
    el('div.chips', {},
      el('button.chip', { type: 'button', onclick: () => { deal++; paint(); } }, 'New winters'),
      el('button.chip', { type: 'button', onclick: (e: MouseEvent) => { truth = !truth; (e.currentTarget as HTMLElement).textContent = truth ? 'Hide the truth' : 'Show the true effect'; paint(); } }, 'Show the true effect')),
  );
  paint();
  return f.node;
});
