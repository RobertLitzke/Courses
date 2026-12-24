// The eye that hovers by the black hole: which way it looks, what it sees
// (hole-sky.ts, or a plain drawing where there is no WebGL), and where on the
// picture a given star's light arrives.

import { shade, type Shade } from '../../../../models/diagram-art/src/gl';
import { glow } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { rays, seenAt, type Rays } from './hole-rays';
import { SKY, VIEW } from './hole-sky';
import { direction, starCells, STARS } from './hole-stars';
import { INKS, night } from './look';

export type V3 = readonly [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: V3, p: number, b: V3, q: number): V3 => [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
const unit = (a: V3): V3 => add(a, 1 / Math.hypot(...a), a, 0);
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Half the width of the picture, as an angle: 37 degrees. */
const HALF = (37 * Math.PI) / 180;
const TAN = Math.tan(HALF);

/** Which way the eye faces. It always looks at the hole, so turning it carries the reader round the hole and the sky past behind it. */
export class Eye {
  n: V3;
  right: V3;
  up: V3;
  constructor(toward: V3, roll: number) {
    this.n = unit(toward);
    const east = unit(cross(this.n, [0, 0, 1]));
    const north = cross(east, this.n);
    this.right = add(east, Math.cos(roll), north, Math.sin(roll));
    this.up = add(north, Math.cos(roll), east, -Math.sin(roll));
  }
  /** Carry the sky `x` to the right and `y` up, in radians. */
  turn(x: number, y: number): void {
    const n = add(this.n, Math.cos(x), this.right, -Math.sin(x));
    const m = add(n, Math.cos(y), this.up, -Math.sin(y));
    this.up = unit(add(this.up, Math.cos(y), n, Math.sin(y)));
    this.n = unit(m);
    this.right = unit(cross(this.n, this.up));
  }
  /** How far a star is from straight behind the middle, and in which direction on the picture. */
  off(star: V3): { angle: number; x: number; y: number } {
    const [x, y] = [dot(star, this.right), dot(star, this.up)];
    const l = Math.hypot(x, y);
    return { angle: Math.atan2(l, dot(star, this.n)), x: l ? x / l : 1, y: l ? y / l : 0 };
  }
}

export interface Scene {
  /** Distance, and the radius of the body's surface (0 for none), in horizon radii of the full mass. */
  far: number;
  body: number;
  /** How much of the mass is there, 0 to 1, and how bright the body's surface is. */
  mass: number;
  shine: number;
}

export function view(w: number, h: number) {
  const wide = Math.atan(Math.hypot(1, h / w) * TAN) + 0.02;
  /** Drawing units to a radian at the middle. */
  const unitsPer = w / 2 / TAN;
  let table: Rays = rays(1e9, 0, wide);
  let gpu: Shade | null | undefined;
  const at = (psi: number, x: number, y: number): [number, number] => [w / 2 + x * Math.tan(psi) * unitsPer, h / 2 - y * Math.tan(psi) * unitsPer];

  const start = () => {
    const paint = shade(SKY);
    if (!paint) return null;
    const g = shade(VIEW);
    if (g) {
      g.picture('sky', paint.draw(2048, 1024), { repeat: true });
      const cells = starCells();
      g.picture('stars', cells, { smooth: false });
      load(g);
    }
    paint.close();
    return g;
  };
  function load(g: Shade): void {
    const n = table.beta.length;
    const data = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) {
      // Half floats: the angle goes in as a coarse part and what is left over.
      const coarse = Math.round(table.beta[i] * 16) / 16;
      data.set([coarse, table.beta[i] - coarse, Math.min(6e4, table.slope[i]), 1], i * 4);
      data[(n + i) * 4] = table.skin[i];
    }
    g.picture('bent', { w: n, h: 2, data });
  }

  return {
    unitsPer,
    /** Work the rays out again for another place or another body. */
    set(s: Scene): void {
      const m = Math.max(1e-9, s.mass);
      table = rays(s.far / m, s.mass < 0.002 ? 0 : s.body / m, wide);
      if (gpu) load(gpu);
    },
    /** Half the width of the dark disc or body on the picture, and of the horizon if light ran straight, in drawing units. */
    disc: () => Math.tan(table.edge) * unitsPer,
    straight: (far: number) => Math.tan(Math.asin(Math.min(1, 1 / far))) * unitsPer,
    /** The two places a star's light arrives: on its own side, and round the other. */
    images(eye: Eye, star: V3): { near: [number, number] | null; round: [number, number] | null; angle: number } {
      const o = eye.off(star);
      const [a, b] = [seenAt(table, o.angle), seenAt(table, -o.angle)];
      return { near: a === null ? null : at(a, o.x, o.y), round: b === null ? null : at(b, -o.x, -o.y), angle: o.angle };
    },
    /** The radius of a ring from a star straight behind, in drawing units. */
    ring: () => { const p = seenAt(table, 0); return p ? Math.tan(p) * unitsPer : 0; },
    paint(c: Ctx, eye: Eye, s: Scene): void {
      gpu ??= start();
      if (gpu) {
        const k = Math.min(c.getTransform().a, 1.7);
        c.drawImage(gpu.draw(Math.round(w * k), Math.round(h * k), {
          n: eye.n, right: eye.right, up: eye.up, tanHalf: TAN, edge: table.edge, wide, body: s.body > 1 && s.mass > 0.002 ? 1 : 0, shine: s.shine, count: table.beta.length,
        }), 0, 0, w, h);
        return;
      }
      // No WebGL: the same rays, for the bright stars alone.
      night(c, w, h);
      for (const [ra, dec, mag, tint] of STARS) {
        const i = this.images(eye, direction(ra, dec));
        for (const p of [i.near, i.round]) if (p) glow(c, p[0], p[1], 9 - 1.6 * mag, tint > 0.5 ? '#ffb070' : '#dfe6ff', 1);
      }
      if (table.edge > 0) {
        c.fillStyle = s.body > 1 ? '#a9b8ff' : '#000000';
        c.strokeStyle = INKS.pale;
        c.beginPath(); c.arc(w / 2, h / 2, Math.tan(table.edge) * unitsPer, 0, 7); c.fill(); c.stroke();
      }
    },
    close: () => gpu?.close(),
  };
}
