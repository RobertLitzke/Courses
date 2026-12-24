// The painted storm that goes over the town in `frontPass`: one long strip,
// from the clear sky ahead of the warm front to the heaps behind the cold one,
// painted once and then slid past. Every height comes from core/storm, hour by
// hour; the ragged edges are paint.

import { makeRng } from 'didactics/rng';
import { fade, mix, ramp, shape, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { WARM_SECTOR_H, coldSurfaceM, stormSky, warmSurfaceM } from '../../core/storm';
import { TONES, lobes, type Pt } from './look';

/** Units to an hour and to a kilometer up, and the ground's height in the drawing. */
export const [HOUR, KM, GROUND] = [4.4, 15.4, 214];
/** The hour at the strip's left and right edges: what has passed is to the east, on the right. */
export const [LATE, EARLY] = [94, -64];
export const STRIP = (LATE - EARLY) * HOUR;
export const at = (hour: number) => (LATE - hour) * HOUR;
export const up = (m: number) => GROUND - (m / 1000) * KM;

/** A heap of cloud, lit from the upper right, on a flat base. */
export function paintHeap(c: Ctx, cx: number, base: number, depth: number, half: number, seed: number): void {
  c.save();
  c.beginPath();
  c.rect(cx - half * 3, base - depth - 60, half * 6, depth + 60);
  c.clip();
  const all = lobes(cx, base, depth, half, seed);
  const round = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  c.fillStyle = '#8672ad';
  for (const [x, y, r] of all) round(x, y, r);
  for (const [x, y, r] of all) {
    const side = Math.max(0, Math.min(1, 0.5 + (x - cx) / (half * 1.5)));
    c.fillStyle = ramp(c, x + r * 0.6, y - r * 0.8, x - r * 0.5, y + r * 0.7, [[0, mix('#cdb4da', '#fff6ea', side * 1.4)], [0.3, mix('#cdb4da', '#fff6ea', side * 1.4)], [0.58, mix('#a48ac2', '#f3c4bd', side * 1.2)], [1, fade('#8672ad', 0)]]);
    round(x, y, r);
  }
  c.restore();
}

/** The strip: cold air, warm air, and every cloud. */
export function paintStorm(c: Ctx): void {
  const hours = (from: number, to: number, step = 0.5) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  // The cold air under the warm front's ramp, and behind the cold front.
  const ahead: Pt[] = hours(EARLY, 0).map((h) => [at(h), Math.max(-20, up(warmSurfaceM(h)))]);
  const behind: Pt[] = hours(WARM_SECTOR_H, LATE).map((h) => [at(h), up(coldSurfaceM(h))]);
  c.fillStyle = ramp(c, at(56), 0, at(-28), 0, [[0, fade('#ffb27c', 0)], [0.5, fade('#ffb27c', 0.38)], [0.7, fade('#ffb27c', 0.36)], [1, fade('#ffb27c', 0)]]);
  c.fillRect(0, 0, STRIP, GROUND);
  shape(c, [...ahead, [at(0), GROUND], [at(EARLY), GROUND]], ramp(c, 0, 30, 0, GROUND, [[0, fade('#7fa0dc', 0.34)], [1, fade('#4a6fbe', 0.82)]]));
  shape(c, [...behind, [at(LATE), GROUND], [at(WARM_SECTOR_H), GROUND]], ramp(c, 0, up(6000), 0, GROUND, [[0, '#7ea3dc'], [1, '#3f63b2']]));

  // One sheet of cloud riding up the ramp, thicker and darker toward the front.
  const [top, low] = [wander(5, 26), wander(8, 14)];
  // It thins to a veil at its leading edge.
  const topAt = (h: number) => {
    const [flat, lean] = [8300, warmSurfaceM(h) + 700];
    return (flat + lean + Math.sqrt((flat - lean) ** 2 + 1800 ** 2)) / 2 + top(h * 6) * 130;
  };
  const span = hours(-25, 0.6);
  const upper: Pt[] = span.map((h) => [at(h), up(topAt(h)) + (h > -1.5 ? (h + 1.5) ** 2 * 9 : 0)]);
  const under: Pt[] = span.map((h) => [at(h), up(Math.max(stormSky(Math.min(-0.1, h)).baseM + (h < -24 ? 500 : 120), 700)) + (h > -14 ? low(h * 7) * 2.4 : 0)]);
  sweep(c, upper);
  sweep(c, [...under].reverse(), true);
  c.closePath();
  c.save();
  c.fillStyle = ramp(c, at(-25), 0, at(0), 0, [[0, fade('#fff6ea', 0.35)], [0.12, fade('#f6e9ee', 0.8)], [0.26, '#e2d2e4'], [0.33, '#bfa9d0'], [0.56, '#9d87bc'], [0.63, '#7a66a0'], [1, '#5f4d8c']]);
  c.fill();
  c.clip();
  // Light along its top, and broad strokes through it.
  c.fillStyle = ramp(c, 0, up(10200), 0, up(5200), [[0, fade('#fff6ea', 0.9)], [0.35, fade('#ffe3d2', 0.45)], [1, fade('#f3cfcd', 0)]]);
  c.fillRect(0, 0, STRIP, GROUND);
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = fade(i % 2 ? '#fff6ea' : '#4b3b78', 0.13);
    c.lineWidth = 4 + (i % 3) * 2;
    sweep(c, hours(-26, 1, 1.5).map((h): Pt => [at(h), up(1600 + i * 950 - h * 90) + low(h * 5 + i * 40) * 5]));
    c.stroke();
  }
  c.restore();
  // Steady rain out of the nimbostratus.
  const rng = makeRng(4);
  c.lineCap = 'round';
  const drop = (x: number, y0: number, slant: number, wide: number, alpha: number) => {
    for (let y = y0 + rng() * 9; y < GROUND - 4; y += 12) {
      c.strokeStyle = fade('#b4d8ff', alpha);
      c.lineWidth = wide;
      c.beginPath();
      c.moveTo(x - ((y - y0) / 60) * slant, y);
      c.lineTo(x - ((y + 7 - y0) / 60) * slant, y + 7);
      c.stroke();
    }
  };
  for (let h = -9.9; h <= -0.2; h += 0.75) drop(at(h), up(stormSky(Math.min(h, -0.1)).baseM) + 2, 5, 1.2, 0.75);

  // Cirrus: hooks of falling ice, high ahead of everything.
  for (let h = -36.5; h < -23; h += 1.55) {
    const y = up(warmSurfaceM(Math.max(-36, h)) + 900);
    const x = at(h) + (rng() - 0.5) * 5;
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = fade('#fffaf2', 0.95 - k * 0.25);
      c.lineWidth = 2.6 - k * 0.7;
      c.beginPath();
      c.moveTo(x + 7 - k * 2, y - 5 + k * 2);
      c.quadraticCurveTo(x + 2, y - 9 + k * 2, x - 4 - k * 4, y + 2 + k * 4);
      c.stroke();
    }
  }

  // The warm sector: a broken deck.
  for (const [h, half] of [[2.1, 8], [5.4, 9], [8.6, 7.5]] as const) paintHeap(c, at(h), up(900), 12, half, Math.round(h * 9));
  // Behind the front: separate heaps in the cold air.
  for (let h = 18, i = 0; h < LATE; h += 6.6, i++) paintHeap(c, at(h), up(1300), 15 + (i % 3) * 4, 10 + (i % 2) * 2, 20 + i);

  // The line of towers over the cold front, its anvil blown ahead to the east.
  const cx = at(WARM_SECTOR_H - 0.4);
  for (let i = 0; i < 11; i++) drop(cx - 13 + i * 2.8, up(1000), 6, 1.6, 0.9);
  paintHeap(c, cx, up(1000), 9.1 * KM, 19, 5);
  const y = up(10500);
  const body: Pt[] = [[cx - 34, y + 7], [cx - 14, y], [cx + 16, y - 3], [cx + 60, y], [cx + 96, y + 4], [cx + 66, y + 10], [cx + 36, y + 17], [cx + 21, y + 32], [cx - 20, y + 32], [cx - 24, y + 14], [cx - 34, y + 7]];
  sweep(c, body);
  c.closePath();
  c.fillStyle = ramp(c, 0, y - 4, 0, y + 32, [[0, '#fffdfa'], [0.35, '#dfe6f8'], [0.7, '#b9b4dc'], [1, fade(TONES.shade, 0)]]);
  c.fill();

  // The fronts themselves.
  for (const [line, color] of [[ahead, '#ff8f78'], [behind.filter((_, i) => i < 24), '#cfe3ff']] as const) {
    c.strokeStyle = color;
    c.lineWidth = 2.4;
    c.beginPath();
    line.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.stroke();
  }
}

/** The sky that stays put while the storm goes by: high dusk, warm at the horizon. */
export function paintSky(c: Ctx, w: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#33306e'], [0.45, '#6a5291'], [0.8, '#a56f92'], [1, '#d18f86']]);
  c.fillRect(0, 0, w, GROUND);
  ['#7a62a4', '#5b4688', '#b37f9d'].forEach((color, i) => {
    const y = GROUND * (0.14 + i * 0.26);
    const [a, b] = [wander(20 + i, 150), wander(50 + i, 120)];
    sweep(c, Array.from({ length: 21 }, (_, k): Pt => [k * 20, y + a(k * 20) * 10]));
    sweep(c, Array.from({ length: 21 }, (_, k): Pt => [400 - k * 20, y + 22 + b(400 - k * 20) * 10]), true);
    c.closePath();
    c.fillStyle = fade(color, 0.3);
    c.fill();
  });
}
