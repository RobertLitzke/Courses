// What is painted over the lit field: the sky and the towers' glare, the ball's
// flight, everyone's tracks once the eye is up, and the lettered discs that
// take over from bodies too small to read. Also the whole scene, plainly, for
// a page without WebGL.

import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { DT, MEN, N, STRIDE, TO_GAIN, onOffense, type Run } from './pocket-sim';
import { PIECE } from './pocket-body';
import { TOWERS } from './pocket-gl';
import type { View } from './pocket-view';
import { pocketPlay } from './pocket-plays';

const LABEL = pocketPlay.players.map((p) => p.label);
const KEYS = new Set(pocketPlay.players.filter((p) => p.key).map((p) => p.id));

export function sky(c: Ctx, v: View): void {
  const hz = v.h / 2 - v.lens * Math.tan(Math.asin(Math.max(-0.99, Math.min(0.99, -v.ahead[2]))));
  c.fillStyle = ramp(c, 0, hz - 220, 0, hz, [[0, '#0b0f22'], [0.6, '#182140'], [1, '#31406a']]);
  c.fillRect(0, 0, v.w, v.h);
}

export function towers(c: Ctx, v: View): void {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [x, y, z] of TOWERS.slice(0, 2)) {
    const s = v.see(x, y, z);
    if (!s) continue;
    const u = v.lens / s[2];
    glow(c, s[0], s[1], u * 26, '#9db8f0', 0.42);
    glow(c, s[0], s[1], u * 9, '#ffffff', 0.75);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(s[0] + (i - 2.5) * u * 1.1, s[1] + (j - 1) * u * 1.2, Math.max(0.7, u * 0.4), 0, 7); c.fill(); }
  }
  c.restore();
}

/** A soft dark round the edge of the picture. */
export function vignette(c: Ctx, v: View, red: number): void {
  const g = c.createRadialGradient(v.w / 2, v.h * 0.5, v.h * 0.34, v.w / 2, v.h * 0.5, v.h * 0.78);
  g.addColorStop(0, 'rgba(8, 10, 22, 0)');
  g.addColorStop(1, red > 0 ? `rgba(70, 8, 10, ${0.45 + red * 0.4})` : 'rgba(8, 10, 22, 0.5)');
  c.fillStyle = g;
  c.fillRect(0, 0, v.w, v.h);
}

const line = (c: Ctx, v: View, pts: readonly (readonly [number, number, number])[]) => {
  c.beginPath();
  let pen = false;
  for (const p of pts) {
    const s = v.see(...p);
    if (s) { if (pen) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }
    pen = Boolean(s);
  }
  c.stroke();
};

/** The ball's flight so far, a line of light, thinner with distance. */
export function flight(c: Ctx, v: View, pts: readonly (readonly [number, number, number])[]): void {
  if (pts.length < 2) return;
  c.lineCap = 'round';
  for (const [w, a] of [[7, 0.16], [2.4, 0.95]] as const) { c.strokeStyle = fade(COL.ball, a); c.lineWidth = w; line(c, v, pts); }
}

/** Where everyone has been, laid on the grass. */
export function tracks(c: Ctx, v: View, r: Run, t: number, strength: number): void {
  const last = Math.round(t / DT);
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < N; i++) {
    const off = onOffense(i);
    const id = MEN[i];
    if (LABEL[i] === '' || id === 'QB') continue;
    const pts: [number, number, number][] = [];
    for (let f = 0; f <= last; f += 4) pts.push([r.frames[f][i * STRIDE], r.frames[f][i * STRIDE + 1], 0]);
    pts.push([r.frames[last][i * STRIDE], r.frames[last][i * STRIDE + 1], 0]);
    if (pts.length < 3) continue;
    const key = KEYS.has(id);
    c.strokeStyle = off ? fade(COL.chalk, 0.8 * strength) : mix(COL.defense, '#ffffff', key ? 0.62 : 0.4, (key ? 1 : 0.7) * strength);
    c.lineWidth = off ? 2 : key ? 2.6 : 1.4;
    c.setLineDash(off ? [] : key ? [6, 4] : [3, 4]);
    line(c, v, pts);
  }
  c.setLineDash([]);
}

/** Lettered discs, as on every board in the course. */
export function discs(c: Ctx, v: View, now: Float32Array, holder: number, strength: number): void {
  c.save();
  c.globalAlpha = strength;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => Number(LABEL[a] !== '') - Number(LABEL[b] !== ''));
  for (const i of order) {
    const s = v.see(now[i * STRIDE], now[i * STRIDE + 1], 0.8);
    if (!s) continue;
    const text = LABEL[i];
    const r = text ? 8.6 : 5.4;
    const fill = onOffense(i) ? COL.offense : COL.defense;
    c.fillStyle = 'rgba(12, 18, 24, 0.45)';
    c.beginPath(); c.ellipse(s[0] + 1.2, s[1] + 3.6, r + 1, r, 0, 0, 7); c.fill();
    c.fillStyle = mix(fill, '#0f1020', 0.4);
    c.beginPath(); c.arc(s[0], s[1] + 1.8, r, 0, 7); c.fill();
    c.fillStyle = mix(fill, '#ffffff', 0.08);
    c.strokeStyle = i === holder ? COL.ball : KEYS.has(MEN[i]) ? '#ffffff' : 'rgba(255, 255, 255, 0.35)';
    c.lineWidth = i === holder || KEYS.has(MEN[i]) ? 2.2 : 0.8;
    c.beginPath(); c.arc(s[0], s[1], r, 0, 7); c.fill(); c.stroke();
    if (!text) continue;
    c.fillStyle = '#ffffff';
    c.font = `700 ${text.length > 1 ? 9.4 : 11.4}px Helvetica, Arial, sans-serif`;
    c.fillText(text, s[0], s[1] + 0.6);
  }
  c.restore();
}

/** The field and players without WebGL: flat grass, chalk, and round strokes from the farthest to the nearest. */
export function plain(c: Ctx, v: View, pieces: Float32Array, count: number): void {
  const quad = (x0: number, x1: number, y0: number, y1: number, fill: string) => {
    const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => v.see(x, y, 0));
    if (pts.some((p) => !p)) return;
    c.fillStyle = fill;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p![0], p![1]) : c.moveTo(p![0], p![1])));
    c.fill();
  };
  for (let y = -5; y < 70; y += 5) for (let x = -30; x < 30; x += 5) quad(x, x + 5.02, y, y + 5.02, (y / 5) % 2 ? '#2c5638' : '#34623f');
  for (let y = -5; y <= 60; y += 5) for (let x = -25; x < 25; x += 5) quad(x, x + 5, y - 0.06, y + 0.06, y === 0 ? COL.los : y === TO_GAIN ? COL.first : '#c9d6cc');
  const list = Array.from({ length: count }, (_, i) => {
    const k = i * PIECE;
    return { k, a: v.see(pieces[k], pieces[k + 1], pieces[k + 2]), b: v.see(pieces[k + 4], pieces[k + 5], pieces[k + 6]) };
  }).filter((p) => p.a && p.b).sort((p, q) => q.a![2] - p.a![2]);
  c.lineCap = 'round';
  for (const { k, a, b } of list) {
    c.strokeStyle = `rgb(${[12, 13, 14].map((j) => Math.round(pieces[k + j] * 215)).join(',')})`;
    c.lineWidth = Math.max(0.5, ((pieces[k + 3] + pieces[k + 7]) * v.lens) / a![2]);
    c.beginPath(); c.moveTo(a![0], a![1]); c.lineTo(b![0] + 0.01, b![1]); c.stroke();
  }
}
