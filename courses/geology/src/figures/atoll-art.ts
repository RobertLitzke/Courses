// The painting behind the atoll figure (atoll.ts): a volcanic island cut
// through the middle, with the sea's surface running back to the horizon, so
// the reef shows both as a wall in the cut and as a ring on the water.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, trace, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { dryBrush } from './look';

export const W = 400;
export const H = 312;
export const SEA = 116;
export const CX = W / 2;
const HORIZON = SEA - 25;
/** Meters to a unit, up and down, and the slope of the cone. */
const M = 25;
const SLOPE = 0.55;
/** Half-width of the island as built, `m` meters above the first sea level. */
export const half = (m: number) => Math.max(0, (1800 - m) / M / SLOPE);
const Z = (m: number) => SEA - m / M;

const GLINTS = (() => {
  const rng = makeRng(14);
  return Array.from({ length: 70 }, () => ({ x: rng() * W, y: rng(), w: 5 + rng() * 16, beat: rng() * 6.3 }));
})();

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, HORIZON, [[0, '#202a4e'], [0.55, '#6a7da6'], [0.86, '#e3a68c'], [1, '#f8d3a0']]);
  c.fillRect(0, 0, W, HORIZON + 1);
  stars(c, W, 44, 18, '#fff3dc', 3);
  glow(c, 334, HORIZON, 130, '#ffe3ae', 0.8, 0.55);
  c.save();
  c.beginPath(); c.rect(0, 0, W, HORIZON); c.clip();
  c.fillStyle = '#fff0cb';
  c.beginPath(); c.arc(334, HORIZON - 3, 12, 0, 7); c.fill();
  c.restore();
}

/** The volcano as built, bed on bed, for a clip to cut down to what is left. */
function cone(c: Ctx) {
  const tones = ['#7b6460', '#5f4c4d', '#83695f', '#574648', '#6d5855', '#4b3d42', '#5c4a4c', '#42363d'];
  const top = (x: number) => Z(1800) + Math.abs(x - CX) * SLOPE;
  const roll = wander(6, 26, 0.5);
  tones.forEach((tone, i) => {
    const edge: P[] = Array.from({ length: 102 }, (_, k) => [k * 4 - 2, top(k * 4 - 2) - 3 + i * 26 + (i ? 3 * roll(k * 4 + i * 90) : 0)]);
    shape(c, [...edge, [W + 2, 700], [-2, 700]], tone);
    dryBrush(c, edge, '#f0d8c2', i + 4, 0.5);
  });
}

export interface Isle {
  /** Meters the island has sunk; its summit and reef top, meters above the sea. */
  sunk: number;
  rock: number;
  reef: number | null;
  alive: boolean;
  /** Meters sunk when the reef took hold. */
  start: number;
  /** 0 to 1: how warm the water is for coral. */
  warm: number;
  run: number;
}

