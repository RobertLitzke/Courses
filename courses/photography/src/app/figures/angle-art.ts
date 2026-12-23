// The paint of the angle figure (zoom.ts): one evening lakeshore, painted on a
// flat picture plane so that it can be shown whole, over the camera, and again
// as the print the lens would make of the part inside its wedge. A lens that
// keeps straight lines straight lays the world out by the tangent of the
// angle, so both are the same painting at two scales and need no fudging.

import { fade, glow, ramp, wander } from '../../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../../models/diagram-art/src/stage';
import { makeRng } from 'didactics/rng';
import { GLOW, LOOK } from './look';

export const W = 400;
export const H = 428;
/** The painted view over the camera: its middle, its half width, and its scale, units to a tangent of 1. */
export const VIEW = { x: 200, y: 48, w: 384, h: 70, scale: 112 } as const;
/** The camera's lens: as far below the view's foot as the scale, which makes the wedge's angle true. */
export const CAM = { x: VIEW.x, y: VIEW.y + VIEW.h / 2 + VIEW.scale } as const;
export const PRINT = { x: 84, y: 240, w: 232, h: 174 } as const;

interface Tree { x: number; tall: number; near: number }

const TREES: Tree[] = (() => {
  const rng = makeRng(41);
  return Array.from({ length: 356 }, (_, i) => ({ x: -1.76 + (i + rng() * 0.8) * 0.0099, tall: 0.017 + rng() * 0.028, near: rng() })).sort((a, b) => a.near - b.near);
})();
const REEDS = (() => {
  const rng = makeRng(12);
  return Array.from({ length: 90 }, () => ({ x: (rng() - 0.5) * 0.09, tall: 0.0018 + rng() * 0.004, bend: rng() - 0.5 }));
})();
const far = wander(5, 0.42);
const mid = wander(23, 0.2);
/** The shore the trees stand on, and the water's edge: tangents of angles, up positive. */
const SHORE = 0.004;

/** The lakeshore with its middle at (x, y), `s` units to a tangent of 1, over the box (left, top, w, h). */
function shore(c: Ctx, x: number, y: number, s: number, [left, top, w, h]: readonly [number, number, number, number]): void {
  c.save();
  c.beginPath(); c.rect(left, top, w, h); c.clip();
  const [u0, u1] = [(left - x) / s, (left + w - x) / s];
  const X = (u: number) => x + u * s;
  const Y = (v: number) => y - v * s;
  c.fillStyle = ramp(c, 0, Y(0.42), 0, Y(0), [[0, '#46608a'], [0.45, '#9aa2b4'], [0.8, '#eec49a'], [1, '#f7d8a8']]);
  c.fillRect(left, top, w, h);
  glow(c, X(-0.52), Y(0.06), 0.34 * s, '#ffe2a6', 0.9);
  const ridge = (f: (u: number) => number, fill: string | CanvasGradient) => {
    c.beginPath(); c.moveTo(left, Y(-0.01));
    for (let i = 0; i <= 120; i++) { const u = u0 + ((u1 - u0) * i) / 120; c.lineTo(X(u), Y(f(u))); }
    c.lineTo(left + w, Y(-0.01)); c.closePath(); c.fillStyle = fill; c.fill();
  };
  ridge((u) => 0.12 + far(u) * 0.075 + Math.abs(far(u * 3.1 + 7)) * 0.03, ramp(c, 0, Y(0.2), 0, Y(0), [[0, '#6b7898'], [1, '#c7a79c']]));
  ridge((u) => 0.055 + mid(u) * 0.026, ramp(c, 0, Y(0.085), 0, Y(0), [[0, '#4c5d70'], [1, '#8d8582']]));
  // The far bank's conifers, nearer ones darker.
  for (const t of TREES) {
    if (t.x < u0 - 0.02 || t.x > u1 + 0.02) continue;
    const [bx, by, hh, ww] = [X(t.x), Y(SHORE), t.tall * s, t.tall * s * 0.2];
    c.fillStyle = t.near > 0.6 ? '#22333a' : t.near > 0.3 ? '#2f434a' : '#41555b';
    c.beginPath(); c.moveTo(bx, by - hh);
    const n = hh > 14 ? 9 : 4;
    for (let k = 1; k <= n; k++) { c.lineTo(bx + (ww * k) / n, by - hh + (hh * k) / n); c.lineTo(bx + (ww * k) / n / 1.7, by - hh + (hh * k) / n - hh * 0.018); }
    for (let k = n; k >= 1; k--) { c.lineTo(bx - (ww * k) / n / 1.7, by - hh + (hh * k) / n - hh * 0.018); c.lineTo(bx - (ww * k) / n, by - hh + (hh * k) / n); }
    c.closePath(); c.fill();
  }
  // The lake, with the bank and the light lying in it.
  c.fillStyle = '#2b3a3d'; c.fillRect(left, Y(SHORE) - 0.6 - 0.0007 * s, w, Math.max(1, (SHORE + 0.0007) * s) + 1.4);
  c.fillStyle = ramp(c, 0, Y(0), 0, Y(-0.3), [[0, '#8f9095'], [0.12, '#c3a893'], [0.5, '#7f8b9d'], [1, '#3f5573']]);
  c.fillRect(left, Y(0), w, h);
  c.fillStyle = ramp(c, 0, Y(0), 0, Y(-0.02), [[0, 'rgba(38,54,60,0.6)'], [0.2, 'rgba(38,54,60,0.34)'], [1, 'rgba(38,54,60,0)']]);
  c.fillRect(left, Y(0), w, 0.03 * s);
  const rng = makeRng(77);
  for (let i = 0; i < 260; i++) {
    const v = -0.0016 - rng() ** 2.4 * 0.3;
    const u = (rng() - 0.5) * 3.2 * (i % 3 ? 0.06 + Math.abs(v) * 3 : 1);
    const len = 0.1 * Math.abs(v) + 0.0006;
    if (u + len < u0 || u - len > u1 || len * s < 0.6) { continue; }
    c.fillStyle = fade(i % 2 ? '#fbe3bd' : '#5b6d82', 0.4);
    c.fillRect(X(u - len), Y(v), 2 * len * s, Math.max(0.5, len * s * 0.045));
  }
  heron(c, X(0), Y(0), s);
  c.restore();
}

