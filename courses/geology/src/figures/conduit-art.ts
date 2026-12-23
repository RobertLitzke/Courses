// The painting behind the conduit figure (volcano.ts): a volcano at dusk, cut
// open down to the magma 8 km under it. Bubbles stream up the melt and swell;
// at the top the magma comes out as a fountain, a dome or a tower of ash.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { dryBrush } from './look';

export const W = 400;
export const H = 344;
/** The vent, the depth of the chamber on the page, and the middle of the conduit. */
export const TOP = 104;
export const BOT = 296;
export const CX = 158;
/** Units to a kilometer of depth. */
export const PER_KM = (BOT - TOP) / 8;
const HALF = 10;

const ground = (x: number) => { const u = Math.min(1, Math.max(0, Math.abs(x - CX) - 12) / 170); return TOP + 34 * (1 - (1 - u) ** 1.8); };
const line = (y: (x: number) => number): P[] => Array.from({ length: 102 }, (_, i) => [i * 4 - 2, y(i * 4 - 2)]);
const wrap = (v: number) => v - Math.floor(v);

const GRAINS = (() => {
  const rng = makeRng(31);
  return Array.from({ length: 120 }, () => ({ at: rng(), side: rng() * 2 - 1, size: 0.7 + 0.6 * rng(), tone: rng() }));
})();

function scene(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, 150, [[0, '#1b2444'], [0.5, '#4b5b86'], [0.85, '#cf9283'], [1, '#f3c795']]);
  c.fillRect(0, 0, W, 150);
  stars(c, W, 60, 26, '#fff3dc', 9);
  const roll = wander(12, 44, 0.5);
  shape(c, [...line((x) => 128 - 7 * roll(x)), [W, 160], [0, 160]], '#75697f');
  c.save();
  c.beginPath();
  line(ground).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.clip();
  const tones = ['#8b7672', '#6e5b5e', '#8f7a74', '#645359', '#7b6766', '#594a51', '#675558', '#4e4148', '#5a4a50'];
  tones.forEach((tone, i) => {
    const flat = Math.min(1, i / 3);
    const top = line((x) => ground(x) * (1 - flat) + (TOP + 26) * flat + i * 25 - 2 + 3 * Math.sin(x / 34 + i * 2));
    shape(c, [...top, [W + 2, H], [-2, H]], tone);
    dryBrush(c, top, '#f3dcc8', i + 11, 0.5);
  });
  c.fillStyle = ramp(c, 0, 180, 0, H, [[0, fade('#1d1420', 0)], [1, fade('#1d1420', 0.6)]]);
  c.fillRect(0, 180, W, H);
  // The graph lies on a darker page of its own.
  c.fillStyle = fade('#1b1523', 0.62);
  c.fillRect(264, 0, W, H);
  c.restore();
  // The empty pipe.
  c.fillStyle = '#2a2029';
  c.fillRect(CX - HALF, TOP - 1, HALF * 2, BOT - TOP);
}

function chamber(c: Ctx) {
  glow(c, CX, BOT + 12, 130, '#ff8a48', 0.55, 0.5);
  c.beginPath();
  c.ellipse(CX, BOT + 12, 92, 21, 0, 0, 7);
  c.fillStyle = ramp(c, 0, BOT - 8, 0, BOT + 32, [[0, '#ffbe6a'], [0.5, '#f58543'], [1, '#c9402a']]);
  c.fill();
}

function pipe(c: Ctx, o: Scene) {
  const y0 = TOP + o.depth * PER_KM;
  if (y0 >= BOT) return;
  const hot = ramp(c, CX - HALF, 0, CX + HALF, 0, [[0, '#cf4a2c'], [0.5, '#ffab58'], [1, '#d5502e']]);
  glow(c, CX, y0 + 8, 40, '#ff9a55', 0.5);
  c.fillStyle = hot;
  c.beginPath();
  c.moveTo(CX - HALF, BOT + 4); c.lineTo(CX - HALF, y0 + 5);
  c.quadraticCurveTo(CX, y0 - 5, CX + HALF, y0 + 5);
  c.lineTo(CX + HALF, BOT + 4); c.closePath(); c.fill();
  const yb = o.breaks === undefined ? -1 : TOP + o.breaks * PER_KM;
  if (yb > y0) {
    // Past the break: no melt left whole, only shreds flying up in gas.
    c.fillStyle = ramp(c, 0, y0, 0, yb, [[0, '#8c7f7c'], [1, '#b98465']]);
    c.fillRect(CX - HALF, y0, HALF * 2, yb - y0);
  }
  c.save();
  c.beginPath(); c.rect(CX - HALF, y0, HALF * 2, BOT - y0); c.clip();
  for (const [i, q] of GRAINS.entries()) {
    const y = BOT - wrap(q.at + o.run * (o.sticky ? 0.4 : 0.85)) * (BOT - TOP);
    if (y < y0 || y < yb) continue;
    const share = o.share((y - TOP) / PER_KM);
    if (share < 0.01 || i / GRAINS.length > 0.35 + share) continue;
    const r = Math.min(4.6, 1 + share * 4.4) * q.size * (o.sticky ? 1 : 1.5);
    c.beginPath(); c.arc(CX + q.side * (HALF - 2), y, r, 0, 7);
    c.fillStyle = fade('#fff4dc', 0.86); c.fill();
  }
  if (yb > y0) for (const q of GRAINS.slice(0, 70)) {
    const y = yb - wrap(q.at + o.run * (280 / Math.max(30, yb - TOP))) * (yb - TOP);
    if (y < y0) continue;
    c.fillStyle = q.tone > 0.5 ? '#3b2b30' : '#ffcf8f';
    c.fillRect(CX + q.side * HALF - 1, y, 2, 6 * q.size);
  }
  c.restore();
}

