// The painting behind the mouth figure: a head in violet glass, cut down the
// middle, with the air inside it lit by its own pressure. A fragment shader
// models the head and the tongue as soft solids; the crisp parts (teeth, eye,
// edges, the straightened tube, the harmonics) are drawn over it.

import { fade, glow, mix, ramp, sweep } from '../../../../models/diagram-art/src/paint';
import { shade, type Shade } from '../../../../models/diagram-art/src/gl';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { beam, LIT } from './look';
import { GLASS, HEAD, TONGUE } from './tract-glass';
import { swing, type P, type Pose, type Tract } from './tract';

/** The scene in units, and centimeters to units: U to a centimeter, with the roof of the mouth at (X, Y). */
export const VIEW = { w: 400, h: 424, head: 300, U: 16.4, X: 104, Y: 101 } as const;
export const px = ([x, y]: P): [number, number] => [VIEW.X + x * VIEW.U, VIEW.Y + y * VIEW.U];

const LIPS = 5;

/** The outline of the head, in centimeters, for a pose. */
export function profile(p: Pose, t: Tract): P[] {
  const r = p.round;
  const j = (x: number, y: number, k = 1) => swing([x, y], t.jaw * k);
  const low = 1.87 + p.open;
  const push = r * 0.75;
  return [
    [4.7, 19], [4.1, 13.4], [4, 11.6], [4.3, 10.3], [4.32, 9.3], j(4.55, 8.4, 0.2), j(5.2, 7.5, 0.5), j(6.3, 6.85, 0.8), j(7.5, 6.5, 0.95), j(8.42, 6.12), j(8.92, 5.55), j(9.03, 4.95),
    [j(8.86, 4.3)[0] + push * 0.2, Math.max(low + 1.45, j(8.86, 4.3)[1] - 0.1)], [8.74 + push * 0.5, low + 1.1], [8.98 + push * 0.8, low + 0.84], [9.28 + push, low + 0.6], [9.4 + push, low + 0.3], [9.24 + push, low + 0.04], [8.9 + push * 0.8, low - 0.06], [8.45 + push * 0.5, low], t.flesh[t.flesh.length - LIPS],
    t.wall[t.wall.length - LIPS], [8.45 + push * 0.5, 1.84], [8.9 + push * 0.8, 1.93], [9.26 + push, 1.86], [9.45 + push, 1.62], [9.36 + push, 1.32], [9.1 + push * 0.9, 1.02], [8.9 + push * 0.5, 0.7], [8.84 + push * 0.2, 0.36],
    [9.2, 0.2], [9.8, 0.12], [10.28, -0.1], [10.46, -0.48], [10.36, -0.92], [9.98, -1.62], [9.45, -2.7], [9.02, -3.7], [8.78, -4.5], [8.82, -5.2], [9.04, -5.9], [9.12, -7], [8.7, -8.8], [7.4, -11], [4.8, -12.6], [1, -13.2], [-3.6, -12.4], [-7.5, -9.5], [-9, -5.5], [-8.5, -1.6], [-6.8, 1.6], [-5.6, 4], [-5.3, 6.6], [-5.8, 9.6], [-7.4, 13], [-9, 19],
  ];
}
/** Points of the outline that are the face, chin and throat, which get most of the shader's. */
const FACE = 43;

/** The tongue and the floor under it, closed. */
const tonguePart = (t: Tract): P[] => [...t.flesh.slice(8, 35), swing([7.35, 3.5], t.jaw), swing([6.9, 4.6], t.jaw), swing([5.4, 5.7], t.jaw), [3.9, 7.4], [3.1, 9]];

