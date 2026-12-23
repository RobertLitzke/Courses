// The painting behind the ice dam that floats (icedam.ts): the valley cut
// lengthwise, a lake on the left and a tongue of ice across it on the right.
// When the ice floats, water tears under it and it breaks into bergs.

import type { P } from 'didactics/draw';
import { fade, glow, land, mix, ramp, shape, stars, sweep, trace, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { dryBrush } from './look';

export const W = 400;
export const H = 316;
/** The valley floor under the dam. */
export const BASE = 270;
/** Height on the drawing of `m` meters above that floor. */
export const Z = (m: number) => BASE - m * 0.2;
/** The face of the ice, where the lake stands against it. */
export const FACE = 232;

export interface Scene {
  /** Thickness of the ice and depth of the lake against it, meters. */
  ice: number;
  lake: number;
  /** How far the failure has gone: 0 holding, 1 the valley empty. */
  gone: number;
  run: number;
}

const uneven = wander(41, 26, 0.5);
const line = (y: (x: number) => number, from = 0, to = W, step = 4): P[] => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i): P => [from + i * step, y(from + i * step)]);
const ease = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
/** The floor: the lake's valley comes down to the dam from the left. */
const floor = (x: number) => BASE - 0.0011 * Math.max(0, 190 - x) ** 2 + 1.2 * uneven(x);
/** The cracks the ice breaks along, and how each piece goes: how soon, how fast, which way it turns. */
const CUTS = [0, 34, 78, 118, 190];
const GOES = [[0.14, 300, 0.75], [0.09, 270, -0.7], [0.04, 240, 0.6], [0, 200, -0.45]] as const;

/** One piece of the dam, from its foot to its top. */
function piece(c: Ctx, k: number, o: Scene): void {
  const [soon, speed, turn] = GOES[k];
  const u = ease((o.gone - 0.14 - soon) / 0.7);
  const lift = 9 * ease(o.gone / 0.12);
  const top = (x: number) => Z(o.ice) - 0.1 * (x - FACE) + 1.6 * uneven(x * 2) + 10 * Math.exp(-(x - FACE) / 7);
  const [l, r] = [FACE + CUTS[k], FACE + CUTS[k + 1]];
  // The crack on each side leans and jags the same for both its pieces.
  const crack = (x: number, i: number, y: number) => (i === 0 ? x - 5 * Math.sin((BASE - y) / 24) : i === CUTS.length - 1 ? x : x + 4 * Math.sin(y / 9 + i * 2));
  const heights = Array.from({ length: 9 }, (_, i) => i / 8);
  const left = heights.map((h): P => { const y = BASE + (top(l) - BASE) * h; return [crack(l, k, y), y]; });
  const right = heights.map((h): P => { const y = BASE + (top(r) - BASE) * h; return [crack(r, k + 1, y), y]; });
  c.save();
  c.translate(u * speed, -lift + u * (Z(0) - Z(o.ice)) * 0.35);
  if (u > 0) {
    const [mx, my] = [(l + r) / 2, (Z(o.ice) + BASE) / 2];
    c.translate(mx, my); c.rotate(turn * u); c.scale(1 - 0.2 * u, 1 - 0.45 * u); c.translate(-mx, -my);
  }
  const crest = line(top, l, r, 2).map(([x, y], i, all): P => (i === 0 ? left[8] : i === all.length - 1 ? right[8] : [x, y]));
  trace(c, [...left, ...crest, ...right.slice().reverse()]);
  c.closePath();
  c.fillStyle = ramp(c, 0, Z(o.ice), 0, BASE, [[0, '#f3f8fb'], [0.35, '#b9d5e4'], [1, '#54839f']]);
  c.fill();
  c.save();
  c.clip();
  // Layers of old snow, and grit frozen into the lowest ice.
  for (let i = 1; i < 6; i++) dryBrush(c, line((x) => top(x) + ((BASE - top(x)) * i) / 6 + 2 * uneven(x + i * 60), l - 6, r + 6), '#ffffff', i + 3, 0.5 - i * 0.05);
  c.fillStyle = fade('#4c4038', 0.35);
  c.fillRect(l - 8, BASE - 7, r - l + 16, 8);
  c.restore();
  dryBrush(c, crest, '#fff3da', k + 5, 1);
  if (o.gone > 0) { c.strokeStyle = fade('#2f5f7c', 0.8 * ease(o.gone / 0.1)); c.lineWidth = 1.6; sweep(c, left); c.stroke(); }
  c.restore();
}

