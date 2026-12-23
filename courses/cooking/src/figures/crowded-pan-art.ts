// The painting for the crowded pan: a frying pan or a wok cut open down the
// middle, so the reader sees its back half, the food lying in it, the water
// under the food and the metal's cut edge colored by its temperature. Widths
// and pieces are to scale (a 28 cm pan is 300 units, a 36 cm wok 324; one
// piece in the half pan is about 7.5 g); water is drawn three times too deep and
// the metal twice too thick, so that they can be seen.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { flame, gouache, heat, steam, wall } from './look';

export const W = 400;
export const H = 388;
/** The inside of the pan's floor, the stove top, and the stove's front, where the chart is. */
export const FLOOR = 190;
export const HOB = 240;
export const FRONT = 252;
const CX = 186;

export interface Moment {
  /** Pan, °C, and the heat ramp's value for it. */
  pan: number;
  warmth: number;
  /** Grams of food put in, grams of water standing, steam in grams a minute. */
  load: number;
  water: number;
  steam: number;
  /** How much of its water the food has lost and how brown it is, 0 to 1. */
  dried: number;
  brown: number;
  /** Burner, watts. */
  power: number;
  /** Seconds of motion shown. */
  run: number;
}

interface Vessel { tilt: number; r: number; high: number; h: (u: number) => number; inv: (z: number) => number; area: number }
const FLAT = 0.785;
const PAN: Vessel = {
  tilt: 0.36, r: 150, high: 50, area: 380,
  h: (u) => { const k = Math.max(0, (u - FLAT) / (1 - FLAT)); return 50 * k ** 1.15; },
  inv: (z) => FLAT + (1 - FLAT) * (Math.max(0, z) / 50) ** (1 / 1.15),
};
const WOK: Vessel = { tilt: 0.27, r: 162, high: 78, area: 0, h: (u) => 78 * u ** 2.1, inv: (z) => (Math.max(0, z) / 78) ** (1 / 2.1) };

/** The cut edge from rim to rim, as points, at height `up` above the inside. */
function profile(v: Vessel, drop = 0): [number, number][] {
  return Array.from({ length: 61 }, (_, i) => {
    const u = -1 + i / 30;
    return [CX + v.r * u * (1 + (drop * 0.55) / v.r), FLOOR - v.h(Math.abs(u)) + drop * (1 - 0.3 * Math.abs(u) ** 4)];
  });
}
const line = (p: Path2D, pts: [number, number][]) => pts.forEach(([x, y]) => p.lineTo(x, y));

interface Piece { x: number; y: number; layer: number; turn: number; size: number; flip: number; tone: number }

/** Where each piece lies: the first layer spreads over the floor, the next ones heap on it. */
function pieces(v: Vessel, wok: boolean): Piece[] {
  const rng = makeRng(wok ? 16 : 10);
  const per = wok ? 17 : 20;
  const n = wok ? 62 : 60;
  const out: Piece[] = [];
  for (let l = 0; l * per < n; l++) {
    // Spread evenly over the half floor in rows, then put in an order that fills it evenly.
    const spots: [number, number][] = [];
    const rows = wok ? [5, 5, 4, 3] : [7, 6, 4, 3];
    rows.forEach((m, j) => {
      const d = 0.07 + j * 0.25;
      const half = Math.sqrt(1 - d * d) * (1 - 0.1 * l);
      for (let i = 0; i < m; i++) spots.push([((i + 0.5 + (j % 2) * 0.12) / m * 2 - 1) * half + (rng() - 0.5) * 0.08, d + (rng() - 0.5) * 0.07]);
    });
    const order = spots.map((s) => [rng(), s] as const).sort((a, b) => a[0] - b[0]);
    for (const [, [a, d]] of order.slice(0, Math.min(per, n - out.length))) {
      const reach = wok ? 0.56 + 0.07 * l : 0.75;
      const [x, back] = [a * reach, d * reach];
      const lift = wok ? 7 + l * 11 : 5 + l * 9;
      out.push({ x: CX + x * v.r, y: FLOOR - back * v.r * v.tilt - v.h(Math.min(1, Math.hypot(x, back))) * (wok ? 0.8 : 0) - lift, layer: l, turn: (rng() - 0.5) * (wok ? 3.6 : 2), size: (wok ? 1.05 : 0.9) + rng() * (wok ? 0.35 : 0.22), flip: rng() < 0.5 ? -1 : 1, tone: rng() });
    }
  }
  return out;
}

