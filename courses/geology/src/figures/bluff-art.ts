// The painting behind the bluff builder (whidbey.ts): the layers of Ebey's
// Landing stacked as they are laid down, under a low evening sky, with the ice
// sheet or the sea over them when it was there, and at the end the waves
// cutting the stack back to the bluff of today.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { dryBrush } from './look';

export const W = 400;
export const H = 344;
/** The foot of the lowest layer: today's beach. */
export const BASE = 318;
/** The right-hand end of the land in the picture, and of the bluff once the waves have cut it. */
export const EDGE = 282;
export const CLIFF = 238;

/** A layer as it stands now: its foot and height in the drawing. */
export interface Laid { name: string; fill: string; foot: number; h: number }
export interface Scene {
  laid: Laid[];
  /** The top of the pile. */
  top: number;
  iced: boolean;
  /** Metres of sea over the ground, 0 when it is dry. */
  deep: number;
  /** How far the waves have cut the bluff back, 0 to 1. */
  cut: number;
  bergs: boolean;
  run: number;
}

const roll = wander(12, 46, 0.55);
/** The gentle rise and fall of a layer's top at height `y`. */
const rise = (x: number, y: number) => 2.6 * roll(x + y * 3);
const across = (x1: number, y: (x: number) => number): P[] => Array.from({ length: Math.ceil(x1 / 6) + 1 }, (_, i): P => { const x = Math.min(x1, i * 6); return [x, y(x)]; });

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#1d2747'], [0.4, '#4a5a84'], [0.78, '#cf917f'], [1, '#f3c391']]);
  c.fillRect(0, 0, W, H);
  stars(c, W, 80, 24, '#fff3dc', 7);
  glow(c, 290, 300, 190, '#ffdca0', 0.65, 0.6);
}

/** Pebbles, peat or shells in a layer, from its name. */
function inside(c: Ctx, l: Laid, right: number) {
  const rng = makeRng(l.name.length);
  const put = (n: number, draw: (x: number, y: number, r: number) => void) => {
    for (let i = 0; i < n; i++) { const [x, u, r] = [rng() * (right + 10), rng(), rng()]; const y = l.foot - 5 - u * (l.h - 10); if (l.h > 11) draw(x, y, r); }
  };
  if (l.name.startsWith('Whidbey')) put(9, (x, y, r) => { c.fillStyle = fade('#4a3524', 0.75); c.beginPath(); c.ellipse(x, y, 16 + r * 20, 1.8, 0, 0, 7); c.fill(); });
  else if (l.name.startsWith('Esperance')) put(16, (x, y, r) => { c.strokeStyle = fade('#a98a52', 0.5); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y + 1, x + 26 + r * 10, y + 6); c.stroke(); });
  else if (l.name.startsWith('Everson')) put(14, (x, y, r) => {
    c.fillStyle = r > 0.4 ? '#fffaf0' : '#5d5a54';
    c.beginPath();
    if (r > 0.4) c.arc(x, y + 2, 4, Math.PI, 0); else c.ellipse(x, y, 4 + r * 5, 3 + r * 4, 0.4, 0, 7);
    c.fill();
  });
  else put(32, (x, y, r) => { c.fillStyle = r > 0.5 ? '#5d5a54' : '#cfc8bb'; c.beginPath(); c.ellipse(x, y, 1.8 + r * 3, 1.4 + r * 2.4, r * 3, 0, 7); c.fill(); });
}

function sheet(c: Ctx, top: number, run: number) {
  const foot = across(EDGE + 6, (x) => top + rise(x, top));
  const crest = across(EDGE + 6, (x) => 84 + 4 * roll(x * 0.7 + 40));
  shape(c, [...crest, ...foot.slice().reverse()], ramp(c, 0, 84, 0, top, [[0, '#f7fbff'], [0.6, '#cfe4f1'], [1, '#8fb6cf']]));
  dryBrush(c, crest, '#ffffff', 3, 1);
  // Bands that lean the way the ice moves, and a dirty foot.
  c.save();
  c.beginPath(); c.rect(0, 92, EDGE + 6, top - 96); c.clip();
  c.strokeStyle = fade('#6d9dbb', 0.45); c.lineWidth = 2;
  for (let x = -90 + ((run * 7) % 46); x < EDGE + 40; x += 46) { c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + 16, top - 30, x + 48, 92); c.stroke(); }
  c.restore();
  c.strokeStyle = fade('#5c5650', 0.8); c.lineWidth = 3.4;
  c.beginPath(); foot.forEach(([x, y], i) => (i ? c.lineTo(x, y - 2) : c.moveTo(x, y - 2))); c.stroke();
}

