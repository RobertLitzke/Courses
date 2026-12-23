// Figures as a vase painter draws them, for scenes on a canvas: a flat
// silhouette, with a few lines scratched in when `line` is given. Without
// lines they are plain shadows. Every figure stands on (x, y), `h` units high.

import { sweep, trace } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

type P = readonly [number, number];

export interface Paint {
  /** The color of the silhouette. */
  fill: string;
  /** The scratched lines; left out for a shadow. */
  line?: string;
  /** Cloak and hair, where they differ from the silhouette. */
  cloak?: string;
  hair?: string;
}

/** A closed shape running smoothly past points, given as fractions of a height from the feet up. */
function blob(c: Ctx, pts: readonly P[], fill: string): void {
  const n = pts.length;
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  c.beginPath();
  c.moveTo(...(mid(pts[n - 1], pts[0]) as [number, number]));
  pts.forEach((p, i) => c.quadraticCurveTo(...(p as [number, number]), ...(mid(p, pts[(i + 1) % n]) as [number, number])));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

/** A limb tapering from `w0` to `w1`. */
function limb(c: Ctx, a: P, b: P, w0: number, w1: number, fill: string): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  trace(c, [[a[0] + nx * w0, a[1] + ny * w0], [b[0] + nx * w1, b[1] + ny * w1], [b[0] - nx * w1, b[1] - ny * w1], [a[0] - nx * w0, a[1] - ny * w0]]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  for (const [p, w] of [[a, w0], [b, w1]] as const) {
    c.beginPath();
    c.arc(p[0], p[1], w, 0, 7);
    c.fill();
  }
}

/** Fine lines, each a run of points. `px` is their width as a fraction of the figure's height. */
function scratch(c: Ctx, color: string, px: number, ...runs: (readonly P[])[]): void {
  c.strokeStyle = color;
  c.lineWidth = px;
  c.lineCap = 'round';
  for (const r of runs) {
    sweep(c, r);
    c.stroke();
  }
}

/** Set the pen so that 1 is the figure's height, y runs up from its feet, and x runs the way it faces. */
function at(c: Ctx, x: number, y: number, h: number, face: number, draw: () => void): void {
  c.save();
  c.translate(x, y);
  c.scale(h * face, -h);
  draw();
  c.restore();
}

export interface Pose {
  /** Which way he faces: 1 right, -1 left. In between he is part way through a turn. */
  face: number;
  /** 0 sitting on the ground, 1 standing. */
  rise?: number;
  /** Swing of the walk, -1 to 1. */
  stride?: number;
  /** Lean forward, in heights. */
  lean?: number;
  /** Hands: at his side, up to shade his eyes, or both raised to hold something over his head. */
  hands?: 'down' | 'shade' | 'up';
}

/** A person in profile, in a cloak. `h` is the height standing. */
export function person(c: Ctx, x: number, y: number, h: number, pose: Pose, p: Paint): void {
  const { rise = 1, stride = 0, lean = 0, hands = 'down' } = pose;
  const face = Math.abs(pose.face) < 0.25 ? 0.25 * Math.sign(pose.face || 1) : pose.face;
  const go = (a: number, b: number) => a + (b - a) * rise;
  const thin = 0.8 / h;
  at(c, x, y, h, face, () => {
    const hip: P = [go(-0.08, 0), go(0.11, 0.5)];
    const neck: P = [go(-0.05, 0.01) + lean, go(0.44, 0.83)];
    const head: P = [neck[0] + 0.025 + lean * 0.3, neck[1] + 0.095];
    const leg = (s: number): [P, P] => [[go(0.16 + s * 0.02, 0.03 + s * 0.09), go(0.27, 0.27)], [go(0.27 + s * 0.02, s * 0.17), go(0.03, 0.03 + Math.max(0, -s * stride) * 0.04)]];
    for (const s of [-(0.35 + Math.abs(stride) * 0.65), 0.35 + Math.abs(stride) * 0.65]) {
      const [knee, foot] = leg(s * (stride < 0 ? -1 : 1));
      limb(c, hip, knee, 0.062, 0.042, p.fill);
      limb(c, knee, foot, 0.045, 0.024, p.fill);
      limb(c, foot, [foot[0] + 0.075, foot[1] - 0.012], 0.022, 0.014, p.fill);
    }
    const shoulder: P = [neck[0] - 0.005, neck[1] - 0.055];
    // Body, then the cloak over the back shoulder, falling to the shin.
    limb(c, [hip[0], hip[1]], [shoulder[0], shoulder[1] - 0.02], 0.082, 0.098, p.fill);
    const cloak: P[] = rise > 0.5
      ? [[shoulder[0] + 0.07, shoulder[1] + 0.055], [shoulder[0] - 0.09, shoulder[1] + 0.05], [hip[0] - 0.14, hip[1] + 0.05], [hip[0] - 0.13 - Math.abs(stride) * 0.05, 0.17], [hip[0] + 0.1 + Math.abs(stride) * 0.04, 0.2], [hip[0] + 0.11, hip[1]], [shoulder[0] + 0.05, shoulder[1] - 0.12]]
      : [[shoulder[0] + 0.06, shoulder[1] + 0.055], [shoulder[0] - 0.1, shoulder[1] + 0.04], [hip[0] - 0.13, 0.02], [hip[0] + 0.02, 0.0], [0.17, 0.12], [0.19, 0.27], [0.1, 0.27], [shoulder[0] + 0.07, shoulder[1] - 0.12]];
    blob(c, cloak, p.cloak ?? p.fill);
    // Neck and head: brow, nose, lips and beard in one line.
    limb(c, [neck[0], neck[1] - 0.04], [head[0] - 0.012, head[1] - 0.03], 0.036, 0.034, p.fill);
    const f = (u: number, v: number): P => [head[0] + u, head[1] + v];
    trace(c, [f(-0.03, 0.06), f(0.04, 0.055), f(0.058, 0.022), f(0.082, -0.012), f(0.062, -0.02), f(0.066, -0.036), f(0.054, -0.045), f(0.05, -0.062), f(-0.02, -0.055), f(-0.055, -0.01)]);
    c.closePath();
    c.fillStyle = p.fill;
    c.fill();
    const hair = p.hair ?? p.cloak ?? p.fill;
    blob(c, [f(0.062, 0.05), f(0.02, 0.092), f(-0.06, 0.08), f(-0.085, 0.01), f(-0.062, -0.06), f(-0.025, -0.035), f(-0.008, 0.02), f(0.03, 0.04)], hair);
    blob(c, [f(0.0, -0.03), f(0.045, -0.038), f(0.068, -0.05), f(0.055, -0.115), f(0.01, -0.08)], hair);
    const elbow: P = hands === 'up' ? [shoulder[0] + 0.11, shoulder[1] + 0.09] : hands === 'shade' ? [shoulder[0] + 0.17, shoulder[1] - 0.02] : [shoulder[0] + go(0.07, 0.05) - stride * 0.06, shoulder[1] - go(0.14, 0.18)];
    const hand: P = hands === 'up' ? [head[0] + 0.03, head[1] + 0.2] : hands === 'shade' ? [head[0] + 0.1, head[1] + 0.045] : [shoulder[0] + go(0.2, 0.13) - stride * 0.1, shoulder[1] - go(0.17, 0.32)];
    limb(c, shoulder, elbow, 0.04, 0.03, p.fill);
    limb(c, elbow, hand, 0.03, 0.02, p.fill);
    if (!p.line) return;
    const fold = (k: number): P[] => rise > 0.5 ? [[shoulder[0] + 0.02 - k * 0.05, shoulder[1] - 0.02], [hip[0] - 0.05 - k * 0.02, hip[1] + 0.04], [hip[0] + 0.05 - k * 0.075, 0.21]] : [[shoulder[0] - 0.01 - k * 0.04, shoulder[1] - 0.06], [hip[0] - 0.02, 0.1 + k * 0.03], [0.12, 0.2 - k * 0.07]];
    scratch(c, p.line, thin, fold(0), fold(1), fold(2), [f(0.05, 0.03), f(0.0, 0.03), f(-0.075, 0.03)]);
    c.beginPath();
    c.arc(head[0] + 0.036, head[1] + 0.008, 0.009, 0, 7);
    c.fillStyle = p.line;
    c.fill();
  });
}

const HORSE: readonly P[] = [[0.01, 0.72], [0.06, 0.8], [0.14, 0.93], [0.18, 1.0], [0.21, 0.94], [0.33, 0.9], [0.45, 0.76], [0.55, 0.65], [0.72, 0.67], [0.86, 0.68], [0.94, 0.56], [0.9, 0.42], [0.82, 0.35], [0.68, 0.38], [0.52, 0.36], [0.4, 0.35], [0.29, 0.42], [0.25, 0.56], [0.22, 0.7], [0.16, 0.72], [0.1, 0.67], [0.03, 0.66]];

/** A horse, facing the way `face` says, with one foreleg lifted. */
export function horse(c: Ctx, x: number, y: number, h: number, face: number, p: Paint): void {
  at(c, x, y, h, -face, () => {
    c.translate(-0.52, 0);
    const leg = (...q: [P, P, P]) => {
      limb(c, q[0], q[1], 0.062, 0.03, p.fill);
      limb(c, q[1], q[2], 0.03, 0.02, p.fill);
      limb(c, q[2], [q[2][0] - 0.035, q[2][1] - 0.012], 0.022, 0.018, p.fill);
    };
    leg([0.36, 0.42], [0.21, 0.3], [0.24, 0.12]);
    leg([0.4, 0.4], [0.38, 0.22], [0.39, 0.03]);
    leg([0.82, 0.44], [0.8, 0.24], [0.74, 0.03]);
    leg([0.86, 0.46], [0.93, 0.25], [0.88, 0.03]);
    blob(c, [[0.88, 0.69], [0.98, 0.7], [1.04, 0.5], [1.01, 0.22], [0.97, 0.12], [0.96, 0.4], [0.92, 0.58]], p.hair ?? p.fill);
    blob(c, HORSE, p.fill);
    blob(c, [[0.17, 0.99], [0.24, 1.0], [0.4, 0.88], [0.53, 0.68], [0.44, 0.7], [0.34, 0.82], [0.22, 0.89]], p.hair ?? p.fill);
    if (!p.line) return;
    const w = 0.8 / h;
    scratch(c, p.line, w, [[0.3, 0.6], [0.36, 0.5], [0.32, 0.38]], [[0.76, 0.62], [0.72, 0.5], [0.79, 0.38]], [[0.17, 0.87], [0.17, 0.78], [0.2, 0.72]], [[0.05, 0.75], [0.1, 0.72]], [[0.44, 0.56], [0.55, 0.5], [0.67, 0.53]]);
    c.beginPath();
    c.arc(0.125, 0.85, 0.013, 0, 7);
    c.fillStyle = p.line;
    c.fill();
  });
}

/** An owl, standing side on and looking at us, as on an Athenian coin. */
export function owl(c: Ctx, x: number, y: number, h: number, face: number, p: Paint): void {
  at(c, x, y, h, face, () => {
    limb(c, [-0.02, 0.2], [-0.02, 0.02], 0.04, 0.025, p.fill);
    limb(c, [0.09, 0.2], [0.09, 0.02], 0.04, 0.025, p.fill);
    for (const f of [-0.02, 0.09]) limb(c, [f - 0.03, 0.015], [f + 0.07, 0.015], 0.014, 0.012, p.fill);
    blob(c, [[0.24, 0.6], [0.24, 0.32], [0.1, 0.12], [-0.12, 0.14], [-0.34, 0.02], [-0.42, 0.06], [-0.3, 0.4], [-0.2, 0.66], [0, 0.74]], p.fill);
    blob(c, [[-0.17, 0.99], [0.02, 0.94], [0.21, 1.0], [0.31, 0.82], [0.24, 0.6], [0.02, 0.54], [-0.2, 0.62], [-0.27, 0.82]], p.fill);
    if (!p.line) return;
    const w = 0.8 / h;
    c.strokeStyle = p.line;
    c.lineWidth = w;
    for (const e of [-0.09, 0.13]) {
      c.beginPath();
      c.arc(e, 0.79, 0.085, 0, 7);
      c.stroke();
      c.beginPath();
      c.arc(e, 0.79, 0.032, 0, 7);
      c.fillStyle = p.line;
      c.fill();
    }
    scratch(c, p.line, w, [[0.02, 0.76], [0.045, 0.69], [0.06, 0.76]], [[-0.02, 0.58], [-0.1, 0.4], [-0.36, 0.08]], [[-0.12, 0.6], [-0.2, 0.4], [-0.32, 0.18]], [[0.08, 0.5], [0.12, 0.46], [0.16, 0.5]], [[0.06, 0.4], [0.1, 0.36], [0.14, 0.4]]);
  });
}