export function paintAtoll(c: Ctx, s: Stage, o: Isle): void {
  const reefX = half(o.start);
  const y0 = Z(o.rock);
  const ring = o.reef !== null && o.reef > -4 && o.alive;
  s.still(c, 'sky', sky, { box: [0, 0, W, HORIZON + 1] });
  // The surface, back to the horizon.
  const [near, far] = [mix('#3b7396', '#38a0a8', o.warm), mix('#5e86a6', '#79bcbc', o.warm)];
  c.fillStyle = ramp(c, 0, HORIZON, 0, SEA, [[0, far], [1, near]]);
  c.fillRect(0, HORIZON, W, SEA - HORIZON);
  glow(c, 334, HORIZON + 8, 60, '#ffe3ae', 0.5, 0.3);
  for (const q of GLINTS) {
    const x = ((q.x + o.run * 22 * (0.4 + q.y)) % (W + 40)) - 20;
    c.fillStyle = fade('#fff6df', 0.16 + 0.16 * Math.sin(o.run * 3 + q.beat));
    c.fillRect(x, HORIZON + 2 + q.y * 22, q.w * (0.4 + q.y), 0.9);
  }
  // The far half of the reef's ring, white where the swell breaks on it, round a pale lagoon.
  const back = (rx: number, ry: number): P[] => Array.from({ length: 41 }, (_, k) => { const a = Math.PI * (k / 40); return [CX + rx * Math.cos(a), SEA - ry * Math.sin(a)]; });
  if (ring) {
    shape(c, back(reefX, 17), ramp(c, 0, SEA - 17, 0, SEA, [[0, '#9fe0d2'], [1, '#5fc4bd']]));
    for (const [w, tone, lift] of [[6, fade('#ffffff', 0.4 + 0.12 * Math.sin(o.run * 5)), 1.5], [3.4, '#e9b8a6', 0]] as const) {
      c.lineWidth = w; c.strokeStyle = tone;
      trace(c, back(reefX + lift, 17 + lift)); c.stroke();
    }
    if (o.rock <= 0) {
      // Sand and palms on the ring.
      for (const a of [0.7, 1.2, 1.75, 2.4]) {
        const [x, y] = [CX + reefX * Math.cos(a), SEA - 17 * Math.sin(a)];
        c.fillStyle = '#f7e6bf'; c.beginPath(); c.ellipse(x, y, 13, 2.4, 0, 0, 7); c.fill();
        for (const d of [-6, 0, 5]) {
          c.strokeStyle = '#4a3a34'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(x + d, y); c.quadraticCurveTo(x + d, y - 6, x + d + 2, y - 10); c.stroke();
          c.fillStyle = '#2e6a4c'; c.beginPath(); c.ellipse(x + d + 2, y - 10, 5, 2.2, 0.2, 0, 7); c.fill();
        }
      }
    }
  }
  // Under water, on the face of the cut.
  c.fillStyle = ramp(c, 0, SEA, 0, H, [[0, mix('#3c7ea6', '#3fa9b4', o.warm)], [0.35, '#2b6a8f'], [1, '#17324f']]);
  c.fillRect(0, SEA, W, H - SEA);
  // The rock: the cone as built, sunk, its top worn round, then planed flat by the waves.
  const worn: P[] = [];
  const k = 10; // how softly the worn top meets the flanks
  for (let x = 0; x <= W; x += 4) {
    const flank = Z(1800 - o.sunk) + Math.abs(x - CX) * SLOPE;
    worn.push([x, o.rock > 0 ? k * Math.log(Math.exp(flank / k) + Math.exp(y0 / k)) : Math.max(flank, y0)]);
  }
  c.save();
  trace(c, [...worn, [W, H], [0, H]]); c.closePath(); c.clip();
  c.translate(0, o.sunk / M);
  s.still(c, 'cone', cone, { box: [0, 30, W, H - 30] });
  c.translate(0, -o.sunk / M);
  c.fillStyle = ramp(c, 0, 210, 0, H, [[0, fade('#1a1420', 0)], [1, fade('#1a1420', 0.75)]]);
  c.fillRect(0, 210, W, H);
  c.restore();
  if (o.rock > 0) {
    // Forest on what stands above the waves.
    c.save();
    c.beginPath(); c.rect(0, 0, W, SEA - 1); c.clip();
    c.lineWidth = 5; c.strokeStyle = '#47724f'; trace(c, worn); c.stroke();
    c.restore();
  } else { c.lineWidth = 2; c.strokeStyle = fade('#f0dcc4', 0.8); trace(c, worn.filter(([, y]) => y <= y0 + 0.5)); c.stroke(); }
  // The reef in the cut: coral on its own dead base, as tall as it has grown.
  if (o.reef !== null) {
    const foot = Z(-(o.sunk - o.start));
    const y = Math.min(Z(o.reef), foot - 2);
    for (const side of [-1, 1]) {
      const at = (dx: number, yy: number): P => [CX + side * (reefX + dx), yy];
      const wall: P[] = [at(-8, y), at(7, y), at(10, y + (foot - y) * 0.5), at(9, foot + 5), at(-9, foot - 5), at(-10, y + (foot - y) * 0.45)];
      shape(c, wall, o.alive ? '#e0aa9b' : '#a49c98');
      c.save(); trace(c, wall); c.closePath(); c.clip();
      c.strokeStyle = fade(o.alive ? '#9a5a52' : '#6b6466', 0.5); c.lineWidth = 1;
      for (let yy = foot; yy > y; yy -= 6) { c.beginPath(); c.moveTo(...at(-12, yy)); c.lineTo(...at(12, yy + 1.5)); c.stroke(); }
      c.restore();
      if (o.alive) { c.fillStyle = '#ff8f86'; for (let d = -7; d <= 7; d += 3.5) { c.beginPath(); c.arc(...at(d, y + 1.5), 2.3, 0, 7); c.fill(); } }
      if (ring) { c.fillStyle = fade('#ffffff', 0.85); c.beginPath(); c.ellipse(...at(9, SEA - 1), 7 + 2 * Math.sin(o.run * 5), 2, 0, 0, 7); c.fill(); }
    }
  }
  // The waterline, where there is water.
  c.fillStyle = fade('#eafaf6', 0.8);
  for (const [x, y] of worn) if (y > SEA) c.fillRect(x - 2, SEA - 0.6, 4, 1.2);
}
