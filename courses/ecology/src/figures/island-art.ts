// The scene of St Matthew Island (reindeer.ts): tundra running down to the
// Bering Sea in low August light, its lichen, and the herd on it. One animal
// drawn is HEAD reindeer; the share of the ground under pale mats is the
// share of lichen left. The ground repaints only when the lichen or the snow
// has changed enough to see.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { crest, hill, LOOK, MIST } from './look';
import { beast } from './silhouettes';

export const W = 400;
export const H = 350;
/** Reindeer to one drawn. */
export const HEAD = 25;
/** Where the dark ground at the viewer's feet begins. */
const FEET = 226;
const SEA = 74;

const HILLS = [
  { top: crest(88, 17, 88, 14), deep: 40, far: 0.62 },
  { top: crest(110, 15, 110, 8), deep: 48, far: 0.42 },
  { top: crest(138, 18, 150, 21), deep: 58, far: 0.22 },
  { top: crest(176, 19, 190, 36), deep: 80, far: 0.04 },
];
const front = crest(FEET, 7, 130, 55);

/** How big a thing 100 units long looks with its feet at `y`. */
const near = (y: number) => 5 + ((y - 85) / (FEET - 85)) * 18;

interface Spot { x: number; y: number; size: number; flip: boolean; turn: number }

