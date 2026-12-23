// The painted parts of Newton's cannon: the Earth as an engraved globe lit
// from the upper left, the mountain and cannon on top of it, and a path of
// light. The globe is painted once, large, and scaled down as the view widens.

import { add, circle, GlobePainter, globeView, scale, unit, xyz, type GlobeView, type V3 } from 'didactics/globe';
import { fade, glow, ramp, trace } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import land from '../data/land110.json';
import { COL } from './kit';
import { GOLD, INKS } from './look';

const LAND = land.rings.map((r) => r.map(([lo, la]) => xyz(lo, la)));
/** Where the sunlight comes from, in the picture: left, up and toward the reader. */
const SUN: V3 = unit([-0.62, 0.5, 0.6]);

function sunOn(v: GlobeView): V3 {
  return add(add(scale(v.right, SUN[0]), scale(v.up, SUN[1])), scale(v.toward, SUN[2]));
}

/** The Earth, centered on (cx, cy), `r` units in radius. */
export function earth(c: Ctx, cx: number, cy: number, r: number): void {
  // The air: a thin lit rim, brightest toward the Sun.
  c.save();
  const rim = c.createRadialGradient(cx, cy, r * 0.98, cx, cy, r * 1.13);
  rim.addColorStop(0, fade('#9fd0ff', 0.75));
  rim.addColorStop(0.25, fade('#6fb0f0', 0.3));
  rim.addColorStop(1, fade('#4f8fe0', 0));
  c.fillStyle = rim;
  c.beginPath(); c.arc(cx, cy, r * 1.13, 0, 7); c.fill();
  c.restore();

  const p = new GlobePainter(c, globeView({ cx, cy, r, lon: -48, lat: 28 }));
  p.disc(COL.earth);
  c.save();
  c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
  const sea = c.createRadialGradient(cx + SUN[0] * r * 0.75, cy - SUN[1] * r * 0.75, r * 0.05, cx, cy, r * 1.25);
  sea.addColorStop(0, '#7fb6d8'); sea.addColorStop(0.4, COL.earth); sea.addColorStop(1, '#1c4474');
  c.fillStyle = sea;
  c.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  p.graticule(15, { stroke: '#d6e8f7', width: 0.5, alpha: 0.22 });
  p.rings(LAND, { fill: '#cdbf94', stroke: '#f3e6bf', width: 0.7 });
  p.graticule(15, { stroke: '#5b4a2a', width: 0.4, alpha: 0.14 });
  // Engraved shade: lines square to the sunlight, closing up and darkening into the night.
  const sun = sunOn(p.view);
  p.night(sun, { fill: '#070c26', alpha: 0.8, bands: 14, twilightDeg: 50 });
  for (let a = 34; a < 128; a += a < 70 ? 3 : 2.4) {
    const k = Math.min(1, (a - 34) / 50);
    p.lines([[...circle(sun, a, 160), circle(sun, a, 160)[0]]], { stroke: '#0a1234', width: 0.35 + 0.55 * k, alpha: 0.12 + 0.34 * k });
  }
  c.restore();
  c.strokeStyle = ramp(c, cx - r, cy - r, cx + r * 0.7, cy + r * 0.7, [[0, '#e6f4ff'], [0.55, fade('#9fd0ff', 0.7)], [1, fade('#5c8fd6', 0.35)]]);
  c.lineWidth = 1.2;
  c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
}

/** The mountain, its foot at `foot` and its top at `top` on the same upright. */
export function mountain(c: Ctx, x: number, foot: number, top: number): void {
  const h = foot - top;
  const w = Math.max(3, h * 1.25);
  const side = (k: number) => { c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + k * w * 0.35, foot - h * 0.3, x + k * w, foot + 1.6); c.lineTo(x, foot + 1.6); c.closePath(); };
  side(-1); c.fillStyle = '#e4d9bb'; c.fill();
  side(1); c.fillStyle = '#5d5a68'; c.fill();
}

/** The cannon at (x, y), pointing right, drawn `k` times its usual size; `flash` 0 to 1 lights its muzzle. */
export function cannon(c: Ctx, x: number, y: number, k: number, flash: number): void {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.fillStyle = '#d9b25e';
  c.beginPath(); c.moveTo(-11, -7.4); c.lineTo(3, -6.2); c.lineTo(3, -2.4); c.lineTo(-11, -1.2); c.closePath(); c.fill();
  c.beginPath(); c.arc(-11.4, -4.3, 2.9, 0, 7); c.fill();
  c.fillStyle = '#8a6420'; c.fillRect(-11, -3, 14, 1); c.fillRect(1.6, -6.6, 2, 4.6);
  c.fillStyle = '#2a2433'; c.beginPath(); c.arc(-6, -0.6, 3.4, 0, 7); c.fill();
  c.strokeStyle = '#d9b25e'; c.lineWidth = 0.9; c.beginPath(); c.arc(-6, -0.6, 2.6, 0, 7); c.stroke();
  if (flash > 0) { glow(c, 6, -4, 26, '#ffd98a', 0.9 * flash); glow(c, 5, -4, 8, '#ffffff', flash); }
  c.restore();
}

export type XY = readonly [number, number];

/** A path of light, drawn as three strokes so it glows. */
export function lit(c: Ctx, pts: readonly XY[], strength = 1): void {
  if (pts.length < 2) return;
  c.lineJoin = c.lineCap = 'round';
  for (const [w, a, col] of [[7, 0.13, GOLD], [3.6, 0.28, GOLD], [1.7, 1, '#ffe6ab']] as const) {
    trace(c, pts);
    c.strokeStyle = fade(col, a * strength);
    c.lineWidth = w;
    c.stroke();
  }
}

/** A path as a fine line, whole or dashed. */
export function fine(c: Ctx, pts: readonly XY[], alpha: number, dash: readonly number[] = [], width = 1.1): void {
  if (pts.length < 2) return;
  c.save();
  trace(c, pts);
  c.setLineDash([...dash]);
  c.strokeStyle = fade(INKS.cream, alpha);
  c.lineWidth = width;
  c.stroke();
  c.restore();
}

/** The ball, with its light round it. */
export function ball(c: Ctx, x: number, y: number): void {
  glow(c, x, y, 17, GOLD, 0.8);
  c.fillStyle = '#fffaf0';
  c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill();
}
