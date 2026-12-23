// The painting behind the lowered lake (lowering.ts): Lake Washington between
// its old lip at the Black River and its new one at the Montlake Cut, heights
// above low tide to one scale. Every line of moving water is LINE m³/s.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, land, mix, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import { dart, INK, NIGHT, paintHachures, wash, type Pt } from './look';

export const W = 400;
export const H = 430;
/** What one line of moving water stands for, m³/s. */
export const LINE = 5;
/** A height above low tide, meters, in the drawing. */
export const Y = (h: number) => 238 - h * 13.4;
const FLOOR = 306;

export interface Outlets {
  level: number;
  before: number;
  sill: number;
  union: number;
  black: number;
  cut: number;
  inflow: number;
  /** How far the lines have run. */
  run: number;
}

/** The ground along the water's way, south at the left to the Sound at the right. */
const GROUND: readonly Pt[] = [
  [-2, Y(0.4)], [30, Y(0.6)], [52, Y(2.6)], [84, Y(7)], [104, Y(8.4)], [116, Y(8.4)], [122, Y(4)], [128, Y(-2)], [136, FLOOR],
  [216, FLOOR], [224, Y(0)], [230, Y(4.6)], [250, Y(4.6)], [258, Y(2)], [308, Y(2)], [312, Y(2)], [314, Y(-3)], [402, Y(-3)],
];
const groundAt = (x: number) => {
  for (let i = 1; i < GROUND.length; i++) { const [a, b] = [GROUND[i - 1], GROUND[i]]; if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); }
  return GROUND[GROUND.length - 1][1];
};

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, 240, [[0, '#0b3443'], [0.5, '#2c6672'], [1, '#9cb9a8']]);
  c.fillRect(0, 0, W, 260);
  const [far, near] = [wander(31, 70, 0.5), wander(8, 44, 0.5)];
  land(c, 0, W, (x) => 96 - far(x) * 15, 260, '#4b7d85');
  land(c, 0, W, (x) => 128 - near(x) * 12, 260, '#34666c');
  // Firs along the shore behind.
  const rng = makeRng(12);
  for (let x = 2; x < W; x += 5 + rng() * 7) {
    const [y, h] = [130 - near(x) * 12, 8 + rng() * 11];
    for (const [a, b, k] of [[0, 0.62, 1], [0.35, 0.84, 0.75], [0.62, 1, 0.5]]) shape(c, [[x - h * 0.22 * k, y - h * a], [x, y - h * b], [x + h * 0.22 * k, y - h * a]], '#235258');
  }
}

function ground(c: Ctx) {
  shape(c, [...GROUND, [402, H], [-2, H]], ramp(c, 0, 110, 0, H, [[0, '#4b6669'], [0.45, '#27454e'], [1, '#0a2834']]));
  paintHachures(c, groundAt, 4, 116, fade('#e3efe0', 0.5), 6, 10);
  paintHachures(c, groundAt, 230, 252, fade('#e3efe0', 0.5), 5, 8);
  paintHachures(c, groundAt, 260, 308, fade('#e3efe0', 0.4), 6, 8);
  paintHachures(c, groundAt, 318, 398, fade('#e3efe0', 0.4), 6, 8);
  c.strokeStyle = '#dbe8d6';
  c.lineWidth = 1.3;
  c.lineJoin = 'round';
  c.beginPath();
  for (const p of GROUND) c.lineTo(...p);
  c.stroke();
}

const along = (pts: readonly Pt[]) => {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { long: at[at.length - 1], on: (d: number): Pt => { let i = 1; while (i < at.length - 1 && at[i] < d) i++; const k = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1))); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; } };
};
/** Corners rounded, so a line bends like water. */
const soften = (pts: readonly Pt[], rounds = 3): Pt[] => {
  let p = [...pts];
  for (let r = 0; r < rounds; r++) p = [p[0], ...p.slice(0, -1).flatMap(([x, y], i): Pt[] => { const [u, v] = p[i + 1]; return [[x * 0.75 + u * 0.25, y * 0.75 + v * 0.25], [x * 0.25 + u * 0.75, y * 0.25 + v * 0.75]]; }), p[p.length - 1]];
  return p;
};
export const lineCount = (q: number) => (q < 0.5 ? 0 : Math.max(1, Math.round(q / LINE)));

