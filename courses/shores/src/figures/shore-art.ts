// The painting behind the lifted shore (lifted.ts): a stack of rock at dusk,
// as in Geology, with its bands of life. Heights are true to one scale. What
// the lift carried out of reach is bleached; what lives stands at its proper
// height against the tide.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { dryBrush } from './look';

export const W = 400;
export const H = 338;
/** The drawing height of a level, m above mean lower low water. */
export const levelY = (h: number): number => 268 - h * 25;
/** The rock's two sides. */
export const ROCK = [92, 232] as const;
const TOP = 9.4;

export interface Band { name: string; lo: number; hi: number; color: string; spread: 'drift' | 'near'; survivors: [number, number] | null; cover: number }
export interface Scene { uplift: number; years: number; run: number; bands: readonly Band[] }

const [lw, rw] = [wander(3, 26, 0.6), wander(8, 30, 0.6)];
const left = (y: number) => ROCK[0] + 5 * lw(y) + Math.max(0, 74 - y) * 0.45 - Math.max(0, y - 230) * 0.12;
const right = (y: number) => ROCK[1] + 5 * rw(y) - Math.max(0, 74 - y) * 0.6 + Math.max(0, y - 230) * 0.12;
function outline(c: Ctx) {
  c.beginPath();
  for (let y = levelY(TOP); y <= H; y += 5) { if (y === levelY(TOP)) c.moveTo(left(y), y); else c.lineTo(left(y), y); }
  for (let y = H; y >= levelY(TOP); y -= 5) c.lineTo(right(y), y);
  c.closePath();
}

function back(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, levelY(0), [[0, '#1d2747'], [0.5, '#5a5f88'], [1, '#e09a78']]);
  c.fillRect(0, 0, W, H);
  stars(c, W, 80, 18, '#fff3dc', 6);
  glow(c, 30, 238, 200, '#ffd59c', 0.6, 0.5);
  const far = wander(5, 50, 0.5);
  shape(c, [...Array.from({ length: 51 }, (_, i) => [i * 8, 236 - 9 * far(i * 8) - i * 0.5] as const), [W, 272], [0, 272]], '#7d6a80');
  c.fillStyle = ramp(c, 0, levelY(0), 0, H, [[0, '#4d86a8'], [1, '#17344e']]);
  c.fillRect(0, levelY(0), W, H);
  dryBrush(c, Array.from({ length: 41 }, (_, i) => [i * 10, levelY(0) + 1 + (i % 2)] as const), '#ffe5bd', 4, 0.8);
  // A quiet plate for the bands' names.
  c.fillStyle = fade('#171b30', 0.6);
  c.fillRect(252, 154, W, H);
}

function stone(c: Ctx) {
  outline(c);
  c.fillStyle = ramp(c, ROCK[0], 0, ROCK[1], 0, [[0, '#c7aa95'], [0.35, '#978479'], [1, '#544c58']]);
  c.fill();
  c.save(); c.clip();
  const rng = makeRng(14);
  for (let i = 0; i < 26; i++) {
    const [x, y] = [ROCK[0] + rng() * 140, levelY(TOP) + rng() * 320];
    shape(c, [[x, y], [x + 12 + rng() * 22, y + 6], [x + 8 + rng() * 10, y + 30 + rng() * 26], [x - 4, y + 22]], fade(rng() > 0.5 ? '#40384a' : '#e2c5ac', 0.16));
  }
  c.strokeStyle = fade('#352e3e', 0.6); c.lineWidth = 1.4;
  for (const [x, s] of [[126, 3], [176, 6], [208, 9]] as const) { const w = wander(s, 24, 0.7); c.beginPath(); for (let y = 30; y < H; y += 7) c.lineTo(x + 8 * w(y), y); c.stroke(); }
  c.restore();
}

