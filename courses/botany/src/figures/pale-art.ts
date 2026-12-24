// The painting behind Björkman's tracer (pale.ts): a spruce and a clump of
// pinesap at night, the forest floor cut open under them, and the sugar
// glowing wherever it has got to. Not to scale.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { inkOn, washOn } from './look';

export const H = 336;
export const GROUND = 150;
/** Where the scene ends and the count of the dose begins. */
export const STRIP = 258;
export const HOT = '#ff9d5c';
const LINE = '#eaf3bf';
const FUNGUS = '#f1e3bb';
export const TRENCH = 212;

/** How strong the tracer is in each part, 0 to 1. */
export interface Dose { needles: number; roots: number; fungus: number; pinesap: number }

/** The way the sugar goes: down the trunk, out along a root, along a thread, up into the pinesap. */
const DOWN: P[] = [[84, 40], [84, 90], [84, 148], [92, 168], [112, 184], [132, 194]];
const ACROSS: P[] = [[132, 194], [165, 210], [205, 214], [245, 208], [280, 196], [306, 182]];
const UP: P[] = [[306, 182], [316, 168], [319, 150], [318, 128], [318, 110]];

const along = (path: readonly P[], k: number): P => {
  const at = Math.max(0, Math.min(0.9999, k)) * (path.length - 1);
  const i = Math.floor(at);
  return [path[i][0] + (path[i + 1][0] - path[i][0]) * (at - i), path[i][1] + (path[i + 1][1] - path[i][1]) * (at - i)];
};

/** A path's length, and the point `s` along it, so that every parcel keeps one speed. */
const length = (path: readonly P[]) => path.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - path[i][0], y - path[i][1]), 0);
const travel = (path: readonly P[], s: number): P => {
  let left = s;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= d) return [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d];
    left -= d;
  }
  return path[path.length - 1];
};

const ROOTS: P[][] = [DOWN.slice(2), [[84, 148], [74, 172], [50, 190], [26, 198]], [[84, 148], [84, 180], [76, 212], [70, 236]], [[86, 150], [102, 190], [112, 220], [128, 240]]];
/** Threads from root tips, most of them running on to the pinesap. */
const THREADS: P[][] = [ACROSS, [[128, 240], [170, 238], [220, 240], [270, 224], [308, 190]], [[132, 194], [170, 188], [215, 190], [260, 184], [304, 180]], [[128, 240], [180, 226], [232, 224], [280, 208], [310, 188]], [[26, 198], [14, 216], [8, 240]], [[70, 236], [50, 244], [28, 240]], [[312, 188], [346, 204], [380, 200], [402, 210]], [[312, 190], [340, 224], [376, 234], [402, 240]]];

function scene(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#16342a'], [1, '#24503c']]);
  c.fillRect(0, 0, 400, GROUND);
  glow(c, 230, 40, 190, '#cfe6a8', 0.2);
  c.fillStyle = ramp(c, 0, GROUND, 0, STRIP, [[0, '#4a3a28'], [0.16, '#33291e'], [1, '#1b1a15']]);
  c.fillRect(0, GROUND, 400, STRIP - GROUND);
  // Litter on the floor.
  const rng = makeRng(8);
  const bump = wander(3, 40);
  for (let i = 0; i < 150; i++) {
    const [x, y, a] = [rng() * 400, GROUND + bump(i * 9) * 2 + rng() * 7, rng() * 3];
    c.strokeStyle = mix('#8a6a3c', '#c79a5a', rng(), 0.6);
    c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 2.5); c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    c.fillStyle = fade(rng() < 0.5 ? '#6b5538' : '#0f0e0b', 0.4);
    c.beginPath(); c.ellipse(rng() * 400, GROUND + 14 + rng() * 90, 1 + rng() * 3, 1 + rng() * 1.6, 0, 0, 7); c.fill();
  }
  // The spruce: a trunk, and boughs in tiers.
  washOn(c, [[78, GROUND + 4], [80, 60], [83, 4], [83, 4], [86, 4], [88, 60], [92, GROUND + 4], [92, GROUND + 4]], '#6d5138', fade('#1c130c', 0.7));
  for (let i = 0; i < 9; i++) {
    const y = 126 - i * 14;
    const w = 66 - i * 6.2;
    for (const d of [-1, 1]) {
      const bough: P[] = [[84, y - 12], [84 + d * w * 0.5, y - 5], [84 + d * w, y + 8], [84 + d * w, y + 8], [84 + d * w * 0.72, y + 9], [84 + d * w * 0.4, y + 8], [84, y + 4]];
      washOn(c, bough, ramp(c, 0, y - 14, 0, y + 10, [[0, fade('#79ab53', 0.92)], [1, fade('#2c5c33', 0.92)]]), fade('#173a22', 0.8), [0, 0]);
      inkOn(c, bough, fade(LINE, 0.4), 1.3);
      for (let k = 1; k < 7; k++) inkOn(c, [[84 + (d * w * k) / 7, y - 8 + k * 2], [84 + d * w * (k / 7 + 0.05), y + 2 + k], [84 + d * w * (k / 7 + 0.07), y + 6 + k * 0.6]], fade(LINE, 0.24), 1.2, false);
    }
  }
}