/** Places over the hills, close set far off and wide apart near by, in a random order. */
function scatter(seed: number, across: number, down: number, wide = 1): Spot[] {
  const rng = makeRng(seed);
  const out: Spot[] = [];
  for (let y = 92, r = 0; y < FEET - 6; r++) {
    const s = near(y);
    const n = Math.round(W / (s * across));
    for (let i = 0; i < n; i++) {
      const x = ((i + (r % 2 ? 0.75 : 0.25) + (rng() - 0.5) * 0.7) / n) * W;
      const yy = y + (rng() - 0.5) * s * down * 0.9;
      if (yy > HILLS[0].top(x) + 3 && yy < front(x) - 3) out.push({ x, y: yy, size: near(yy) * wide * (0.88 + rng() * 0.24), flip: rng() < 0.4, turn: rng() * 2 });
    }
    y += s * down;
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const HERD = scatter(1944, 1.52, 0.54);
// The first few stand near the viewer, clear of the edges: a herd of 29 or 42 is one or two animals.
for (const [i, x, y] of [[0, 236, 196], [1, 268, 205], [2, 150, 200]] as const) HERD.unshift(HERD.splice(HERD.findIndex((s, k) => k >= i && s.y > 185 && Math.abs(s.x - x) < 45), 1)[0] ?? { x, y, size: near(y), flip: false, turn: 0 });
/** The most animals there is room to draw. */
export const ROOM = HERD.length;
const MATS = scatter(77, 1.2, 0.36, 1.5);

export interface Scene { /** Each animal lifts its head now and then as the years run. */ year: number; herd: number; peak: number; lichen: number; /** 0 to 1, the ice of the hard winter. */ snow: number }

export function paintIsland(c: Ctx, art: Stage, s: Scene): void {
  const cover = Math.round(s.lichen * 40) / 40;
  const snow = Math.round(s.snow * 6) / 6;
  art.still(c, 'ground', (g) => ground(g, cover, snow), { key: `${cover} ${snow}` });
  const n = Math.min(ROOM, Math.ceil(s.herd / HEAD - 0.2));
  const most = Math.min(ROOM, Math.ceil(s.peak / HEAD - 0.2));
  const shown = HERD.slice(0, Math.max(n, most)).map((p, i) => ({ p, alive: i < n })).sort((a, b) => a.p.y - b.p.y);
  for (const { p, alive } of shown) {
    const far = Math.max(0, 1 - (p.y - 85) / 75);
    if (!alive) {
      beast(c, 'bones', p.x, p.y, p.size * 0.8, '', { flip: p.flip, pen: mix('#fbf7e8', MIST, far * 0.5, snow ? 0.35 : 0.95) });
      continue;
    }
    c.fillStyle = fade('#2a2418', 0.22 * (1 - far * 0.6));
    c.beginPath();
    c.ellipse(p.x + p.size * 0.12, p.y, p.size * 0.52, p.size * 0.09, 0, 0, 7);
    c.fill();
    // Prey's amber, seen against the light; a warm line of it lies along the back.
    const dark = mix('#4a2f12', '#8f8569', far * 0.5);
    beast(c, (s.year * 0.8 + p.turn) % 2 < 1.2 ? 'grazing' : 'reindeer', p.x, p.y, p.size, dark, { flip: p.flip });
    if (p.size > 9) {
      const f = p.flip ? -1 : 1;
      const k = p.size / 100;
      c.strokeStyle = fade('#eda83f', 0.95);
      c.lineWidth = Math.max(0.8, p.size * 0.075);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(p.x - 34 * k * f, p.y - 62 * k);
      c.quadraticCurveTo(p.x - 8 * k * f, p.y - 65 * k, p.x + 20 * k * f, p.y - 61 * k);
      c.stroke();
    }
  }
  art.still(c, 'feet', feet, { box: [0, FEET - 12, W, H - FEET + 12] });
}

function ground(c: Ctx, cover: number, snow: number): void {
  // A low sun in thin cloud, and the sea.
  c.fillStyle = ramp(c, 0, 0, 0, SEA, [[0, mix('#b5c9bd', '#aebccb', snow)], [0.6, mix('#dbe0c4', '#cfd8dd', snow)], [1, mix('#f6e9c0', '#e4e8e6', snow)]]);
  c.fillRect(0, 0, W, SEA + 1);
  glow(c, 206, SEA - 14, 120, '#fff3c4', 0.85 - 0.4 * snow, 0.7);
  c.fillStyle = fade('#fffbe6', 0.95 - 0.5 * snow);
  c.beginPath();
  c.arc(206, SEA - 15, 8, 0, 7);
  c.fill();
  c.fillStyle = ramp(c, 0, SEA, 0, SEA + 22, [[0, '#c9d6c8'], [1, '#8faeab']]);
  c.fillRect(0, SEA, W, 26);
  // The headlands at the island's far end.
  const cape = crest(SEA - 1, 9, 42, 91);
  land(c, 0, 120, (x) => Math.min(SEA + 4, cape(x) - 7 + (x / 120) ** 2 * 14), SEA + 4, mix('#8ea69b', MIST, 0.25));
  land(c, 292, W, (x) => Math.min(SEA + 4, cape(x) - 9 + ((W - x) / 108) ** 2 * 15), SEA + 4, mix('#8ea69b', MIST, 0.15));

  // Thin turf where the mats were: brown-gray, greener while the lichen lasts.
  const bare = mixed('#7d6650', '#93a16c', cover);
  HILLS.forEach((h, i) => {
    hill(c, W, h.top, h.deep, mixed(bare, '#e9eef0', snow * 0.9), h.far);
    c.save();
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) c.lineTo(x, h.top(x));
    c.lineTo(W, H);
    c.clip();
    const next = HILLS[i + 1]?.top ?? front;
    MATS.forEach((m, k) => {
      if ((k + 0.5) / MATS.length > cover || m.y < h.top(m.x) || m.y >= next(m.x) + 3) return;
      const far = Math.max(0, 1 - (m.y - 85) / 85);
      const s = m.size;
      c.fillStyle = mix('#c6d19c', MIST, far * 0.5, 0.55 * (1 - snow * 0.85));
      c.beginPath();
      c.ellipse(m.x, m.y, s * 0.5, s * 0.13, 0, 0, 7);
      c.ellipse(m.x + s * 0.3, m.y + s * 0.1, s * 0.3, s * 0.1, 0, 0, 7);
      c.fill();
    });
    // The sun is beyond, so each hill turns its shaded side to the viewer: dark under the crest, then into the air.
    c.strokeStyle = fade(mixed('#33422f', '#6b8294', snow), 0.085 * (1 - h.far * 0.5));
    for (const wide of [90, 66, 46, 30, 17, 8]) {
      c.lineWidth = wide * (1 - h.far * 0.55);
      c.beginPath();
      for (let x = -4; x <= W + 4; x += 4) c.lineTo(x, h.top(x));
      c.stroke();
    }
    c.strokeStyle = fade('#fff6d2', 0.5);
    c.lineWidth = 1.1;
    c.stroke();
    c.strokeStyle = fade(MIST, 0.1);
    for (const wide of [46, 34, 24, 15, 8]) {
      c.lineWidth = wide * (1 - h.far * 0.4);
      c.beginPath();
      for (let x = -4; x <= W + 4; x += 4) c.lineTo(x, next(x) + 1);
      c.stroke();
    }
    c.restore();
  });
}

function feet(c: Ctx): void {
  land(c, 0, W, front, H, ramp(c, 0, FEET - 8, 0, H, [[0, LOOK.dusk[0]], [0.35, '#223029'], [1, LOOK.dusk[1]]]));
}

function mixed(a: string, b: string, t: number): string {
  const [p, q] = [a, b].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