/** One band's growth over the rock between two heights, thinned by `cover`. */
function growth(c: Ctx, name: string, hi: number, lo: number, cover: number, dead = false) {
  if (cover <= 0.01 || hi <= lo) return;
  const [y0, y1] = [levelY(hi), levelY(lo)];
  const rng = makeRng(name.length * 7 + 3);
  const [base, mark, edge] = dead ? ['#f4efe2', '#ffffff', '#b9ae9c']
    : name.startsWith('black') ? ['#23262a', '#3f4540', '#15171a'] : name.startsWith('barn') ? ['#cfc19a', '#fff8e4', '#7f7350']
      : name.startsWith('mussel') ? ['#2f3556', '#6a75a6', '#171a2e'] : name.startsWith('coral') ? ['#b0607a', '#e6a0b4', '#7d3a52'] : ['#4d6a24', '#9ab84a', '#2c4014'];
  c.save();
  outline(c); c.clip();
  const wave = (y: number, s: number) => Array.from({ length: 33 }, (_, i) => [84 + i * 5, y + 1.8 * Math.sin(i * 1.7 + s)] as const);
  shape(c, [...wave(y0, 1), ...wave(y1, 4).reverse()], fade(base, (dead ? 0.85 : 0.92) * cover));
  const tall = y1 - y0;
  const kelp = name === 'kelp' && !dead;
  const n = Math.round(tall * (kelp ? 1.1 : 6.4));
  for (let i = 0; i < n; i++) {
    const [x, y, k, r] = [88 + rng() * 150, y0 + rng() * tall, rng(), 0.7 + rng() * 0.6];
    if (k > cover) continue;
    c.fillStyle = mark; c.strokeStyle = edge; c.lineWidth = 0.9;
    c.beginPath();
    if (kelp) { c.moveTo(x, y); c.quadraticCurveTo(x - 7, y + 9, x - 3, y + 19); c.quadraticCurveTo(x + 3, y + 10, x, y); }
    else if (name.startsWith('mussel') && !dead) c.ellipse(x, y, 2 * r, 3.6 * r, 0.5 * (k - 0.5), 0, 7);
    else if (name.startsWith('coral')) c.arc(x, y, 1.9 * r, 0, 7);
    else if (name.startsWith('black')) c.arc(x, y, 1.5 * r, 0, 7);
    else c.arc(x, y, 2.5 * r, 0, 7);
    c.fill(); c.stroke();
    if (name.startsWith('barn') && !dead) { c.fillStyle = '#5d5136'; c.beginPath(); c.arc(x, y, 0.8, 0, 7); c.fill(); }
  }
  c.restore();
}

export function paintShore(c: Ctx, s: Stage, o: Scene): void {
  s.still(c, 'back', back);
  s.still(c, 'stone', stone);
  // The dead: everything lifted above its own band's top, bleached, scoured away by storms over the years.
  const left5 = Math.max(0.12, 1 - o.years / 5);
  if (o.uplift > 0) s.still(c, 'dead', (k) => {
    for (const b of o.bands) growth(k, b.name === 'barnacles' ? 'barnacles' : 'dead shells', b.hi + o.uplift, Math.max(b.lo + o.uplift, b.hi), left5, true);
  }, { key: `${o.uplift}/${left5.toFixed(2)}`, box: [80, 0, 164, H] });
  s.still(c, 'living', (k) => {
    for (const b of o.bands) {
      if (b.spread === 'drift') growth(k, b.name, b.hi, b.lo, b.cover);
      else if (b.survivors) growth(k, b.name, b.survivors[1], b.survivors[1] - b.cover * (b.hi - b.lo), 1);
    }
  }, { key: o.bands.map((b) => b.cover.toFixed(2)).join() + o.uplift, box: [80, 0, 164, H] });
  // Water over the foot of the rock.
  c.fillStyle = ramp(c, 0, levelY(0), 0, H, [[0, fade('#4d86a8', 0.28)], [1, fade('#17344e', 0.62)]]);
  c.fillRect(0, levelY(0), 250, H);
  // Larvae drifting in from the sea to whichever tide-washed bands have room.
  const open = o.bands.filter((b) => b.spread === 'drift' && b.lo < 2.6 && b.cover < 0.99);
  if (o.years > 0) open.forEach((b, i) => {
    const y = levelY((b.lo + b.hi) / 2);
    const x = -20 + ((o.run + i * 37) % 128);
    c.save();
    c.globalAlpha = Math.min(1, (112 - x) / 16);
    c.translate(x, y);
    c.fillStyle = ramp(c, -32, 0, -5, 0, [[0, fade('#ffffff', 0)], [1, fade('#ffffff', 0.7)]]);
    c.beginPath(); c.moveTo(-32, 0); c.lineTo(-5, -3.6); c.lineTo(-5, 3.6); c.closePath(); c.fill();
    c.fillStyle = mix(b.color, '#ffffff', 0.55); c.strokeStyle = '#1d2747'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-7, -5); c.lineTo(3, -5); c.lineTo(9, 0); c.lineTo(3, 5); c.lineTo(-7, 5); c.closePath(); c.fill(); c.stroke();
    c.restore();
  });
}
