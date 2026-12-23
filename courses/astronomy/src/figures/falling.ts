// Lesson 3, The falling Moon: how far the Moon falls in a second against an
// apple; and why the inverse square law, and no other, closes an orbit on
// itself. Newton's cannon is in cannon.ts.

import { svg } from 'didactics/dom';
import { line, redraw, type P } from 'didactics/draw';
import { pathOf } from '../../../../models/diagram-art/src/lines';
import { bar, sky, tip } from './atlas';
import { COL, figure, sig, slider } from './kit';
import { GOLD, INKS, LOOK, orb, sunHalo } from './look';

const W = 400;

// ---- The Moon falls: a still ----------------------------------------------------------------

// What it is for: working out how the pull weakens: 60 times as far out, the
// Moon falls 3,600 times less than an apple does.
export const moonDropStill = () => {
  const H = 330;
  const s = LOOK.still(W, H, LOOK.dusk);
  const [cx, cy, R] = [128, 236, 168];
  const on = (u: number): P => [cx + R * Math.sin(u), cy - R * Math.cos(u)];
  const go = 0.86;
  const [ex, ey] = on(go);
  const arc = (from: number, to: number) => pathOf(Array.from({ length: 41 }, (_, i) => on(from + ((to - from) * i) / 40)));
  const brick = LOOK.lit(COL.planet);
  s.svg.append(
    sky(W, H, 9, 18),
    LOOK.cream(14, 24, 'How far each falls in its first second', { as: 'title' }),
    svg('path', { d: arc(-0.75, 1.25), fill: 'none', stroke: LOOK.lit(COL.orbit), 'stroke-width': 1.2 }),
    svg('path', { d: arc(0, go), fill: 'none', stroke: INKS.cream, 'stroke-width': 2.2 }),
    line(cx, cy - R, ex, cy - R, INKS.cream, 1.6, { 'stroke-dasharray': '6 4' }),
    LOOK.cream(ex + 8, cy - R - 2, 'straight on,'), LOOK.pale(ex + 8, cy - R + 13, 'about 1 km'),
    line(ex, cy - R, ex, ey - 6, GOLD, 2.4), tip(ex, ey, 90, GOLD, 7),
    LOOK.cream(ex + 9, cy - R + 42, 'falls 1.4 mm', { color: GOLD }), LOOK.pale(ex + 9, cy - R + 57, 'drawn hugely larger'),
    line(cx, cy - 26, cx, cy - R + 14, INKS.pale, 1.2, { 'stroke-dasharray': '2 4' }),
    LOOK.cream(cx + 9, cy - 86, '60 Earth radii from', { edge: LOOK.dusk[0] }), LOOK.cream(cx + 9, cy - 70, 'the Earth’s center', { edge: LOOK.dusk[0] }),
    orb(cx, cy - R, 12, '#b9b5ab', -60), LOOK.cream(cx - 18, cy - R - 10, 'Moon', { anchor: 'end' }),
    orb(cx, cy, 24, COL.earth, -60), LOOK.cream(cx - 32, cy + 5, 'Earth', { anchor: 'end' }),
    // The apple, beside the ground it falls to.
    line(cx + 46, cy - 24, cx + 46, cy + 12, GOLD, 2.4), tip(cx + 46, cy + 17, 90, GOLD, 7),
    svg('circle', { cx: cx + 46, cy: cy - 30, r: 6, fill: brick, stroke: INKS.cream, 'stroke-width': 0.8 }),
    svg('path', { d: `M${cx + 46},${cy - 36}q1,-5 5,-6`, fill: 'none', stroke: INKS.cream, 'stroke-width': 1.3 }),
    LOOK.cream(cx + 60, cy - 16, 'an apple falls 4.9 m', { color: GOLD }), LOOK.pale(cx + 60, cy - 1, '1 Earth radius from the center'),
    svg('rect', { x: 14, y: 276, width: 372, height: 42, fill: '#000000', opacity: 0.25 }),
    LOOK.cream(200, 293, '60 times as far, and 60 × 60 = 3,600 times less:', { anchor: 'middle' }),
    LOOK.cream(200, 310, '4.9 m ÷ 3,600 ≈ 1.4 mm', { anchor: 'middle', color: GOLD }),
  );
  return { node: s.node };
};

// ---- Why the inverse square -----------------------------------------------------------------

