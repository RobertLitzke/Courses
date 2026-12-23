// The painted scene of 'bomb' (dye-plants.ts): one leaf cell of an indigo
// plant, whole or broken open in water, and what its two stores turn into.
// Twenty-six molecules of indican stand for all of them, and eight enzymes go
// from one to the next; two freed indoxyls make one speck of blue.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { NIGHT } from './look';

export const W = 400;
/** The bottom of the scene; the words of the pathway go below it. */
export const FLOOR = 226;
export const HUES = { indican: '#f1ecdc', sugar: '#e2a03c', enzyme: '#b3a0f0', dead: '#8a8c98', indoxyl: '#f4e45e', blue: '#2f57c8' } as const;

type Pt = readonly [number, number];
export interface Scene {
  stage: 'leaf' | 'steeped' | 'beaten';
  scalded: boolean;
  /** Seconds since the last step, 0 to 3, when it is finished. */
  time: number;
}

const N = 26;
const rng = makeRng(1897);
/** Where each molecule is kept in the whole cell, and where it drifts to once the cell is broken. */
const home: Pt[] = Array.from({ length: N }, (_, i) => { const a = i * 2.4; const r = Math.sqrt((i + 0.6) / N); return [200 + Math.cos(a) * r * 104, 139 + Math.sin(a) * r * 34]; });
const loose: Pt[] = Array.from({ length: N }, (_, i) => [34 + (i % 7) * 55 + rng() * 26 - (Math.floor(i / 7) % 2) * 14, 64 + Math.floor(i / 7) * 42 + rng() * 20]);
const plastids: Pt[] = [[72, 74], [146, 58], [256, 58], [330, 74], [350, 130], [328, 200], [72, 200], [50, 130]];

/** The second at which the enzyme has cut the sugar off molecule `i`. */
const cutAt = (i: number) => 0.5 + (2.4 * (i + 1)) / N;
/** The second at which pair `p` has joined into blue. */
const joinAt = (p: number) => 0.4 + (2.4 * (p + 1)) / (N / 2);
const ease = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
const between = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** How many of the 26 are still indican, how many are indoxyl, and how many have gone into blue. */
export function counts(s: Scene): { indican: number; indoxyl: number; blue: number } {
  if (s.stage === 'leaf' || s.scalded) return { indican: N, indoxyl: 0, blue: 0 };
  const cut = s.stage === 'beaten' ? N : Array.from({ length: N }, (_, i) => cutAt(i)).filter((x) => x <= s.time).length;
  const blue = s.stage === 'beaten' ? 2 * Array.from({ length: N / 2 }, (_, p) => joinAt(p)).filter((x) => x <= s.time).length : 0;
  return { indican: N - cut, indoxyl: cut - blue, blue };
}

function disc(c: Ctx, x: number, y: number, r: number, fill: string): void {
  c.fillStyle = fill;
  c.strokeStyle = fade(NIGHT, 0.85);
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.stroke();
  c.fillStyle = fade('#ffffff', 0.55);
  c.beginPath();
  c.arc(x - r * 0.32, y - r * 0.36, r * 0.28, 0, 7);
  c.fill();
}

/** Indican: indoxyl with its glucose still on. */
export function indican(c: Ctx, x: number, y: number): void {
  disc(c, x + 5.6, y - 4, 3.7, HUES.sugar);
  disc(c, x, y, 5, HUES.indican);
}
export const indoxyl = (c: Ctx, x: number, y: number) => disc(c, x, y, 5, HUES.indoxyl);
export function speck(c: Ctx, x: number, y: number, k = 1): void {
  glow(c, x, y, 17 * k, '#7fa2ff', 0.55);
  disc(c, x - 3.8 * k, y, 6.2 * k, HUES.blue);
  disc(c, x + 3.8 * k, y, 6.2 * k, HUES.blue);
}
/** An enzyme: a lump with a notch the glucose fits. Dead, it has lost its shape and its color. */
export function enzyme(c: Ctx, x: number, y: number, turn: number, dead: boolean): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = dead ? HUES.dead : HUES.enzyme;
  c.strokeStyle = fade(NIGHT, 0.9);
  c.lineWidth = 1.4;
  c.beginPath();
  if (dead) { c.moveTo(-9, 1); c.quadraticCurveTo(-6, -7, -2, -2); c.quadraticCurveTo(2, 4, 5, -3); c.quadraticCurveTo(10, -3, 8, 3); c.quadraticCurveTo(2, 8, -4, 5); c.quadraticCurveTo(-8, 6, -9, 1); } else { c.arc(0, 0, 8.4, 0.55, Math.PI * 2 - 0.55); c.lineTo(1, 0); }
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

