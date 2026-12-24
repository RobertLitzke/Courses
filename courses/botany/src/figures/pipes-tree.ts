// The redwood beside the wood in pipes.ts: 116 m of it in fog, on a true
// scale of height, with the water in its trunk colored by the pull at each
// height. Painted once for each step of dryness.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { inkOn } from './look';
import { pullAt, TOP } from './pipes-sim';

/** The tree's panel, its middle, and the ground under it. */
export const PANEL = 104;
const X = 66;
const GROUND = 342;
const TIP = 30;
export const yAt = (m: number) => GROUND - (m / TOP) * (GROUND - TIP);
export const heightAt = (y: number) => ((GROUND - y) / (GROUND - TIP)) * TOP;

/** The color of water under a pull, MPa: the harder pulled, the paler. The shader has the same steps. */
export function pullColor(mpa: number): string {
  const steps = ['#2478a6', '#3fabdc', '#86dcfa', '#d2f6ff'];
  const k = mpa < 2 ? mpa : 2 + (mpa - 2) / 2.4;
  const i = Math.min(2, Math.floor(k));
  return mix(steps[i], steps[i + 1], k - i);
}

/** A tree of the grove: a straight trunk, and short boughs that droop, denser toward the top. */
function redwood(c: Ctx, x: number, foot: number, tall: number, wide: number, trunk: number, bark: string, leaf: readonly string[], seed: number, crown = 0.42): void {
  const rng = makeRng(seed);
  const edge = wander(seed, 26);
  const side = (s: number): P[] => Array.from({ length: 24 }, (_, i) => {
    const k = i / 23;
    const flare = 1 + 1.1 * Math.exp(-k * 26);
    return [x + s * trunk * 0.5 * flare * (1 - 0.86 * k) + edge(k * 300) * 0.5, foot - k * tall];
  });
  const boughs = (back: boolean) => {
    const n = Math.round(tall * (back ? 0.5 : 0.62));
    for (let i = 0; i < n; i++) {
      const k = crown + (1 - crown) * ((i + rng()) / n);
      const y = foot - k * tall;
      const top = Math.min(1, (1 - k) * 6 + 0.1);
      const long = wide * top * (0.45 + 0.75 * rng()) * (0.62 + 0.38 * Math.sin((k - crown) * 7 + 1.2));
      const s = rng() < 0.5 ? -1 : 1;
      const sprays = 3 + Math.floor(long / 4);
      for (let q = 0; q < sprays; q++) {
        const u = (q + 0.6) / sprays;
        const [px, py] = [x + s * long * u, y + long * (0.1 * u + 0.3 * u * u) - 1];
        const d = 3.4 + 3.4 * rng() * top;
        c.globalAlpha = back ? 0.6 : 0.9;
        inkOn(c, [[px - s * d * 0.6, py - 0.8], [px + s * d * 0.1, py - 0.4 + rng()], [px + s * d * 0.9, py + d * 0.45]], leaf[Math.floor(rng() * leaf.length)], 2.9, false);
      }
    }
    c.globalAlpha = 1;
  };
  boughs(true);
  const [l, r] = [side(-1), side(1)];
  c.beginPath();
  [...l, ...r.reverse()].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath();
  c.fillStyle = bark;
  c.fill();
  if (trunk > 8) {
    // The furrows of the bark, and the shade down one side.
    c.save();
    c.clip();
    for (let i = 0; i < 15; i++) {
      const u = (i + 0.5) / 15;
      const at = (k: number): P => [x + (u - 0.5) * trunk * (1 - 0.86 * k) * (1 + 1.1 * Math.exp(-k * 26)) + edge(k * 300 + i * 40) * 0.8, foot - k * tall];
      inkOn(c, [0, 0.1, 0.25, 0.4, 0.6, 0.85].map((k) => at(k + rng() * 0.04)), i % 3 ? fade('#2a120c', 0.55) : fade('#f0a678', 0.4), 1.2, false);
    }
    c.fillStyle = ramp(c, x - trunk / 2, 0, x + trunk / 2, 0, [[0, fade('#ffcf9a', 0.28)], [0.4, fade('#ffcf9a', 0)], [1, fade('#0c0705', 0.5)]]);
    c.fillRect(x - trunk * 1.4, foot - tall, trunk * 2.8, tall);
    c.restore();
  }
  boughs(false);
}

