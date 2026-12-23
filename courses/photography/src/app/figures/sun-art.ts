// The paint of the sun figure (colour.ts): a fir on a snowfield under a sun at
// its true height in degrees. The snow takes the sun's color, the shadow the
// sky's, and the shadow is as long as the sun's height makes it.

import { fade, glow, land, ramp, shape, stars, wander } from '../../../../../models/diagram-art/src/paint';
import { blend } from '../../../../../models/diagram-art/src/tone';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { makeRng } from 'didactics/rng';
import { LOOK } from './look';

export const W = 400;
export const H = 368;
/** The horizon, and units to a degree of the sun's height. */
export const HORIZON = 206;
export const DEGREE = 3;
export const SUN_X = 322;
/** The fir: the foot of its trunk and its height. */
export const FIR = { x: 262, y: 240, tall: 62 } as const;
/** Which way the shadow falls across the snow, a little toward the reader. */
export const FALL = { x: -0.97, y: 0.14 } as const;
/** The scale of colors under the scene. */
export const SCALE = { x: 14, y: 320, w: 372, h: 14 } as const;
export const SCENE = 292;

/** Sky colors, from overhead to the horizon, and how bright the snow is, by the sun's height in degrees. */
const SKY: readonly (readonly [number, string, string, string, number])[] = [
  [-8, '#0d1735', '#26325f', '#5d567f', 0.34],
  [-4, '#1c2b5b', '#4a5890', '#b98a98', 0.5],
  [0, '#38558f', '#8f9dbd', '#f0a566', 0.7],
  [6, '#4a7ab6', '#a5bdd5', '#f8d09a', 0.86],
  [20, '#3f7fc6', '#8fb9e2', '#dbe8ef', 0.96],
  [60, '#2b6cbc', '#6fa6dd', '#cfe3f3', 1],
];
function sky(e: number) {
  const i = Math.max(0, Math.min(SKY.length - 2, SKY.findIndex(([d]) => d > e) - 1));
  const [a, b] = [SKY[i], SKY[i + 1]];
  const k = Math.min(1, Math.max(0, (e - a[0]) / (b[0] - a[0])));
  return { top: blend(a[1], b[1], k), mid: blend(a[2], b[2], k), low: blend(a[3], b[3], k), level: a[4] + (b[4] - a[4]) * k };
}

const crest = wander(17, 80);
const drift = wander(44, 60);
const TREELINE = (() => {
  const rng = makeRng(9);
  return Array.from({ length: 92 }, (_, i) => [i * 4.5 - 6 + rng() * 4, 5 + rng() * 10] as const);
})();

export interface SunView {
  /** Degrees above the horizon. */
  elevation: number;
  /** The colors of direct sunlight and of the blue sky's light, #rrggbb. */
  sun: string; shade: string;
}