/** An iceberg left lying on the valley floor. */
function stranded(c: Ctx, x: number, w: number, tilt: number): void {
  const y = floor(x) + 2;
  shape(c, [[x - w, y], [x - w * 0.7, y - w * 0.8], [x + tilt * w, y - w * 1.15], [x + w * 0.8, y - w * 0.55], [x + w, y]], ramp(c, 0, y - w, 0, y, [[0, '#f3f8fb'], [1, '#6f9db8']]));
  dryBrush(c, [[x - w * 0.7, y - w * 0.8], [x + tilt * w, y - w * 1.15], [x + w * 0.8, y - w * 0.55]], '#fff3da', Math.round(x), 1);
}

export function paintDam(c: Ctx, s: Stage, o: Scene): void {
  s.still(c, 'country', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, BASE, [[0, '#1c2546'], [0.42, '#565b8c'], [0.76, '#cf8d78'], [1, '#f2c08c']]);
    k.fillRect(0, 0, W, H);
    stars(k, W, 90, 24, '#fff3dc', 9);
    glow(k, 92, 196, 150, '#ffd592', 0.75, 0.8);
    land(k, 0, W, (x) => 158 - 0.05 * x + 26 * uneven(x * 0.9 + 80), H, '#7b6480');
    land(k, 0, W, (x) => 206 - 0.0006 * (x - 210) ** 2 + 16 * uneven(x * 1.1 + 400), H, '#5a4664');
  });
  const { lake, gone, run } = o;
  if (lake > 0) {
    const y = Z(lake);
    // Once the dam lifts the lake's top slopes away through the gap.
    const out = ease((gone - 0.12) / 0.3);
    const end = gone > 0 ? W + 5 : FACE + 12;
    const top = line((x) => y + out * Math.max(0, x - 150) * 0.34 * (lake / (o.ice * 0.917)), -4, end, 4).map(([x, v]): P => [x, Math.min(v, floor(x) - 3)]);
    if (gone > 0 && gone < 0.12) top.forEach((p) => { if (p[0] > FACE - 4) p[1] = BASE - 9; });
    shape(c, [...top, [end, BASE + 6], [-4, BASE + 6]], ramp(c, 0, y, 0, BASE, [[0, '#7dbcd8'], [0.3, '#3f86ad'], [1, '#173f5e']]));
    dryBrush(c, top, '#f4fbff', 7, 1);
    if (gone > 0) {
      // Water tearing out under the ice.
      c.lineCap = 'round'; c.setLineDash([26, 40]);
      for (let k = 0; k < 6; k++) {
        c.strokeStyle = fade('#ffffff', 0.75 - k * 0.08); c.lineWidth = 3 - k * 0.3; c.lineDashOffset = -run * 300 + k * 23;
        const at = (x: number) => { const roof = top[Math.min(top.length - 1, Math.round((x + 4) / 4))][1]; return BASE - 4 - k * Math.max(1, Math.min(9, (BASE - roof) / 7)); };
        sweep(c, line(at, 120 - k * 8, W + 4, 20)); c.stroke();
      }
      c.setLineDash([]);
    }
  }
  if (gone < 1) for (let k = GOES.length - 1; k >= 0; k--) piece(c, k, o);
  s.still(c, 'floor', (k) => {
    const top = line(floor, -4, W + 4);
    shape(k, [...top, [W + 4, H], [-4, H]], '#7a5f4e');
    ['#6a4e44', '#8a7060', '#5c4240'].forEach((fill, i) => {
      const roof = line((x) => floor(x) + 13 + i * 13 + 2 * uneven(x + i * 70), -4, W + 4);
      shape(k, [...roof, [W + 4, H], [-4, H]], fill);
      dryBrush(k, roof, blend(fill, '#fff0d2', 0.5), i + 2, 0.6);
    });
    dryBrush(k, top, '#e6c79a', 6, 1);
  }, { box: [0, 220, W, H - 220] });
  // The river that feeds it, always running in from the left.
  const inflow = line((x) => floor(x) - 2, -4, gone >= 1 ? W + 4 : Math.max(16, Math.min(FACE - 6, 190 - Math.sqrt(Math.max(0, lake * 0.2) / 0.0011))), 4);
  if (inflow.length > 2) {
    c.lineCap = 'round';
    c.strokeStyle = '#4a93ba'; c.lineWidth = 5; sweep(c, inflow); c.stroke();
    c.strokeStyle = mix('#ffffff', '#ffffff', 0, 0.9); c.lineWidth = 2.2; c.setLineDash([15, 34]); c.lineDashOffset = -run * 280; sweep(c, inflow); c.stroke(); c.setLineDash([]);
  }
  if (gone >= 1) { stranded(c, 86, 13, 0.1); stranded(c, 208, 19, -0.2); stranded(c, 262, 10, 0.25); stranded(c, 338, 15, 0); }
}
