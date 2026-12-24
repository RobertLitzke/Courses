// The Elwha River drawn along its length (elwha.ts): the sea on the left, the
// Olympic Mountains on the right, and the river's bed between them at its true
// fall. Heights are stretched, the two dams three times as much as the land.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { crest, hill, LOOK } from './look';

export const W = 400;
export const H = 350;
const FEET = 232;
const SEA = 196;
const COAST = 46;

/** River kilometers from the mouth to a place across the drawing. */
export const km2x = (km: number) => COAST + (km / 65) * (W - COAST);
const meters = (km: number) => 6 + km * 9 + (km > 30 ? (km - 30) * 6 : 0);
/** The river's bed at `km`, as a height on the drawing. */
export const bed = (km: number) => SEA - meters(km) * 0.142;
/** A dam's height in m, on the drawing. */
const tall = (m: number) => m * 0.46;

export interface RiverScene {
  dams: readonly { km: number; height: number; left: number; silt: number }[];
  reach: number;
  /** New beach, hectares. */
  beach: number;
  /** 0 to 1: how brown the river runs. */
  muddy: number;
}

export function paintRiver(c: Ctx, art: Stage, s: RiverScene): void {
  art.still(c, 'back', back);
  // What the dams hold: a wedge of water lying level, and the sediment under it.
  const kmAt = (x: number) => ((x - COAST) / (W - COAST)) * 65;
  for (const d of s.dams) {
    const [x, foot] = [km2x(d.km), bed(d.km)];
    const wedge = (up: number, fill: string | CanvasGradient, rough = 0) => {
      const top = foot - up;
      const pts: [number, number][] = [[x, foot + 1], [x, top]];
      let px = x;
      while (px < W && bed(kmAt(px)) > top) { px += 2; pts.push([px, Math.min(bed(kmAt(px)) + 1, top + (rough ? Math.sin(px * 0.5) * rough : 0))]); }
      for (; px > x; px -= 4) pts.push([px, bed(kmAt(px)) + 1.5]);
      shape(c, pts, fill);
    };
    if (d.left > 0) wedge(tall(d.left), ramp(c, 0, foot - tall(d.left), 0, foot, [[0, '#a9cfd6'], [1, '#4f8ca3']]));
    wedge(tall(d.height) * 0.62 * d.silt, ramp(c, 0, foot - tall(d.height) * 0.6, 0, foot, [[0, '#a98556'], [1, '#735433']]), 0.5);
  }
  // The river along its bed, brown while the sediment is on the move.
  const run = (width: number, color: string) => {
    c.beginPath();
    c.moveTo(COAST - 4, SEA);
    for (let km = 0; km <= 65; km++) c.lineTo(km2x(km), bed(km));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.lineJoin = 'round';
    c.stroke();
  };
  run(6, mix('#2e6680', '#7a6a55', s.muddy));
  run(2.6, mix('#9fd0dc', '#b9aa92', s.muddy));
  if (s.muddy > 0) glow(c, COAST - 22, SEA + 5, 34, '#9c8c74', 0.75 * s.muddy, 0.3);
  // The new beach at the mouth: its length goes with its area.
  if (s.beach > 1) {
    const out = s.beach * 0.42;
    shape(c, [[COAST + 4, SEA - 3], [COAST - out * 0.7, SEA - 1.5], [COAST - out, SEA + 2.5], [COAST - out * 0.4, SEA + 5], [COAST + 5, SEA + 6]], '#e6d5a2');
  }
  for (const d of s.dams) if (d.left > 0) {
    const [x, foot, up] = [km2x(d.km), bed(d.km), tall(d.left)];
    shape(c, [[x - 5.5, foot + 3], [x - 2.4, foot - up], [x + 2, foot - up], [x + 2, foot + 3]], ramp(c, x - 6, 0, x + 2, 0, [[0, '#f4efe0'], [1, '#a9a594']]));
  }
  // Fourteen salmon, spread over as much of the river as they can reach; what has no room waits in the strait.
  const top = km2x(s.reach) - 7;
  const step = Math.max(8.4, (top - COAST) / 14);
  let waiting = 0;
  for (let i = 0; i < 14; i++) {
    const x = top - i * step;
    const km = Math.max(0, kmAt(x));
    c.save();
    if (x < COAST) { const row = waiting >> 1; c.translate(10 + (waiting % 2) * 15 + (row % 2) * 4 - row * 0.8, SEA + 6 + row * 6.2 + (waiting % 2) * 2); waiting++; }
    else c.translate(x, bed(km) - 5.5 - (i % 2) * 5);
    c.rotate(-Math.atan2(bed(km) - bed(km + 1), km2x(1) - km2x(0)));
    c.beginPath();
    c.ellipse(0, 0, 6, 2.3, 0, 0, 7);
    c.moveTo(-4.6, 0);
    c.lineTo(-9, -3);
    c.lineTo(-8, 0);
    c.lineTo(-9, 3);
    c.closePath();
    c.fillStyle = '#d2543f';
    c.strokeStyle = fade('#fff4e4', 0.9);
    c.lineWidth = 1.4;
    c.stroke();
    c.fill();
    c.restore();
  }
}

