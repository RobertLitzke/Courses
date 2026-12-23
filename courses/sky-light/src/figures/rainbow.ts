// Lesson 3, Why is a rainbow always opposite the Sun?: rays through one
// raindrop and where they come out (the pile-up at 42°), and the bows round
// the point opposite the Sun for a chosen Sun height (guess first).

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import type { P } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { COL, figure, guessFirst, slider, toggles } from './kit';
import { bowAngle, dropTurn, waterIndex, waveColour } from './light';
import { INK, LIGHT, LOOK, blend, clip, sky } from './look';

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

// What the reader should work out: rays that enter all over the drop come out
// at many angles, but none past 42°, and a crowd of them comes out close to
// it. That crowd is the bow.
export const dropFigure = figure(['bow'], (_ctx, t) => {
  const [W, H] = [400, 302];
  const f = LOOK.frame(W, H, 5);
  const g = svg('g');
  let b = 0.5;
  let k = 1;
  const [cx, cy, r] = [132, 126, 62];
  const [RED, VIO] = ['#d0453a', '#7b4bc4'];
  const plot = axes(LOOK, { x: 252, y: 40, w: 112, h: 206,
    across: { from: 0, to: 1, marks: [[0, 'center'], [0.94, 'edge']], name: 'where the ray enters' },
    up: { from: 0, to: 90, marks: [0, 30, 60, 90].map((v) => [v, `${v}°`] as const) } });
  const water = blend([cx - r, cy - r, cx + r, cy + r], [[0, '#f2f8ff', 0.95], [0.5, '#a9cbea', 0.8], [1, '#6c9bcb', 0.85]]);
  f.svg.append(water.node, svg('circle', { cx, cy, r, fill: water.fill, stroke: '#33578f', 'stroke-width': 1.6 }),
    LOOK.ink(228, 24, 'angle it leaves at'), LOOK.soft(394, 32, '40 rays', { anchor: 'end' }), ...plot.ground, g);
  const paint = () => {
    const red = dropPath(cx, cy, r, b, NR, k);
    const vio = dropPath(cx, cy, r, b, NV, k);
    const curve = (n: number) => Array.from({ length: 200 }, (_, j) => (j + 0.5) / 200).map((bb): P => [bb, fromAntisolar(bb, n, k)]).filter((p) => p[1] <= 90);
    const ticks = Array.from({ length: 40 }, (_, j) => (j + 0.5) / 40).map((bb) => fromAntisolar(bb, NR, k)).filter((d) => d <= 90);
    const [aR, aV, bowR] = [fromAntisolar(b, NR, k), fromAntisolar(b, NV, k), bowAngle(NR, k)];
    const ray = (p: { pts: P[]; out: P }, color: string, w: number) => {
      const last = p.pts[p.pts.length - 1];
      return svg('path', { d: pathOf([...p.pts.slice(1), [last[0] + p.out[0] * 150, last[1] + p.out[1] * 150]]), fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round' });
    };
    // The angle it leaves at, measured from the way straight back toward the Sun's side.
    const [ex, ey] = red.pts[red.pts.length - 1];
    const turn = Math.atan2(red.out[1], red.out[0]);
    const from = Math.PI;
    const to = k === 1 ? turn : turn < 0 ? turn + 2 * Math.PI : turn;
    const arc = Array.from({ length: 21 }, (_, i): P => { const q = from + ((to - from) * i) / 20; return [ex + 46 * Math.cos(q), ey + 46 * Math.sin(q)]; });
    const half = from + (to - from) * 0.5;
    redraw(
      g,
      svg('path', { d: pathOf(red.pts.slice(0, 2)), stroke: '#ffffff', 'stroke-width': 5 }), svg('path', { d: pathOf(red.pts.slice(0, 2)), stroke: LOOK.deep('#d9a521'), 'stroke-width': 2.4 }),
      ray(vio, VIO, 1.8), ray(red, RED, 2.4),
      svg('path', { d: `M${ex},${ey} H${Math.max(8, ex - 84)}`, stroke: INK.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }),
      ...(aR > 3 ? [svg('path', { d: pathOf(arc), fill: 'none', stroke: INK.ink, 'stroke-width': 1.8 })] : []),
      LOOK.ink(Math.max(6, ex + 56 * Math.cos(half)), ey + 56 * Math.sin(half) + 4, `${aR.toFixed(0)}°`, { as: 'title', anchor: ex + 56 * Math.cos(half) < 34 ? 'start' : 'end', edge: '#e4e2f0' }),
      LOOK.ink(8, cy - r * b - 9, 'sunlight'),
      ...['dashed: straight back,', 'opposite the Sun'].map((w, i) => LOOK.soft(8, (k === 1 ? 24 : 268) + i * 15, w)),
      plot.curve([[0, bowR], [1, bowR]], INK.ink, 1.3, '5 4'),
      plot.curve(curve(NV), VIO, 1.8), plot.curve(curve(NR), RED, 2.4),
      LOOK.ink(plot.X(0.04), plot.Y(bowR) + (k === 1 ? -7 : 18), `the bow, ${bowR.toFixed(0)}°`),
      ...ticks.map((d) => svg('path', { d: `M368,${plot.Y(d).toFixed(1)} h22`, stroke: LOOK.deep('#d9a521'), 'stroke-width': 1.6, opacity: 0.75 })),
      ...(aR <= 90 ? [svg('circle', { cx: plot.X(b), cy: plot.Y(aR), r: 6, fill: COL.you, stroke: '#ffffff', 'stroke-width': 1.8 })] : [LOOK.soft(plot.X(0.06), plot.Y(90) + 18, 'your ray is'), LOOK.soft(plot.X(0.06), plot.Y(90) + 33, 'past 90°')]),
    );
    f.readout.textContent = `The ray enters ${Math.round(b * 100)}% of the way from the drop's center to its edge and leaves ${aR.toFixed(1)}° (red) and ${aV.toFixed(1)}° (violet) from the point opposite the Sun. ${Math.abs(aR - bowR) < 0.3 ? `This is the bow: nearby rays leave at almost the same angle, ${k === 1 ? 'the furthest out any ray gets' : 'the closest in any twice-reflected ray gets'}.` : ''}`;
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

// What the reader should work out: the bow is a circle of fixed size round the
// point opposite the Sun, so a higher Sun pushes it down behind the ground.
export const bowHeightFigure = figure(['second'], (_ctx, t) => {
  const [W, H, HZ, S, CX] = [400, 312, 140, 2.35, 208];
  const f = LOOK.frame(W, H, 3, LOOK.dusk);
  const [above, under] = [clip(svg('rect', { x: 0, y: 0, width: W, height: HZ })), clip(svg('rect', { x: 0, y: HZ, width: W, height: H - HZ }))];
  const g = svg('g');
  const earth = blend([0, HZ, 0, H], [[0, '#4b4470'], [1, '#241f48']]);
  f.svg.append(above.node, under.node, earth.node, sky(W, HZ, ['#4a5688', '#67719f', '#8d8fb4'], 0.12), svg('rect', { x: 0, y: HZ, width: W, height: H - HZ, fill: earth.fill }), g);
  let h = 60;
  const paint = () => {
    const [p, s] = [bowTop(h, 1), bowTop(h, 2)];
    const y = HZ + h * S;
    const bands = (k: number) => [650, 600, 570, 530, 480, 430].map((nm) => svg('circle', { cx: CX, cy: y, r: bowAngle(waterIndex(nm), k) * S, fill: 'none', stroke: waveColour(nm), 'stroke-width': k === 1 ? 1.7 : 2, opacity: k === 1 ? 0.95 : 0.6 }));
    const rim = (k: number, nm: number) => svg('circle', { cx: CX, cy: y, r: bowAngle(waterIndex(nm), k) * S, fill: 'none', stroke: INK.cream, 'stroke-width': 1.4, 'stroke-dasharray': '6 5', opacity: k === 1 ? 0.9 : 0.55 });
    const told = guessed();
    const tag = (deg: number, text: string, x: number) => (deg > 12 ? [svg('path', { d: `M${CX},${HZ - deg * S} V${HZ}`, stroke: INK.cream, 'stroke-width': 1.3, 'stroke-dasharray': '3 4', opacity: 0.8 }), LOOK.cream(x, HZ - deg * S + 23, text, { edge: '#4a5688', anchor: 'middle' })] : []);
    redraw(
      g,
      ...(told ? [
        // Inside the main bow the rain sends back more light; between the bows, almost none.
        svg('g', { 'clip-path': above.path }, svg('circle', { cx: CX, cy: y, r: bowAngle(waterIndex(410), 1) * S, fill: '#ffffff', opacity: 0.16 }), ...bands(1), ...bands(2)),
        svg('g', { 'clip-path': under.path }, rim(1, 650), rim(2, 410)),
      ] : []),
      svg('path', { d: `M0,${HZ} H${W}`, stroke: INK.cream, 'stroke-width': 1.3 }),
      // A ruler of degrees up from the horizon and down below it.
      ...[40, 20, 0, -20, -40, -60].flatMap((d) => [svg('path', { d: `M0,${HZ - d * S} h7`, stroke: INK.cream, 'stroke-width': 1.3 }), LOOK.pale(11, HZ - d * S + (d ? 4 : -5), d === 0 ? 'horizon' : `${Math.abs(d)}°${d === 40 ? ' up' : d === -60 ? ' down' : ''}`, { color: INK.cream })]),
      ...(told ? tag(p, `${p.toFixed(0)}° high`, CX) : []),
      svg('path', { d: `M${CX - 7},${y} h14 M${CX},${y - 7} v14`, stroke: LIGHT, 'stroke-width': 2.4 }),
      LOOK.cream(CX, y + (h > 62 ? -12 : 22), `opposite the Sun, ${h.toFixed(0)}° down`, { anchor: 'middle', color: LIGHT, edge: '#2c2650' }),
      LOOK.cream(W - 10, 20, 'You face the rain, the Sun behind you', { anchor: 'end', edge: '#4a5688' }),
    );
    if (!told) return;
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
      'Right: the circle is centered 60° below the horizon, and both bows are smaller than that.',
    ],
    sliders: [sun],
    after: () => paint(),
  });
  paint();
  return f.node;
});
