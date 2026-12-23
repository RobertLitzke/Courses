// The painting behind the aspen clone (giant.ts): the grove seen from above
// and in front, with the ground cut away along its near side so that the one
// root system joining every trunk shows, lit.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';

export const H = 338;
const [COLS, ROWS] = [36, 18];
const FRONT = 188;
/** Where a square of ground is in the picture: nearer rows are lower and a little wider apart. */
const X = (c: number, r: number) => 200 + (c - COLS / 2 + 0.5) * (8.6 + r * 0.12);
const Y = (r: number) => 56 + r * 7.42;

export function paintGrove(c: Ctx, art: Stage, now: ArrayLike<number>, fenced: boolean): void {
  art.still(c, 'ground', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, H, [[0, '#1d3d2d'], [1, '#10261d']]);
    k.fillRect(0, 0, 400, H);
    // The forest floor, and the soil cut open along the front.
    k.fillStyle = ramp(k, 0, 44, 0, FRONT, [[0, '#24503a'], [1, '#3d6b41']]);
    k.beginPath();
    k.moveTo(38, 46);
    k.lineTo(362, 46);
    k.lineTo(392, FRONT);
    k.lineTo(8, FRONT);
    k.fill();
    k.fillStyle = ramp(k, 0, FRONT, 0, FRONT + 44, [[0, '#4a3626'], [1, '#1c1711']]);
    k.fillRect(8, FRONT, 384, 44);
    k.fillStyle = '#eaf3bf';
    k.fillRect(8, FRONT - 0.7, 384, 1.4);
    // Roots in the cut.
    const rng = makeRng(9);
    glow(k, 200, FRONT + 20, 190, '#ffb950', 0.3, 0.16);
    k.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y0 = FRONT + 8 + (i % 4) * 9;
      k.strokeStyle = fade('#ffcf7a', 0.9 - (i % 4) * 0.12);
      k.lineWidth = 2.6 - (i % 4) * 0.4;
      k.beginPath();
      k.moveTo(8, y0 + rng() * 5);
      for (let x = 40; x <= 392; x += 32) k.quadraticCurveTo(x - 16, y0 + rng() * 12 - 6, x, y0 + rng() * 6 - 3);
      k.stroke();
    }
    k.lineWidth = 1.7;
    for (let i = 0; i < 26; i++) {
      const x = 16 + i * 14.6 + rng() * 6;
      k.beginPath();
      k.moveTo(x, FRONT);
      k.quadraticCurveTo(x + rng() * 8 - 4, FRONT + 6, x + rng() * 18 - 9, FRONT + 10 + rng() * 22);
      k.stroke();
    }
  });
  const fence = (r: number) => {
    c.strokeStyle = '#f3f6dc';
    c.lineWidth = 1.2;
    c.beginPath();
    const y = Y(r);
    for (let i = 0; i <= COLS; i += 3) {
      c.moveTo(X(i - 0.5, r), y);
      c.lineTo(X(i - 0.5, r), y - 13);
    }
    for (const up of [4, 8, 12]) {
      c.moveTo(X(-0.5, r), y - up);
      c.lineTo(X(COLS - 0.5, r), y - up);
    }
    c.stroke();
  };
  if (fenced) fence(-0.9);
  // Roots under the floor, from each trunk to its neighbors.
  c.strokeStyle = fade('#ffcf7a', 0.34);
  c.lineWidth = 1;
  c.beginPath();
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
    if (!now[r * COLS + q]) continue;
    for (const [dr, dq] of [[0, 1], [1, 0], [1, 1], [0, 2]]) {
      if (q + dq >= COLS || r + dr >= ROWS || !now[(r + dr) * COLS + q + dq]) continue;
      c.moveTo(X(q, r), Y(r));
      c.lineTo(X(q + dq, r + dr), Y(r + dr));
    }
  }
  c.stroke();
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
    const age = now[r * COLS + q];
    if (!age) continue;
    const jog = ((q * 7 + r * 13) % 5) - 2;
    const [x, y] = [X(q, r) + jog * 0.8, Y(r) + 2];
    const size = Math.min(1, 0.22 + age / 55);
    const [h, w] = [size * 21, size * 5.2];
    c.strokeStyle = age < 30 ? '#c9dfa0' : '#f6f4e6';
    c.lineWidth = 0.7 + size * 1.1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y - h * 0.7);
    c.stroke();
    if (age >= 30) {
      c.fillStyle = '#3a3a30';
      c.fillRect(x - 0.9, y - h * 0.32, 1.1, 1);
    }
    const crown = age < 30 ? '#b7ec6a' : age > 110 ? '#f0bd3a' : mix('#5f9d4a', '#7db357', ((q * 5 + r * 3) % 4) / 3);
    const dim = age < 30 ? '#6fae3c' : age > 110 ? '#b98420' : '#35682f';
    c.fillStyle = dim;
    c.beginPath();
    c.ellipse(x + 0.8, y - h * 0.86 + 1, w, h * 0.34 + 0.6, 0, 0, 7);
    c.fill();
    c.fillStyle = crown;
    c.beginPath();
    c.ellipse(x - 0.5, y - h * 0.9 - 0.4, w * 0.8, h * 0.27 + 0.4, 0, 0, 7);
    c.fill();
  }
  if (fenced) fence(ROWS - 0.4);
}