function back(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, SEA, [[0, '#a9c4c4'], [0.6, '#dbe4cd'], [1, '#f2eac8']]);
  c.fillRect(0, 0, W, SEA + 2);
  glow(c, 96, 150, 150, '#fff1c0', 0.8, 0.6);
  // The mountains, highest over the river's head, and the valley's near side.
  const rises = (base: number, up: number, roll: number, seed: number) => { const w = crest(0, roll, 34, seed); return (x: number) => base - (x / W) ** 1.5 * up + w(x); };
  const snow = rises(158, 134, 15, 5);
  hill(c, W, snow, 190, '#7f9a99', 0.35);
  c.save();
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 2) c.lineTo(x, snow(x));
  c.lineTo(W, H);
  c.clip();
  c.fillStyle = ramp(c, 0, 30, 0, 84, [[0, 'rgba(250,250,242,0.95)'], [1, 'rgba(250,250,242,0)']]);
  c.fillRect(170, 0, 230, 90);
  c.restore();
  hill(c, W, rises(180, 118, 9, 61), 160, '#5e8069', 0.3);
  const near = (x: number) => (x < COAST ? SEA : bed(((x - COAST) / (W - COAST)) * 65)) - 7 - Math.min(18, Math.max(0, x - COAST - 6) * 0.3);
  hill(c, W, (x) => (x < COAST + 4 ? SEA + 4 : near(x)), 240, '#4c6f4e', 0.12);
  const rng = makeRng(31);
  for (let x = COAST + 14; x < W + 4; x += 3.4) {
    const s = 7 + rng() * 8;
    const y = near(x) + 4 + rng() * 5;
    shape(c, [[x - s * 0.24, y], [x, y - s], [x + s * 0.24, y]], mix('#2f5140', '#6c8b63', rng() * 0.7));
  }
  // The sea, and the ground the river runs on, cut open.
  c.fillStyle = ramp(c, 0, SEA, 0, FEET, [[0, '#6fa3ae'], [1, '#2f6072']]);
  c.fillRect(0, SEA, COAST + 8, FEET - SEA + 8);
  const w = wander(19, 60, 0.4);
  const ground = (x: number) => (x < COAST ? SEA + Math.min(40, (COAST - x) * 2.2) : bed(((x - COAST) / (W - COAST)) * 65));
  land(c, 0, W, ground, H, ramp(c, 0, 80, 0, FEET, [[0, '#a89a78'], [0.6, '#86795c'], [1, '#5b5442']]));
  c.save();
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 3) c.lineTo(x, ground(x));
  c.lineTo(W, H);
  c.clip();
  for (let k = 1; k < 8; k++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 6) c.lineTo(x, ground(x) + k * 13 + w(x + k * 90) * 5);
    c.strokeStyle = fade(k % 2 ? '#3e3a2c' : '#d8ccaa', 0.16);
    c.lineWidth = 4;
    c.stroke();
  }
  c.restore();
  land(c, 0, W, (x) => FEET + w(x + 500) * 2, H, ramp(c, 0, FEET, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]));
}
