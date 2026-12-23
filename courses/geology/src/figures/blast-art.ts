// The painting behind the blast figure (cascadia.ts), and its geometry: Mount
// St Helens cut from south to north, about 10 m a pixel. The bulge swells, the
// north flank slides off in one long sheet, and the magma it uncovers bursts
// out along the ground to the north. The bulge and the trees are drawn large.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, sweep, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { dryBrush } from './look';

export const W = 400;
export const H = 336;
const PEAK: P = [172, 104];
const BASE = 262;
/** The middle of the magma body. */
export const BODY: P = [206, 190];
/** Seconds after the earthquake when the flank starts to go, and when it has gone from over the magma. */
export const SLIP = 10;
const GONE = 25;
/** The blast front's speed along the ground: 13 px a second is about 130 m/s, near 480 km/h. */
const FRONT = 13;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => { const u = clamp(v); return u * u * (3 - 2 * u); };

/** Height of the ground at `x` before the slide, with the bulge `grow` (0 to 1) of the way out. */
export function before(x: number, grow: number): number {
  if (x <= PEAK[0]) { const u = clamp((PEAK[0] - x) / 180); return PEAK[1] + (BASE - 14 - PEAK[1]) * (1 - (1 - u) ** 1.7); }
  const u = clamp((x - PEAK[0]) / 210);
  return PEAK[1] + (BASE - PEAK[1]) * (1 - (1 - u) ** 1.7) - 25 * grow * Math.exp(-(((x - 226) / 24) ** 2));
}
/** The ground the slide leaves: a crater open to the north. */
export function after(x: number): number {
  if (x <= 158) return before(x, 0);
  const cut: P[] = [[158, before(158, 0)], [170, 146], [186, 182], [210, 200], [250, 222], [300, 243], [330, before(330, 0)]];
  for (let i = 1; i < cut.length; i++) {
    const [[x0, y0], [x1, y1]] = [cut[i - 1], cut[i]];
    if (x <= x1) return Math.max(before(x, 0), y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
  }
  return before(x, 0);
}
/** How much of the rock over the magma is gone, 0 to 1, `sec` seconds after the earthquake. */
export const uncovered = (sec: number) => ease((sec - SLIP) / (GONE - SLIP));
/** Where the front of the blast is, or null before it starts. `burst` is the second it starts. */
export const frontAt = (sec: number, burst: number) => (sec <= burst ? null : BODY[0] + 6 + (sec - burst) * FRONT);

const every = (x0: number, x1: number, y: (x: number) => number, step = 4): P[] => {
  const out: P[] = [];
  for (let x = x0; x < x1; x += step) out.push([x, y(x)]);
  return [...out, [x1, y(x1)]];
};

const PUFFS = (() => {
  const rng = makeRng(18);
  return Array.from({ length: 230 }, () => ({ along: rng() ** 0.8, up: rng(), r: rng(), tone: rng(), beat: rng() * 6.3 }));
})();
const TREES = Array.from({ length: 7 }, (_, k) => ({ x: 326 + k * 11.5, tall: 24 + ((k * 5) % 7) }));

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, BASE, [[0, '#1d2747'], [0.45, '#50618a'], [0.8, '#d69a86'], [1, '#f7cf9c']]);
  c.fillRect(0, 0, W, BASE + 6);
  stars(c, W, 50, 14, '#fff3dc', 4);
  glow(c, 380, 236, 170, '#ffe0a8', 0.75, 0.5);
  for (const [lift, tone, seed] of [[40, '#8f7f95', 3], [22, '#75697f', 8]] as const) {
    const roll = wander(seed, 38, 0.6);
    shape(c, [[0, BASE + 6], ...every(0, W, (x) => 256 - lift - 9 * roll(x)), [W, BASE + 6]], tone);
  }
}

/** The inside of the mountain, bed over bed, for a clip to the ground's line to cut. */
function rock(c: Ctx) {
  c.fillStyle = '#4a3a40';
  c.fillRect(0, 60, W, H - 60);
  const tones = ['#8b7672', '#6e5b5e', '#97827a', '#66545a', '#84706e', '#5b4a51'];
  tones.forEach((tone, i) => {
    const top = every(-4, W + 4, (x) => before(x, 0) - 30 + i * 25 + 4 * Math.sin(x / 31 + i * 2));
    shape(c, [...top, [W + 4, H], [-4, H]], tone);
    dryBrush(c, top, '#f3dcc8', i + 3, 0.6);
  });
  c.fillStyle = ramp(c, 0, BASE - 30, 0, H, [[0, fade('#2a1a26', 0)], [1, fade('#1c1220', 0.8)]]);
  c.fillRect(0, BASE - 30, W, H);
}

function magma(c: Ctx, grow: number, share: number, run: number, burst: boolean) {
  const [x, y] = BODY;
  const [rx, ry] = [20 + grow * 10, 13 + grow * 6];
  glow(c, x, y, 80, '#ff9a55', 0.55 + 0.2 * grow, 0.8);
  c.fillStyle = ramp(c, 0, y, 0, H, [[0, '#ffb55e'], [1, '#d9482c']]);
  shape(c, [[x - 5, y], [x + 7, y], [x - 2, H + 2], [x - 18, H + 2]], c.fillStyle as CanvasGradient);
  c.beginPath();
  c.ellipse(x, y, rx, ry, -0.35, 0, 7);
  c.fillStyle = ramp(c, x, y - ry, x, y + ry, [[0, '#ffd98a'], [0.5, '#ff9a4c'], [1, '#e2552f']]);
  c.fill();
  // The gas in it: more and wider bubbles as its share grows, until only shreds are left between them.
  const rng = makeRng(6);
  c.fillStyle = fade('#fff6de', 0.88);
  for (let i = 0; i < 44; i++) {
    const [a, d] = [rng() * 6.283, Math.sqrt(rng()) * 0.86];
    const size = (0.9 + rng() * 1.5) * (share < 0.7 ? 1 : 1 + (share - 0.7) * 5);
    const lift = burst ? 0 : Math.sin(run * 1.4 + i) * 1.4;
    c.beginPath();
    c.arc(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry + lift, size, 0, 7);
    c.fill();
  }
}