function under(c: Ctx, trench: boolean) {
  for (const [i, t] of THREADS.entries()) for (const off of [0, 2.4]) {
    c.strokeStyle = fade(FUNGUS, off ? 0.34 : 0.62);
    c.lineWidth = off ? 0.8 : 1.5;
    c.beginPath();
    for (let k = 0; k <= 40; k++) { const [x, y] = along(t, k / 40); c.lineTo(x, y + off + Math.sin(k * 0.9 + i * 2 + off) * 2.2); }
    c.stroke();
  }
  for (const r of ROOTS) {
    inkOn(c, Array.from({ length: 14 }, (_, k) => along(r, k / 13)), '#b98f5e', 9, false);
    // A felt of fungus round the tip.
    const [x, y] = r[r.length - 1];
    c.fillStyle = fade(FUNGUS, 0.85);
    c.beginPath(); c.ellipse(x, y, 7.5, 5.5, 0.3, 0, 7); c.fill();
  }
  // The pinesap: a ball of roots, and pale stems nodding over.
  c.fillStyle = fade('#d8bd7a', 0.9);
  c.beginPath(); c.ellipse(316, 178, 18, 13, 0, 0, 7); c.fill();
  inkOn(c, [[298, 178], [316, 191], [334, 178], [316, 165]], fade('#fff3cf', 0.7), 1.4);
  for (const [x, h, d] of [[303, 32, -1], [336, 36, 1], [318, 48, 1]] as const) {
    const stalk: P[] = [[316 + (x - 316) * 0.4, 168], [x, GROUND - 6], [x, GROUND - h * 0.7], [x + d * 2, GROUND - h], [x + d * 9, GROUND - h - 7], [x + d * 16, GROUND - h - 1]];
    inkOn(c, stalk, '#f0dfa4', 9, false);
    for (let k = 0; k < 4; k++) inkOn(c, [[x - 4, GROUND - 10 - k * h * 0.17], [x + (k % 2 ? 6 : -7), GROUND - 17 - k * h * 0.17], [x + (k % 2 ? 7 : -8), GROUND - 21 - k * h * 0.17]], '#d9c07c', 3.4, false);
    const bell: P[] = [[x + d * 12, GROUND - h - 5], [x + d * 21, GROUND - h - 3], [x + d * 24, GROUND - h + 13], [x + d * 11, GROUND - h + 13]];
    washOn(c, bell, '#f3e2a8', fade('#8a6d2c', 0.6), [0, 0]);
    inkOn(c, bell, '#8a6d2c', 1.4);
  }
  if (!trench) return;
  c.fillStyle = '#0d1d16';
  c.fillRect(TRENCH - 8, GROUND - 3, 16, STRIP - GROUND - 8);
  c.strokeStyle = LINE;
  c.lineWidth = 1.5;
  c.strokeRect(TRENCH - 8, GROUND - 3, 16, STRIP - GROUND - 8);
}

/** Paint the scene with the dose where it is; `run` is how far the sugar has traveled, in the drawing's units, and `on` whether it is moving. */
export function paintTracer(c: Ctx, art: Stage, s: Dose, trench: boolean, run: number, on: number) {
  art.still(c, 'scene', scene);
  // The dose shows first as warm light in whatever holds it.
  for (const [x, y, r, v] of [[84, 34, 56, s.needles], [84, 86, 72, s.needles]] as const) glow(c, x, y, r, HOT, 0.75 * v);
  art.still(c, 'under', (d) => under(d, trench), { key: trench ? 1 : 0 });
  for (const r of ROOTS) { const [x, y] = r[r.length - 1]; glow(c, x, y, 26, HOT, s.roots); }
  THREADS.slice(0, 4).forEach((t) => {
    c.save();
    if (trench) { c.beginPath(); c.rect(0, GROUND, TRENCH - 8, STRIP - GROUND); c.clip(); }
    c.lineCap = 'round';
    for (const [w, a] of [[9, 0.16], [2.2, 0.95]] as const) {
      c.strokeStyle = fade(HOT, a * s.fungus);
      c.lineWidth = w;
      c.beginPath();
      for (let k = 0; k <= 40; k++) c.lineTo(...(along(t, k / 40) as [number, number]));
      c.stroke();
    }
    c.restore();
  });
  for (const [x, y] of [[328, 108], [292, 122], [350, 120], [316, 178]] as const) glow(c, x, y, 30, HOT, s.pinesap);
  // Parcels of sugar on their way, at one speed on every stretch, each with a trail behind it.
  const stretch = (path: readonly P[], much: number, n: number) => {
    const long = length(path);
    for (let i = 0; i < n; i++) {
      const s0 = (run + (i * long) / n) % long;
      const a = on * Math.min(1, much * 3) * Math.min(1, s0 / 16, (long - s0) / 16);
      const [x, y] = travel(path, s0);
      glow(c, x, y, 17, HOT, 0.8 * a);
      for (let k = 6; k >= 0; k--) {
        const [tx, ty] = travel(path, Math.max(0, s0 - k * 4.5));
        c.fillStyle = fade(k ? HOT : '#fff0d2', a * (k ? 0.75 - k * 0.1 : 1));
        c.beginPath(); c.arc(tx, ty, 6 - k * 0.7, 0, 7); c.fill();
      }
    }
  };
  stretch(DOWN, s.needles, 2);
  stretch(trench ? ACROSS.slice(0, 3) : ACROSS, s.roots, trench ? 1 : 2);
  if (!trench) stretch(UP, s.fungus, 1);
  c.fillStyle = ramp(c, 0, STRIP, 0, H, [[0, '#10261d'], [1, '#0c1d16']]);
  c.fillRect(0, STRIP, 400, H - STRIP);
  c.fillStyle = fade(COL.leaf, 0.5);
  c.fillRect(0, STRIP, 400, 1);
}
