// The paint of the light figure (seeing.ts): the course's bluebird, lit from
// any side. The bird is the cone figure's drawing taken as flat color, its
// outline swelled into a rounded shape, and every point of that shape lit by
// a sun the reader walks round it and by the open sky.

import { fade, glow, ramp, sweep } from '../../../../../models/diagram-art/src/paint';
import { blend } from '../../../../../models/diagram-art/src/tone';
import type { Ctx, Stage } from '../../../../../models/diagram-art/src/stage';
import { makeRng } from 'didactics/rng';
import { bluebird } from './cone-art';

export const W = 400;
export const H = 330;
/** Where the bird stands, and how much larger than the cone figure's. */
const AT = { x: 160, y: 138, size: 1.5 } as const;
/** The bird's own box, before that scaling, and the pixels it is lit at. */
const BOX = { x: -68, y: -78, w: 140, h: 164 } as const;
const RES = 2.4;

interface Relief { w: number; h: number; color: Float32Array; alpha: Float32Array; nx: Float32Array; ny: Float32Array; nz: Float32Array; canvas: HTMLCanvasElement }
let kept: Relief | null = null;

const TO_LIN = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const toByte = (v: number) => { const c = Math.min(1, Math.max(0, v)); return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); };

/** An even blur of `r` pixels each way, twice over. */
function soften(src: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = src;
  for (let pass = 0; pass < 2; pass++) for (const across of [true, false]) {
    const out = new Float32Array(w * h);
    const [lines, n, step, jump] = across ? [h, w, 1, w] : [w, h, w, 1];
    for (let l = 0; l < lines; l++) {
      let sum = 0;
      for (let i = -r; i < n; i++) {
        if (i + r < n) sum += a[l * jump + (i + r) * step];
        if (i - r - 1 >= 0) sum -= a[l * jump + (i - r - 1) * step];
        if (i >= 0) out[l * jump + i * step] = sum / (2 * r + 1);
      }
    }
    a = out;
  }
  return a;
}

/** The bird as color, outline and the way each point of it faces. */
function relief(): Relief | null {
  if (kept) return kept;
  const canvas = document.createElement('canvas');
  const [w, h] = [Math.round(BOX.w * RES), Math.round(BOX.h * RES)];
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  c.scale(RES, RES);
  c.translate(-BOX.x, -BOX.y);
  bluebird(c, false);
  const d = c.getImageData(0, 0, w, h).data;
  const color = new Float32Array(w * h * 3);
  const alpha = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    alpha[i] = d[i * 4 + 3] / 255;
    for (let k = 0; k < 3; k++) color[i * 3 + k] = TO_LIN[d[i * 4 + k]];
  }
  // Swell the outline: the farther in from the edge, the higher.
  const height = new Float32Array(w * h);
  for (const [r, lift] of [[4, 5], [12, 16], [30, 40]] as const) {
    const b = soften(alpha, w, h, r);
    for (let i = 0; i < b.length; i++) height[i] += Math.sqrt(Math.max(0, b[i] * 2 - 1)) * lift + b[i] * lift * 0.25;
  }
  const smooth = soften(height, w, h, 3);
  const [nx, ny, nz] = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const [gx, gy] = [(smooth[i + 1] - smooth[i - 1]) / 2, (smooth[i + w] - smooth[i - w]) / 2];
    const len = Math.hypot(gx, gy, 0.75);
    nx[i] = -gx / len; ny[i] = gy / len; nz[i] = 0.75 / len;
  }
  kept = { w, h, color, alpha, nx, ny, nz, canvas };
  return kept;
}