function trees(c: Ctx, front: number | null) {
  for (const { x, tall } of TREES) {
    const down = front === null ? 0 : ease((front - x) / 16);
    c.save();
    c.translate(x, before(x, 0) + 1);
    c.rotate(down * 1.42);
    c.strokeStyle = down > 0.6 ? '#e8d3b6' : '#3b2a25';
    c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -tall); c.stroke();
    // Stripped of its branches once it is down.
    if (down < 0.6) for (const [w, a, b] of [[6.5, 0.18, 0.6], [5, 0.42, 0.82], [3.4, 0.66, 1.1]]) shape(c, [[-w, -tall * a], [0, -tall * b], [w, -tall * a]], '#2f5140');
    c.restore();
  }
}

function cloud(c: Ctx, sec: number, burst: number, front: number, run: number) {
  const age = sec - burst;
  const from = BODY[0] - 4;
  glow(c, BODY[0] + 16, BODY[1] - 4, 74, '#ffb060', 0.9 * clamp(1.4 - age / 45), 0.8);
  const puffs = PUFFS.map((p) => {
    const x = from + (Math.min(front, W + 30) - from) * p.along;
    const deep = (12 + Math.min(58, age * 3.4)) * (1 - 0.45 * p.along) * Math.min(1, (x - from) / 34 + 0.35);
    return { ...p, x: x + 3 * Math.sin(run * 1.1 + p.beat), y: Math.min(after(x), before(x, 0) + 60) - 5 - p.up * deep, size: (7 + 11 * p.r) * Math.min(1.25, 0.35 + age / 11) };
  }).sort((a, b) => a.y - b.y);
  for (const p of puffs) {
    const warm = clamp(1 - (p.x - from) / 60) * clamp(1.5 - age / 30);
    const tone = mix(p.tone > 0.5 ? '#8d817f' : '#6d6266', '#ffa45e', warm * 0.6);
    c.fillStyle = tone;
    c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill();
    c.fillStyle = fade('#f4e3d0', 0.2);
    c.beginPath(); c.arc(p.x - p.size * 0.2, p.y - p.size * 0.28, p.size * 0.6, 0, 7); c.fill();
  }
}

/** The scene: `grow` is the bulge, 0 to 1; `sec` is seconds after the earthquake, or null in the weeks before it; `run` is seconds of idle motion. */
export function paintBlast(c: Ctx, s: Stage, o: { grow: number; sec: number | null; share: number; burst: number; run: number }): void {
  const { grow, share, burst, run } = o;
  const sec = o.sec ?? 0;
  s.still(c, 'sky', sky, { box: [0, 0, W, BASE + 6] });
  const shaking = o.sec !== null && sec > 0 && sec < SLIP ? Math.sin(sec * 9) * 1.8 : 0;
  const went = uncovered(sec);
  const front = o.sec === null ? null : frontAt(sec, burst);
  const line = every(0, W, went > 0 ? after : (x) => before(x, grow), 2);
  c.save();
  c.translate(shaking, 0);
  c.save();
  sweep(c, line);
  c.lineTo(W + 4, H + 4); c.lineTo(-4, H + 4); c.closePath();
  c.clip();
  s.still(c, 'rock', rock, { box: [0, 60, W, H - 60] });
  magma(c, grow, share, run, front !== null);
  c.restore();
  // Snow, on what is left of the upper cone.
  const snow = line.filter(([x, y]) => y < 168 && (went === 0 || x < 164));
  if (snow.length > 2) {
    shape(c, [...snow, ...snow.slice().reverse().map(([x, y], i): P => [x, y + Math.max(0, Math.min(9, (168 - y) / 4)) * (0.7 + 0.3 * Math.sin(i * 1.9))])], '#e9eaf2');
  }
  if (went > 0) {
    // The flank on its way down: the slab between the two grounds, sliding and thinning.
    const q = clamp((sec - SLIP) / 20);
    const sheet = every(158, 300, (x) => x, 4).map(([x]): [number, number, number] => {
      const to = x + q * (34 + (x - 158) * 0.75);
      return [to, after(to), Math.max(0, after(x) - before(x, 1)) * (1 - 0.72 * ease(q))];
    });
    const top = sheet.map(([x, y, d]): P => [x, y - d]);
    shape(c, [...top, ...sheet.map(([x, y]): P => [x, y + 1]).reverse()], ramp(c, 0, 110, 0, BASE, [[0, '#a48d80'], [1, '#6f5a55']]));
    dryBrush(c, top, '#f3dcc8', 9, 0.9);
    // Cracks open across it as it breaks up.
    c.strokeStyle = fade('#2d1c22', 0.6);
    c.lineWidth = 1.6;
    for (let i = 5; i < sheet.length - 4; i += 6) { const [x, y, d] = sheet[i]; c.beginPath(); c.moveTo(x - 4, y - d); c.lineTo(x + 5, y); c.stroke(); }
  }
  if (front !== null) cloud(c, sec, burst, front, run);
  trees(c, front);
  c.restore();
}
/** The color of the magma's words. */
export const HOT = mix(COL.heat, '#ffe2b0', 0.72);
