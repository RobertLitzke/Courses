// The paint of the ghosts figure (history.ts): a boulevard of the 1830s from
// a window, in the plain silver grays of an early plate. Whatever stood still
// is painted once; each walker is spread along its way for as long as the
// plate was open, every spot as dark as the share of the time spent there.

import { fade, glow, ramp } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { makeRng } from 'didactics/rng';

export const W = 760;
export const H = 430;
/** The street across the frame, meters, at the nearer footway. */
const STREET = 26;
/** Pixels to a meter. */
export const PX = W / STREET;

const s = (v: number) => { const c = Math.round(255 * v); return `rgb(${c},${c},${Math.round(c * 0.985)})`; };

/** A shape spread into the share of the time that each pixel was covered. */
interface Mask { w: number; h: number; on: Uint8Array }

export interface Walker { x: number; speed: number; foot: number; size: number; mask: number; dark: number }

type Draw = (c: Ctx) => void;
/** People about 1.75 m tall in units of a meter, feet at 0, walking right. */
const MAN: Draw = (c) => {
  c.beginPath(); // coat, legs in stride
  c.moveTo(-0.16, -1.44); c.quadraticCurveTo(0.02, -1.54, 0.17, -1.42); c.lineTo(0.2, -1); c.lineTo(0.16, -0.72); c.lineTo(0.36, -0.06); c.lineTo(0.47, -0.02); c.lineTo(0.24, 0);
  c.lineTo(0.02, -0.66); c.lineTo(-0.2, -0.3); c.lineTo(-0.36, 0); c.lineTo(-0.5, -0.06); c.lineTo(-0.28, -0.42); c.lineTo(-0.24, -0.9); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(0.03, -1.58, 0.1, 0.13, 0, 0, 7); c.fill();
  c.fillRect(-0.09, -1.92, 0.22, 0.25); c.fillRect(-0.16, -1.7, 0.36, 0.035); // tall hat
  c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.1, -1.36); c.lineTo(0.3, -1.02); c.lineTo(0.42, -0.86); c.stroke();
  c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.42, -0.9); c.lineTo(0.56, -0.02); c.stroke(); // cane
};
const WOMAN: Draw = (c) => {
  c.beginPath(); c.moveTo(-0.13, -1.3); c.quadraticCurveTo(0.02, -1.4, 0.15, -1.3); c.lineTo(0.11, -0.98); c.bezierCurveTo(0.34, -0.7, 0.44, -0.3, 0.48, 0); c.lineTo(-0.5, 0); c.bezierCurveTo(-0.44, -0.36, -0.34, -0.7, -0.11, -0.98); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(0.02, -1.46, 0.1, 0.13, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(-0.16, -1.42); c.bezierCurveTo(-0.2, -1.68, 0.06, -1.72, 0.2, -1.6); c.lineTo(0.1, -1.36); c.closePath(); c.fill(); // bonnet
  c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.1, -1.22); c.lineTo(0.27, -0.98); c.lineTo(0.12, -0.9); c.stroke();
};
/** A horse and its cart, 4 m long. */
const CART: Draw = (c) => {
  c.beginPath(); c.moveTo(0.35, -1.45); c.bezierCurveTo(0.7, -1.55, 1.1, -1.5, 1.35, -1.6); c.lineTo(1.62, -2.1); c.lineTo(1.72, -2.2); c.lineTo(2.04, -1.86); c.lineTo(1.98, -1.74); c.lineTo(1.76, -1.84); c.lineTo(1.6, -1.2); c.lineTo(1.72, -0.6); c.lineTo(1.6, 0); c.lineTo(1.48, 0); c.lineTo(1.54, -0.6); c.lineTo(1.4, -1);
  c.lineTo(0.72, -0.96); c.lineTo(0.62, -0.6); c.lineTo(0.76, 0); c.lineTo(0.62, 0); c.lineTo(0.44, -0.6); c.lineTo(0.42, -1); c.closePath(); c.fill();
  c.fillRect(-1.9, -1.5, 1.9, 0.62); c.fillRect(-0.1, -1.24, 1.4, 0.07);
  c.lineWidth = 0.1; c.beginPath(); c.arc(-1, -0.6, 0.56, 0, 7); c.stroke();
  c.lineWidth = 0.05; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI; c.beginPath(); c.moveTo(-1 - Math.cos(a) * 0.55, -0.6 - Math.sin(a) * 0.55); c.lineTo(-1 + Math.cos(a) * 0.55, -0.6 + Math.sin(a) * 0.55); c.stroke(); }
  c.beginPath(); c.ellipse(-0.35, -2.28, 0.12, 0.15, 0, 0, 7); c.fill(); c.fillRect(-0.58, -2.12, 0.42, 0.66); c.fillRect(-0.55, -2.46, 0.4, 0.06);
};
const KINDS: readonly Draw[] = [MAN, WOMAN, CART];