/** A great blue heron on a rock in the shallows, half a degree tall: about a meter, a hundred meters off. */
function heron(c: Ctx, x: number, y: number, s: number): void {
  const k = s * 0.0092; // its height
  if (k < 0.8) return;
  c.save();
  c.translate(x, y + 0.5 * k);
  c.scale(k, k);
  if (k > 6) {
    c.strokeStyle = '#4f5a3a'; c.lineWidth = 0.018; c.lineCap = 'round';
    for (const r of REEDS) { const rx = r.x / 0.0092; if (Math.abs(rx) < 0.42) continue; c.beginPath(); c.moveTo(rx, 0.06); c.quadraticCurveTo(rx, -r.tall * 70, rx + r.bend * 0.2, -r.tall * 130); c.stroke(); }
  }
  // Rock.
  c.fillStyle = '#4c4a4a';
  c.beginPath(); c.moveTo(-0.36, 0.05); c.bezierCurveTo(-0.3, -0.05, -0.1, -0.07, 0.04, -0.05); c.bezierCurveTo(0.2, -0.06, 0.32, -0.02, 0.38, 0.05); c.closePath(); c.fill();
  c.fillStyle = 'rgba(240,200,150,0.35)';
  c.beginPath(); c.moveTo(-0.3, 0); c.bezierCurveTo(-0.2, -0.055, -0.08, -0.07, 0.04, -0.05); c.bezierCurveTo(-0.08, -0.045, -0.2, -0.02, -0.3, 0); c.fill();
  // Legs.
  c.strokeStyle = '#a08f79'; c.lineWidth = 0.017; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.03, -0.34); c.lineTo(0.035, -0.19); c.lineTo(0.01, -0.05); c.moveTo(0.09, -0.33); c.lineTo(0.1, -0.19); c.lineTo(0.08, -0.05); c.stroke();
  // Neck, body, wing, tail.
  c.strokeStyle = '#8f99a6'; c.lineWidth = 0.05;
  c.beginPath(); c.moveTo(-0.05, -0.5); c.bezierCurveTo(-0.17, -0.6, 0.02, -0.7, -0.06, -0.86); c.stroke();
  c.strokeStyle = '#e8e2d6'; c.lineWidth = 0.014;
  c.beginPath(); c.moveTo(-0.085, -0.52); c.bezierCurveTo(-0.19, -0.61, -0.005, -0.7, -0.08, -0.85); c.stroke();
  c.fillStyle = '#6f7d90';
  c.beginPath(); c.moveTo(-0.09, -0.52); c.bezierCurveTo(0, -0.6, 0.14, -0.54, 0.24, -0.4); c.lineTo(0.34, -0.25); c.bezierCurveTo(0.2, -0.29, 0.02, -0.28, -0.06, -0.38); c.closePath(); c.fill();
  c.fillStyle = '#4d5a6e';
  c.beginPath(); c.moveTo(0, -0.5); c.bezierCurveTo(0.12, -0.52, 0.2, -0.42, 0.3, -0.27); c.bezierCurveTo(0.18, -0.32, 0.06, -0.36, 0, -0.5); c.fill();
  c.strokeStyle = '#a7b2c0'; c.lineWidth = 0.008;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0.02 + i * 0.02, -0.51 + i * 0.012); c.quadraticCurveTo(0.14 + i * 0.01, -0.45, 0.24 + i * 0.012, -0.34 + i * 0.012); c.stroke(); }
  // Head, crest, bill, eye.
  c.fillStyle = '#ece7dd'; c.beginPath(); c.ellipse(-0.075, -0.87, 0.045, 0.03, 0.1, 0, 7); c.fill();
  c.strokeStyle = '#1f2630'; c.lineWidth = 0.02;
  c.beginPath(); c.moveTo(-0.1, -0.89); c.quadraticCurveTo(-0.05, -0.905, 0.07, -0.86); c.stroke();
  c.fillStyle = '#d0a04e'; c.beginPath(); c.moveTo(-0.11, -0.885); c.lineTo(-0.27, -0.85); c.lineTo(-0.11, -0.855); c.fill();
  c.fillStyle = '#1b1c1f'; c.beginPath(); c.arc(-0.09, -0.875, 0.008, 0, 7); c.fill();
  // Low sun along its back.
  c.strokeStyle = 'rgba(255,220,165,0.85)'; c.lineWidth = 0.012;
  c.beginPath(); c.moveTo(-0.09, -0.52); c.bezierCurveTo(-0.19, -0.61, -0.01, -0.7, -0.085, -0.85); c.moveTo(-0.09, -0.52); c.quadraticCurveTo(-0.1, -0.42, -0.05, -0.38); c.stroke();
  c.restore();
}

