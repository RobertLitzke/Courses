// Paint shared by the course's scenes: a person who claps, and the four kinds
// of wall a room can have. All on the dark ground, in the violet the vowel
// figure's head is painted in, so that the signals stay the bright things.

import { fade, ramp, shape, sweep } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

/** Someone standing at `x` on `foot`, `tall` high, facing right with hands together `reach` in front. Returns where the hands are. */
export function clapper(c: Ctx, x: number, foot: number, tall: number): readonly [number, number] {
  const u = tall / 100;
  const at = (dx: number, up: number): [number, number] => [x + dx * u, foot - up * u];
  const skin = ramp(c, x, foot - tall, x, foot, [[0, '#a58fe6'], [0.5, '#6d56b0'], [1, '#3f3269']]);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  // Far leg, near leg, body, head and arms.
  for (const [dx, tone] of [[8, '#40346a'], [-5, skin]] as const) {
    sweep(c, [at(0, 50), at(dx * 0.7, 26), at(dx, 2), at(dx + 5, 1)]);
    c.strokeStyle = tone;
    c.lineWidth = 9 * u;
    c.stroke();
  }
  shape(c, [at(-8, 48), at(-9, 70), at(-6, 81), at(6, 81), at(9, 70), at(7, 48)], skin);
  c.beginPath();
  c.ellipse(...at(1, 92), 6.6 * u, 8 * u, 0, 0, 7);
  c.fillStyle = skin;
  c.fill();
  for (const up of [78, 74]) {
    sweep(c, [at(1, up), at(9, up - 13), at(24, up - 4 + (up < 76 ? 2 : 0))]);
    c.strokeStyle = up === 78 ? '#57468f' : skin;
    c.lineWidth = 5.4 * u;
    c.stroke();
  }
  if (tall > 30) {
    // A thread of light down the front, so the figure stands off the dark.
    sweep(c, [at(3, 99.5), at(8, 95), at(7.4, 88), at(5, 84)]);
    c.strokeStyle = fade('#d9cffb', 0.8);
    c.lineWidth = 1.2;
    c.stroke();
  }
  c.restore();
  return at(26, 72);
}

export type Surface = 'tile' | 'wood' | 'seats' | 'cushions';
const FACE: Record<Surface, readonly [string, string]> = {
  tile: ['#b9c6d6', '#7f8ca3'],
  wood: ['#a8743f', '#6b4524'],
  seats: ['#8a5a4a', '#573529'],
  cushions: ['#7d5aa8', '#4b3270'],
};

/** A room in section, `w` by `h` inside, its walls faced with `kind`. `body` is how tall a person stands in it. */
export function roomShell(c: Ctx, x: number, y: number, w: number, h: number, kind: Surface, body: number): void {
  const T = 10;
  const [light, dark] = FACE[kind];
  c.save();
  c.fillStyle = ramp(c, 0, y - T, 0, y + h + T, [[0, light], [1, dark]]);
  c.beginPath();
  c.rect(x - T, y - T, w + 2 * T, h + 2 * T);
  c.rect(x, y, w, h);
  c.fill('evenodd');
  c.fillStyle = ramp(c, 0, y, 0, y + h, [[0, '#0d0b1a'], [1, '#1d1738']]);
  c.fillRect(x, y, w, h);
  c.strokeStyle = fade('#0d0b1a', 0.5);
  c.lineWidth = 1;
  // The joints between tiles, or between boards.
  if (kind === 'tile' || kind === 'wood') {
    const step = kind === 'tile' ? 10 : 26;
    c.beginPath();
    for (let k = 0; k <= w + 2 * T; k += step) { c.moveTo(x - T + k, y - T); c.lineTo(x - T + k, y); c.moveTo(x - T + k, y + h); c.lineTo(x - T + k, y + h + T); }
    for (let k = step; k < h; k += step) { c.moveTo(x - T, y + k); c.lineTo(x, y + k); c.moveTo(x + w, y + k); c.lineTo(x + w + T, y + k); }
    c.stroke();
  }
  // Curtains hang in folds down both sides, and padding lines the rest.
  if (kind === 'cushions') {
    for (const [px, py, n, along] of [[x, y, Math.floor(w / 13), true], [x, y + h, Math.floor(w / 13), true], [x, y, Math.floor(h / 13), false], [x + w, y, Math.floor(h / 13), false]] as const) {
      const step = (along ? w : h) / n;
      for (let i = 0; i < n; i++) {
        c.beginPath();
        c.arc(along ? px + (i + 0.5) * step : px, along ? py : py + (i + 0.5) * step, step / 2, 0, 7);
        c.fillStyle = i % 2 ? '#6a4b94' : '#7d5aa8';
        c.fill();
      }
    }
  }
  // Seats in rows, people in most of them, at the size a person is here.
  if (kind === 'seats') {
    const u = Math.max(4, body * 0.62);
    for (let k = x + w * 0.26, i = 0; k < x + w - u * 0.6; k += u * 0.95, i++) {
      c.fillStyle = '#8a5a4a';
      c.fillRect(k, y + h - u * 0.62, u * 0.16, u * 0.62);
      c.fillRect(k, y + h - u * 0.3, u * 0.55, u * 0.12);
      if (i % 4 !== 3) {
        c.fillStyle = '#4d3d7d';
        c.fillRect(k + u * 0.18, y + h - u * 0.82, u * 0.26, u * 0.55);
        c.beginPath();
        c.arc(k + u * 0.32, y + h - u * 0.94, u * 0.15, 0, 7);
        c.fill();
      }
    }
  }
  c.strokeStyle = fade('#e8e2ff', 0.45);
  c.lineWidth = 1.1;
  c.strokeRect(x, y, w, h);
  c.restore();
}