export const WALKERS: readonly Walker[] = (() => {
  const rng = makeRng(1838);
  const people = Array.from({ length: 13 }, (_, i): Walker => {
    const near = i / 12;
    return { x: (((i * 0.383 + 0.1) % 1) * STREET + rng()) % STREET, speed: (rng() < 0.5 ? -1 : 1) * (1 + rng() * 0.8), foot: 268 + near * 134, size: 0.62 + near * 0.62, mask: i % 3 === 1 ? 1 : 0, dark: 0.13 + rng() * 0.14 };
  });
  return [...people, { x: 17, speed: 3, foot: 330, size: 0.92, mask: 2, dark: 0.12 }].sort((a, b) => a.foot - b.foot);
})();

const kept = new Map<string, Mask | null>();
/** A walker's outline in pixels, its feet on the last row and its middle in the middle. */
function maskOf(w: Walker): Mask | null {
  const key = `${w.mask}/${w.size}/${w.speed < 0}`;
  if (kept.has(key)) return kept.get(key)!;
  const k = PX * w.size;
  const half = w.mask === 2 ? 2.2 : 0.7;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(2 * half * k); canvas.height = Math.ceil(2.6 * k);
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  c.translate(canvas.width / 2, canvas.height);
  c.scale(w.speed < 0 ? -k : k, k);
  KINDS[w.mask](c);
  const d = c.getImageData(0, 0, canvas.width, canvas.height).data;
  const on = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3];
  const mask = { w: canvas.width, h: canvas.height, on };
  kept.set(key, mask);
  return mask;
}

/** One walker over the exposure, seconds, onto the plate's own grays. */
function spread(d: Uint8ClampedArray, w: Walker, seconds: number): void {
  const m = maskOf(w);
  if (!m) return;
  const len = Math.abs(w.speed) * seconds * PX * w.size; // pixels walked
  const n = Math.max(1, Math.round(len));
  const left = Math.round(w.x * PX - m.w / 2) - (w.speed < 0 ? n - 1 : 0);
  const top = Math.round(w.foot) - m.h;
  const tone = 255 * w.dark;
  const sum = new Float64Array(m.w + 1);
  for (let y = 0; y < m.h; y++) {
    if (top + y < 0 || top + y >= H) continue;
    for (let x = 0; x < m.w; x++) sum[x + 1] = sum[x] + m.on[y * m.w + x] / 255;
    if (!sum[m.w]) continue;
    const put = (x: number, share: number) => {
      const p = ((top + y) * W + x) * 4;
      for (let c = 0; c < 3; c++) d[p + c] += (tone - d[p + c]) * share;
    };
    // Longer than the street is wide: the same thin trace all the way across.
    if (n > W) { const even = sum[m.w] / n; for (let x = 0; x < W; x++) put(x, even); continue; }
    for (let i = 0; i < n + m.w; i++) {
      const share = (sum[Math.min(m.w, i + 1)] - sum[Math.max(0, i + 1 - n)]) / n;
      if (share > 0.0005) put((((left + i) % W) + W) % W, Math.min(1, share));
    }
  }
}

