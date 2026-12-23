// The painting behind the lake-year figure (lake.ts): Lake Washington cut
// open from shore to shore, its water colored by temperature, with the season
// in the sky over it. A buoy hangs a string of thermometers down the middle,
// and the temperature line is drawn from that string, in the water it
// measures, so the lake and its chart share one depth scale.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, land, mix, quiet, ramp, shape, sweep, trace, wander } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';

export const W = 400;
export const H = 348;
export const TOP = 100;
export const DEEP = 65; // m
/** Drawing units per meter down, and the buoy's place. */
export const PM = 3.25;
export const BUOY = 206;
/** Where a depth and a temperature fall in the drawing. */
export const Y = (z: number) => TOP + z * PM;
export const T = (celsius: number) => BUOY + (celsius - 4) * 8;

const uneven = wander(61, 26, 0.5);

/** How deep the lake is at `x`, meters: steep sides, as Lake Washington's are, and a flat floor. */
export function floorAt(x: number): number {
  const rise = (d: number, w: number) => 1 - (1 - Math.max(0, Math.min(1, d / w))) ** 2.3;
  const bump = 1 - 0.025 * (1 + uneven(x)) * Math.min(1, Math.abs(x - BUOY) / 60);
  return DEEP * Math.min(rise(x - 15, 96), rise(395 - x, 74)) * bump;
}

const HEAT: readonly (readonly [number, string])[] = [
  [5.5, mix6(COL.cold, '#10386a', 0.55)], [8.5, mix6(COL.cold, '#10386a', 0.18)], [11, '#86bfdd'], [13.5, '#cfdcc2'], [15.5, '#f0cf8d'], [18.5, '#e89b52'], [22, COL.warm], [24, mix6(COL.warm, '#a83a1a', 0.4)],
];