function sea(c: Ctx, top: number, deep: number, bergs: boolean, run: number) {
  const level = Math.max(92, top - 16 - deep * 0.5);
  const wave = across(EDGE + 6, (x) => level + 1.2 * Math.sin(x / 13 + run * 1.6));
  c.fillStyle = ramp(c, 0, level, 0, top, [[0, fade('#6fb0cf', 0.92)], [1, fade('#23506f', 0.95)]]);
  shape(c, [...wave, [EDGE + 6, top + 3], [0, top + 3]], c.fillStyle as CanvasGradient);
  dryBrush(c, wave, '#eaf6ff', 5, 0.9);
  if (!bergs) return;
  [46, 138, 226].forEach((x0, k) => {
    const x = x0 + 5 * Math.sin(run * 0.5 + k * 2);
    const deepBy = Math.min(24, (top - level) * 0.62);
    shape(c, [[x - 24, level], [x - 15, level - 13], [x - 3, level - 9], [x + 8, level - 18], [x + 25, level]], '#f7fbff');
    shape(c, [[x - 24, level], [x + 25, level], [x + 14, level + deepBy], [x - 12, level + deepBy * 0.8]], fade('#d6eaf5', 0.55));
    const fall = (run * 0.32 + k * 0.37) % 1;
    c.fillStyle = '#4b4540';
    for (const dx of [-7, 5]) { c.beginPath(); c.ellipse(x + dx, level + deepBy * 0.4, 3.4, 2.6, 0.4, 0, 7); c.fill(); }
    c.beginPath(); c.ellipse(x + 1, level + deepBy + fall * Math.max(4, top - level - deepBy - 4), 4.2, 3.2, 0.4 + fall * 3, 0, 7); c.fill();
  });
}

/** Where the bluff's face is at height `y`: it leans back toward the top. */
const face = (y: number, cut: number) => EDGE + (CLIFF - EDGE) * cut - cut * (BASE - y) * 0.16;

export function paintBluff(c: Ctx, s: Stage, o: Scene): void {
  const { laid, top, cut, run } = o;
  s.still(c, 'sky', sky);
  c.save();
  // The land, clipped to its face.
  c.beginPath(); c.moveTo(-2, 0); c.lineTo(face(0, cut), 0); c.lineTo(face(BASE, cut), BASE); c.lineTo(face(BASE, cut), H); c.lineTo(-2, H); c.closePath(); c.clip();
  c.fillStyle = '#5a4438';
  c.fillRect(0, BASE - 1, W, H);
  dryBrush(c, across(EDGE, () => BASE), '#d9b99a', 2, 0.6);
  for (const l of laid) {
    const [head, foot] = [l.foot - l.h, l.foot];
    const line = across(EDGE, (x) => head + rise(x, head));
    shape(c, [...line, ...across(EDGE, (x) => foot + rise(x, foot) + 1).reverse()], l.fill);
    inside(c, l, EDGE);
    dryBrush(c, line, mix(l.fill, '#fff8e8', 0.75), l.name.length, 1);
  }
  c.restore();
  if (o.iced) sheet(c, top, run);
  else if (o.deep > 0) sea(c, top, o.deep, o.bergs, run);
  if (cut > 0) {
    // Low sun on the cut face, fallen sand at its foot, and the sea that does the cutting.
    c.strokeStyle = fade('#ffe2b0', 0.9 * cut); c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(face(top, cut), top + 1); c.lineTo(face(BASE, cut), BASE); c.stroke();
    const foot = face(BASE, cut);
    shape(c, [[foot - 6, BASE - 16 * cut], [foot + 14, BASE + 2], [W, BASE + 12], [W, H], [foot - 6, H]], '#c9ad86');
    const water: P[] = Array.from({ length: 24 }, (_, i): P => [foot + 14 + i * 8, BASE + 3 + 1.4 * Math.sin(i * 1.3 + run * 2.2)]);
    shape(c, [...water, [W + 20, H], [foot + 26, H]], ramp(c, 0, BASE, 0, H, [[0, '#7fb9d2'], [1, '#2f6385']]));
    dryBrush(c, water, '#ffffff', 4, 1);
    c.strokeStyle = '#4f7a4a'; c.lineWidth = 2;
    for (let x = 3; x < face(top, cut) - 2; x += 5) { c.beginPath(); c.moveTo(x, top + rise(x, top) + 1); c.lineTo(x + 1.5, top + rise(x, top) - 5 - (x % 3)); c.stroke(); }
  }
  // The plate the gauge is read on.
  c.fillStyle = fade('#171b30', 0.78);
  c.beginPath(); c.rect(296, 58, W - 296, 222); c.fill();
}
