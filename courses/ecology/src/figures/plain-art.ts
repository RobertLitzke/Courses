// The Pumice Plain below Mount St. Helens (lupine.ts), seen from a ridge to
// the north and steeply enough that the patches keep their shapes. Every
// square of the model is painted as what grows on it.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { crest, hill, LOOK, MIST } from './look';

export const W = 400;
export const H = 388;
const TOP = 88;
const FOOT = 240;
const ROWS = 18;

/** Bare pumice, lupine, lupine eaten back, other plants. */
export const TINT = ['#d9d2c0', '#7466c4', '#94835f', '#5b8f45'] as const;

const down = (r: number) => TOP + (FOOT - TOP) * (0.62 * (r / ROWS) + 0.38 * (r / ROWS) ** 2);
const across = (k: number, cols: number, r: number) => 200 + (k - cols / 2) * (8.4 + 2.6 * (r / ROWS));

export function paintPlain(c: Ctx, art: Stage, cells: readonly number[], cols: number, key: string): void {
  art.still(c, 'mountain', mountain);
  art.still(c, 'plants', (g) => plants(g, cells, cols), { key, box: [0, TOP - 8, W, FOOT - TOP + 20] });
  art.still(c, 'feet', (g) => {
    const w = wander(77, 80, 0.4);
    land(g, 0, W, (x) => FOOT + 3 + w(x) * 2, H, ramp(g, 0, FOOT, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]));
  }, { box: [0, FOOT - 6, W, H - FOOT + 6] });
}

function mountain(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, TOP, [[0, '#a9c3cb'], [0.6, '#dbe4d2'], [1, '#f0ead0']]);
  c.fillRect(0, 0, W, TOP + 8);
  glow(c, 90, 80, 130, '#fff3c6', 0.7, 0.5);
  // The flat-topped cone, its crater open to the north, toward the viewer.
  const rough = wander(80, 9, 0.7);
  const cone = (x: number) => {
    const d = Math.abs(x - 236);
    const flank = 30 + Math.max(0, d - 34) * 0.44 - Math.min(1, Math.max(0, d - 34) / 60) * 2;
    return flank + rough(x) * 1.6;
  };
  land(c, 60, W, cone, TOP + 8, ramp(c, 0, 26, 0, TOP, [[0, mix('#7f8c90', MIST, 0.1)], [1, mix('#8f9a90', MIST, 0.45)]]));
  c.save();
  c.beginPath();
  c.moveTo(60, TOP + 8);
  for (let x = 60; x <= W; x += 2) c.lineTo(x, cone(x));
  c.lineTo(W, TOP + 8);
  c.clip();
  c.strokeStyle = 'rgba(248,250,246,0.8)';
  c.lineWidth = 2.2;
  for (let k = 0; k < 26; k++) {
    const x = 150 + k * 7.2;
    if (Math.abs(x - 236) < 24) continue;
    c.beginPath();
    c.moveTo(x, cone(x) - 2);
    c.lineTo(x + (x < 236 ? -5 : 5), cone(x) + 9 + rough(x * 5) * 7);
    c.stroke();
  }
  // The far wall in shade, the dome before it, and the fan of pumice that ran out through the breach.
  c.fillStyle = ramp(c, 0, 28, 0, 66, [[0, '#515e65'], [1, '#7b8786']]);
  c.beginPath();
  c.moveTo(196, 25);
  c.bezierCurveTo(206, 34, 210, 58, 226, 63);
  c.lineTo(250, 63);
  c.bezierCurveTo(264, 58, 268, 36, 277, 25);
  c.fill();
  c.fillStyle = '#a3aaa2';
  c.beginPath();
  c.moveTo(223, 62);
  c.quadraticCurveTo(212, 80, 176, 98);
  c.lineTo(300, 98);
  c.quadraticCurveTo(264, 80, 253, 62);
  c.fill();
  c.fillStyle = '#69767a';
  c.beginPath();
  c.ellipse(238, 64, 15, 13, 0, Math.PI, 0);
  c.fill();
  c.restore();
  hill(c, W, crest(TOP - 5, 9, 74, 9), 40, '#6d8168', 0.36);
  // The plain itself, gray and gullied.
  c.fillStyle = ramp(c, 0, TOP, 0, FOOT, [[0, '#d9d6c6'], [1, '#c9c0ab']]);
  c.fillRect(0, TOP, W, FOOT - TOP + 8);
}

function plants(c: Ctx, cells: readonly number[], cols: number): void {
  const rng = makeRng(1981);
  c.lineCap = 'round';
  // Tints first, soft at the edges, then what stands on them.
  cells.forEach((v, i) => {
    const [col, r] = [i % cols, Math.floor(i / cols)];
    const [x, y] = [across(col + 0.5, cols, r + 0.5), (down(r) + down(r + 1)) / 2];
    const [w, h] = [across(1, cols, r) - across(0, cols, r), down(r + 1) - down(r)];
    if (!v) {
      if (rng() < 0.3) {
        c.fillStyle = fade(rng() < 0.5 ? '#8b8271' : '#f6f1e2', 0.55);
        c.beginPath();
        c.ellipse(x + (rng() - 0.5) * w, y + (rng() - 0.5) * h, 1.5 + rng() * 1.6, 0.9, 0, 0, 7);
        c.fill();
      }
      return;
    }
    c.fillStyle = fade(['', '#8d9a72', '#a08c62', '#7fa35c'][v], 0.85);
    c.beginPath();
    c.ellipse(x, y, w * 0.68, h * 0.72, 0, 0, 7);
    c.fill();
  });
  cells.forEach((v, i) => {
    if (!v) return;
    const [col, r] = [i % cols, Math.floor(i / cols)];
    const [x0, y] = [across(col + 0.5, cols, r + 0.5) + (rng() - 0.5) * 3, down(r + 1) + (rng() - 0.5) * 2];
    const k = 0.62 + 0.5 * (r / ROWS);
    for (let j = 0; j < 4; j++) {
      const x = x0 + (j - 1.5) * 2.5 * k + (rng() - 0.5) * 2;
      const foot = y - rng() * 5 * k;
      if (v === 1) {
        // A flower spike, over silvery leaves.
        c.strokeStyle = '#a9b795';
        c.lineWidth = 1.5 * k;
        c.beginPath();
        c.moveTo(x - 2 * k, foot);
        c.lineTo(x + 2 * k, foot);
        c.stroke();
        c.strokeStyle = mix('#5c4cb0', '#a497ea', rng());
        c.lineWidth = 2.3 * k;
        c.beginPath();
        c.moveTo(x, foot - 2 * k);
        c.lineTo(x + (rng() - 0.5), foot - 7.5 * k);
        c.stroke();
      } else if (v === 2) {
        c.strokeStyle = mix('#6c5636', '#b59b6c', rng());
        c.lineWidth = 1 * k;
        c.beginPath();
        c.moveTo(x, foot);
        c.lineTo(x + (rng() - 0.5) * 4, foot - 4.5 * k);
        c.stroke();
      } else {
        c.fillStyle = mix('#356b36', '#7db257', rng());
        c.beginPath();
        c.ellipse(x, foot - 3 * k, 2.5 * k, 3.4 * k, 0, 0, 7);
        c.fill();
      }
    }
  });
}