/** `n` points evenly along a smooth line through these. */
function even(pts: readonly P[], n: number, closed: boolean): number[] {
  const m = pts.length;
  const at = (i: number) => (closed ? pts[(i + m) % m] : pts[Math.max(0, Math.min(m - 1, i))]);
  const fine: P[] = [];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 6; k++) {
      const f = k / 6;
      const w = [(-f + 2 * f * f - f ** 3) / 2, (2 - 5 * f * f + 3 * f ** 3) / 2, (f + 4 * f * f - 3 * f ** 3) / 2, (f ** 3 - f * f) / 2];
      fine.push([a[0] * w[0] + b[0] * w[1] + c[0] * w[2] + d[0] * w[3], a[1] * w[0] + b[1] * w[1] + c[1] * w[2] + d[1] * w[3]]);
    }
  }
  fine.push(closed ? fine[0] : pts[m - 1]);
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const out: number[] = [];
  let i = 0;
  for (let k = 0; k < n; k++) {
    const d = (run[run.length - 1] * k) / (closed ? n : n - 1);
    while (i < fine.length - 2 && run[i + 1] < d) i++;
    const f = (d - run[i]) / (run[i + 1] - run[i] || 1);
    out.push(fine[i][0] + (fine[i + 1][0] - fine[i][0]) * f, fine[i][1] + (fine[i + 1][1] - fine[i][1]) * f);
  }
  return out;
}

export interface Art { paint: (c: Ctx, p: Pose, t: Tract, press: readonly number[], quick: boolean) => void; close: () => void }

/**
 * The head, painted into the top of the scene. The glass is worked out only
 * when the pose changes, more coarsely while a hand is moving it (`quick`),
 * and kept; the light in it is worked out every frame, which is cheap.
 */
export function painter(): Art {
  const gl: Shade | null = shade(GLASS);
  let glass: HTMLCanvasElement | null = null;
  let key = '';
  return {
    close: () => gl?.close(),
    paint(c, p, t, press, quick) {
      const { w, head: h, U, X, Y } = VIEW;
      const line = profile(p, t);
      if (gl) {
        const k = c.getTransform().a;
        const at = (fine: number): [number, number] => [Math.round(w * k * fine), Math.round(h * k * fine)];
        const values = { wall: t.wall.flat(), flesh: t.flesh.flat(), press: [...press], view: [U, X, Y], box: [w, h] };
        const now = `${p.x} ${p.y} ${p.open} ${p.round} ${k}`;
        if (key !== now && key !== `${now} fine`) key = '';
        if (!key || (key === now && !quick)) {
          const [gw, gh] = at(quick ? 0.5 : 0.8);
          const drawn = gl.draw(gw, gh, { ...values, part: 0, head: [...even(line.slice(0, FACE), HEAD - 16, false), ...even(line.slice(FACE), 16, false)], tongue: even(tonguePart(t), TONGUE, true), lips: [9.1 + p.round * 0.75, 1.87 + p.open / 2] });
          glass ??= document.createElement('canvas');
          [glass.width, glass.height] = [gw, gh];
          glass.getContext('2d')?.drawImage(drawn, 0, 0);
          key = quick ? now : `${now} fine`;
        }
        // Cut out by the drawn outline, so the edge of the face is sharp whatever size the glass is worked out at.
        c.save();
        sweep(c, line.map(px)); c.closePath();
        const way = [...[...t.wall].reverse(), ...t.flesh].map(px);
        way.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
        c.clip();
        if (glass) c.drawImage(glass, 0, 0, w, h);
        c.drawImage(gl.draw(...at(0.6), { ...values, part: 1 }), 0, 0, w, h);
        c.restore();
      } else plainly(c, line, t, press);
      finish(c, line, t);
    },
  };
}

