// Lesson 3, Why is a rainbow always opposite the Sun?: rays through one
// raindrop and where they come out (the pile-up at 42°), and the bows round
// the point opposite the Sun for a chosen Sun height (guess first).

import { svg } from 'didactics/dom';
import { line, polyline, redraw, small } from 'didactics/draw';
import type { P } from 'didactics/draw';
import { COL, figure, frame, guessFirst, slider, toggles } from './kit';
import { bowAngle, dropTurn, waterIndex, waveColour } from './light';

const NR = waterIndex(650);
const NV = waterIndex(410);

/** How far from the point opposite the Sun a ray comes out, in degrees: for one reflection 180° less its turn, for two its turn less 180°. */
export function fromAntisolar(b: number, n: number, k: number): number {
  const turn = dropTurn(b, n, k);
  const a = k === 1 ? 180 - turn : turn - 180;
  return ((a % 360) + 360) % 360;
}

/** The entry height whose ray comes out at the bow (where the angle has its turning point). */
export function bowRay(n: number, k = 1): number {
  return Math.sqrt(1 - (n * n - 1) / (k * (k + 2)));
}

/** The points of a ray through a drop of radius `r` at (cx, cy), entering from the left at height `b`, with `k` reflections, and its exit direction (screen coordinates). */
export function dropPath(cx: number, cy: number, r: number, b: number, n: number, k: number): { pts: P[]; out: P } {
  const i = Math.asin(b);
  const rr = Math.asin(b / n);
  const at = (a: number): P => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  let a = Math.PI - i;
  const pts: P[] = [[0, cy - r * b], at(a)];
  for (let j = 0; j <= k; j++) {
    a -= Math.PI - 2 * rr;
    pts.push(at(a));
  }
  const d = -(2 * (i - rr) + k * (Math.PI - 2 * rr));
  return { pts, out: [Math.cos(d), -Math.sin(d)] };
}

export const dropFigure = figure(['bow'], (_ctx, t) => {
  const f = frame(400, 300, 3);
  const g = svg('g');
  f.svg.append(g);
  let b = 0.5;
  let k = 1;
  const cx = 135;
  const cy = 120;
  const r = 70;
  // The graph: entry height across, angle from the antisolar point up (0 to 90°).
  const gx = 230;
  const gw = 150;
  const gy = 280;
  const gh = 250;
  const X = (bb: number) => gx + bb * gw;
  const Y = (deg: number) => gy - (Math.min(deg, 90) / 90) * gh;
  const paint = () => {
    const red = dropPath(cx, cy, r, b, NR, k);
    const vio = dropPath(cx, cy, r, b, NV, k);
    const last = red.pts[red.pts.length - 1];
    const lastV = vio.pts[vio.pts.length - 1];
    const curve = (n: number) => Array.from({ length: 200 }, (_, j) => (j + 0.5) / 200).map((bb): P => [X(bb), Y(fromAntisolar(bb, n, k))]).filter((p) => p[1] > gy - gh - 1);
    const ticks = Array.from({ length: 40 }, (_, j) => (j + 0.5) / 40).map((bb) => fromAntisolar(bb, NR, k)).filter((d) => d <= 90);
    const aR = fromAntisolar(b, NR, k);
    const aV = fromAntisolar(b, NV, k);
    const bowR = bowAngle(NR, k);
    redraw(
      g,
      svg('circle', { cx, cy, r, fill: COL.water, opacity: 0.18, stroke: COL.water, 'stroke-width': 1.5 }),
      small(4, cy - r * b - 6, 'sunlight'),
      polyline(red.pts, waveColour(650), 2),
      polyline(vio.pts, waveColour(410), 1.5, { opacity: 0.8 }),
      line(last[0], last[1], last[0] + red.out[0] * 90, last[1] + red.out[1] * 90, waveColour(650), 2),
      line(lastV[0], lastV[1], lastV[0] + vio.out[0] * 90, lastV[1] + vio.out[1] * 90, waveColour(410), 1.5),
      svg('rect', { x: gx, y: gy - gh, width: gw, height: gh, fill: 'none', stroke: COL.grid }),
      polyline(curve(NR), waveColour(650), 1.8),
      polyline(curve(NV), waveColour(410), 1.4),
      line(gx, Y(bowR), gx + gw, Y(bowR), COL.soft, 1, { 'stroke-dasharray': '3 3' }),
      small(gx + gw, Y(bowR) - 4, `${bowR.toFixed(1)}°`, { anchor: 'end' }),
      ...ticks.map((d) => line(gx + gw + 2, Y(d), gx + gw + 12, Y(d), COL.ray, 1)),
      svg('circle', { cx: X(b), cy: Y(aR), r: 4, fill: COL.you }),
      small(gx + gw / 2, gy + 14, 'where the ray enters: centre to edge', { anchor: 'middle' }),
      small(gx - 4, gy - gh + 8, '90°', { anchor: 'end' }),
      small(gx - 4, gy, '0°', { anchor: 'end' }),
      small(398, gy - gh - 6, '40 rays', { anchor: 'end' }),
    );
    f.readout.textContent = `The ray enters ${Math.round(b * 100)}% of the way from the drop's centre to its edge and leaves ${aR.toFixed(1)}° (red) and ${aV.toFixed(1)}° (violet) from the point opposite the Sun. ${Math.abs(aR - bowR) < 0.3 ? `This is the bow: nearby rays leave at almost the same angle, ${k === 1 ? 'the furthest out any ray gets' : 'the closest in any twice-reflected ray gets'}.` : ''}`;
    if (k === 1 && Math.abs(b - bowRay(NR)) < 0.03 && t.goal === 'bow') t.done();
  };
  const s = slider('Where the ray enters', { min: 0, max: 0.99, step: 0.01, value: b, show: (v) => `${Math.round(v * 100)}%`, onInput: (v) => { b = v; paint(); }, color: 'ray' });
  const sw = toggles(['Two reflections'], [false], (on) => { k = on[0] ? 2 : 1; paint(); });
  f.controls.append(sw.node, s.node);
  paint();
  return f.node;
});

