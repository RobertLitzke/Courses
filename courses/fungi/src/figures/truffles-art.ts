// The painted night for branch lesson N3: a patch of old forest from straight
// above, crowns close together, and one gap where the moon reaches the ground.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { LIT_FOOD, spores } from './look';

type P = readonly [number, number];

/** One fir crown from above: boughs round a tip, lit from the upper left. */
function crown(c: Ctx, x: number, y: number, r: number, seed: number): void {
  const rng = makeRng(seed);
  c.fillStyle = fade('#0d0a10', 0.5); c.beginPath(); c.ellipse(x + 3, y + 4, r, r * 0.95, 0, 0, 7); c.fill();
  for (const [k, tone] of ['#22392f', '#31503f', '#44684f'].entries()) {
    const q = r * (1 - k * 0.3);
    const n = 13;
    const turn = rng() * 6;
    c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = turn + (i / (n * 2)) * Math.PI * 2; const s = i % 2 ? q * 0.7 : q * (0.92 + rng() * 0.16); c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); }
    c.closePath(); c.fillStyle = ramp(c, x - q, y - q, x + q, y + q, [[0, mix(tone, '#bcd0c4', 0.24)], [0.6, tone], [1, mix(tone, '#120d16', 0.4)]]); c.fill();
  }
  c.fillStyle = '#7d9c84'; c.beginPath(); c.arc(x - 0.5, y - 0.5, 1.5, 0, 7); c.fill();
}

export function paintForest(c: Ctx, w: number, h: number, gap: { x: number; y: number; r: number }, trees: readonly P[]): void {
  c.fillStyle = ramp(c, 0, 0, w, h, [[0, '#2c1922'], [1, '#3a2430']]); c.fillRect(0, 0, w, h);
  const rng = makeRng(6);
  for (let i = 0; i < 150; i++) { c.save(); c.translate(rng() * w, rng() * h); c.rotate(rng() * 3); c.scale(1, 0.5); c.fillStyle = mix('#5d3f48', '#3a2932', rng(), 0.5); c.beginPath(); c.ellipse(0, 0, 3 + rng() * 6, 2 + rng() * 4, 0, 0, 7); c.fill(); c.restore(); }
  // The gap: open ground with two trunks down across it.
  glow(c, gap.x, gap.y, gap.r * 1.7, '#c4a3a0', 0.6);
  c.fillStyle = fade('#a08078', 0.55); c.beginPath(); c.ellipse(gap.x, gap.y, gap.r + 2, gap.r, 0, 0, 7); c.fill();
  c.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[-34, 24, 26, 38], [6, -40, 40, 4]]) { c.strokeStyle = '#4a3029'; c.lineWidth = 6; c.beginPath(); c.moveTo(gap.x + x1, gap.y + y1); c.lineTo(gap.x + x2, gap.y + y2); c.stroke(); c.strokeStyle = fade('#c79f86', 0.6); c.lineWidth = 1.6; c.beginPath(); c.moveTo(gap.x + x1, gap.y + y1 - 1.6); c.lineTo(gap.x + x2, gap.y + y2 - 1.6); c.stroke(); }
  c.fillStyle = fade('#f3dcd2', 0.3); for (const [x, y] of spores([gap.x - gap.r, gap.y - gap.r, 2 * gap.r, 2 * gap.r], (x, y) => (Math.hypot(x - gap.x, y - gap.y) < gap.r ? 0.3 : 0), 5, 2)) c.fillRect(x, y, 1.1, 1.1);
  trees.forEach(([x, y], i) => crown(c, x, y, 11 + (i % 4) * 1.8, 60 + i));
}

/** A dropping full of truffle spores. */
export function dropping(c: Ctx, x: number, y: number, fresh: boolean): void {
  c.fillStyle = fade('#130b12', 0.6); c.beginPath(); c.ellipse(x + 0.8, y + 1.2, 4.6, 3.6, 0, 0, 7); c.fill();
  c.fillStyle = fresh ? '#c795dc' : '#a576b8'; c.beginPath(); c.ellipse(x, y, 4, 3, 0.5, 0, 7); c.fill();
  c.strokeStyle = '#f4e4f6'; c.lineWidth = 1; c.stroke();
}

/** A seedling: pale and thin without a fungus, green and lit round the roots once it has one. */
export function seedling(c: Ctx, x: number, y: number, on: boolean): void {
  if (on) {
    glow(c, x, y + 3, 13, LIT_FOOD, 0.75);
    c.strokeStyle = '#ffe8bd'; c.lineWidth = 0.9; c.beginPath();
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + x; c.moveTo(x, y + 3); c.quadraticCurveTo(x + Math.cos(a) * 4, y + 3 + Math.sin(a) * 4, x + Math.cos(a + 0.5) * 8, y + 3 + Math.sin(a + 0.5) * 7); }
    c.stroke();
  }
  c.strokeStyle = on ? '#2f5d33' : '#8d7a70'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x, y - 5); c.stroke();
  c.fillStyle = on ? '#8fd06a' : '#cbbcae'; c.strokeStyle = '#2c1922'; c.lineWidth = 0.7;
  c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x - 4.6, y + 2); c.lineTo(x, y); c.lineTo(x + 4.6, y + 2); c.closePath(); c.fill(); c.stroke();
}

/** The animal, from above, heading along `a`: a gliding squirrel with its skin spread, or a small round vole. */
export function animal(c: Ctx, kind: number, x: number, y: number, a: number): void {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = fade('#0d0810', 0.45); c.beginPath(); c.ellipse(-2, 5, 13, 8, 0, 0, 7); c.fill();
  if (kind === 0) {
    c.fillStyle = '#cfb79f'; c.beginPath(); c.ellipse(-17, 0, 10, 4, 0, 0, 7); c.fill();
    c.fillStyle = '#d9c4ac'; c.strokeStyle = '#6a5245'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(9, -9); c.quadraticCurveTo(0, -7, -9, -9); c.quadraticCurveTo(-7, 0, -9, 9); c.quadraticCurveTo(0, 7, 9, 9); c.quadraticCurveTo(7, 0, 9, -9); c.fill(); c.stroke();
    c.fillStyle = '#9a7d68'; c.beginPath(); c.ellipse(0, 0, 9, 3.8, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(11, 0, 4.6, 3.8, 0, 0, 7); c.fill();
  } else {
    c.strokeStyle = '#8c5b45'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(-12, 3, -15, -1); c.stroke();
    c.fillStyle = COL.cap; c.beginPath(); c.ellipse(0, 0, 9, 5.8, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(8, 0, 4.2, 3.8, 0, 0, 7); c.fill();
  }
  c.fillStyle = '#1a0f14'; const ex = kind ? 9.4 : 12.6; for (const s of [-1, 1]) { c.beginPath(); c.arc(ex, s * 2, 1.1, 0, 7); c.fill(); }
  c.restore();
}
