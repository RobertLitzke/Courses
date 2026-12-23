// The painting behind the light-in-a-leaf figure (green.ts): layers of leaf
// cells lit from above, with one ray each of blue, green and red going down
// through them, as bright as the light that is left. A zigzag ray slopes so
// that its path is as much longer as the model says.

import type { P } from 'didactics/draw';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { glowStroke } from '../../../../models/diagram-art/src/lines';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { bodies, cell, inkOn, washOn } from './look';

export const H = 300;
/** The leaf's upper skin, its right-hand edge, and one layer's depth. */
export const TOP = 54;
export const EDGE = 252;
export const LAYER = 22;
export const RAYS = [
  { key: 'blue', x: 40, color: '#86a9ff' },
  { key: 'green', x: 124, color: '#8df07a' },
  { key: 'red', x: 208, color: '#ff8672' },
] as const;

export interface LeafView {
  layers: number;
  bounces: boolean;
  /** Share of a ray's light left after going down through `n` layers. */
  left: (key: (typeof RAYS)[number]['key'], n: number) => number;
  /** How far down the rays have run, 0 to 1. */
  run: number;
}

/** A ray's corners, from above the leaf to below it. */
function path(x: number, v: LeafView, longer: number): P[] {
  const pts: P[] = [[x - 7, 0], [x, TOP]];
  const step = LAYER / 2;
  const side = v.bounces ? Math.sqrt(longer * longer - 1) * step : 0;
  for (let i = 1; i <= v.layers * 2; i++) pts.push([x + (i % 2 ? side * 0.5 : -side * 0.5) * (i === v.layers * 2 ? 0 : 1), TOP + i * step]);
  pts.push([x + 4, H]);
  return pts;
}

export function paintLeaf(c: Ctx, art: Stage, v: LeafView, longer: number) {
  const low = TOP + v.layers * LAYER;
  art.still(c, 'leaf', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, H, [[0, '#2f5a41'], [0.2, '#1d3d2d'], [1, '#0f2419']]);
    k.fillRect(0, 0, 400, H);
    glow(k, 126, -20, 190, '#fff6b8', 0.55, 0.4);
    k.fillStyle = v.bounces ? '#17443a' : '#3f7a3a';
    k.fillRect(0, TOP, EDGE, low - TOP);
    for (let r = 0; r < v.layers; r++) {
      const deep = r / 8;
      for (let i = -1; i < 11; i++) {
        const x = 12 + i * 25 + (r % 2 ? 12 : 0);
        const y = TOP + (r + 0.5) * LAYER;
        // With air between the cells they are round and apart; without it they are packed.
        const pts = v.bounces ? cell(x, y, 21, 17.5, r * 20 + i, 0.15, 0.08) : cell(x, y, 25, 21.5, r * 20 + i, 1, 0.012);
        if (x > EDGE - 8) continue;
        washOn(k, pts, mix('#b9d858', '#2f6d35', deep, 0.85), fade('#2f6a2c', 0.5), v.bounces ? [0.8, 0.6] : [0, 0]);
        for (const { at, turn } of bodies(pts, 7, 0.72)) {
          k.save();
          k.translate(at[0], at[1]);
          k.rotate(turn);
          k.fillStyle = mix('#2f7a2c', '#174a25', deep, 0.9);
          k.beginPath();
          k.ellipse(0, 0, 2.6, 1.5, 0, 0, 7);
          k.fill();
          k.restore();
        }
        inkOn(k, pts, fade('#eaf3bf', 0.75 - deep * 0.3), 1.1);
      }
    }
    // The skin above and below.
    k.fillStyle = fade('#eaf3bf', 0.8);
    k.fillRect(0, TOP - 3, EDGE, 2.4);
    k.fillRect(0, low + 1, EDGE, 2.4);
    const side = k.createLinearGradient(EDGE - 14, 0, EDGE, 0);
    side.addColorStop(0, fade('#142c21', 0));
    side.addColorStop(1, '#142c21');
    k.fillStyle = side;
    k.fillRect(EDGE - 14, TOP - 6, 15, low - TOP + 14);
  }, { key: `${v.layers}${v.bounces}` });
  for (const ray of RAYS) {
    const pts = path(ray.x, v, longer);
    const shown = v.run * (pts.length - 1);
    for (let i = 0; i < Math.min(pts.length - 1, shown); i++) {
      // Layers behind the light at the middle of this stretch.
      const n = Math.max(0, Math.min(v.layers, (i - 0.5) / 2));
      const on = i === 0 ? 1 : v.left(ray.key, n);
      if (on < 0.012) break;
      const k = Math.min(1, shown - i);
      const [a, b] = [pts[i], pts[i + 1]];
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
      c.save();
      c.globalAlpha = 0.25 + 0.75 * Math.min(1, on * 1.15);
      glowStroke(c, ray.color, 1 + 3.6 * on, 1);
      c.restore();
    }
  }
}
