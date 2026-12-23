// The cut pot of the pots marquee: a clay pot sliced down the middle, its mix
// drawn as what it is made of (crumbs of garden soil, threads of peat, chunks
// of bark), and the water that stays in the gaps once it has stopped dripping.
// Everything stands at 5 units to the centimeter.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix as tone, ramp, sweep, trace } from '../../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../../models/diagram-art/src/stage';
import { MIXES, waterAt, type MixId } from '../../core/pots';
import { grain, torn, WATER, type Pt } from './look';

export const POT_W = 400;
export const POT_H = 306;
export const CM = 5;
export const BASE = 284;
export const MID = 142;

export interface PotState {
  mix: MixId;
  height: number;
  gravel: number;
  /** 0 just watered, every pore full; 1 once it has stopped dripping. */
  drained: number;
}

const BOTTOM = 92;
export const topWidth = (height: number): number => BOTTOM + height * 1.6;
/** The pot's inside width at a height above its base, in units. */
const widthAt = (s: PotState, up: number) => BOTTOM + (topWidth(s.height) - BOTTOM) * (up / (s.height * CM));

/** The outline of the pot's inside between two heights above its base. */
const inside = (s: PotState, from: number, to: number): Pt[] => {
  const [a, b] = [widthAt(s, from) / 2, widthAt(s, to) / 2];
  return [[MID - a, BASE - from], [MID - b, BASE - to], [MID + b, BASE - to], [MID + a, BASE - from]];
};

/** Spots spread evenly but unevenly over the mix, about `step` apart. */
function* spots(s: PotState, step: number, rng: () => number): Generator<Pt> {
  for (let row = 0, up = s.gravel * CM + step * 0.4; up < s.height * CM + step * 0.3; row++, up += step * 0.86) {
    const w = widthAt(s, up);
    for (let x = MID - w / 2 - 2 + (row % 2) * step * 0.5; x < MID + w / 2 + 4; x += step) yield [x + (rng() - 0.5) * step * 0.4, BASE - up + (rng() - 0.5) * step * 0.4];
  }
}

function solids(c: Ctx, s: PotState): void {
  const rng = makeRng(31);
  if (s.mix === 'garden') {
    for (const [x, y] of spots(s, 9.6, rng)) {
      const pts = torn(grain(x, y, 5.6, rng), 200, 0.7, 0.3);
      trace(c, pts); c.closePath();
      c.fillStyle = tone('#5a4029', '#8a6641', rng()); c.fill();
      if (rng() < 0.4) { trace(c, grain(x, y, 1.6, rng)); c.closePath(); c.fillStyle = '#d9a94a'; c.fill(); }
    }
  } else if (s.mix === 'peat') {
    c.lineCap = 'round';
    for (const [x, y] of spots(s, 11, rng)) {
      const a = rng() * 3.14;
      const [dx, dy, bend] = [Math.cos(a) * 8, Math.sin(a) * 5, (rng() - 0.5) * 9];
      c.strokeStyle = tone('#4b2f1a', '#99693c', rng());
      c.lineWidth = 1.8 + rng() * 1.6;
      c.beginPath(); c.moveTo(x - dx, y - dy); c.quadraticCurveTo(x + bend, y - bend, x + dx, y + dy); c.stroke();
    }
  } else {
    for (const [x, y] of spots(s, 17, rng)) {
      const a = (rng() - 0.5) * 1.6;
      const [l, h] = [6.4 + rng() * 4, 3.4 + rng() * 2.4];
      const at = (u: number, v: number): Pt => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
      trace(c, [at(-l, -h * 0.6), at(-l * 0.4, -h), at(l, -h * 0.7), at(l * 0.9, h * 0.6), at(0, h), at(-l * 0.9, h * 0.7)]); c.closePath();
      c.fillStyle = tone('#5c3b22', '#a5774a', rng()); c.fill();
      c.strokeStyle = 'rgba(240, 214, 170, 0.4)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(...(at(-l * 0.6, -h * 0.2) as [number, number])); c.lineTo(...(at(l * 0.6, -h * 0.1) as [number, number])); c.stroke();
      if (rng() < 0.6) { trace(c, grain(x + 8, y + 7, 2.2, rng)); c.closePath(); c.fillStyle = '#b9b09c'; c.fill(); }
    }
  }
}

/** The share of the pores full of water, `z` cm above the bottom of the mix. */
const full = (s: PotState, z: number) => 1 + (waterAt(MIXES[s.mix], z) / MIXES[s.mix].pores - 1) * s.drained;

