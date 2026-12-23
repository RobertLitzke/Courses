// The painting behind the Moon's magma ocean (moonmaking.ts): a cut from the
// surface to the solid inside, glowing melt between what has sunk and what has
// floated, and crystals on their way down or up through it.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import { blend } from '../../../../models/diagram-art/src/tone';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { dryBrush } from './look';

export const W = 400;
export const H = 336;
/** The surface and the floor of the ocean at the middle of the drawing. */
export const TOP = 82;
export const BOT = 304;

export interface Layer { share: number; fill: string; sinks: boolean; growing: boolean }
export interface Pile {
  /** What lies on the floor, lowest first, and what floats, topmost first: shares of the ocean's depth. */
  sunk: Layer[];
  afloat: Layer[];
  /** Only the last hundredth is still melt. */
  last: boolean;
  /** How much has set, 0 to 1. */
  cooled: number;
  run: number;
}

const DEPTH = BOT - TOP;
const roll = wander(9, 40, 0.5);
/** A level surface on a small round world: it falls away to both sides. */
const level = (y: number, rough = 0): P[] => Array.from({ length: 51 }, (_, i): P => { const x = i * 8; return [x, y + 7 * ((x - 200) / 200) ** 2 + rough * roll(x + y)]; });

/** Where the melt lies, between the floating crust and the sunken pile. */
export function meltBetween(p: Pile): [number, number] {
  const top = TOP + p.afloat.reduce((a, b) => a + b.share, 0) * DEPTH;
  const base = BOT - p.sunk.reduce((a, b) => a + b.share, 0) * DEPTH;
  return [top, Math.max(top + 4, base)];
}

export function paintOcean(c: Ctx, s: Stage, p: Pile): void {
  s.still(c, 'sky', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, TOP + 20, [[0, '#101426'], [0.7, '#232a45'], [1, '#4a3040']]);
    k.fillRect(0, 0, W, TOP + 20);
    stars(k, W, TOP + 10, 46, '#fff3dc', 12);
  });
  const heat = 1 - p.cooled * 0.75;
  glow(c, 200, TOP + 14, 230, '#ff9a4d', 0.6 * heat, 0.34);
  const [top, base] = meltBetween(p);
  const bed = (y0: number, y1: number, fill: string, seed: number) => {
    const line = level(y0, 1.6);
    shape(c, [...line, ...level(y1 + 1, 1.6).reverse()], fill);
    dryBrush(c, line, blend(fill, '#fff4dc', 0.55), seed, y1 - y0 > 5 ? 1 : 0.4);
  };
  // The melt: brightest where it is deepest in the middle of the ocean.
  const [hot, warm, deep] = p.last ? ['#b0508a', '#8a3a6a', '#6a2a54'] : [mix('#ffc46a', '#f08a48', p.cooled), mix('#f0843c', '#d4552e', p.cooled), mix('#c4462f', '#93301f', p.cooled)];
  shape(c, [...level(top), ...level(base + 2).reverse()], ramp(c, 0, top, 0, base + 4, [[0, hot], [0.35, warm], [1, deep]]));
  c.save();
  c.beginPath();
  [...level(top), ...level(base).reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.clip();
  // Slow rolls of hotter and cooler melt.
  if (!p.last) for (const [x, u, r] of [[70, 0.35, 90], [190, 0.7, 110], [300, 0.3, 90]]) glow(c, x + 10 * Math.sin(p.run * 0.5 + x), top + (base - top) * u, r, '#ffd98a', 0.34 * heat, 0.4);
  const rng = makeRng(31);
  for (const l of [...p.sunk, ...p.afloat]) {
    if (!l.growing) continue;
    const gap = base - top;
    for (let i = 0; i < 15; i++) {
      const [x, u, size, turn] = [rng() * W, rng(), 0.8 + rng() * 0.6, rng()];
      const gone = (u + (p.run * (70 + 30 * turn)) / Math.max(60, gap)) % 1;
      const y = l.sinks ? top + gone * gap : base - gone * gap;
      const back = l.sinks ? -1 : 1;
      c.strokeStyle = fade('#fff0c8', 0.35);
      c.lineWidth = 3 * size;
      c.beginPath(); c.moveTo(x, y + back * 14); c.lineTo(x, y); c.stroke();
      c.save();
      c.translate(x, y);
      c.rotate(turn * 2.6 - 1.3);
      c.fillStyle = l.fill;
      c.strokeStyle = l.fill === '#f3efe6' ? '#7a5a48' : fade('#ffe6bd', 0.85);
      c.lineWidth = 0.9;
      c.beginPath(); c.rect(-6 * size, -3.2 * size, 12 * size, 6.4 * size); c.fill(); c.stroke();
      c.restore();
    }
  }
  c.restore();
  let y = BOT;
  p.sunk.forEach((l, i) => { const h = l.share * DEPTH; if (h > 0.4) bed(y - h, y, l.fill, i + 2); y -= h; });
  y = TOP;
  p.afloat.forEach((l, i) => { const h = l.share * DEPTH; if (h > 0.4) bed(y, y + h, l.fill, i + 7); y += h; });
  // The skin of the ocean, bright while it is open to the sky.
  if (!p.afloat.some((l) => l.share * DEPTH > 1)) {
    c.strokeStyle = fade('#ffe9b0', 0.9 * heat + 0.1); c.lineWidth = 2.4;
    c.beginPath(); level(TOP).forEach(([x, v], i) => (i ? c.lineTo(x, v) : c.moveTo(x, v))); c.stroke();
  }
  // The solid inside.
  shape(c, [...level(BOT, 1.6), [W, H], [0, H]], '#4a3a3c');
  dryBrush(c, level(BOT, 1.6), '#c9a58c', 5, 0.7);
  c.fillStyle = fade('#171b30', 0.8);
  c.beginPath(); c.rect(282, 100, W - 282, 196); c.fill();
}