const path = (d: string) => new Path2D(d);

let shapes: Record<'slice' | 'gills' | 'skin' | 'leaf' | 'stalk' | 'vein', Path2D> | null = null;
/** A slice of mushroom and a leaf of bok choy, each about 36 units long, made when first painted (a test has no Path2D). */
const shapesOf = () => (shapes ??= {
  slice: path('M-18,2 C-19,-10 -9,-16 0,-16 C9,-16 19,-10 18,2 C17,7 10,7 6,4 C5,8 6,12 7,16 C3,19 -3,19 -7,16 C-6,12 -5,8 -6,4 C-10,7 -17,7 -18,2 Z'),
  gills: path('M-14.5,1 C-12,-4 -7,-5 -4,-3 L-5,3 C-9,5 -13,5 -14.5,1 Z M14.5,1 C12,-4 7,-5 4,-3 L5,3 C9,5 13,5 14.5,1 Z'),
  skin: path('M-18,1 C-18,-10 -9,-15.5 0,-15.5 C9,-15.5 18,-10 18,1'),
  leaf: path('M0,8 C-7,9 -10,4 -9,0 C-15,-1 -16,-8 -12,-11 C-14,-18 -8,-22 -4,-21 C-1,-26 6,-25 7,-20 C13,-20 15,-13 12,-9 C16,-5 13,1 9,1 C10,5 6,9 0,8 Z'),
  stalk: path('M-1.2,-17 C-2,-4 -4,2 -6,10 C-8,17 -7,23 -3,25 C1,27 6,26 8,21 C9,14 4,6 3,-2 C2,-8 1.4,-12 1.2,-17 Z'),
  vein: path('M0,-9 L-7,-14 M0,-9 L7,-15 M-1,-2 L-8,-5 M1,-2 L8,-5'),
});

function mushroom(c: Ctx, p: Piece, m: Moment): void {
  const s = shapesOf();
  // Only the bottom layer touches metal, so it browns first and most.
  const b = Math.max(0, m.brown * (1.15 - 0.3 * p.layer) - 0.15 * p.tone);
  const wet = Math.min(1, m.dried * 2.2) * (1 - Math.min(1, b));
  const flesh = shade(shade('#f3e8cf', '#b9ab95', wet * 0.8), '#c37b30', Math.min(1, b));
  const skin = shade(shade('#b98d5e', '#75624e', wet * 0.7), '#6e3414', Math.min(1, b));
  gouache(c, s.slice, flesh, 3, 0.3);
  c.fillStyle = shade(skin, flesh, 0.25);
  c.fill(s.gills);
  c.strokeStyle = skin;
  c.lineWidth = 3.4;
  c.stroke(s.skin);
  if (b > 0.35) { c.fillStyle = fade('#7d3d14', 0.5 * Math.min(1, b)); c.beginPath(); c.ellipse(-3, -8, 7, 3.6, 0.3, 0, 7); c.ellipse(2, 11, 3.2, 3.4, 0, 0, 7); c.fill(); }
}

function green(c: Ctx, p: Piece, m: Moment): void {
  const s = shapesOf();
  const b = Math.max(0, m.brown * 1.1 - 0.35 * p.tone);
  const dull = Math.min(1, m.water / 40) * m.dried;
  const leaf = shade(shade(p.tone > 0.5 ? '#5fa045' : '#3a7a38', '#6c7434', dull), '#6d5a22', Math.min(0.55, b * 0.55));
  gouache(c, s.leaf, leaf, 3.4, 0.38);
  c.strokeStyle = fade('#dfe9b4', 0.75);
  c.lineWidth = 1.5;
  c.stroke(s.vein);
  gouache(c, s.stalk, shade('#eef1cf', '#c3c08c', dull), 2.6, 0.26);
  if (b > 0.3) { c.strokeStyle = fade('#53280e', 0.85 * Math.min(1, b)); c.lineWidth = 3; c.beginPath(); c.arc(0, -10, 12, 3.6, 5.2); c.stroke(); }
}

