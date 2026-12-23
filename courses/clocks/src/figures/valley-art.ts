// The painting behind the forefield (overridden.ts): a glacier valley in long
// section at dusk, as in Geology. The ice comes down from the right; forest
// stands on ground free of ice, and stumps lie where the ice has drawn back.

import { fade, glow, mix, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { dryBrush } from './look';
import type { TreeState } from './overridden';

export const W = 400;
export const H = 346;
/** Where the scene ends and the board for the chart begins. */
const FLOOR = 238;

/** A place `km` down the valley from today's front, and the ground there. */
export const placeX = (km: number): number => 378 - km * 99;
export const groundY = (km: number): number => 148 + km * 14;
const kmAt = (x: number): number => (378 - x) / 99;

export interface Scene { front: number; trees: readonly TreeState[]; year: number }

function back(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, 200, [[0, '#1d2747'], [0.55, '#59618a'], [1, '#d8977d']]);
  c.fillRect(0, 0, W, H);
  stars(c, W, 80, 22, '#fff3dc', 4);
  glow(c, 40, 190, 190, '#ffd59c', 0.6, 0.6);
  // The far wall of the valley, snow on its peaks.
  const far = wander(9, 44, 0.6);
  const crest = (x: number) => 112 - x * 0.14 - far(x) * 22;
  const line = Array.from({ length: 101 }, (_, i) => [i * 4, crest(i * 4)] as const);
  shape(c, [...line, [W, 220], [0, 220]], ramp(c, 0, 40, 0, 210, [[0, '#4e5680'], [1, '#a9777c']]));
  c.save();
  c.beginPath(); line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(W, 220); c.lineTo(0, 220); c.closePath(); c.clip();
  shape(c, [...line, ...line.slice().reverse().map(([x]) => [x, crest(x) + 9 + 12 * Math.abs(far(x * 2.7 + 80))] as const)], '#dfe3f2');
  c.restore();
}

function ground(c: Ctx) {
  const line = Array.from({ length: 101 }, (_, i) => [i * 4, groundY(kmAt(i * 4))] as const);
  shape(c, [...line, [W, FLOOR], [0, FLOOR]], ramp(c, 0, 150, 0, FLOOR, [[0, '#7a6a66'], [1, '#463a45']]));
  dryBrush(c, line, '#f0d3b0', 3, 1);
  c.strokeStyle = fade('#2f2733', 0.35); c.lineWidth = 1;
  for (let k = 1; k < 5; k++) { c.beginPath(); line.forEach(([x, y], i) => (i ? c.lineTo(x, y + k * 15) : c.moveTo(x, y + k * 15))); c.stroke(); }
}

/** The ice: thick up the valley, its snout steep, crevasses where it bends. */
function ice(c: Ctx, front: number, year: number) {
  const thick = (km: number) => (front - km) <= 0 ? 0 : Math.min(1, (front - km) / 0.22) ** 0.5 * (8 + (front - km) * 27);
  const from = kmAt(W + 4);
  const kms = Array.from({ length: 90 }, (_, i) => front - ((front - from) * i) / 89);
  const roll = wander(3, 0.5, 0.4);
  const top = kms.map((km) => [placeX(km), groundY(km) - thick(km) - (thick(km) > 9 ? roll(km) * 1.8 : 0)] as const);
  const base = kms.map((km) => [placeX(km), groundY(km) + 1] as const);
  shape(c, [...top, ...base.slice().reverse()], ramp(c, 0, 60, 0, 200, [[0, '#f3f9ff'], [0.5, '#b9dcf0'], [1, '#6fa7cb']]));
  c.save();
  c.beginPath(); [...top, ...base.slice().reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip();
  // Bands that lean down-valley and drift with the years, and crevasses in the top.
  for (let i = -2; i < 26; i++) {
    const x = 400 - ((i * 22 + year * 0.9) % 560);
    c.strokeStyle = fade('#3f7ea6', 0.3); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x + 50, 20); c.quadraticCurveTo(x + 18, 130, x - 14, 210); c.stroke();
  }
  c.strokeStyle = fade('#2f6a94', 0.75); c.lineWidth = 1.8;
  for (let i = 2; i < top.length; i += 5) { const [x, y] = top[i]; c.beginPath(); c.moveTo(x, y - 2); c.lineTo(x + 3, y + 8 + (i % 3) * 4); c.stroke(); }
  c.strokeStyle = fade('#4a4048', 0.7); c.lineWidth = 5;
  c.beginPath(); base.forEach(([x, y], i) => (i ? c.lineTo(x, y - 1) : c.moveTo(x, y - 1))); c.stroke();
  c.restore();
  dryBrush(c, top.slice().reverse(), '#ffffff', 7, 1);
  // Broken rock shoved up at the snout.
  if (front > 0.05) for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#8d7c74' : '#5b4e52'; c.beginPath(); c.ellipse(placeX(front) - 8 + i * 2.4, groundY(front) - 1.5 - (i % 3) * 2, 3, 2.2, i, 0, 7); c.fill(); }
}

function larch(c: Ctx, x: number, y: number, h: number) {
  c.fillStyle = '#3a2c28';
  c.fillRect(x - 1, y - h * 0.3, 2, h * 0.3 + 1);
  for (let k = 0; k < 3; k++) {
    const [t, b, w] = [y - h + k * h * 0.22, y - h * 0.48 + k * h * 0.2, h * (0.15 + k * 0.075)];
    shape(c, [[x, t], [x + w, b], [x - w, b]], ramp(c, x - w, 0, x + w, 0, [[0, '#86a45c'], [0.5, '#4f7a48'], [1, '#2c4b3b']]));
  }
}

export function paintValley(c: Ctx, s: Stage, o: Scene): void {
  s.still(c, 'back', back);
  s.still(c, 'ground', ground);
  ice(c, o.front, o.year);
  for (const tr of o.trees) {
    if (o.front > tr.at) continue;
    const [x, y] = [placeX(tr.at), groundY(tr.at)];
    if (tr.state === 'tree') larch(c, tr.killed === undefined ? x : x + 7, y + 1, Math.min(34, 8 + (o.year - (tr.rooted ?? o.year)) * 0.26));
    if (tr.killed !== undefined) {
      shape(c, [[x - 4, y + 1], [x - 3, y - 9], [x + 3.4, y - 10], [x + 4.4, y + 1]], '#c9b9a4');
      c.strokeStyle = '#5d4a40'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x - 1, y - 8); c.lineTo(x - 1.4, y); c.moveTo(x + 1.6, y - 8); c.lineTo(x + 2, y); c.stroke();
      c.fillStyle = mix('#c9b9a4', '#ffffff', 0.5);
      c.beginPath(); c.ellipse(x + 0.2, y - 9.5, 3.4, 1.5, 0, 0, 7); c.fill();
    }
  }
  // The board the chart stands on.
  c.fillStyle = '#2b2438';
  c.fillRect(0, FLOOR, W, H - FLOOR);
}