function fountain(c: Ctx, run: number) {
  glow(c, CX, TOP - 20, 90, '#ff9a4c', 0.75);
  // A flow down the flank, then the drops of the fountain, each on its own arc.
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [w, tone] of [[6, '#b23a24'], [3, '#ffa14d']] as const) {
    c.strokeStyle = tone; c.lineWidth = w;
    c.beginPath(); c.moveTo(CX + 6, TOP);
    for (let x = CX + 10; x <= CX + 98; x += 6) c.lineTo(x, ground(x) + 1.5 * Math.sin(x / 7));
    c.stroke();
  }
  for (const q of GRAINS) {
    const u = wrap(q.at + run * 1.15);
    const lift = 210 * q.size;
    const y = TOP - lift * u * 0.95 + 210 * u * u;
    const x = CX + q.side * 46 * u;
    if (y > ground(x)) continue;
    c.strokeStyle = mix('#ffe9a8', '#e24a28', u);
    c.lineWidth = 3.4 - 1.4 * u;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - q.side * 2, y + 7 * (1 - 2 * u)); c.stroke();
  }
}

function dome(c: Ctx) {
  glow(c, CX, TOP - 4, 54, '#ff9a4c', 0.5, 0.7);
  shape(c, [[-34, 9], [-30, -4], [-20, -9], [-14, -20], [-3, -19], [4, -26], [14, -18], [21, -15], [28, -3], [34, 9]].map(([x, y]): P => [CX + x, TOP + y]), '#4d3f42');
  shape(c, [[-20, -9], [-14, -20], [-3, -19], [-8, -6]].map(([x, y]): P => [CX + x, TOP + y]), '#7a6664');
  shape(c, [[4, -26], [14, -18], [10, -8], [1, -12]].map(([x, y]): P => [CX + x, TOP + y]), '#6b5958');
  c.strokeStyle = '#ff8d48'; c.lineWidth = 1.8;
  for (const crack of [[[-22, 6], [-10, -4], [-3, -18]], [[3, 6], [9, -7], [20, -13]]]) {
    c.beginPath(); crack.forEach(([x, y], i) => (i ? c.lineTo(CX + x, TOP + y) : c.moveTo(CX + x, TOP + y))); c.stroke();
  }
}

function blast(c: Ctx, run: number) {
  glow(c, CX, TOP - 6, 70, '#ffb060', 0.9);
  const puffs = GRAINS.map((q) => ({ ...q, u: wrap(q.at + run * 0.9) })).sort((a, b) => b.u - a.u);
  for (const { u, side, size, tone } of puffs) {
    const [x, y] = [CX + side * (8 + 38 * u) + 22 * u * u, TOP - 4 - 128 * u];
    const r = (5 + 13 * u) * size * Math.min(1, u * 8 + 0.3);
    c.fillStyle = mix(tone > 0.5 ? '#94878a' : '#71666e', '#ff9c58', Math.max(0, 0.9 - u * 3.2));
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = fade('#f4e3d0', 0.2);
    c.beginPath(); c.arc(x - r * 0.22, y - r * 0.28, r * 0.6, 0, 7); c.fill();
  }
}

export interface Scene {
  /** Depth of the top of the magma, km. */
  depth: number;
  /** Depth where the foam breaks, km, if it does. */
  breaks?: number;
  sticky: boolean;
  share: (km: number) => number;
  outcome: 'fountain' | 'dome' | 'explosion';
  /** Seconds of motion so far. */
  run: number;
}

export function paintConduit(c: Ctx, s: Stage, o: Scene): void {
  s.still(c, 'scene', scene);
  chamber(c);
  pipe(c, o);
  if (o.depth > 0) return;
  if (o.outcome === 'fountain') fountain(c, o.run);
  else if (o.outcome === 'dome') dome(c);
  else blast(c, o.run);
}