/** Every line of moving water: in from the streams, out by the river and by the cut. */
export function linesOf(o: Outlets): { pts: Pt[]; color: string }[] {
  const out: { pts: Pt[]; color: string }[] = [];
  const top = Y(o.level);
  const lanes = (n: number, i: number) => (n < 2 ? 0.5 : i / (n - 1));
  const into = lineCount(o.inflow);
  for (let i = 0; i < into; i++) out.push({ color: NIGHT.water, pts: soften([[196 - i * 5, 78], [190 - i * 6, 104], [186 - i * 8, top - 2], [178 - i * 14, top + 16]]) });
  const south = lineCount(o.black);
  for (let i = 0; i < south; i++) {
    const up = (y: number) => Math.min(y - 2.5, y - 2.5 - lanes(south, i) * Math.min(9, Y(o.sill) - top - 3));
    out.push({ color: NIGHT.water, pts: soften([[160, top + 5 + i * 5], [124, Math.min(up(Y(o.sill)), top + 5 + i * 3)], [104, up(Y(o.sill))], [84, up(Y(7))], [52, up(Y(2.6))], [30, up(Y(1.3))], [0, up(Y(1.2))]]) });
  }
  const west = lineCount(o.cut);
  for (let i = 0; i < west; i++) {
    const k = lanes(west, i);
    const [a, b] = [Y(o.level) + 3, Y(o.union) + 3];
    const y1 = a + (Y(4.6) - 3 - a) * k;
    const y2 = b + (Y(4.6) - 3 - b) * k;
    const y3 = b + (Y(3.1) - b) * k;
    // Over the locks' spillway, thinly, and down to the Sound.
    out.push({ color: NIGHT.flow, pts: soften([[178, a + 4 + k * 52], [214, y1 + k * 10], [230, y1], [250, y2], [272, y3], [294, b + k * 12], [312, b - 1 + k * 5], [322, b + 14 + k * 5], [330 + k * 5, Y(1.5) - 2]]) });
  }
  return out;
}

function strands(c: Ctx, o: Outlets) {
  linesOf(o).forEach((l, i) => {
    const { long, on } = along(l.pts);
    c.lineWidth = 0.9;
    c.strokeStyle = fade(l.color, 0.42);
    c.beginPath();
    for (const p of l.pts) c.lineTo(...p);
    c.stroke();
    for (let d = (o.run + i * 37) % 84; d < long; d += 84) {
      dart(c, [28, 23, 18, 13, 8, 4, 0].map((b) => on(Math.max(0, d - b))), l.color, Math.min(1, (long - d) / 12 + 0.35), 2.6);
      const [p, q] = [on(d), on(Math.max(0, d - 3))];
      const a = Math.atan2(p[1] - q[1], p[0] - q[0]);
      if (d > 3) shape(c, [0, 2.3, -2.3].map((w): Pt => { const r = w ? 3.6 : 4.4; return [p[0] + Math.cos(a + w) * r, p[1] + Math.sin(a + w) * r]; }), l.color);
    }
  });
}

export function paintLake(c: Ctx, art: Stage, o: Outlets): void {
  art.still(c, 'sky', sky, { box: [0, 0, W, 262] });
  const top = Y(o.level);
  // Water behind the ground: the lake, the cut, Lake Union, the Sound, the Duwamish. Each step of the wash is 3 m of depth.
  const clear = '#eafaf6';
  const pool = (x0: number, x1: number, y: number, base: number, steps: readonly string[], step = 3) => {
    steps.forEach((fill, i) => { const h = y + (i * step * 13.4); if (h < base) wash(c, [[x0, h], [x1, h]], [[x0, base], [x1, base]], fill, i ? '#0a3a42' : clear); });
  };
  const fresh = ['#58a9c9', '#3f8fb3', '#2f789d', '#246587', '#1b5473'];
  pool(100, 231, top, FLOOR + 2, fresh);
  const u = Y(o.union);
  shape(c, [[230, top], [250, u], [250, Y(4.4)], [230, Y(4.4)]], fresh[0]);
  pool(249, 310, u, Y(1.9), fresh);
  pool(314, 402, Y(1.5), Y(-3.2), ['#1f7c84', '#125f6b'], 2.2);
  shape(c, [[-2, Y(1.4)], [36, Y(1.4)], [30, Y(0.5)], [-2, Y(0.3)]], '#58a9c9');
  // The spillway beside the locks, no wider than what it carries.
  const n = lineCount(o.cut);
  if (n) { c.strokeStyle = fade('#58a9c9', 0.55); c.lineWidth = 3 + n * 0.45; c.beginPath(); c.moveTo(311, u + 2); c.quadraticCurveTo(322, u + 6, 326, u + 22); c.lineTo(332, Y(1.5)); c.stroke(); }
  art.still(c, 'ground', ground, { box: [0, 90, W, H - 90] });
  strands(c, o);
  // The lake as it was: a dashed line, and a dock built out for it.
  c.strokeStyle = INK.cream;
  c.lineWidth = 1.1;
  c.setLineDash([5, 3]);
  c.beginPath();
  c.moveTo(106, Y(o.before));
  c.lineTo(232, Y(o.before));
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#eba9d3';
  c.fillRect(118, Y(o.before + 0.5), 38, 3.4);
  for (const [x, deep] of [[122, 4.4], [137, 5.2], [152, 5.2]]) c.fillRect(x, Y(o.before + 0.5), 2.2, Y(x < 126 ? 6 : deep) - Y(o.before + 0.5));
  // The locks: a wall and gate that stand a little above the water they hold.
  c.fillStyle = ramp(c, 306, 0, 316, 0, [[0, '#eba9d3'], [1, mix('#eba9d3', '#33283a', 0.35)]]);
  c.fillRect(306, u + 5, 9, Y(-3) - u - 5);
  c.strokeStyle = INK.cream;
  c.lineWidth = 0.8;
  c.strokeRect(306, u + 5, 9, Y(-3) - u - 5);
}
