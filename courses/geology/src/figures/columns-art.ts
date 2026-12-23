// The painting behind the lava columns (columns.ts): a block of the flow under
// a low evening sky, its top sliced off at a chosen depth, the cracks running
// down its front face into rock that still glows.

import { fade, glow, mix, ramp, shape, stars, land, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import type { Pattern } from './columns';
import { dryBrush } from './look';

export const W = 400;
export const H = 340;
/** Columns with six sides are blue-gray, the others a warmer brown. */
export const HEX = '#8398b4';
export const OTHER = '#ab8159';
const CUT = '#8b8480';
const PW = 300;
const PH = 165;
/** Units of the drawing to a centimeter of depth. */
export const CM = 0.84;
const FACE = 104;
/** Where the slice at `cm` down lies: its back and front edges. */
export const level = (cm: number) => ({ back: 88 + cm * CM, front: 88 + FACE + cm * CM });

/** A point of the pattern on the slice at height `front`, seen from above and in front. */
function seen(front: number) {
  const far = 1 / 1.4;
  return ([x, y]: readonly [number, number]): [number, number] => {
    const s = 1 / (1 + (1 - y / PH) * 0.4);
    return [W / 2 + (x - PW / 2) * (W / PW) * s, front - ((1 - s) / (1 - far)) * FACE];
  };
}

/** Tone of a column, a little different for each. */
const tone = (k: number) => 0.5 + 0.5 * Math.sin(k * 12.9898);

/** The front face, once for a speed of cooling: columns lit from the left, their cracks wandering less the deeper they go. */
function face(c: Ctx, all: Pattern[]): void {
  const top = level(0).front;
  const deepest = (H - top) / CM;
  for (let y = 0; y < H - top; y += 1) {
    const at = Math.min(all.length - 1, y / CM / 10);
    const [i, u] = [Math.floor(at), at - Math.floor(at)];
    const [p, q] = [all[i].seeds, all[Math.min(all.length - 1, i + 1)].seeds];
    const near = p.map((s, k) => [s[0] + (q[k][0] - s[0]) * u, s[1] + (q[k][1] - s[1]) * u, k]).filter((s) => Math.abs(s[1] - PH) < 60);
    const owner = (x: number) => { let [best, bd] = [0, 1e9]; for (const s of near) { const d = (s[0] - x) ** 2 + (s[1] - PH) ** 2; if (d < bd) { bd = d; best = s[2]; } } return best; };
    let from = 0;
    let k = owner(0);
    const heat = Math.max(0, y / CM / deepest - 0.35) / 0.65;
    const run = (to: number) => {
      const base = 0.1 + 0.24 * tone(k);
      const [a, b] = [mix('#4a4855', '#c9b9ae', base + 0.16), mix('#3a3846', '#2a2733', 0.6)];
      const grad = c.createLinearGradient(from, 0, to, 0);
      grad.addColorStop(0, a); grad.addColorStop(0.4, mix('#4a4855', '#8d8590', base)); grad.addColorStop(1, b);
      c.fillStyle = grad;
      c.fillRect(from, top + y, to - from, 1.3);
      c.fillStyle = mix('#15131a', '#ffb45e', heat ** 1.4);
      c.fillRect(to - 0.8, top + y, 1.6, 1.3);
    };
    for (let x = 1; x <= W; x += 1) {
      const o = x === W ? -1 : owner((x * PW) / W);
      if (o !== k) { run(x); from = x; k = o; }
    }
  }
  c.fillStyle = ramp(c, 0, top, 0, H, [[0, fade('#e2572c', 0)], [0.45, fade('#e2572c', 0.12)], [1, fade('#ff8a3c', 0.72)]]);
  c.fillRect(0, top, W, H - top);
}

export interface Scene { at: Pattern; all: Pattern[]; cm: number; speed: number }

export function paintColumns(c: Ctx, s: Stage, o: Scene): void {
  s.still(c, 'sky', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, 230, [[0, '#1d2747'], [0.45, '#54597f'], [0.85, '#d59a80'], [1, '#f0c293']]);
    k.fillRect(0, 0, W, H);
    stars(k, W, 70, 22, '#fff3dc', 9);
    glow(k, 300, 190, 190, '#ffdca0', 0.5, 0.5);
    const far = wander(4, 60, 0.4);
    land(k, 0, W, (x) => 176 - 12 * far(x), H, '#5d4b5c');
    const near = wander(8, 44, 0.4);
    land(k, 0, W, (x) => 226 - 9 * near(x), H, '#453845');
  });
  s.still(c, 'face', (k) => face(k, o.all), { key: o.speed });
  const { front } = level(o.cm);
  // Clear what has been cut away: the ground behind shows, then the slice is laid on.
  if (o.cm > 0) {
    c.save();
    c.beginPath(); c.rect(0, level(0).front - 1, W, front - level(0).front + 1); c.clip();
    c.fillStyle = ramp(c, 0, 150, 0, H, [[0, '#6b5566'], [1, '#3a303c']]);
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  const to = seen(front);
  o.at.cells.forEach((cell, k) => {
    if (cell.length < 3) return;
    const pts = cell.map(to);
    const n = o.at.sides[k];
    const fill = n === 0 ? CUT : n === 6 ? HEX : OTHER;
    shape(c, pts, mix(fill, '#2b2430', 0.02 + 0.2 * tone(k)));
    // The dished top of each column, catching the low light.
    const [mx, my] = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
    shape(c, pts.map(([x, y]): [number, number] => [mx + (x - mx) * 0.66 + 1, my + (y - my) * 0.66 - 0.6]), fade('#ffe9c8', n === 0 ? 0.07 : 0.16));
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    c.strokeStyle = '#1f1b24'; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke();
  });
  // Low light along the front edge, and where the top of the flow used to be.
  dryBrush(c, Array.from({ length: 41 }, (_, i): [number, number] => [i * 10, front]), '#ffe2b8', 3, 1);
  if (o.cm > 0) {
    const was = seen(level(0).front);
    const rim = [[0, PH], [0, 0], [PW, 0], [PW, PH]].map((p) => was(p as [number, number]));
    c.strokeStyle = fade('#fff0d8', 0.75); c.lineWidth = 1.2; c.setLineDash([5, 5]);
    c.beginPath(); rim.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
    c.setLineDash([]);
  }
}