export function paintTree(c: Ctx, art: Stage, o: { dry: number; h: number; /** The height past which the water no longer gets, if it breaks. */ upTo: number }): void {
  const { dry, h } = o;
  const step = Math.round(dry * 20) / 20;
  const sun = Math.max(0, (step - 0.1) / 0.9);
  art.still(c, 'tree', (k) => {
    // The air: gray-green fog, then gold, then a hard hot haze.
    k.fillStyle = ramp(k, 0, 0, 0, h, [[0, blend('#8ca79a', '#d9b36a', sun)], [0.55, mix('#5f8172', '#a86f3c', sun)], [0.95, mix('#274a3c', '#3c2a1c', sun)], [1, '#14291f']]);
    k.fillRect(0, 0, PANEL, h);
    glow(k, 20, 24, 90, '#fff2c0', 0.15 + 0.6 * sun);
    const veil = (a: number) => { k.fillStyle = ramp(k, 0, 0, 0, h, [[0, fade('#bcd0c2', a * 0.6)], [0.6, fade('#a9c4b5', a)], [1, fade('#8fb0a0', a * 0.7)]]); k.fillRect(0, 0, PANEL, h); };
    [[4, 262, 11], [31, 286, 12], [98, 274, 11]].forEach(([x, t, w], i) => redwood(k, x, GROUND - 6, t, w, 5, mix('#5b7b6c', '#8a5a34', sun), [blend('#587a6a', '#86602f', sun)], 20 + i));
    veil(0.42 - 0.3 * sun);
    [[14, 236, 13], [104, 250, 14]].forEach(([x, t, w], i) => redwood(k, x, GROUND - 2, t, w, 7, mix('#3d5f50', '#5b3a22', sun), [blend('#365848', '#54441f', sun)], 30 + i));
    veil(0.36 - 0.3 * sun);
    k.fillStyle = ramp(k, 0, GROUND - 10, 0, h, [[0, fade('#17301f', 0)], [0.35, '#1c3324'], [1, '#0e1c14']]);
    k.fillRect(0, GROUND - 10, PANEL, h);
    redwood(k, X, GROUND + 3, GROUND + 3 - TIP + 4, 23, 15, '#7e4229', ['#173b27', '#1f4d30', '#2c6139', '#487f45', '#0f2c1e'], 5);
    // Fog lies along the ground and in the crown.
    for (const [y, a] of [[308, 0.5], [226, 0.3], [120, 0.24]] as const) glow(k, 40, y, 90, '#d6e4da', a * (1 - sun) ** 1.5, 0.22);
  }, { key: step, box: [0, 0, PANEL, h] });
  // The water, from the roots to the last twig: one line, and its color is the pull.
  const end = Math.max(TIP + 1, yAt(o.upTo));
  const line = ramp(c, 0, GROUND + 10, 0, TIP, Array.from({ length: 13 }, (_, i) => [i / 12, pullColor(pullAt((i / 12) * TOP, dry))] as const));
  c.lineCap = 'round';
  for (const [w, a] of [[7, 0.16], [4.4, 0.3], [2, 1]] as const) {
    c.strokeStyle = line; c.globalAlpha = a; c.lineWidth = w;
    c.beginPath(); c.moveTo(X, GROUND + 6); c.lineTo(X, end); c.stroke();
    c.lineWidth = w * 0.6;
    c.beginPath();
    for (const [dx, dy] of [[-15, 12], [-6, 15], [7, 15], [16, 11]]) { c.moveTo(X, GROUND + 4); c.quadraticCurveTo(X + dx * 0.4, GROUND + 6, X + dx, GROUND + dy); }
    c.stroke();
  }
  c.globalAlpha = 1;
}
export const TREE_X = X;