/** Without WebGL: the same shapes, flat, with their edges lit. */
function plainly(c: Ctx, line: readonly P[], t: Tract, press: readonly number[]): void {
  c.save();
  c.beginPath(); c.rect(0, 0, VIEW.w, VIEW.head); c.clip();
  sweep(c, line.map(px)); c.closePath();
  c.fillStyle = ramp(c, 20, 0, 270, 60, [[0, '#1c1735'], [1, '#54448a']]);
  c.fill();
  sweep(c, tonguePart(t).map(px)); c.closePath();
  c.fillStyle = ramp(c, 0, 110, 0, 210, [[0, '#a387ee'], [1, fade('#a387ee', 0)]]);
  c.fill();
  c.fillStyle = ramp(c, 0, 240, 0, VIEW.head - 4, [[0, fade('#17142a', 0)], [1, '#17142a']]);
  c.fillRect(0, 240, VIEW.w, VIEW.head - 240);
  c.restore();
  t.wall.slice(1).forEach((_w, i) => {
    c.beginPath();
    for (const q of [t.wall[i], t.wall[i + 1], t.flesh[i + 1], t.flesh[i]]) c.lineTo(...px(q));
    c.closePath();
    c.fillStyle = c.strokeStyle = mix('#0d1a2c', LIT.wave, 0.25 + 0.6 * press[i]);
    c.lineWidth = 0.8;
    c.fill(); c.stroke();
  });
}

/** The crisp parts: edges, teeth, the closed eye, the folds. */
function finish(c: Ctx, line: readonly P[], t: Tract): void {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  // A thread of light down the face.
  sweep(c, line.slice(5, 20).map(px));
  const thread = () => { c.strokeStyle = ramp(c, 0, 0, 0, 262, [[0, fade('#ddd4ff', 0.75)], [0.8, fade('#ddd4ff', 0.5)], [1, fade('#ddd4ff', 0)]]); c.lineWidth = 1.2; c.stroke(); };
  thread();
  sweep(c, line.slice(22, 42).map(px));
  thread();
  const n = t.wall.length;
  for (const side of [t.wall.slice(0, n - 4), t.flesh.slice(0, n - 4)]) {
    sweep(c, side.map(px));
    c.strokeStyle = fade('#d6f6fb', 0.5);
    c.lineWidth = 1;
    c.stroke();
  }
  const tooth = (pts: P[]) => {
    sweep(c, pts.map(px)); c.closePath();
    const b = pts.map(px);
    c.fillStyle = ramp(c, b[0][0], 0, b[0][0] + 9, 0, [[0, '#cfc7e8'], [1, '#fbf8ff']]);
    c.fill();
  };
  tooth([[7.84, 0.95], [8.02, 0.8], [8.26, 0.85], [8.4, 1.3], [8.34, 1.95], [8.22, 2.08], [8.1, 1.98], [7.96, 1.5]]);
  const j = (x: number, y: number) => swing([x, y], t.jaw);
  tooth([j(7.86, 3.4), j(8.02, 3.55), j(8.2, 3.5), j(8.28, 3.05), j(8.16, 2.46), j(8.04, 2.4), j(7.94, 2.5), j(7.86, 3)]);
  // The folds, two lips of flesh that all but shut the bottom of the tube.
  const [a, b] = [px(t.wall[1]), px(t.flesh[1])];
  for (const [x, d] of [[a[0], 1], [b[0], -1]] as const) {
    const reach = Math.abs(b[0] - a[0]) / 2 - 0.8;
    const y = a[1];
    c.beginPath(); c.moveTo(x, y - 7);
    c.bezierCurveTo(x + d * reach * 0.3, y - 3, x + d * reach, y - 4, x + d * reach, y);
    c.bezierCurveTo(x + d * reach, y + 5, x + d * reach * 0.3, y + 6, x, y + 12); c.closePath();
    c.fillStyle = ramp(c, 0, y - 6, 0, y + 10, [[0, '#d9ccff'], [0.5, LIT.filter], [1, fade('#5a4690', 0.4)]]); c.fill();
  }
  // The eye, closed.
  sweep(c, ([[6.1, -4.02], [6.6, -3.66], [7.2, -3.52], [7.75, -3.62], [8.05, -3.8]] as P[]).map(px));
  c.strokeStyle = fade('#120d26', 0.85); c.lineWidth = 1.7; c.stroke();
  for (const [x, y, dx] of [[6.9, -3.58, 0.16], [7.2, -3.52, 0.24], [7.5, -3.55, 0.3], [7.78, -3.63, 0.34]]) {
    sweep(c, ([[x, y], [x + dx * 0.6, y + 0.2], [x + dx * 1.5, y + 0.26]] as P[]).map(px));
    c.lineWidth = 1.1; c.stroke();
  }
  c.restore();
}

