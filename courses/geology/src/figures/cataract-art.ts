// The painting behind the cataract figure (floods.ts): a coulee at dusk, cut
// open along its floor. The front of the cut is black basalt in columns; the
// flood runs over it from the left, glowing where the low sun comes through,
// and falls off the lip. Behind the cut stands the canyon's far wall, which
// is only seen where the falls have already cut the near rock away.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, land, mix, quiet, ramp, shape, stars, sweep, trace, wander } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';

export const W = 400;
export const H = 330;
/** The plateau's top, and the canyon floor 120 m below it. */
export const TOP = 152;
export const FLOOR = 252;
export const M = (FLOOR - TOP) / 120; // px per metre
/** Where the falls began, and px per kilometre along the coulee. */
export const START = 334;
export const KM = 22;
const HORIZON = 130;
/** Width of a basalt column in the drawing. */
const COLW = 10;

const C = {
  night: '#1b2140', violet: '#465480', rose: '#b98079', ember: '#ec9a62', gold: '#ffd28a',
  rock: '#312b33', rockLit: '#6a5a5c', rockDark: '#17141c', rust: '#7d4436',
  deep: '#123a56', foam: '#f3f4ee',
};
const WATER = COL.water;

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, HORIZON + 4, [[0, C.night], [0.42, C.violet], [0.72, C.rose], [0.9, C.ember], [1, C.gold]]);
  c.fillRect(0, 0, W, FLOOR);
  stars(c, W, 80, 22, '#fff3dc', 9);
  glow(c, 352, HORIZON - 12, 150, C.ember, 0.75, 0.75);
  // Long flat bars of cloud, lit from under.
  const rng = makeRng(31);
  for (let i = 0; i < 7; i++) {
    const y = 58 + i * 9.8 + rng() * 4;
    const x = rng() * W;
    const len = 34 + rng() * 95;
    const t = (y - 50) / 80;
    c.fillStyle = mix(C.violet, C.gold, t * 0.9, 0.2 + 0.3 * t);
    c.beginPath();
    c.ellipse(x, y, len, 0.8 + rng() * 1.7, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = '#ffe9b8';
  c.beginPath();
  c.arc(352, HORIZON - 15, 17, 0, 7);
  c.fill();
  // Flat-topped country on the skyline.
  const mesa = (seed: number, base: number, h: number, step: number) => {
    const n = wander(seed, step, 0.2);
    return (x: number) => base - h * Math.max(0, Math.min(1, n(x) * 3.2 + 0.4)) - n(x * 4) * 0.8;
  };
  land(c, 0, W, mesa(4, HORIZON, 11, 46), FLOOR, mix(C.rose, C.violet, 0.35));
  land(c, 0, W, mesa(12, HORIZON + 3, 8, 34), FLOOR, mix(C.violet, C.night, 0.3));
}

/** The low country the falls first dropped into, running back to the horizon: dry, or a sheet of flood. */
function lowland(c: Ctx, wet: number) {
  c.fillStyle = ramp(c, 0, HORIZON + 3, 0, FLOOR, [[0, mix(C.rose, C.gold, 0.35)], [0.12, mix(C.violet, C.rose, 0.5)], [0.6, '#2f2436'], [1, '#1d1826']]);
  c.fillRect(0, HORIZON + 3, W, FLOOR - HORIZON);
  if (!wet) return;
  c.globalAlpha = Math.min(1, wet * 2.5);
  c.fillStyle = ramp(c, 0, HORIZON + 3, 0, FLOOR, [[0, C.gold], [0.14, mix(WATER, C.ember, 0.5)], [0.5, WATER], [1, mix(WATER, C.deep, 0.6)]]);
  c.fillRect(0, HORIZON + 3, W, FLOOR - HORIZON);
  // The sun's path over the water.
  const rng = makeRng(8);
  for (let i = 0; i < 90; i++) {
    const u = rng() ** 1.5;
    const y = HORIZON + 5 + u * 95;
    const half = 5 + u * 40;
    c.fillStyle = fade('#ffe3ad', 0.65 * (1 - u) + 0.08);
    c.fillRect(352 + (rng() + rng() - 1) * half - 4 - u * 5, y, 5 + u * 14, 0.7 + u * 1.2);
  }
  c.globalAlpha = 1;
}

/** The canyon's far wall, hazy with distance, columns and all. */
function farWall(c: Ctx) {
  const top = wander(3, 40, 0.4);
  const y0 = (x: number) => 143 + top(x) * 2;
  const base = 228;
  shape(c, [[-2, 137], [START - 40, 136], [START - 12, 137.5], [START + 9, 147], [START - 4, 150], [-2, 150]], mix(C.violet, C.night, 0.45));
  land(c, 0, START, y0, base + 14, ramp(c, 0, 140, 0, base, [[0, '#7c5263'], [0.35, '#57405a'], [1, '#33304a']]));
  const rng = makeRng(17);
  for (let k = 0; k < 3; k++) {
    const a = 143 + k * 28;
    for (let x = 0; x < START + 6; x += 5 + rng() * 4) {
      const lit = rng();
      c.strokeStyle = lit > 0.62 ? fade('#e89a78', 0.17 - k * 0.04) : fade('#1f1b30', 0.22);
      c.lineWidth = 0.6 + rng();
      c.beginPath();
      c.moveTo(x, a + 3 + rng() * 5);
      c.lineTo(x + rng() - 0.5, a + 24 - rng() * 4);
      c.stroke();
    }
    c.fillStyle = fade('#1f1b30', 0.4);
    for (let x = 0; x < START + 6; x += 6) c.fillRect(x, a + 26 + rng() * 2, 7, 1.6);
  }
  // The end of the wall turns the corner where the falls began, and takes the sun.
  shape(c, [[START - 4, 142], [START + 9, 147], [START + 13, 232], [START - 4, 236]], ramp(c, START - 4, 0, START + 13, 0, [[0, '#8a5560'], [1, '#d8815c']]));
  for (let x = START - 1; x < START + 11; x += 3) {
    c.strokeStyle = fade('#4a2c40', 0.55);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(x, 146 + (x - START) * 0.4);
    c.lineTo(x + 2, 232);
    c.stroke();
  }
  // Broken rock at its foot, then the floor coming toward us.
  const scree = wander(23, 16, 0.6);
  land(c, 0, START + 16, (x) => 224 + scree(x) * 6, FLOOR, '#2a2438');
  c.fillStyle = ramp(c, 0, 234, 0, FLOOR, [[0, '#2e273a'], [1, '#1b1722']]);
  c.fillRect(0, 236, START + 40, FLOOR - 236);
}

/** Two lava flows stand above the canyon floor. */
const FLOW = (FLOOR - TOP) / 2;
const uneven = wander(41, 26, 0.5);

/** The front of the cut: lava flows in columns, black where they face us, fading into the dark under the floor. */
function rock(c: Ctx) {
  const rng = makeRng(1846);
  c.fillStyle = C.rockDark;
  c.fillRect(0, TOP, W, H - TOP);
  for (let k = 3; k >= 0; k--) {
    const top = (x: number) => TOP + k * FLOW + (k % 2 || !k ? uneven(x + k * 90) * (k ? 2.4 : 0.5) : 0);
    // Columns stand in the lower two thirds of a flow, in bundles that catch the light differently.
    const shade = wander(60 + k, 22, 0.7);
    for (let i = -1; i <= W / COLW + 1; i++) {
      const x = START - (Math.ceil(START / COLW) - i) * COLW;
      const v = Math.max(0, Math.min(1, 0.45 + shade(x) * 0.55 + (rng() - 0.5) * 0.35));
      const y0 = top(x) + FLOW * (0.26 + 0.07 * Math.sin(i * 0.9));
      const y1 = TOP + (k + 1) * FLOW + 3;
      const split = 0.5 + rng() * 0.22;
      // Two faces of the prism: one turned to the sun, one away.
      c.fillStyle = ramp(c, 0, y0, 0, y1, [[0, mix(C.rock, C.rockLit, v * 0.8)], [1, mix(C.rockDark, C.rockLit, v * 0.4)]]);
      c.fillRect(x, y0, COLW + 0.3, y1 - y0);
      c.fillStyle = fade(C.rockDark, 0.42 - v * 0.14);
      c.fillRect(x + COLW * split, y0, COLW * (1 - split) + 0.3, y1 - y0);
      c.fillStyle = fade('#e0a184', 0.05 + v * v * 0.24);
      c.fillRect(x + COLW * split - 0.9, y0 + 1.5, 0.9, y1 - y0 - 2);
      c.fillStyle = fade('#0b090f', 0.75);
      c.fillRect(x - 0.35, y0, 0.8, y1 - y0);
      if (rng() > 0.68) {
        const jy = y0 + 6 + rng() * (y1 - y0 - 10);
        c.strokeStyle = fade('#0b090f', 0.75);
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(x + 0.4, jy);
        c.lineTo(x + COLW * split, jy + 1.5);
        c.lineTo(x + COLW - 0.4, jy);
        c.stroke();
      }
    }
    // The upper third cooled faster: thin columns, fanned and broken.
    for (let x = -4; x < W + 4; x += 4.6) {
      const lean = Math.sin(x / 19 + k * 2) * 5;
      const v = rng();
      c.strokeStyle = v > 0.8 ? fade('#a3786c', 0.28) : mix(C.rockDark, C.rockLit, 0.2 + v * 0.5, 0.75);
      c.lineWidth = 1 + rng() * 1.3;
      c.beginPath();
      c.moveTo(x + lean, top(x) + 3);
      c.quadraticCurveTo(x + lean * 0.4, top(x) + FLOW * 0.2, x, top(x) + FLOW * (0.3 + rng() * 0.06));
      c.stroke();
    }
    // The bubbly, rusted top of the flow, where the next one ran over it.
    for (let x = 0; x < W; x += 1.7) {
      c.fillStyle = mix(C.rockDark, C.rust, 0.4 + rng() * 0.4);
      c.beginPath();
      c.ellipse(x, top(x) + 1.2 + rng() * 2.4, 1 + rng() * 2, 0.7 + rng() * 1.1, 0, 0, 7);
      c.fill();
    }
  }
  quiet(c, 0, TOP, W, H - TOP, C.rock, 0.2);
  const y = (at: number) => (at - TOP) / (H - TOP);
  c.fillStyle = ramp(c, 0, TOP, 0, H, [[0, fade('#0e0b14', 0)], [y(FLOOR - 8), fade('#0e0b14', 0.12)], [y(FLOOR + 6), fade('#0e0b14', 0.5)], [y(FLOOR + 36), fade('#100d17', 0.93)], [1, '#100d17']]);
  c.fillRect(0, TOP, W, H - TOP);
}

export interface Flood {
  /** Metres of water over the lip. */
  depth: number;
  /** Kilometres the falls have cut back. */
  km: number;
  /** How far the water has run, in the drawing: moves the streaks along. */
  run: number;
  /** Whether the water is strong enough to pull columns out. */
  tearing: boolean;
}

/** Where the lip stands after `km` of cutting. */
export const lipAt = (km: number) => START - km * KM;

const LOW = [START, HORIZON, W - START, FLOOR - HORIZON] as const;

export function paintCataract(c: Ctx, s: Stage, f: Flood): void {
  const lip = lipAt(f.km);
  const wd = f.depth * M;
  const wet = Math.min(1, f.depth / 30);
  s.still(c, 'sky', sky, { box: [0, 0, W, FLOOR] });
  // Low country, seen only past the old cliff line; its flood fades in with the depth.
  c.save();
  c.beginPath();
  c.rect(START, 0, W, FLOOR);
  c.clip();
  s.still(c, 'low', (k) => lowland(k, 0), { box: LOW });
  if (wet) {
    c.globalAlpha = wet;
    s.still(c, 'lowwet', (k) => lowland(k, 1), { box: LOW });
    c.globalAlpha = 1;
  }
  c.restore();
  s.still(c, 'wall', farWall, { box: [0, HORIZON, START + 42, FLOOR - HORIZON] });

  // How many columns are gone, and how far the next one is leaning.
  const gone = Math.floor((START - lip) / COLW + 1e-6);
  const loose = (START - lip) / COLW - gone;
  const edge = START - gone * COLW;
  const tail = FLOOR - wd * 0.6;

  // The canyon's water behind the cut.
  if (wd > 0) {
    c.fillStyle = ramp(c, 0, Math.min(tail, 232) - 8, 0, FLOOR, [[0, mix(WATER, C.rose, 0.35, 0.75)], [1, mix(WATER, C.deep, 0.45, 0.95)]]);
    c.fillRect(edge - 16, tail - 5, START - edge + 18, FLOOR - tail + 5);
  }

  // The near rock, clipped to what is left of it, with a scoop worn at the foot of the falls.
  const pool = Math.min(9, wd * 0.12);
  const left: [number, number][] = [[-2, TOP], [edge - COLW, TOP], [edge - COLW, TOP + FLOW - 1], [edge - COLW * 0.3, TOP + FLOW], [edge - COLW * 0.5, TOP + FLOW * 1.45], [edge - COLW * 1.3, TOP + FLOW * 1.62], [edge - COLW * 1.6, FLOOR + 2],
    [edge + 14, FLOOR + pool], [edge + 44, FLOOR + pool * 0.5], [edge + 70, FLOOR]];
  c.save();
  trace(c, [...left, [Math.max(W, edge + 80) + 2, FLOOR], [W + 400, H], [-2, H]]);
  c.clip();
  s.still(c, 'rock', rock, { box: [0, TOP - 2, W, H - TOP + 2] });
  // Low sun along the cliff's face.
  c.fillStyle = ramp(c, edge - 74, 0, edge, 0, [[0, fade(C.ember, 0)], [0.7, fade(C.ember, 0.12)], [1, fade(C.gold, 0.36)]]);
  c.fillRect(edge - 74, TOP, 78, FLOOR - TOP);
  c.restore();
  c.strokeStyle = fade('#ffc48a', 0.85);
  c.lineWidth = 1.1;
  trace(c, left.slice(1, 7).map(([x, y]) => [x + 0.2, y]));
  c.stroke();
  c.strokeStyle = fade('#ffc48a', 0.4);
  trace(c, [[0, TOP], [edge - COLW, TOP]]);
  c.stroke();

  // The next column, prised loose at the crack behind it and leaning out over the drop.
  if (edge > 20) {
    c.save();
    c.translate(edge - 0.5, TOP + FLOW);
    c.rotate((f.km > 0 || f.tearing ? loose ** 1.5 : 0) * 0.55);
    column(c, -COLW + 0.5, -FLOW + 0.5, COLW, FLOW, true);
    c.restore();
  }

  if (wd > 0) flood(c, f, edge, wd, tail);
  boulders(c, gone, loose, edge, tail, wd);
  if (wd > 0) spray(c, f, edge, wd, tail);
}

/** One column of basalt on its own. */
function column(c: Ctx, x: number, y: number, w: number, h: number, lit: boolean) {
  c.fillStyle = ramp(c, x, 0, x + w, 0, [[0, '#241d26'], [0.55, '#544449'], [0.6, lit ? '#b97758' : '#3b3138'], [1, lit ? '#e39a68' : '#2c252d']]);
  c.beginPath();
  c.roundRect(x, y, w, h, 1);
  c.fill();
  c.strokeStyle = fade('#120e16', 0.7);
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(x + 0.5, y + h * 0.45);
  c.quadraticCurveTo(x + w / 2, y + h * 0.45 + 1.6, x + w - 0.5, y + h * 0.43);
  c.stroke();
}

/** The flood as a sheet of glass: over the plateau, off the lip, and away down the canyon. */
function flood(c: Ctx, f: Flood, lip: number, wd: number, tail: number) {
  const throwX = 10 + wd * 0.42; // how far out the water lands
  const S = TOP - wd;
  /** A stream at `q` of the way down through the flow (0 the surface, 1 the bed). */
  const stream = (q: number): [number, number][] => {
    const y0 = TOP - wd * (1 - q);
    const thin = 1 - q;
    const pts: [number, number][] = [[-4, y0], [Math.max(0, lip - 100), y0]];
    // Drawn down as it speeds up toward the lip.
    for (const [dx, k] of [[-66, 0.99], [-38, 0.94], [-16, 0.84], [2, 0.7]] as const) if (lip + dx > 6) pts.push([lip + dx, TOP - wd * thin * k]);
    const yl = TOP - wd * thin * 0.7;
    const hit = tail + (FLOOR - tail) * (0.16 + 0.62 * q);
    const lx = lip + throwX * (1 - q * 0.7) + 3;
    for (const u of [0.35, 0.6, 0.82, 1]) pts.push([lip + 2 + (lx - lip - 2) * (0.35 * u + 0.65 * u ** 0.6), yl + (hit - yl) * u ** 1.6]);
    const out = tail + (FLOOR - 1 - tail) * q;
    pts.push([lx + 14, hit + (out - hit) * 0.4], [lx + 44, out], [Math.max(W, lx + 60) + 20, out]);
    return pts;
  };
  const top = stream(0);
  const bed = stream(1);
  const body = () => {
    sweep(c, top);
    sweep(c, bed.slice().reverse(), true);
    c.closePath();
  };
  // The body of it: the sky's light at the top, dark at the bed.
  body();
  c.fillStyle = ramp(c, 0, S, 0, FLOOR, [
    [0, mix(WATER, '#ffc59a', 0.5, 0.9)], [Math.min(0.3, (0.16 * wd) / (FLOOR - S)), mix(WATER, '#9fd6e4', 0.35, 0.88)],
    [wd / (FLOOR - S), mix(WATER, C.deep, 0.55, 0.94)], [Math.min(0.99, wd / (FLOOR - S) + 0.05), mix(WATER, '#8fc6dc', 0.25, 0.8)], [1, mix(WATER, C.deep, 0.7, 0.93)],
  ]);
  c.fill();
  c.save();
  body();
  c.clip();
  // Sun through the curtain.
  glow(c, lip + throwX * 0.5, TOP - wd * 0.35, 62 + wd * 0.6, C.gold, 0.5, 0.9);
  glow(c, W, tail, 110, C.ember, 0.35, 0.5);
  // Broad bands of darker and lighter water, then fine bright threads, all running with the flow.
  const rng = makeRng(62);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const bands = Math.round(4 + wd * 0.09);
  const threads = Math.round(3 + wd * 0.12);
  for (let i = 0; i < bands + threads; i++) {
    const broad = i < bands;
    const q = broad ? (i + 0.5) / bands : ((i - bands) + 0.15 + rng() * 0.7) / threads;
    const [dash, gap] = broad ? [90 + rng() * 120, 50 + rng() * 90] : [40 + rng() * 110, 60 + rng() * 120];
    c.setLineDash([dash, gap]);
    c.lineDashOffset = -(f.run * (0.8 + 0.4 * rng()) + rng() * 300);
    sweep(c, stream(q));
    c.strokeStyle = broad ? (i % 2 ? fade(C.deep, 0.18) : mix('#bfe6ee', '#ffd8ac', 0.8 - q, 0.13)) : mix('#e2f3f3', '#ffe6c0', 0.8 - q, 0.7 - 0.35 * q);
    c.lineCap = broad ? 'butt' : 'round';
    c.lineWidth = broad ? Math.min(7, 1.5 + wd * 0.07) : 0.6 + rng() * 0.9;
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();
  // The surface catches the light.
  sweep(c, top);
  c.strokeStyle = fade('#ffe7c6', 0.9);
  c.lineWidth = 1.5;
  c.stroke();
}

/** Columns torn out and left lying down the canyon, one for each that has gone. */
function boulders(c: Ctx, gone: number, loose: number, edge: number, tail: number, wd: number) {
  for (let i = 0; i < gone; i++) {
    const rng = makeRng(500 + i * 13);
    const from = START - i * COLW;
    // Each lies a little way downstream of where it stood; the last one out is still falling into the pool.
    const x = Math.min(W - 8, from + 16 + rng() * 66);
    const size = 5 + rng() * 5;
    const len = 9 + rng() * 11;
    const y = FLOOR + 1 - size * 0.42;
    const last = i === gone - 1 && wd > 0;
    const u = last ? Math.min(1, 0.25 + loose * 1.6) : 1;
    c.save();
    c.translate(edge + 10 + (x - edge - 10) * u, last ? tail + (y - tail) * u : y);
    c.rotate((rng() - 0.5) * 0.7 + (last ? (1 - u) * 1.9 : 0));
    c.globalAlpha = wd > 0 && y > tail ? 0.82 : 1;
    column(c, -len / 2, -size / 2, len, size, rng() > 0.45);
    c.restore();
  }
}

/** Foam and mist where it lands: a heap of foam in three tones, dark under, lit on top. */
function spray(c: Ctx, f: Flood, lip: number, wd: number, tail: number) {
  const x = lip + 9 + wd * 0.42;
  const power = Math.min(1, wd / 60);
  const big = 0.4 + power * 0.85 + Math.max(0, wd - 50) * 0.008;
  glow(c, x + 12, tail - 12 - wd * 0.25, 40 + wd * 0.75, '#ffd6b0', 0.5 * power, 0.95);
  const heap = (color: string, seed: number, dx: number, dy: number, grow: number) => {
    const rng = makeRng(seed);
    c.fillStyle = color;
    for (let i = 0; i < 24; i++) {
      const u = i / 23; // from the foot of the curtain out down the canyon
      const h = Math.sin(Math.min(1, u * 3.4 + 0.2) * Math.PI * 0.5) * (1 - u) ** 1.4;
      const beat = Math.sin(f.run * 0.05 + i * 2.4 + seed) * 1.3;
      const r = (1.5 + 8 * h * (0.55 + 0.7 * rng())) * grow * big;
      const px = x - 10 * big + u * (34 + wd * 0.8) + dx;
      const py = tail + 4 - h * (22 * rng() + 4) * big - beat * h + dy;
      c.beginPath();
      c.ellipse(px, py, r * (1 + u * 1.6), r * (1 - u * 0.45), 0, 0, 7);
      c.fill();
    }
  };
  c.globalAlpha = 0.55 + 0.45 * power;
  heap(mix(WATER, C.foam, 0.45), 3, 2, 3, 1.18);
  heap(mix(WATER, C.foam, 0.8), 14, 0.5, 1, 0.95);
  heap('#fff1da', 25, 2.5, -1.6, 0.6);
  // Drops thrown clear.
  const rng = makeRng(7);
  for (let i = 0; i < 26; i++) {
    const a = -0.25 - rng() * 2.2;
    const r = (12 + rng() * (16 + wd * 0.4)) * big;
    c.fillStyle = fade('#fff1da', 0.35 + rng() * 0.6);
    c.beginPath();
    c.arc(x + 6 + Math.cos(a) * r, tail - 2 + Math.sin(a) * r * 0.85 + Math.sin(f.run * 0.04 + i) * 2, 0.5 + rng() * 1.1, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}