/** `angle` in degrees: 0 the sun behind you, 90 to the left, 180 behind the bird. */
export function paintLight(c: Ctx, art: Stage, angle: number): void {
  const a = (angle * Math.PI) / 180;
  const front = Math.cos(a);
  const back = Math.max(0, -front);
  art.still(c, 'wood', wood);
  // The wood behind: lit when the sun is behind you, in shade from the side, a bright haze toward the sun.
  c.fillStyle = fade('#0e1412', 0.42 * (1 - Math.abs(front)) + 0.1);
  c.fillRect(0, 0, W, H);
  if (back > 0) {
    c.fillStyle = fade('#f3d9a6', 0.42 * back); c.fillRect(0, 0, W, H);
    glow(c, 232, 36, 250, '#fff0c8', 0.95 * back);
  }
  branch(c, back);
  const r = relief();
  if (!r) return;
  const L = [-Math.sin(a) * 0.9, 0.42, front * 0.9];
  const pc = r.canvas.getContext('2d', { willReadFrequently: true })!;
  const img = pc.createImageData(r.w, r.h);
  const d = img.data;
  const [sr, sg, sb] = [1.75, 1.52, 1.18]; // low sun
  for (let i = 0; i < r.w * r.h; i++) {
    const al = r.alpha[i];
    if (al < 0.01) continue;
    const [x, y, z] = [r.nx[i], r.ny[i], r.nz[i]];
    const direct = Math.max(0, x * L[0] + y * L[1] + z * L[2]);
    const open = 0.17 + 0.09 * y;
    // Light coming round the edge from behind: only where the shape turns away, most along its top.
    const edge = (1 - z) ** 7 * back * (0.75 + 0.7 * Math.max(0, y)) * 4;
    for (let k = 0; k < 3; k++) {
      const sun = k === 0 ? sr : k === 1 ? sg : sb;
      const skyLight = k === 0 ? 0.85 : k === 1 ? 0.95 : 1.2;
      const warm = k === 0 ? 1 : k === 1 ? 0.86 : 0.58;
      d[i * 4 + k] = toByte(r.color[i * 3 + k] * (direct * sun + open * skyLight) + edge * warm);
    }
    d[i * 4 + 3] = 255 * al;
  }
  pc.putImageData(img, 0, 0);
  c.drawImage(r.canvas, AT.x + BOX.x * AT.size, AT.y + BOX.y * AT.size, BOX.w * AT.size, BOX.h * AT.size);
  // The eye: with the sun in front of the bird it carries a bright point; without one it is a dull hole.
  const eye = [AT.x - 35.4 * AT.size, AT.y - 50 * AT.size] as const;
  if (front > 0.05) {
    const k = Math.min(1, front * 1.6);
    glow(c, eye[0] - 2.2 - 2 * Math.sin(a), eye[1] - 2.6, 7, '#ffffff', 0.55 * k);
    c.fillStyle = `rgba(255,255,255,${k})`;
    c.beginPath(); c.arc(eye[0] - 2.2 - 2 * Math.sin(a), eye[1] - 2.6, 2.1, 0, 7); c.fill();
  }
}

/** Trees out of focus, in quiet greens. */
function wood(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#7d8f86'], [0.6, '#5c6f63'], [1, '#3f4d45']]);
  c.fillRect(0, 0, W, H);
  const rng = makeRng(21);
  for (let i = 0; i < 70; i++) glow(c, rng() * W, rng() * H, 26 + rng() * 44, ['#4a6152', '#8fa28f', '#2f4238', '#a9b59a'][i % 4], 0.4);
  for (let i = 0; i < 26; i++) {
    c.fillStyle = fade(i % 3 ? '#c9d2b4' : '#e9e6c8', 0.1 + rng() * 0.12);
    c.beginPath(); c.arc(rng() * W, rng() * H * 0.8, 7 + rng() * 9, 0, 7); c.fill();
  }
}

function branch(c: Ctx, back: number): void {
  const y = AT.y + 54 * AT.size;
  const pts: [number, number][] = [[-10, y + 22], [60, y + 6], [140, y + 5], [220, y + 2], [300, y - 6], [420, y - 26]];
  c.lineCap = 'round';
  const dark = (hex: string) => blend(hex, '#17120f', 0.55 * back);
  for (const [w, col, dy] of [[17, '#2a211c', 0], [13, dark('#66513f'), -1], [4, back > 0.3 ? '#f3cf94' : dark('#a58a6c'), -6]] as const) {
    c.save(); c.translate(0, dy); sweep(c, pts); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore();
  }
}