/** The highest a bow reaches above the horizon, in degrees, with the Sun `h` up: its outer edge less the Sun's height. */
export const bowTop = (h: number, k: number) => (k === 1 ? bowAngle(NR, 1) : bowAngle(NV, 2)) - h;

let bows = 0;

export const bowHeightFigure = figure(['second'], (_ctx, t) => {
  const clip = `bow-sky-${++bows}`;
  const f = frame(400, 260, 3);
  const g = svg('g');
  f.svg.append(svg('defs', {}, svg('clipPath', { id: clip }, svg('rect', { x: 0, y: 0, width: 400, height: 200 }))), g);
  let h = 60;
  const HZ = 200;
  const S = 2.6;
  const bands = (k: number): SVGElement[] =>
    [650, 600, 560, 520, 470, 420].map((nm, j, all) => {
      const n = waterIndex(nm);
      const rad = bowAngle(n, k) * S;
      return svg('circle', { cx: 200, cy: HZ + h * S, r: rad, fill: 'none', stroke: waveColour(nm), 'stroke-width': k === 1 ? 3 : 3.8, opacity: k === 1 ? 0.9 : 0.5, 'clip-path': `url(#${clip})`, 'data-band': j / all.length });
    });
  const paint = () => {
    const p = bowTop(h, 1);
    const s = bowTop(h, 2);
    redraw(
      g,
      svg('rect', { x: 0, y: 0, width: 400, height: HZ, fill: '#7d8ea6' }),
      ...(guessed() ? [...bands(1), ...bands(2)] : []),
      svg('rect', { x: 0, y: HZ, width: 400, height: 60, fill: COL.land }),
      line(200, HZ - 6, 200, HZ + 6, COL.paper, 1),
      small(200, HZ + 18, `point opposite the Sun: ${h.toFixed(0)}° below the horizon`, { anchor: 'middle', fill: COL.paper }),
      small(8, 16, 'Facing away from the Sun, toward the rain', { fill: COL.paper }),
    );
    if (!guessed()) return;
    f.readout.textContent = `Sun ${h.toFixed(0)}° up. ${p > 0 ? `The main bow stands ${p.toFixed(0)}° high at its top` : 'The main bow is entirely below the horizon'}; ${s > 0 ? `the second bow reaches ${s.toFixed(0)}°` : 'so is the second bow'}.`;
    if (p <= 0 && s > 0 && t.goal === 'second') t.done();
  };
  const sun = slider('Sun height', { min: 0, max: 65, step: 1, value: h, show: (v) => `${v}°`, onInput: (v) => { h = v; paint(); }, color: 'sun' });
  f.controls.append(sun.node);
  const guessed = guessFirst(t, f, {
    ask: 'The Sun is 60° up behind you, and rain is falling ahead of you. Where is the rainbow?',
    options: ['High in the sky ahead', 'Low on the horizon ahead', 'Nowhere: it is below the horizon'],
    answer: 2,
    why: [
      'A bow high in the sky needs a low Sun: its top stands at 42° less the Sun\'s height.',
      'With the Sun at 60° even the top of the bow is 18° below the horizon, and the second bow too.',
      'Right: the circle is centred 60° below the horizon, and both bows are smaller than that.',
    ],
    sliders: [sun],
    after: () => paint(),
  });
  paint();
  return f.node;
});