function mix6(a: string, b: string, t: number): string {
  return `#${mix(a, b, t).match(/\d+/g)!.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
}

/** The water's color at a temperature: blue for cold and orange for warm, pale between, so the change of layer shows as a band of its own. */
export function heat(t: number): string {
  if (t <= HEAT[0][0]) return HEAT[0][1];
  for (let i = 1; i < HEAT.length; i++) {
    const [a, b] = [HEAT[i - 1], HEAT[i]];
    if (t <= b[0]) return mix6(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
  }
  return HEAT[HEAT.length - 1][1];
}

export interface Lake {
  month: number;
  wind: number;
  /** Depth of the stirred layer, meters. */
  mixed: number;
  /** Temperature at a depth. */
  temp: (z: number) => number;
  /** How far the stirred water has turned. */
  turn: number;
}

/** A color that goes round with the year, from its value in the middle of winter, spring, summer and autumn. */
function season(month: number, four: readonly [string, string, string, string]): string {
  const x = (((month - 0.5) / 3) % 4 + 4) % 4;
  const i = Math.floor(x);
  const k = x - i;
  return mix6(four[i], four[(i + 1) % 4], k * k * (3 - 2 * k));
}

function sky(c: Ctx, l: Lake) {
  const summer = (1 + Math.cos(((l.month - 5.8) / 6) * Math.PI)) / 2; // 0 midwinter to 1 midsummer
  const high = season(l.month, ['#2b3557', '#24587a', '#125f86', '#3b3a62']);
  const low = season(l.month, ['#c9a5a8', '#cfe0c6', '#f6dfa4', '#f2a36c']);
  c.fillStyle = ramp(c, 0, 0, 0, 92, [[0, high], [0.55, season(l.month, ['#75688c', '#74aeb0', '#58a0a8', '#a05c74'])], [1, low]]);
  c.fillRect(0, 0, W, TOP + 2);
  const sy = 66 - 38 * summer;
  glow(c, 338, sy, 90, '#fff0c0', 0.5 + 0.35 * summer);
  c.fillStyle = mix('#f7dccb', '#fff3c4', summer);
  c.beginPath();
  c.arc(338, sy, 14, 0, 7);
  c.fill();
  // The mountains: snow well down them in winter, on the summits alone in summer.
  const rock = season(l.month, ['#5d6690', '#5c7596', '#4e7a92', '#6b5f88']);
  const snowline = 0.8 - 0.5 * Math.min(1, summer * 1.25);
  for (const [px, h, half] of [[72, 22, 46], [20, 27, 60], [122, 28, 52], [172, 17, 40], [356, 24, 58], [398, 31, 50], [262, 45, 104]] as const) {
    const foot = 91;
    const peak = foot - h;
    const big = h > 40;
    // A shoulder on each side, higher on one than the other, so no two match.
    const [ls, rs] = [0.46 + ((px * 7) % 10) / 60, 0.42 + ((px * 3) % 10) / 50];
    const outline: [number, number][] = [[px - half, foot], [px - half * ls, foot - h * 0.5], [px - half * 0.14, peak + (big ? 1.5 : h * 0.2)], [px - (big ? 5 : 0), peak], [px + (big ? 6 : 2), peak + 0.8], [px + half * 0.16, peak + (big ? 5 : h * 0.24)], [px + half * rs, foot - h * 0.46], [px + half, foot]];
    shape(c, outline, big ? rock : mix(rock, '#22344a', 0.16));
    c.save();
    trace(c, outline);
    c.clip();
    // Snow with a ragged lower edge, bright toward the sun.
    const down = h * snowline * (big ? 1.05 : 0.8);
    const teeth: [number, number][] = [];
    for (let i = 0; i <= 16; i++) teeth.push([px + half - (i / 8) * half, peak + down * (i % 2 ? 1.16 : 0.72) + ((i * 7) % 5) * 0.5]);
    shape(c, [[px - half, peak - 2], [px + half, peak - 2], ...teeth], mix('#f4f2f2', '#8b97bd', 0.42));
    shape(c, [[px, peak - 2], [px + half, peak - 2], ...teeth.filter(([x]) => x > px + half * 0.05), [px + half * 0.05, peak + down], [px - half * 0.03, peak + down * 0.5]], '#fbf6ee');
    c.restore();
  }
  // Mountains behind haze, so the season reads and the peaks do not shout.
  quiet(c, 0, 34, W, 66, low, 0.42, 36);
  const hill = wander(9, 48, 0.4);
  land(c, 0, W, (x) => 83 - hill(x) * 4, TOP, season(l.month, ['#3c4d5e', '#3f6a5c', '#2f6655', '#4a5358']));
  // The far shore: firs all year, and broad-leaved trees that turn with it.
  const rng = makeRng(26);
  const leaf = season(l.month, ['#7a6470', '#a9c25c', '#5f9a45', '#e58a35']);
  const lean = l.wind * 0.28;
  for (let x = -3; x < W + 5; x += 5.5 + rng() * 6) {
    const h = 7 + rng() * 9;
    const y = 95;
    if (rng() > 0.42) shape(c, [[x - h * 0.24, y], [x + lean * 0.5, y - h], [x + h * 0.24, y]], mix('#3a5c50', '#48685e', rng()));
    else {
      c.fillStyle = mix(leaf, rng() > 0.5 ? '#2c3a2a' : '#fff0c0', 0.1 * rng());
      c.beginPath();
      c.ellipse(x + lean * 0.3, y - h * 0.48, h * 0.3, h * 0.42, lean * 0.05, 0, 7);
      c.fill();
    }
  }
}

/** The wind over the lake, and the lake's surface running back to the far shore. */
function gusts(c: Ctx, l: Lake) {
  // Wind: long strokes that lengthen and gather as it rises.
  c.lineCap = 'round';
  const gust = makeRng(3);
  for (let i = 0; i < l.wind; i++) {
    const y = 64 + ((i * 11) % 25) + gust() * 3;
    const len = 22 + l.wind * 6 * (0.5 + gust() * 0.6);
    const x = ((gust() * 520 + l.turn * (18 + l.wind * 4)) % 540) - 90;
    c.strokeStyle = fade('#f6fbf0', 0.34 + 0.24 * gust());
    c.lineWidth = 1 + gust() * 0.7;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len, y);
    c.quadraticCurveTo(x + len + 9, y - 0.6, x + len + 8, y - 5);
    c.quadraticCurveTo(x + len + 5, y - 8, x + len + 2, y - 5);
    c.stroke();
  }
  // The lake's surface running back to that shore.
  c.fillStyle = ramp(c, 0, 94, 0, TOP + 2, [[0, mix('#e6d7b4', heat(l.temp(0)), 0.5)], [1, heat(l.temp(0))]]);
  c.fillRect(0, 94, W, TOP - 90);
}

/** The ground the lake lies in: gravel and clay left by the ice, dark with depth. */
function ground(c: Ctx) {
  c.beginPath();
  c.moveTo(-2, TOP - 5);
  c.lineTo(8, TOP - 5);
  for (let x = 12; x <= 397; x += 2) c.lineTo(x, x < 16 ? TOP - 3 : Y(floorAt(x)));
  c.lineTo(W + 2, TOP - 4);
  c.lineTo(W + 2, H);
  c.lineTo(-2, H);
  c.closePath();
  c.fillStyle = ramp(c, 0, TOP, 0, H, [[0, '#7d6a4c'], [0.4, '#54483c'], [0.8, '#2d2a2c'], [1, '#1b1b20']]);
  c.fill();
  c.save();
  c.clip();
  const rng = makeRng(12);
  const bend = wander(2, 60, 0.4);
  for (let i = 0; i < 9; i++) {
    const y = TOP + 6 + i * 28;
    c.strokeStyle = i % 2 ? 'rgba(240,214,160,0.07)' : 'rgba(10,10,14,0.1)';
    c.lineWidth = 6 + rng() * 6;
    c.beginPath();
    for (let x = -4; x <= W + 4; x += 8) (x < 0 ? c.moveTo : c.lineTo).call(c, x, y + bend(x + i * 50) * 6);
    c.stroke();
  }
  for (let i = 0; i < 170; i++) {
    c.fillStyle = rng() > 0.5 ? 'rgba(244,224,180,0.12)' : 'rgba(8,8,12,0.16)';
    c.beginPath();
    c.ellipse(rng() * W, TOP + rng() * (H - TOP), 0.7 + rng() * 2.2, 0.6 + rng() * 1.1, 0, 0, 7);
    c.fill();
  }
  c.restore();
  // Lit rim of the bed.
  c.beginPath();
  for (let x = 16; x <= 394; x += 2) (x === 16 ? c.moveTo : c.lineTo).call(c, x, Y(floorAt(x)));
  c.strokeStyle = 'rgba(246,222,170,0.75)';
  c.lineWidth = 1.5;
  c.stroke();
}

/** The surface's height at `x`, with the waves the wind raises. */
const waveAt = (x: number, l: Lake) => TOP + Math.sin(x / 7 - l.turn * 2.2) * l.wind * 0.16 + Math.sin(x / 3.1 + l.turn * 3) * l.wind * 0.05;

/** What lies over the water's color whatever the month: daylight dimming with depth, shafts of it, and motes hanging still. */
function depths(c: Ctx) {
  c.fillStyle = ramp(c, 0, TOP, 0, Y(DEEP), [[0, 'rgba(6,18,44,0)'], [0.25, 'rgba(6,18,44,0.05)'], [1, 'rgba(6,18,44,0.42)']]);
  c.fillRect(0, TOP, W, Y(DEEP) - TOP);
  for (const [x, wide, slant, a] of [[376, 15, 70, 0.2], [344, 9, 62, 0.16], [318, 20, 74, 0.13]] as const) {
    const down = 128;
    shape(c, [[x - wide / 2, TOP], [x + wide / 2, TOP], [x + wide - slant, TOP + down], [x - wide - slant, TOP + down]], ramp(c, 0, TOP, 0, TOP + down, [[0, fade('#fff6d8', a)], [1, fade('#fff6d8', 0)]]));
  }
  const rng = makeRng(33);
  for (let i = 0; i < 34; i++) {
    const z = rng() * DEEP;
    c.fillStyle = fade('#f2fbff', 0.16 + rng() * 0.26);
    c.beginPath();
    c.arc(rng() * W, Y(z), 0.5 + rng() * 0.7, 0, 7);
    c.fill();
  }
}

/** The water, from side to side of the drawing: the ground is laid over it afterward, which cuts it to the lake's shape. */
function water(c: Ctx, s: Stage, l: Lake) {
  const top: [number, number][] = [];
  for (let x = 12; x <= 398; x += 3) top.push([x, waveAt(x, l)]);
  const g = c.createLinearGradient(0, TOP, 0, Y(DEEP));
  for (let i = 0; i <= 26; i++) g.addColorStop(i / 26, heat(l.temp((i / 26) * DEEP)));
  shape(c, [...top, [398, TOP + 6], [12, TOP + 6]], heat(l.temp(0)));
  c.fillStyle = g;
  c.fillRect(0, TOP + 3, W, Y(DEEP) - TOP);
  s.still(c, 'depths', depths, { box: [0, TOP, W, Y(DEEP) - TOP] });
  stirring(c, l);
  trace(c, top);
  c.strokeStyle = fade('#fff8e2', 0.95);
  c.lineWidth = 1.6;
  c.stroke();
}

/** The water turning over, as far down as the wind reaches. */
function stirring(c: Ctx, l: Lake) {
  const deep = Math.min(l.mixed, DEEP) * PM;
  if (deep < 6) return;
  const n = Math.max(3, Math.round(370 / Math.max(46, deep * 0.9)));
  const w = 372 / n;
  const strength = Math.min(1, 0.25 + l.wind * 0.12);
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = 16 + (i + 0.5) * w;
    const y = TOP + deep / 2;
    const way = i % 2 ? 1 : -1;
    const rings = deep > 60 ? [1, 0.68, 0.36] : [1, 0.5];
    rings.forEach((k, r) => {
      const rx = w * 0.46 * k;
      const ry = deep * 0.42 * k;
      const around = Math.PI * (rx + ry);
      c.setLineDash([around * 0.36, around * 0.14]);
      c.lineDashOffset = -way * (l.turn * 14 + r * 23 + i * 31);
      c.strokeStyle = fade('#fffbe8', (0.55 - 0.13 * r) * strength);
      c.lineWidth = Math.min(2.2, 1 + deep / 90);
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.stroke();
    });
    // Which way it turns.
    c.setLineDash([]);
    const s = Math.min(4.5, 2.4 + deep / 60);
    for (const at of [-Math.PI / 2, Math.PI / 2]) {
      const [px, py] = [x + Math.cos(at) * w * 0.46, y + Math.sin(at) * deep * 0.42];
      const dir = way * (at < 0 ? 1 : -1);
      c.strokeStyle = fade('#fffbe8', 0.85 * strength);
      c.beginPath();
      c.moveTo(px - dir * s, py - s);
      c.lineTo(px, py);
      c.lineTo(px - dir * s, py + s);
      c.stroke();
    }
  }
  c.setLineDash([]);
}

/** The buoy, its string of thermometers, and the temperature line drawn from it. */
function profile(c: Ctx, l: Lake) {
  // The scale: a faint line down the water at each 5 degrees.
  for (const t of [5, 10, 15, 20]) {
    c.fillStyle = 'rgba(255,250,232,0.3)';
    c.fillRect(T(t) - 0.4, TOP + 3, 0.8, Y(Math.min(DEEP, floorAt(T(t)))) - TOP - 3);
    c.fillStyle = 'rgba(255,250,232,0.85)';
    c.fillRect(T(t) - 0.6, Y(floorAt(T(t))), 1.2, 6);
  }
  const line: [number, number][] = [];
  for (let z = 0; z <= DEEP; z += 1) line.push([T(l.temp(z)), Y(z)]);
  shape(c, [[BUOY, TOP], ...line, [BUOY, Y(DEEP)]], 'rgba(12,22,38,0.3)');
  for (let z = 0; z <= DEEP; z += 5) {
    c.fillStyle = 'rgba(255,250,232,0.55)';
    c.fillRect(BUOY, Y(z) - 0.5, T(l.temp(z)) - BUOY, 1);
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  sweep(c, line);
  c.strokeStyle = 'rgba(12,20,34,0.75)';
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = '#fffbea';
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#10202e';
  c.fillRect(BUOY - 0.9, TOP - 2, 1.8, Y(DEEP) - TOP);
  for (let z = 0; z <= DEEP; z += 5) {
    c.beginPath();
    c.arc(BUOY, Y(z), 3.1, 0, 7);
    c.fillStyle = heat(l.temp(z));
    c.fill();
    c.strokeStyle = '#fffbea';
    c.lineWidth = 1.2;
    c.stroke();
  }
  // The buoy itself, rocking with the waves.
  c.save();
  c.translate(BUOY, waveAt(BUOY, l) - 1);
  c.rotate(Math.sin(l.turn * 1.7) * l.wind * 0.012 + l.wind * 0.008);
  c.fillStyle = '#f3c23c';
  c.beginPath();
  c.roundRect(-9, -5, 18, 8, 3);
  c.fill();
  c.fillStyle = '#c98a1e';
  c.fillRect(-9, 0, 18, 2);
  c.strokeStyle = '#2a2a30';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-5, -5);
  c.lineTo(0, -19);
  c.lineTo(5, -5);
  c.moveTo(-2.7, -11.5);
  c.lineTo(2.7, -11.5);
  c.stroke();
  c.fillStyle = '#fff3b8';
  c.beginPath();
  c.arc(0, -20.5, 2.2, 0, 7);
  c.fill();
  c.restore();
}

export function paintLake(c: Ctx, s: Stage, l: Lake): void {
  // The sky changes slowly enough to repaint six times a month, not at every step.
  s.still(c, 'sky', (k) => sky(k, l), { key: `${Math.round(l.month * 6)} ${l.wind}`, box: [0, 0, W, TOP] });
  gusts(c, l);
  water(c, s, l);
  s.still(c, 'ground', ground, { box: [0, TOP - 6, W, H - TOP + 6] });
  profile(c, l);
}