/** The same way through pulled out straight, as a glass tube of round pieces: folds at the left, lips at the right. */
export function straight(c: Ctx, t: Tract, press: readonly number[], x: number, y: number, scale: number): void {
  const { length, area } = t.tube;
  const r = area.map((a) => Math.sqrt(a / Math.PI) * scale);
  let at = x;
  const top: [number, number][] = [];
  length.forEach((l, i) => { top.push([at + (l * scale) / 2, y - r[i]]); at += l * scale; });
  top.unshift([x, y - r[0]]);
  top.push([at, y - r[r.length - 1]]);
  const under = top.map(([a, b]): [number, number] => [a, 2 * y - b]).reverse();
  const outline = () => { sweep(c, top); sweep(c, under, true); c.closePath(); };
  c.save();
  outline();
  c.clip();
  const run = c.createLinearGradient(x, 0, at, 0);
  press.forEach((v, i) => run.addColorStop(i / (press.length - 1), mix('#123247', '#6fe6f2', 0.12 + 0.88 * (0.3 + 0.7 * v) ** 1.5)));
  c.fillStyle = run;
  c.fillRect(x, y - 40, at - x, 80);
  c.fillStyle = ramp(c, 0, y - 26, 0, y + 26, [[0, fade('#0b0a18', 0.1)], [0.5, fade('#0b0a18', 0)], [1, fade('#0b0a18', 0.62)]]);
  c.fillRect(x, y - 40, at - x, 80);
  c.restore();
  outline();
  c.strokeStyle = fade('#d6f6fb', 0.75);
  c.lineWidth = 1.2;
  c.stroke();
  sweep(c, top.map(([a, b]) => [a, y - (y - b) * 0.62]));
  c.strokeStyle = fade('#ffffff', 0.35);
  c.lineWidth = 1.6;
  c.stroke();
  // The open end, a ring seen a little from the side; the closed end, the folds.
  c.beginPath(); c.ellipse(at, y, 3, r[r.length - 1], 0, 0, 7);
  c.fillStyle = '#0c1424'; c.fill();
  c.strokeStyle = fade('#d6f6fb', 0.9); c.lineWidth = 1.2; c.stroke();
  c.fillStyle = LIT.filter;
  c.beginPath(); c.roundRect(x - 4, y - r[0] - 3, 5, 2 * r[0] + 6, 2); c.fill();
}

export interface Light { x: number; y: number; on: number }
/** The harmonics standing under the tube's own curve. `y` is where each one's top is. */
export function harmonics(c: Ctx, lines: readonly Light[], curve: readonly (readonly [number, number])[], base: number, top: number): void {
  const [a, b] = [curve[0], curve[curve.length - 1]];
  const under = () => { sweep(c, curve); c.lineTo(b[0], base); c.lineTo(a[0], base); c.closePath(); };
  under();
  c.fillStyle = ramp(c, 0, top, 0, base, [[0, fade(LIT.filter, 0.34)], [1, fade(LIT.filter, 0.05)]]);
  c.fill();
  for (const l of lines) {
    if (l.y > base - 2) continue;
    c.beginPath(); c.moveTo(l.x, base - 1); c.lineTo(l.x, l.y + 2);
    beam(c, LIT.harmonic, 2.6, l.on);
    glow(c, l.x, l.y + 3, 9, LIT.harmonic, 0.75 * l.on);
  }
  sweep(c, curve);
  beam(c, LIT.filter, 1.7, 0.95);
}