let street: HTMLCanvasElement | null = null;
export function paintStreet(c: Ctx, seconds: number): void {
  if (!street) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    if (!g) return;
    still(g);
    street = canvas;
  }
  c.drawImage(street, 0, 0);
  const img = c.getImageData(0, 0, W, H);
  for (const w of WALKERS) spread(img.data, w, seconds);
  c.putImageData(img, 0, 0);
  bootblack(c);
  // The plate's darker corners.
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(20,20,20,0)'); v.addColorStop(1, 'rgba(20,20,20,0.42)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

/** Houses, trees, road: all that never moved. */
function still(c: Ctx): void {
  const rng = makeRng(7);
  c.fillStyle = s(0.86); c.fillRect(0, 0, W, H);
  let x = -20;
  for (let i = 0; x < W; i++) {
    const w = 112 + rng() * 60;
    const top = 12 + rng() * 34;
    const wall = 0.6 + rng() * 0.14;
    c.fillStyle = ramp(c, 0, top, 0, 236, [[0, s(wall + 0.06)], [1, s(wall - 0.06)]]);
    c.fillRect(x, top, w, 236 - top);
    c.fillStyle = s(0.36); c.fillRect(x - 2, top - 14, w + 4, 15); // roof
    c.fillStyle = s(0.3); c.fillRect(x + w * 0.2, top - 28, 16, 18); c.fillRect(x + w * 0.72, top - 26, 13, 16);
    c.fillStyle = s(wall + 0.14); for (const y of [top + 2, top + 64, top + 126]) c.fillRect(x, y, w, 4);
    const n = Math.floor(w / 30);
    for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) {
      const [wx, wy] = [x + (w / n) * (k + 0.5) - 7, top + 18 + r * 62];
      c.fillStyle = s(0.84); c.fillRect(wx - 3, wy - 3, 20, 37);
      c.fillStyle = s(0.2 + rng() * 0.12); c.fillRect(wx, wy, 14, 31);
      c.fillStyle = s(0.62); c.fillRect(wx + 6.4, wy, 1.4, 31); c.fillRect(wx, wy + 13, 14, 1.4);
      if (rng() > 0.35) { c.fillStyle = s(0.5); c.fillRect(wx - 9, wy - 1, 6, 33); c.fillRect(wx + 17, wy - 1, 6, 33); }
    }
    // Shops, with an awning or a door.
    const y = top + 132;
    c.fillStyle = s(0.2); c.fillRect(x + 10, y + 12, w * 0.42, 236 - y - 12); c.fillRect(x + w * 0.64, y + 8, 22, 236 - y - 8);
    c.fillStyle = s(0.78); c.beginPath(); c.moveTo(x + 6, y + 10); c.lineTo(x + 14 + w * 0.42, y + 10); c.lineTo(x + 20 + w * 0.42, y + 28); c.lineTo(x, y + 28); c.fill();
    c.fillStyle = 'rgba(20,20,20,0.35)'; c.fillRect(x + w - 3, top, 5, 236 - top);
    x += w;
  }
  // Footway, curb, road.
  c.fillStyle = ramp(c, 0, 232, 0, H, [[0, s(0.7)], [0.16, s(0.76)], [1, s(0.84)]]); c.fillRect(0, 232, W, H - 232);
  c.fillStyle = s(0.5); c.fillRect(0, 281, W, 3); c.fillStyle = s(0.9); c.fillRect(0, 278, W, 3);
  c.fillStyle = s(0.55); c.fillRect(0, 370, W, 4); c.fillStyle = s(0.9); c.fillRect(0, 374, W, 4);
  for (let i = 0; i < 900; i++) { const y = 288 + rng() * 80; c.fillStyle = `rgba(60,60,60,${0.05 + rng() * 0.1})`; c.fillRect(rng() * W, y, 3 + ((y - 280) / 80) * 5, 1.3); }
  for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(70,70,70,0.16)'; c.fillRect(i * 66 + 20, 378, 1.5, H - 378); }
  // Young trees along the far footway.
  for (let i = 0; i < 5; i++) {
    const tx = 74 + i * 152;
    c.fillStyle = 'rgba(40,40,40,0.22)'; c.beginPath(); c.ellipse(tx + 26, 277, 44, 5, 0, 0, 7); c.fill();
    c.fillStyle = s(0.2); c.beginPath(); c.moveTo(tx - 4, 276); c.lineTo(tx - 2.4, 160); c.lineTo(tx + 2.4, 160); c.lineTo(tx + 5, 276); c.fill();
    for (let k = 0; k < 120; k++) {
      const [a, r] = [rng() * 6.283, Math.sqrt(rng())];
      const [px, py] = [tx + Math.cos(a) * r * 44, 142 + Math.sin(a) * r * 40];
      c.fillStyle = fade(['#2e2e2d', '#454544', '#626260', '#7e7e7b'][Math.min(3, Math.floor(rng() * 2.4 + (py < 130 ? 1.4 : 0)))], 0.8);
      c.beginPath(); c.ellipse(px, py, 6 + rng() * 5, 4 + rng() * 3, rng() * 3, 0, 7); c.fill();
    }
  }
  glow(c, W * 0.5, 20, 300, '#ffffff', 0.18);
}