export function paintPot(c: Ctx, art: Stage, s: PotState): void {
  const key = `${s.mix}${s.height}/${s.gravel}`;
  art.still(c, 'ground', (b) => {
    b.fillStyle = ramp(b, 0, 0, 0, POT_H, [[0, '#4a3a26'], [1, '#261a10']]);
    b.fillRect(0, 0, POT_W, POT_H);
    glow(b, MID, 120, 190, '#d8b878', 0.2, 0.9);
    b.fillStyle = '#6b4c31'; b.fillRect(0, BASE + 7, POT_W, POT_H);
    b.fillStyle = '#82603f'; b.fillRect(0, BASE + 7, POT_W, 2);
  });
  const [low, high] = [s.gravel * CM, s.height * CM];
  const [y0, y1] = [BASE - low, BASE - high];

  // The gaps: air pale, water blue, by how full they are at each height.
  const depth = s.height - s.gravel;
  const stops = Array.from({ length: 31 }, (_, i) => [i / 30, full(s, (i / 30) * depth)] as const);
  trace(c, inside(s, low, high)); c.closePath();
  c.fillStyle = ramp(c, 0, y0, 0, y1, stops.map(([at, v]) => [at, tone('#eef0dc', WATER.loose, v > 0.995 ? 1 : 0.06 + v * 0.62)]));
  c.fill();
  art.still(c, 'solids', (b) => { b.save(); trace(b, inside(s, low, high)); b.closePath(); b.clip(); solids(b, s); b.restore(); }, { key });
  // Soaked, the mix itself is dark and blue.
  trace(c, inside(s, low, high)); c.closePath();
  c.fillStyle = ramp(c, 0, y0, 0, y1, stops.map(([at, v]) => [at, v > 0.995 ? 'rgba(22, 74, 122, 0.52)' : `rgba(30, 80, 122, ${(0.2 * v * v).toFixed(3)})`]));
  c.fill();

  art.still(c, 'pot', (b) => {
    if (s.gravel) {
      const rng = makeRng(7);
      b.save(); trace(b, inside(s, 0, low)); b.closePath(); b.fillStyle = '#d9dccb'; b.fill(); b.clip();
      for (let up = 4; up < low + 2; up += 7.4) for (let x = MID - widthAt(s, up) / 2 + 2; x < MID + widthAt(s, up) / 2 + 4; x += 9.4) {
        const pts = grain(x + rng() * 2, BASE - up, 5.2, rng);
        trace(b, pts); b.closePath(); b.fillStyle = '#6f6a5e'; b.fill();
        trace(b, pts.map(([px, py]): Pt => [x + (px - x) * 0.82, BASE - up + (py - BASE + up) * 0.8 - 0.8])); b.closePath(); b.fillStyle = tone('#8f897a', '#bab39f', rng()); b.fill();
      }
      b.restore();
    }
    // The clay wall, cut through: a lit inner face, a hole in the floor, a rim.
    const [w, t] = [8, topWidth(s.height) / 2];
    for (const side of [-1, 1]) {
      const wall: Pt[] = [[MID + side * 9, BASE], [MID + (side * BOTTOM) / 2, BASE], [MID + side * t, y1 - 9], [MID + side * (t + w), y1 - 9], [MID + side * (t + w), y1 - 1], [MID + side * (BOTTOM / 2 + w), BASE + 7], [MID + side * 9, BASE + 7]];
      trace(b, wall); b.closePath(); b.fillStyle = side < 0 ? '#c4663c' : '#a84c29'; b.fill();
      trace(b, [[MID + side * (t + w), y1 - 9], [MID + side * (t + w), y1 - 1], [MID + side * (t + w + 3), y1 - 1], [MID + side * (t + w + 3), y1 - 9]]); b.closePath(); b.fillStyle = '#d98458'; b.fill();
    }
  }, { key });
  plant(c, s);
}

/** A plant whose roots keep to the part of the mix that has air in it. */
function plant(c: Ctx, s: PotState): void {
  const y = BASE - s.height * CM;
  const wet = Math.min(MIXES[s.mix].perched, s.height - s.gravel) + s.gravel;
  const room = (s.height - wet) * CM;
  const sad = room < 6;
  const rng = makeRng(3);
  c.lineCap = 'round';
  const reach = sad ? 12 : room - 2;
  for (let i = 0; i < 9; i++) {
    const spread = (i - 4) * (topWidth(s.height) / 11) * Math.min(1, 0.3 + reach / 60);
    const long = reach * (sad ? 0.6 + rng() * 0.4 : 0.55 + 0.45 * (1 - Math.abs(i - 4) / 5) * (0.8 + rng() * 0.2));
    c.beginPath();
    sweep(c, [[MID, y - 2], [MID + spread * 0.35, y + long * 0.3], [MID + spread * 0.8, y + long * 0.62], [MID + spread, y + long]]);
    c.strokeStyle = '#4a3218'; c.lineWidth = 3.6; c.stroke();
    c.strokeStyle = sad ? '#a98f63' : '#f1e6cc'; c.lineWidth = 2; c.stroke();
  }
  // Drowned roots leave the leaves drooping.
  const k = sad ? 0.72 : 1;
  c.strokeStyle = sad ? '#8b9a4c' : '#86a94a'; c.lineWidth = 3.2;
  c.beginPath(); c.moveTo(MID, y); c.quadraticCurveTo(MID - 3, y - 22, MID + 2, y - 42 * k); c.stroke();
  for (const [up, side, long] of [[14, -1, 24], [20, 1, 27], [30, -1, 25], [36, 1, 22], [42, -1, 17]] as const) {
    const [x0, y0] = [MID, y - up * k];
    const [dx, dy] = [side * long, sad ? long * 0.62 : -long * 0.45];
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo(x0 + dx * 0.45, y0 + dy * 0.2 - 10, x0 + dx, y0 + dy);
    c.quadraticCurveTo(x0 + dx * 0.55, y0 + dy * 0.9 + 4, x0, y0);
    c.fillStyle = sad ? (side < 0 ? '#a6a654' : '#bdb965') : side < 0 ? '#9cc058' : '#c3dc7c';
    c.fill();
  }
  c.strokeStyle = fade('#000000', 0); // leave no stroke color behind
}