/** An orbit when the pull weakens as 1/rⁿ, starting at r = 1 sideways at 0.75 of circular speed. */
export function orbit(n: number): { path: P[]; turn: number | null; fate: 'closed' | 'turns' | 'in' | 'out' } {
  let x = 1;
  let y = 0;
  let vx = 0;
  let vy = 0.75;
  const dt = 0.002;
  const path: P[] = [[x, y]];
  const far: number[] = [];
  let r1 = 1;
  let r2 = 1;
  for (let k = 0; k < 30000; k++) {
    const r = Math.hypot(x, y);
    const acc = 1 / r ** n;
    vx -= (acc * x * dt) / r;
    vy -= (acc * y * dt) / r;
    x += vx * dt;
    y += vy * dt;
    const rn = Math.hypot(x, y);
    if (k % 6 === 0) path.push([x, y]);
    if (rn < 0.06) return { path, turn: null, fate: 'in' };
    if (rn > 3) return { path, turn: null, fate: 'out' };
    if (r1 < r2 && r2 > rn && k > 2) far.push(Math.atan2(y, x));
    r1 = r2;
    r2 = rn;
    if (far.length >= 6) break;
  }
  if (far.length < 2) return { path, turn: null, fate: 'turns' };
  let d = ((far[1] - far[0]) * 180) / Math.PI;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return { path, turn: d, fate: Math.abs(d) < 1.5 ? 'closed' : 'turns' };
}

/** Where along its path a planet is farthest out: the start, and the top of each later swing. */
const farPoints = (path: readonly P[]): P[] => path.filter((p, i) => i === 0 || (i > 1 && i < path.length - 1 && Math.hypot(...p) >= Math.hypot(...path[i - 1]) && Math.hypot(...p) > Math.hypot(...path[i + 1])));

// What it is for: working out that an orbit that closes on itself singles out
// the inverse square: under any other law its far point swings round.
export const lawFigure = figure(['closed'], (_ctx, t) => {
  const f = LOOK.frame(W, 278, 4);
  const g = svg('g');
  const [cx, cy, k] = [142, 154, 112];
  f.svg.append(
    LOOK.ink(14, 24, 'A planet let go sideways', { as: 'title' }),
    svg('circle', { cx, cy, r: k, fill: '#ffffff', 'fill-opacity': 0.35, stroke: COL.orbit, 'stroke-width': 1 }),
    g, sunHalo(cx, cy, 8), svg('circle', { cx, cy, r: 8, fill: COL.sun, stroke: INKS.ink, 'stroke-width': 0.8 }),
    LOOK.ink(274, 62, 'The pull here'), bar(274, 69, 112, 14, 1, INKS.soft),
    LOOK.ink(274, 106, 'twice as far out'),
    svg('circle', { cx: 281, cy: 214, r: 4.4, fill: COL.light, stroke: INKS.ink, 'stroke-width': 1 }), LOOK.soft(292, 218, 'farthest points'),
    LOOK.soft(292, 233, 'of each lap'),
  );
  let n = 2;
  let tried = false;
  const paint = () => {
    const o = orbit(n);
    const put = ([x, y]: P): P => [cx + x * k, cy - y * k];
    redraw(g,
      svg('path', { d: pathOf(o.path.map(put)), fill: 'none', stroke: LOOK.deep(COL.planet), 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
      ...farPoints(o.path).map(put).map(([x, y]) => svg('circle', { cx: x, cy: y, r: 4.4, fill: COL.light, stroke: INKS.ink, 'stroke-width': 1 })),
      LOOK.soft(cx + k + 9, cy + 4, 'start'),
      bar(274, 113, 112, 14, 1 / 2 ** n, LOOK.deep(COL.planet)),
      LOOK.ink(274, 143, `${sig(2 ** n, 2)} times weaker`, { color: LOOK.deep(COL.planet) }),
    );
    const how = Math.abs(n - 2) < 0.03 ? 'the inverse square: twice as far, a quarter the pull' : `twice as far, ${sig(2 ** n, 2)} times weaker`;
    f.readout.textContent = o.fate === 'closed'
      ? `Pull falling off as 1/r${n === 2 ? '²' : `^${n.toFixed(1)}`} (${how}). The planet retraces the same ellipse every time round.`
      : o.fate === 'in'
        ? `Pull falling off as 1/r^${n.toFixed(1)} (${how}). Close in, the pull grows so fast that the planet spirals into the center.`
        : o.fate === 'out'
          ? `Pull falling off as 1/r^${n.toFixed(1)}: the planet drifts away.`
          : `Pull falling off as 1/r^${n.toFixed(1)} (${how}). The orbit never closes: its far point swings ${sig(Math.abs(o.turn ?? 0), 2)}° ${(o.turn ?? 0) > 0 ? 'forward' : 'back'} each time round, tracing a rosette.`;
    if (Math.abs(n - 2) > 0.2) tried = true;
    if (tried && o.fate === 'closed' && t.goal === 'closed') t.done();
  };
  const s = slider('How fast the pull weakens with distance, n in 1/rⁿ', 1, 3.2, 0.05, n, (v) => v.toFixed(2), (v) => { n = v; paint(); }, 'planet');
  f.controls.append(s.node);
  paint();
  return f.node;
});