/** A color part of the way to another, as #rrggbb. */
const shade = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => { const [p, q] = [a, b].map((h) => parseInt(h.slice(i, i + 2), 16)); return Math.round(p + (q - p) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, '0'); }).join('')}`;

/** Standing water's depth in the drawing: three times the true depth. */
function depth(grams: number, wok: boolean): number {
  if (grams < 1) return 0;
  // The pan's floor is 380 cm² and 1 cm is 10.7 units. The wok's bowl fills as a cap, whose depth goes about as the square root of what is in it.
  return wok ? 3 * 9 * Math.sqrt(grams / 340) * 0.62 : (grams / PAN.area) * 10.7 * 3;
}

export function painter(wok: boolean) {
  const v = wok ? WOK : PAN;
  const all = pieces(v, wok);
  const per = wok ? 900 / all.length : 15;
  return (c: Ctx, art: Stage, m: Moment): void => {
    art.still(c, 'kitchen', (k) => {
      wall(k, W, HOB);
    });
    const strong = Math.min(1, Math.log(m.power / 1000 + 0.2) / Math.log(20));
    const hot = heat(m.warmth);

    // The flame lights the wall round the pan, and nothing else does.
    glow(c, CX, HOB - 12, 150 + 70 * strong, '#e58a2e', 0.4 + 0.35 * strong, 0.62);
    c.fillStyle = '#20240f';
    c.fillRect(0, HOB, W, H - HOB);
    c.fillStyle = '#5a6136';
    c.fillRect(0, HOB, W, 1.6);

    // The burner, its grate, and tongues whose height is its power.
    const reach = wok ? 34 + 62 * strong : 74;
    const n = wok ? 7 + Math.round(6 * strong) : 11;
    c.fillStyle = '#14160a';
    c.beginPath(); c.roundRect(CX - reach - 10, HOB - 7, 2 * reach + 20, 8, 3); c.fill();
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * 2 - 1;
      const under = FLOOR + 10 - v.h(Math.min(1, (Math.abs(a) * reach) / v.r));
      const tall = Math.min(HOB - 7 - under + (wok ? 16 * strong : 0), (wok ? 15 + 52 * strong : 32)) * (0.86 + 0.14 * Math.sin(m.run * 9 + i * 2.3));
      flame(c, CX + a * reach, HOB - 6, tall, a * (4 + 13 * strong) + Math.sin(m.run * 7 + i) * 1.6);
    }

    // The far half of the pan: its inside, then the handle behind the rim.
    const rimY = FLOOR - v.high;
    const handle = path(wok ? `M${CX + v.r - 6},${rimY - 3} L${CX + v.r + 60},${rimY - 26} L${CX + v.r + 62},${rimY - 14} L${CX + v.r - 4},${rimY + 9} Z` : `M${CX + v.r - 8},${rimY - 1} C${CX + v.r + 20},${rimY - 12} ${CX + v.r + 40},${rimY - 15} ${W + 6},${rimY - 17} L${W + 6},${rimY - 4} C${CX + v.r + 40},${rimY - 2} ${CX + v.r + 20},${rimY + 4} ${CX + v.r - 4},${rimY + 12} Z`);
    gouache(c, handle, wok ? '#9a6a3c' : '#4b4238', 4, 0.42);
    const inside = new Path2D();
    inside.ellipse(CX, rimY, v.r, v.r * v.tilt, 0, Math.PI, 2 * Math.PI);
    line(inside, profile(v).reverse());
    inside.closePath();
    c.fillStyle = wok ? ramp(c, 0, rimY - v.r * v.tilt, 0, FLOOR, [[0, '#34322c'], [1, '#5b564b']]) : '#3d3a33';
    c.fill(inside);
    c.save();
    c.clip(inside);
    if (!wok) { c.fillStyle = '#5b564b'; c.beginPath(); c.ellipse(CX, FLOOR, v.r * FLAT, v.r * FLAT * v.tilt, 0, 0, 7); c.fill(); }
    // The metal warms from below.
    glow(c, CX, FLOOR, v.r * 1.05, hot, 0.2 + 0.45 * Math.max(0, m.warmth - 0.4), 0.42);
    c.restore();
    c.strokeStyle = '#a7a087';
    c.lineWidth = 2;
    c.beginPath(); c.ellipse(CX, rimY, v.r, v.r * v.tilt, 0, Math.PI, 2 * Math.PI); c.stroke();

    // Water: its surface behind the food, its cut face in front.
    const deep = depth(m.water, wok);
    const wide = v.r * v.inv(deep);
    if (deep > 0) {
      c.fillStyle = mix(COL.water, '#a9cfe0', 0.25, 0.85);
      c.beginPath(); c.ellipse(CX, FLOOR - deep, wide, wide * v.tilt, 0, Math.PI, 2 * Math.PI); c.fill();
    }

    // The food: whole pieces, far ones first. It shrinks as its water leaves.
    const count = Math.max(1, Math.round(m.load / per));
    const show = all.slice(0, count).sort((a, b) => a.layer - b.layer || a.y - b.y);
    const shrink = 1 - (wok ? 0.3 : 0.2) * m.dried;
    // Nothing hangs through the metal.
    const above = new Path2D();
    line(above, profile(v));
    above.lineTo(W, 0);
    above.lineTo(0, 0);
    above.closePath();
    c.save();
    c.clip(above);
    for (const p of show) {
      const settle = p.layer * (wok ? 11 : 9) * (1 - shrink) * 1.6;
      c.save();
      c.translate(p.x, p.y + settle);
      c.scale(p.size * shrink, p.size * shrink);
      c.fillStyle = fade('#17130b', 0.35);
      c.beginPath(); c.ellipse(3, 6, 18, 8, 0, 0, 7); c.fill();
      c.scale(p.flip, wok ? 0.8 : 0.66);
      c.rotate(p.turn);
      (wok ? green : mushroom)(c, p, m);
      c.restore();
    }
    c.restore();

    // The cut face of the water, with the bubbles of its boiling.
    if (deep > 0) {
      const face = new Path2D();
      face.moveTo(CX - wide, FLOOR - deep);
      line(face, profile(v).filter(([, y]) => y >= FLOOR - deep));
      face.lineTo(CX + wide, FLOOR - deep);
      face.closePath();
      c.fillStyle = fade(COL.water, 0.8);
      c.fill(face);
      c.save();
      c.clip(face);
      c.fillStyle = fade('#e6f3f5', 0.85);
      const bubbles = Math.round(Math.min(1, m.steam / 45) * 34);
      for (let i = 0; i < bubbles; i++) {
        const k = (i * 0.5698 + m.run * 0.9) % 1;
        c.beginPath(); c.arc(CX + (((i * 0.7549) % 1) * 2 - 1) * wide * 0.96, FLOOR - deep * k, 0.8 + 1.1 * k, 0, 7); c.fill();
      }
      c.restore();
      c.strokeStyle = '#cfe6ea';
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(CX - wide, FLOOR - deep); c.lineTo(CX + wide, FLOOR - deep); c.stroke();
    }

    // The cut edge of the metal, in the color of its heat.
    const metal = new Path2D();
    line(metal, profile(v));
    line(metal, profile(v, 9).reverse());
    metal.closePath();
    if (m.warmth > 0.5) glow(c, CX, FLOOR + 6, v.r * 0.95, hot, (m.warmth - 0.5) * 1.1, 0.24);
    gouache(c, metal, hot, 2.6, 0.32);
    c.strokeStyle = fade('#fff8dc', 0.7);
    c.lineWidth = 1.2;
    c.beginPath(); profile(v).forEach(([x, y]) => c.lineTo(x, y)); c.stroke();

    steam(c, CX - v.r * 0.6, CX + v.r * 0.6, FLOOR - 34, 120, Math.min(1, m.steam / 50), m.run);
  };
}