function chloroplast(c: Ctx, x: number, y: number, turn: number, alpha: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.globalAlpha = alpha;
  c.fillStyle = ramp(c, 0, -13, 0, 13, [[0, '#9ad35c'], [1, '#3b7a30']]);
  c.strokeStyle = fade('#0d2a14', 0.8);
  c.lineWidth = 1.2;
  c.beginPath();
  c.ellipse(0, 0, 25, 13, 0, 0, 7);
  c.fill();
  c.stroke();
  c.strokeStyle = fade('#1f5722', 0.8);
  c.lineWidth = 2;
  for (const d of [-16, -11, 11, 16]) { c.beginPath(); c.moveTo(d, -5); c.lineTo(d, 5); c.stroke(); }
  c.restore();
}

/** The whole scene, down to FLOOR. */
export function cellScene(c: Ctx, s: Scene): void {
  const broken = s.stage !== 'leaf';
  // How far the cell has come apart.
  const open = !broken ? 0 : s.stage === 'beaten' ? 1 : ease(s.time / 0.7);
  const n = counts(s);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, FLOOR);
  c.clip();
  // The water, colored by what is loose in it, lit from above.
  if (broken) {
    const clear = '#2d5c80';
    const [yellow, blue] = [n.indoxyl / N, n.blue / N];
    const tint = (a: string, green: string, deep: string) => { const m = mix(a, green, yellow * 0.95); return blue > 0 ? [m, fade(deep, blue)] : [m]; };
    for (const fill of tint(clear, '#a6b43c', '#2b4fa8')) {
      c.globalAlpha = open;
      c.fillStyle = fill;
      c.fillRect(0, 0, W, FLOOR);
    }
    c.globalAlpha = 1;
    c.fillStyle = ramp(c, 0, 0, 0, FLOOR, [[0, fade('#ffffff', 0.16)], [0.4, fade('#ffffff', 0)], [1, fade(NIGHT, 0.5)]]);
    c.fillRect(0, 0, W, FLOOR);
  }
  // The cell: its wall, the green lining, and the big sac of sap in the middle.
  if (open < 1) {
    c.globalAlpha = 1 - open;
    glow(c, 200, 130, 230, '#6f9f52', 0.35, 0.7);
    c.fillStyle = ramp(c, 0, 36, 0, 222, [[0, '#5d8f48'], [1, '#2e5c33']]);
    c.beginPath();
    c.roundRect(26, 38, 348, 184, 34);
    c.fill();
    c.fillStyle = ramp(c, 0, 80, 0, 182, [[0, '#4d79a6'], [1, '#27497c']]);
    c.beginPath();
    c.roundRect(82, 78, 236, 104, 44);
    c.fill();
    c.strokeStyle = fade('#cfe3f5', 0.7);
    c.lineWidth = 1.6;
    c.stroke();
    c.globalAlpha = 1;
  }
  // The wall, whole or in pieces that swing apart.
  c.strokeStyle = '#b9dc8b';
  c.lineWidth = 6;
  c.lineCap = 'round';
  const pieces: [number, number, () => void][] = [
    [-1, -1, () => { c.moveTo(26, 128); c.lineTo(26, 72); c.quadraticCurveTo(26, 38, 60, 38); c.lineTo(136, 38); }],
    [0.2, -1, () => { c.moveTo(136, 38); c.lineTo(262, 38); }],
    [1, -1, () => { c.moveTo(262, 38); c.lineTo(340, 38); c.quadraticCurveTo(374, 38, 374, 72); c.lineTo(374, 122); }],
    [1, 1, () => { c.moveTo(374, 122); c.lineTo(374, 188); c.quadraticCurveTo(374, 222, 340, 222); c.lineTo(250, 222); }],
    [-0.2, 1, () => { c.moveTo(250, 222); c.lineTo(150, 222); }],
    [-1, 1, () => { c.moveTo(150, 222); c.lineTo(60, 222); c.quadraticCurveTo(26, 222, 26, 188); c.lineTo(26, 128); }],
  ];
  for (const [dx, dy, draw] of pieces) {
    c.save();
    c.translate(200 + dx * 12 * open, 130 + dy * 7 * open);
    c.rotate(dx * dy * 0.1 * open);
    c.translate(-200, -130);
    c.globalAlpha = 1 - 0.55 * open;
    c.beginPath();
    draw();
    c.stroke();
    c.restore();
  }
  plastids.forEach(([x, y], i) => chloroplast(c, x + Math.cos(i) * 10 * open, y + 14 * open * (y < 130 ? 0.4 : 0.2), (i % 2 ? 0.2 : -0.2) + open * (i - 4) * 0.12, 1 - 0.68 * open));

  // The molecules, each drifting a little from where it was kept to where it ends.
  const drift = ease(s.time / 1.1);
  const at = (i: number): Pt => (broken ? s.stage === 'beaten' ? loose[i] : between(home[i], loose[i], drift) : home[i]);
  if (s.stage === 'beaten' && s.time < 3) {
    // Air beaten in: bubbles up through the liquid.
    c.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      const y = FLOOR + 20 - ((s.time * 240 + i * 67) % (FLOOR + 40));
      c.strokeStyle = fade('#ffffff', 0.75);
      c.fillStyle = fade('#ffffff', 0.12);
      c.beginPath();
      c.arc(14 + ((i * 83) % 372) + Math.sin(s.time * 6 + i) * 4, y, 4 + (i % 4) * 1.6, 0, 7);
      c.fill();
      c.stroke();
    }
  }
  for (let i = 0; i < N; i++) {
    const [x, y] = at(i);
    if (s.scalded || s.stage === 'leaf' || (s.stage === 'steeped' && s.time < cutAt(i))) { indican(c, x, y); continue; }
    if (s.stage === 'steeped') {
      const since = s.time - cutAt(i);
      if (since < 0.5) { c.globalAlpha = 1 - since * 2; disc(c, x + 6 + since * 26, y - 4 - since * 22, 3.7, HUES.sugar); glow(c, x, y, 16, HUES.indoxyl, 0.8); c.globalAlpha = 1; }
      indoxyl(c, x, y);
      continue;
    }
    const p = Math.floor(i / 2);
    const [a, b] = [loose[2 * p], loose[2 * p + 1]];
    const mid = between(a, b, 0.5);
    if (s.time >= joinAt(p)) { if (i % 2) speck(c, mid[0], mid[1] + 3 * ease((s.time - joinAt(p)) / 0.6)); continue; }
    const [px, py] = between(i % 2 ? b : a, mid, ease((s.time - joinAt(p) + 0.45) / 0.45));
    indoxyl(c, px, py);
  }
  // Each enzyme goes to every eighth molecule in turn.
  for (let j = 0; j < 8; j++) {
    const start: Pt = plastids[j];
    if (!broken) { enzyme(c, start[0], start[1], 0.4 * j, s.scalded); continue; }
    if (s.scalded) { const [x, y] = between(start, [start[0] + Math.cos(j * 2) * 26, start[1] + (130 - start[1]) * 0.35], drift); enzyme(c, x, y, j, true); continue; }
    const stops = Array.from({ length: Math.ceil((N - j) / 8) }, (_, k) => j + 8 * k);
    const time = s.stage === 'beaten' ? 3 : s.time;
    let k = 0;
    while (k < stops.length && cutAt(stops[k]) <= time) k++;
    const beside = (i: number): Pt => [Math.min(388, at(i)[0] + 12), at(i)[1] - 9];
    const [from, to] = [k ? beside(stops[k - 1]) : start, k < stops.length ? beside(stops[k]) : beside(stops[stops.length - 1])];
    const [t0, t1] = [k ? cutAt(stops[k - 1]) : 0, k < stops.length ? cutAt(stops[k]) : 9];
    const [x, y] = between(from, to, ease((time - t0) / (t1 - t0)));
    enzyme(c, x, y, Math.PI * 0.8, false);
  }
  c.restore();
}
