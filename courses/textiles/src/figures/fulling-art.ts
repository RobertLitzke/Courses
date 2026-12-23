// The painting in the felting figure: a mat of carded wool in a tray, seen from
// above, and the same mat from the side. As its area falls the same fibers
// crowd closer, curl tighter and hide the gaps between them.

import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { rnd } from './cloth-art';
import { LOOK, yarn, type Pt } from './look';

export const [W, H] = [400, 340];
/** The right edge of the tray, and the mat at the start: its middle and its side. */
export const SIDE = 240;
const [CX, CY, FULL] = [120, 172, 196];
const WOOL = '#e6dcc2';

export function tray(c: Ctx, bath: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  const [x, y, w, h] = [8, 34, 224, 276];
  const face = [['#8d6a4d', '#6b4e39'], ['#3d7fb4', '#2a5f94'], ['#5e93b4', '#3f7397']][bath];
  c.fillStyle = '#2b2130';
  c.fillRect(x - 3, y - 3, w + 6, h + 6);
  c.fillStyle = ramp(c, x, y, x + w, y + h, [[0, face[0]], [1, face[1]]]);
  c.fillRect(x, y, w, h);
  if (bath === 0) {
    c.strokeStyle = fade('#3c2a20', 0.35);
    c.lineWidth = 1.4;
    for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(x, y + k * 46); c.lineTo(x + w, y + k * 46); c.stroke(); }
  }
  if (bath === 2) {
    glow(c, CX, CY, 170, '#ffd9b8', 0.35);
    for (let i = 0; i < 90; i++) {
      // Suds along the edges of the tray.
      const [u, v, r] = [rnd(i), rnd(i + 200), 3 + rnd(i + 400) * 6];
      const side = i % 4;
      const [bx, by] = side === 0 ? [x + u * w, y + v * 18] : side === 1 ? [x + u * w, y + h - v * 18] : side === 2 ? [x + v * 14, y + u * h] : [x + w - v * 14, y + u * h];
      c.fillStyle = fade('#ffffff', 0.28);
      c.strokeStyle = fade('#ffffff', 0.7);
      c.lineWidth = 1;
      c.beginPath();
      c.arc(bx, by, r, 0, 7);
      c.fill();
      c.stroke();
    }
  }
  // Where the mat lay at the start.
  c.setLineDash([5, 4.5]);
  c.lineCap = 'round';
  c.strokeStyle = LOOK.color.cream;
  c.lineWidth = 1.7;
  c.strokeRect(CX - FULL / 2, CY - FULL / 2, FULL, FULL);
  c.setLineDash([]);
}

/** The mat from above at `a` of its first area, its top pushed `push` units aside. */
export function mat(c: Ctx, a: number, push: number): void {
  const k = Math.sqrt(a);
  const tight = (1 - a) / 0.55;
  const half = (FULL * k) / 2 - 5;
  c.save();
  c.fillStyle = fade('#0a0d26', 0.35);
  c.beginPath();
  c.roundRect(CX - half + 3, CY - half + 5 + tight * 5, half * 2, half * 2, 14);
  c.fill();
  // The body fills in as the gaps close.
  c.fillStyle = mix(WOOL, '#6b5a48', 0.3, 0.45 + 0.55 * tight);
  c.beginPath();
  c.roundRect(CX - half, CY - half, half * 2, half * 2, 14);
  c.fill();
  const LAYERS = 4;
  for (let layer = 0; layer < LAYERS; layer++) {
    const lines: Pt[][] = [];
    for (let i = layer; i < 380; i += LAYERS) {
      const off = (push * (layer + 1)) / LAYERS;
      const [x, y] = [CX + (rnd(i) - 0.5) * (half * 2 - 26 + 20 * tight) + off, CY + (rnd(i + 900) - 0.5) * (half * 2 - 26 + 20 * tight) + off * 0.3];
      // Each layer of carded wool is laid across the one below.
      const way = (layer % 2 ? 0 : Math.PI / 2) + (rnd(i + 600) - 0.5) * 1.5;
      const [long, curl] = [34 - 9 * tight, 0.7 + 1.5 * tight];
      const pts: Pt[] = [];
      let [px, py, turn] = [x - (Math.cos(way) * long) / 2, y - (Math.sin(way) * long) / 2, way - curl * 0.5];
      for (let s = 0; s <= 9; s++) {
        pts.push([px, py]);
        turn += (curl * Math.sin(s * 1.1 + i)) / 2.2;
        px += (Math.cos(turn) * long) / 9;
        py += (Math.sin(turn) * long) / 9;
      }
      lines.push(pts);
    }
    c.lineCap = c.lineJoin = 'round';
    yarn(c, lines, 2.2, `#${[230, 220, 194].map((v) => Math.round(v * (0.86 + 0.047 * layer)).toString(16).padStart(2, '0')).join('')}`, { edge: 0.7 });
  }
  c.restore();
}

/** The same mat from the side: narrower and thicker as it felts. */
export function slab(c: Ctx, a: number): void {
  const [x, foot] = [252, 304];
  const wide = 132 * Math.sqrt(a);
  const tall = 17 / a;
  c.fillStyle = ramp(c, 0, foot - tall, 0, foot, [[0, mix(WOOL, '#ffffff', 0.2)], [0.5, WOOL], [1, mix(WOOL, '#3a3340', 0.5)]]);
  c.beginPath();
  c.roundRect(x, foot - tall, wide, tall, 5);
  c.fill();
  c.strokeStyle = fade('#7a684c', 0.65);
  c.lineWidth = 1.1;
  c.beginPath();
  const n = 46;
  for (let i = 0; i < n; i++) {
    const [px, py] = [x + 6 + rnd(i + 40) * (wide - 16), foot - 3 - rnd(i + 140) * (tall - 6)];
    c.moveTo(px - 5, py);
    c.quadraticCurveTo(px, py - 4 * (i % 2 ? 1 : -1), px + 5, py);
  }
  c.stroke();
  c.fillStyle = '#b08a62';
  c.fillRect(248, foot, 142, 3);
}