export function paintSun(c: Ctx, v: SunView): void {
  const s = sky(v.elevation);
  const up = v.elevation > 0;
  const sunY = HORIZON - v.elevation * DEGREE;
  c.save();
  c.beginPath(); c.rect(0, 0, W, SCENE); c.clip();
  c.fillStyle = ramp(c, 0, 0, 0, HORIZON, [[0, s.top], [0.55, s.mid], [1, s.low]]);
  c.fillRect(0, 0, W, HORIZON + 2);
  if (v.elevation < -3) { c.globalAlpha = Math.min(1, (-3 - v.elevation) / 5); stars(c, W, 120, 26, '#ffffff', 4); c.globalAlpha = 1; }
  // The sun, or the glow where it went down.
  if (v.elevation > -7) glow(c, SUN_X, Math.min(HORIZON + 4, sunY), up ? 90 : 120, v.sun, up ? 0.75 : 0.5 * (1 + v.elevation / 7), up ? 1 : 0.4);
  if (v.elevation > -2.5) {
    c.fillStyle = blend('#ffffff', v.sun, 0.35);
    c.beginPath(); c.arc(SUN_X, sunY, 8, 0, 7); c.fill();
  }
  const dim = (hex: string) => blend('#0c1226', hex, s.level);
  land(c, 0, W, (x) => HORIZON - 14 - crest(x) * 11, HORIZON + 2, ramp(c, 0, HORIZON - 28, 0, HORIZON, [[0, blend(s.mid, '#54688f', 0.5)], [1, blend(s.low, '#8fa0bb', 0.45)]]));
  c.fillStyle = dim('#3d5561');
  for (const [x, h] of TREELINE) { c.beginPath(); c.moveTo(x - 3, HORIZON + 1); c.lineTo(x, HORIZON - h); c.lineTo(x + 3, HORIZON + 1); c.fill(); }
  // Snow: in sunlight the sun's color; where the ground dips away, the sky's.
  const lit = up ? blend('#ffffff', v.sun, 0.62) : blend('#ffffff', v.shade, 0.75);
  const shade = blend(blend('#ffffff', v.shade, 0.85), '#5f7fc0', up ? 0.42 : 0.25);
  c.fillStyle = ramp(c, 0, HORIZON, 0, SCENE, [[0, dim(blend(lit, shade, 0.25))], [0.4, dim(lit)], [1, dim(blend(lit, shade, 0.12))]]);
  c.fillRect(0, HORIZON, W, SCENE - HORIZON);
  for (let i = 0; i < 5; i++) {
    const y0 = HORIZON + 10 + i * i * 4.4 + i * 4;
    c.beginPath(); c.moveTo(0, y0 + 6);
    for (let x = 0; x <= W; x += 6) c.lineTo(x, y0 + drift(x + i * 90) * (2 + i * 1.6));
    c.lineTo(W, y0 + 6); c.closePath();
    c.fillStyle = ramp(c, 0, y0 - 4, 0, y0 + 7, [[0, fade(dim(shade), 0.5)], [1, fade(dim(shade), 0)]]);
    c.fill();
  }
  // The shadow: the fir laid down on the snow, its length from the sun's height.
  if (up) {
    const len = Math.min(900, FIR.tall / Math.tan((v.elevation * Math.PI) / 180));
    c.save();
    c.beginPath(); c.rect(0, HORIZON, W, SCENE - HORIZON); c.clip();
    c.globalAlpha = 0.86;
    // Up the tree runs along the fall of the shadow; across it, along the snow.
    c.transform(0.5, 0.3, (-FALL.x * len) / FIR.tall, (-FALL.y * len) / FIR.tall, FIR.x, FIR.y);
    fir(c, () => dim(shade));
    c.restore();
  } else glow(c, FIR.x, FIR.y + 1, 34, dim('#4a62a0'), 0.7, 0.2);
  // The fir, its sunny side toward the sun.
  c.save();
  c.translate(FIR.x, FIR.y);
  fir(c, (k) => dim(['#1f3b34', '#294a40', '#34584a'][k % 3]));
  c.beginPath(); c.rect(1.5, -FIR.tall - 4, 40, FIR.tall + 8); c.clip();
  if (up) fir(c, (k) => fade(blend(['#4d6d55', '#5b7c5f', '#6a8a69'][k % 3], v.sun, 0.35), 0.75 * s.level));
  c.restore();
  c.restore();
  c.fillStyle = ramp(c, 0, SCENE, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, SCENE, W, H - SCENE);
}

/** A fir with its foot at the origin, `FIR.tall` high; `tint` colors each tier. */
function fir(c: Ctx, tint: (tier: number) => string): void {
  const h = FIR.tall;
  shape(c, [[-2.2, 0], [-1.6, -h * 0.2], [1.6, -h * 0.2], [2.2, 0]], tint(0));
  for (let k = 0; k < 6; k++) {
    const y = -h * (0.12 + k * 0.142);
    const w = 19 - k * 2.9;
    shape(c, [[-w, y], [-w * 0.55, y - 2.4], [-w * 0.6, y - 1], [0, y - h * 0.25], [w * 0.6, y - 1], [w * 0.55, y - 2.4], [w, y], [w * 0.4, y + 2.4], [0, y + 1.2], [-w * 0.4, y + 2.4]], tint(k));
  }
}
