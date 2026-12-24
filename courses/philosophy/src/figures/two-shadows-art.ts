// What `two-shadows` paints over the lit cave, and what it paints instead of
// it where the page has no WebGL: the same things and shadows, each part a
// flat silhouette placed by the same lines of light and the same eye.

import { ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { EDGE, FIRE, HORSE, LOW, ODDS, outside, PART, SIDES, type Held, type State, type V3 } from './cave-fire';
import { H, onto, W, type View } from './cave-fire-view';
import { CLAY, GLAZE } from './look';

/** A taper between two places in the picture. */
function limb(c: Ctx, a: readonly number[], b: readonly number[], ra: number, rb: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  c.beginPath();
  c.moveTo(a[0] + nx * ra, a[1] + ny * ra);
  c.lineTo(b[0] + nx * rb, b[1] + ny * rb);
  c.lineTo(b[0] - nx * rb, b[1] - ny * rb);
  c.lineTo(a[0] - nx * ra, a[1] - ny * ra);
  c.fill();
  for (const [p, r] of [[a, ra], [b, rb]] as const) {
    c.beginPath();
    c.arc(p[0], p[1], r, 0, 7);
    c.fill();
  }
}

/** The place on the cave wall behind `p`, seen from the fire. */
const cast = (p: V3): V3 => {
  const k = FIRE[2] / (FIRE[2] - p[2]);
  return [FIRE[0] + (p[0] - FIRE[0]) * k, FIRE[1] + (p[1] - FIRE[1]) * k, 0];
};

export function paintFlat(c: Ctx, v: View, s: State): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#6d3a22'], [0.5, '#b0683a'], [1, '#4a2618']]);
  c.fillRect(0, 0, W, H);
  const panel = (x0: number, x1: number, y0: number, y1: number, z: number, fill: string) => {
    const at = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => onto(v, [x, y, z]));
    if (at.some((p) => p[2] < 0.1)) return;
    c.fillStyle = fill;
    c.beginPath();
    at.forEach((p) => c.lineTo(p[0], p[1]));
    c.fill();
  };
  const draw = (h: Held, side: number, wall: boolean, fill: string) => {
    c.fillStyle = fill;
    const far = Math.abs(h.far);
    const one = (x: number, y: number, r: number) => {
      const p = outside([x, y, 0], side, h, s);
      const q = onto(v, wall ? cast(p) : p);
      return [q[0], q[1], (r * far * (wall ? FIRE[2] / (FIRE[2] - p[2]) : 1) * v.lens) / Math.max(0.1, q[2]), q[2]];
    };
    const runs = [...h.parts.map((k) => PART[k] as readonly number[]), ...(h.props ?? []), ...(wall ? [] : h.poles.map((x) => [x, 0, 0.0125, x, -0.55, 0.0125])), ...(h === HORSE && !wall ? [[0, 0, 0.016, 0, -0.55, 0.016]] : [])];
    for (const k of runs) {
      const [a, b] = [one(k[0], k[1], k[2]), one(k[3], k[4], k[5])];
      if (a[3] > 0.1 && b[3] > 0.1) limb(c, a, b, a[2], b[2]);
    }
  };
  panel(-3.1, 3.1, EDGE, 3.6, 0, '#c67c46');
  for (const [h, side] of [[HORSE, SIDES.horse] as const, ...ODDS.map((o) => [o, SIDES.odds] as const)]) draw(h, side, true, '#4b2219');
  panel(-3.1, 3.1, 0, EDGE, 0, '#3a1a14');
  const things = () => {
    const f = onto(v, FIRE);
    if (f[2] > 0.1) {
      const g = c.createRadialGradient(f[0], f[1], 2, f[0], f[1], 90);
      g.addColorStop(0, '#fff0c0');
      g.addColorStop(0.25, '#f0a53c');
      g.addColorStop(1, 'rgba(240, 150, 60, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    const all = [[HORSE, SIDES.horse, CLAY.bright] as const, ...ODDS.map((o, i) => [o, SIDES.odds, ['#8a5a30', '#b98a50', '#7d5b38', GLAZE][i]] as const)];
    all.map((a) => [onto(v, outside([a[0].axis, 0.3, 0], a[1], a[0], s))[2], a] as const).sort((a, b) => b[0] - a[0]).forEach(([, a]) => draw(a[0], a[1], false, a[2]));
  };
  const low = () => panel(-LOW.long, LOW.long, 0, LOW.top, LOW.z, v.eye[2] > LOW.z ? '#a9764c' : '#2c1610');
  if (v.eye[2] > LOW.z) { low(); things(); } else { things(); low(); }
}

/** The reader's own chains, from the collar to the rock at each side. `pull` tightens one and slackens the other; `gone` runs from 0, on, to 1, fallen. */
export function paintChains(c: Ctx, pull: number, gone: number): void {
  if (gone >= 1) return;
  for (const side of [-1, 1]) {
    const slack = Math.max(0, 1 + side * pull * 0.9) * 26 + 3;
    const drop = gone * gone * 190;
    const [x0, y0] = [W / 2 + side * (34 - pull * side * 10) + side * gone * 40, H + 14 + drop];
    const [x1, y1] = [W / 2 + side * 214, H - 74 + drop * 0.8];
    const at = (k: number): [number, number] => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + 4 * slack * k * (1 - k) + gone * Math.sin(k * 9 + side) * 12];
    const pts: [number, number][] = [at(0)];
    // Links of one length, however the chain hangs.
    for (let k = 0; k < 1; k += 0.002) {
      const p = at(k);
      const q = pts[pts.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 11.5) pts.push(p);
    }
    pts.slice(1).forEach((p, i) => {
      const q = pts[i];
      c.save();
      c.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      c.rotate(Math.atan2(p[1] - q[1], p[0] - q[0]));
      const flat = i % 2 ? 1.5 : 4.6;
      for (const [width, color, up] of [[4.6, '#0d0807', 0.8], [2.9, '#4d3a33', 0], [1, '#b98463', -0.9]] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.ellipse(0, up, 7.6, flat, 0, 0, 7);
        c.stroke();
      }
      c.restore();
    });
  }
}

/** Where each name goes: a place on the thing, in its own coordinates. */
export const NAMES: readonly { text: string; held: Held; side: number; at: V3; dy: number; dx?: number }[] = [
  { text: 'club and horn', held: ODDS[0], side: SIDES.odds, at: [-0.2, 0.55, 0], dy: -9 },
  { text: 'clay horse', held: HORSE, side: SIDES.horse, at: [-0.19, 0.56, 0], dy: -9 },
  { text: 'staff', held: ODDS[1], side: SIDES.odds, at: [0.18, 0.34, 0], dy: -9 },
  { text: 'branch', held: ODDS[2], side: SIDES.odds, at: [0.13, 0.33, 0], dy: -7, dx: -17 },
  { text: 'jar', held: ODDS[3], side: SIDES.odds, at: [-0.02, 0.4, 0], dy: -10 },
];