/** The wedge, the view and the print, with `half` the tangent of half the angle across the frame. */
export function paintAngle(c: Ctx, art: Stage, half: number): void {
  art.still(c, 'bench', bench);
  const reach = half * VIEW.scale;
  const [vx, vy] = [VIEW.x - VIEW.w / 2, VIEW.y - VIEW.h / 2];
  // Everything outside the wedge goes dark.
  c.fillStyle = 'rgba(28,29,32,0.62)';
  c.fillRect(vx, vy, VIEW.x - reach - vx, VIEW.h);
  c.fillRect(VIEW.x + reach, vy, VIEW.x - reach - vx, VIEW.h);
  // The wedge itself, brighter as it narrows into the lens.
  c.save();
  c.globalCompositeOperation = 'lighter';
  const base = vy + VIEW.h;
  c.beginPath(); c.moveTo(CAM.x, CAM.y); c.lineTo(CAM.x - reach, base); c.lineTo(CAM.x + reach, base); c.closePath();
  c.fillStyle = ramp(c, 0, base, 0, CAM.y, [[0, 'rgba(232,163,61,0.2)'], [1, 'rgba(232,163,61,0.5)']]);
  c.fill();
  c.restore();
  c.strokeStyle = GLOW.light; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(CAM.x - reach, vy); c.lineTo(CAM.x - reach, base); c.lineTo(CAM.x, CAM.y); c.lineTo(CAM.x + reach, base); c.lineTo(CAM.x + reach, vy); c.stroke();
  camera(c);
  const { x, y, w, h } = PRINT;
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x - 2, y + 1, w + 6, h + 5);
  c.fillStyle = '#fafaf9'; c.fillRect(x - 3, y - 3, w + 6, h + 6);
  shore(c, x + w / 2, y + h / 2, w / (2 * half), [x, y, w, h]);
}

function bench(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  shore(c, VIEW.x, VIEW.y + 6, VIEW.scale, [VIEW.x - VIEW.w / 2, VIEW.y - VIEW.h / 2, VIEW.w, VIEW.h]);
}

/** The camera from above, its lens at CAM pointing up the page. */
function camera(c: Ctx): void {
  const { x, y } = CAM;
  const part = (px: number, py: number, w: number, h: number, r: number, light: string, dark: string) => {
    c.beginPath(); c.roundRect(px, py, w, h, r);
    c.fillStyle = ramp(c, px, 0, px + w, 0, [[0, dark], [0.3, light], [1, dark]]); c.fill();
  };
  part(x - 26, y + 15, 52, 17, 5, '#5b5e64', '#2c2e32');
  part(x - 12, y + 2, 24, 16, 2, '#4d5056', '#222428');
  part(x - 13.5, y - 1, 27, 6, 2, '#6b6e74', '#303237');
  c.fillStyle = 'rgba(126,208,211,0.9)'; c.beginPath(); c.ellipse(x, y, 11, 2, 0, 0, 7); c.fill();
}