/** The gentleman with one boot on the box, and the man blacking it. */
export const STOOD = { x: 178, foot: 398 } as const;
function bootblack(c: Ctx): void {
  c.save();
  c.translate(STOOD.x, STOOD.foot);
  c.scale(PX * 1.22, PX * 1.22);
  c.fillStyle = 'rgba(30,30,30,0.3)'; c.beginPath(); c.ellipse(0.35, 0.02, 1.05, 0.09, 0, 0, 7); c.fill();
  c.fillStyle = '#1c1c1b'; c.strokeStyle = '#1c1c1b';
  c.beginPath(); c.moveTo(-0.2, -1.44); c.quadraticCurveTo(0, -1.55, 0.18, -1.43); c.lineTo(0.2, -0.95); c.lineTo(0.42, -0.72); c.lineTo(0.42, -0.34); c.lineTo(0.58, -0.28); c.lineTo(0.27, -0.27); c.lineTo(0.26, -0.62); c.lineTo(-0.02, -0.74); c.lineTo(-0.05, -0.05); c.lineTo(0.06, 0); c.lineTo(-0.24, 0); c.lineTo(-0.26, -0.8); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(0.02, -1.59, 0.1, 0.13, 0, 0, 7); c.fill();
  c.fillRect(-0.1, -1.94, 0.22, 0.27); c.fillRect(-0.17, -1.71, 0.36, 0.035);
  c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.14, -1.34); c.lineTo(-0.3, -1.04); c.lineTo(-0.12, -0.9); c.stroke();
  c.fillStyle = '#3a3a38'; c.fillRect(0.25, -0.26, 0.36, 0.26); // box
  c.fillStyle = '#2a2a29'; // the bootblack, crouching
  c.beginPath(); c.moveTo(0.78, 0); c.lineTo(0.72, -0.2); c.lineTo(0.98, -0.34); c.lineTo(0.86, -0.8); c.quadraticCurveTo(1.04, -0.98, 1.24, -0.82); c.lineTo(1.34, -0.3); c.lineTo(1.28, 0); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(0.9, -0.98, 0.11, 0.13, 0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(0.9, -1.07, 0.17, 0.05, 0.2, 0, 7); c.fill();
  c.strokeStyle = '#2a2a29'; c.beginPath(); c.moveTo(0.94, -0.74); c.lineTo(0.72, -0.5); c.lineTo(0.5, -0.36); c.stroke();
  c.restore();
}
