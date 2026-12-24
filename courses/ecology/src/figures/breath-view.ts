// The breathing globe's camera: which side of the Earth is turned to the
// reader, where a place falls on the picture, how high the shell stands, and
// the two ways it is painted (breath-earth.ts, or flat where there is no WebGL).

import { fade, glow, ramp, shape } from '../../../../models/diagram-art/src/paint';
import type { Shade } from '../../../../models/diagram-art/src/gl';
import type { Ctx } from '../../../../models/diagram-art/src/stage';

type V3 = [number, number, number];
const DEG = Math.PI / 180;

/** The globe's radius on the drawing, and how many units a part per million raises the shell. */
export const R = 112;
export const RISE = 0.48;
/** The shell's foot, ppm: where the chart below starts too. */
export const FLOOR = 300;
export const EMBER = '#f2894a';

export interface Camera { lon: number; lat: number }

export function globe(cx: number, cy: number) {
  const eye: Camera = { lon: -114, lat: 34 };
  const axes = (): { right: V3; up: V3; n: V3 } => {
    const [a, b] = [eye.lon * DEG, eye.lat * DEG];
    return { n: [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)], right: [-Math.sin(a), Math.cos(a), 0], up: [-Math.sin(b) * Math.cos(a), -Math.sin(b) * Math.sin(a), Math.cos(b)] };
  };
  const dir = (lon: number, lat: number): V3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Where the Sun stands: over the latitude of the season, and always to the reader's left. */
  const sun = (month: number): V3 => dir(eye.lon - 34, 23.44 * Math.sin((2 * Math.PI * (month - 2.67)) / 12));
  /** The latitude at the edge of the picture's globe, `turn` clockwise from the top. */
  const edgeLat = (turn: number) => Math.asin(Math.cos(turn) * Math.cos(eye.lat * DEG)) / DEG;

  return {
    eye,
    edgeLat,
    turn(x: number, y: number): void {
      eye.lon = ((((eye.lon - x + 180) % 360) + 360) % 360) - 180;
      eye.lat = Math.max(-75, Math.min(75, eye.lat + y));
    },
    /** A place on the drawing, `high` units above the ground; `near` is above 0 on the side turned to us. */
    at(lon: number, lat: number, high = 0): { x: number; y: number; near: number } {
      const [a, d] = [axes(), dir(lon, lat)];
      return { x: cx + dot(a.right, d) * (R + high), y: cy - dot(a.up, d) * (R + high), near: dot(a.n, d) };
    },
    /** The place under a point, or null off the globe. */
    under(x: number, y: number): Camera | null {
      const [u, v] = [(x - cx) / R, (cy - y) / R];
      const l = Math.hypot(u, v);
      if (l > 1.12) return null;
      const k = Math.min(1, 0.999 / Math.max(l, 1e-6));
      const w = Math.sqrt(Math.max(0, 1 - (u * k) ** 2 - (v * k) ** 2));
      const a = axes();
      const q = [0, 1, 2].map((i) => a.right[i] * u * k + a.up[i] * v * k + a.n[i] * w);
      return { lon: Math.atan2(q[1], q[0]) / DEG, lat: Math.asin(q[2]) / DEG };
    },
    /** Where the edge of the globe is at this latitude, clockwise from the top on the right side, or null if the latitude never reaches it. */
    edgeAt(lat: number): number | null {
      const c = Math.sin(lat * DEG) / Math.cos(eye.lat * DEG);
      return Math.abs(c) > 1 ? null : Math.acos(c);
    },
    paint(c: Ctx, w: number, h: number, gpu: Shade | null, belts: Float32Array, over: (lat: number) => number, mean: number, month: number): void {
      if (gpu) {
        const k = Math.min(c.getTransform().a, 1.5);
        const { right, up, n } = axes();
        c.drawImage(gpu.draw(Math.round(w * k), Math.round(h * k), { right, up, n, sun: sun(month), mid: [cx * k, (h - cy) * k], unit: R * k, month, mean, tall: RISE / R, floorPpm: FLOOR, air: belts as unknown as number[] }), 0, 0, w, h);
        return;
      }
      const ring = (high: (lat: number) => number) => Array.from({ length: 73 }, (_, i): [number, number] => {
        const a = (i * 5) * DEG;
        const r = R + high(edgeLat(a));
        return [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
      });
      shape(c, ring((l) => Math.max(0, over(l) - FLOOR) * RISE), fade(EMBER, 0.45));
      shape(c, ring(() => 0), ramp(c, cx - R, cy, cx + R, cy, [[0, '#4d8fa8'], [0.6, '#2c5f76'], [1, '#0e2230']]));
      glow(c, cx - 40, cy - 30, 80, '#bfe0e8', 0.25);
    },
  };
}
