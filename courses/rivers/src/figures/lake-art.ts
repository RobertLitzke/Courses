// The painting behind the lake-year figure (lake.ts): Lake Washington cut
// open from shore to shore, its water colored by temperature, with the season
// in the sky over it. A buoy hangs a string of thermometers down the middle,
// and the temperature line is drawn from that string, in the water it
// measures, so the lake and its chart share one depth scale.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, land, mix, quiet, ramp, shape, sweep, trace, wander } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import { INK, NIGHT, paintHachures } from './look';

export const W = 400;
export const H = 446;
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
  const high = season(l.month, ['#0b3040', '#0f4657', '#125468', '#123c4c']);
  const low = season(l.month, ['#8fa6ac', '#a9c4b6', '#cfcda4', '#c2a68c']);
  c.fillStyle = ramp(c, 0, 0, 0, 92, [[0, high], [0.55, season(l.month, ['#33596a', '#417f86', '#4f9294', '#53707a'])], [1, low]]);
  c.fillRect(0, 0, W, TOP + 2);
  const sy = 66 - 38 * summer;
  glow(c, 338, sy, 60, '#f6f0cf', 0.3 + 0.3 * summer);
  c.fillStyle = mix('#dfe6dc', '#fbf3cf', summer);
  c.beginPath();
  c.arc(338, sy, 11, 0, 7);
  c.fill();
  // The mountains: snow well down them in winter, on the summits alone in summer.
  const rock = season(l.month, ['#4c7480', '#54858d', '#4f868e', '#567680']);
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
  land(c, 0, W, (x) => 83 - hill(x) * 4, TOP, season(l.month, ['#2c5058', '#2d5f5c', '#2b625b', '#355558']));
  // The far shore: firs all year, and broad-leaved trees that turn with it.
  const rng = makeRng(26);
  const leaf = season(l.month, ['#5a7476', '#8bb07a', '#5b9470', '#c99a5c']);
  const lean = l.wind * 0.28;
  for (let x = -3; x < W + 5; x += 5.5 + rng() * 6) {
    const h = 7 + rng() * 9;
    const y = 95;
    if (rng() > 0.42) shape(c, [[x - h * 0.24, y], [x + lean * 0.5, y - h], [x + h * 0.24, y]], mix('#1d4a4b', '#275756', rng()));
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

/** The ground the lake lies in, quiet and dark with depth, its edge firm and hung with hachures. */
function ground(c: Ctx) {
  const edge = (x: number) => (x < 16 || x > 394 ? TOP - 4 : Y(floorAt(x)));
  c.beginPath();
  c.moveTo(-2, TOP - 5);
  for (let x = 0; x <= W; x += 2) c.lineTo(x, edge(x));
  c.lineTo(W + 2, TOP - 4);
  c.lineTo(W + 2, H);
  c.lineTo(-2, H);
  c.closePath();
  c.fillStyle = ramp(c, 0, TOP, 0, H, [[0, '#48605f'], [0.45, '#223f48'], [1, '#0b2c39']]);
  c.fill();
  paintHachures(c, edge, 18, 392, fade('#d8e6d8', 0.42), 5, 11);
  c.beginPath();
  for (let x = 0; x <= W; x += 2) c.lineTo(x, edge(x));
  c.strokeStyle = '#dbe8d6';
  c.lineWidth = 1.3;
  c.stroke();
}

/** The surface's height at `x`, with the waves the wind raises. */
const waveAt = (x: number, l: Lake) => TOP + Math.sin(x / 7 - l.turn * 2.2) * l.wind * 0.16 + Math.sin(x / 3.1 + l.turn * 3) * l.wind * 0.05;

/** Degrees to a step of wash: the water is laid in flat tints, each ending on a true temperature. */
export const STEP = 2;

/** The water, from side to side of the drawing: the ground is laid over it afterward, which cuts it to the lake's shape. */
function water(c: Ctx, l: Lake) {
  const top: [number, number][] = [];
  for (let x = 12; x <= 398; x += 3) top.push([x, waveAt(x, l)]);
  const band = (z: number) => Math.floor(l.temp(z) / STEP);
  const tone = (b: number) => heat(Math.max(5.5, (b + 0.5) * STEP));
  shape(c, [...top, [398, TOP + 6], [12, TOP + 6]], tone(band(0)));
  for (let z = 0; z < DEEP;) {
    const b = band(z);
    let end = z + 0.25;
    while (end < DEEP && band(end) === b) end += 0.25;
    c.fillStyle = tone(b);
    c.fillRect(0, z ? Y(z) : TOP + 3, W, Y(end) - Y(z) + (z ? 0.5 : -2.5));
    // Each wash dries darker along its own upper edge.
    if (z) for (const [h, a] of [[4, 0.1], [1.2, 0.3]]) { c.fillStyle = fade('#072632', a); c.fillRect(0, Y(z), W, h); }
    z = end;
  }
  c.fillStyle = ramp(c, 0, TOP, 0, Y(DEEP), [[0, 'rgba(7,38,50,0)'], [0.3, 'rgba(7,38,50,0.06)'], [1, 'rgba(7,38,50,0.34)']]);
  c.fillRect(0, TOP, W, Y(DEEP) - TOP);
  stirring(c, l);
  trace(c, top);
  c.strokeStyle = '#f4fbf4';
  c.lineWidth = 1.3;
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
      c.strokeStyle = fade(INK.cream, (0.55 - 0.13 * r) * strength);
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
      c.strokeStyle = fade(INK.cream, 0.85 * strength);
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
    c.fillStyle = 'rgba(240,247,236,0.3)';
    c.fillRect(T(t) - 0.4, TOP + 3, 0.8, Y(Math.min(DEEP, floorAt(T(t)))) - TOP - 3);
    c.fillStyle = 'rgba(240,247,236,0.85)';
    c.fillRect(T(t) - 0.6, Y(floorAt(T(t))), 1.2, 6);
  }
  const line: [number, number][] = [];
  for (let z = 0; z <= DEEP; z += 1) line.push([T(l.temp(z)), Y(z)]);
  shape(c, [[BUOY, TOP], ...line, [BUOY, Y(DEEP)]], 'rgba(12,22,38,0.3)');
  for (let z = 0; z <= DEEP; z += 5) {
    c.fillStyle = 'rgba(240,247,236,0.55)';
    c.fillRect(BUOY, Y(z) - 0.5, T(l.temp(z)) - BUOY, 1);
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  sweep(c, line);
  c.strokeStyle = 'rgba(12,20,34,0.75)';
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = INK.cream;
  c.lineWidth = 2.6;
  c.stroke();
  c.fillStyle = '#10202e';
  c.fillRect(BUOY - 0.9, TOP - 2, 1.8, Y(DEEP) - TOP);
  for (let z = 0; z <= DEEP; z += 5) {
    c.beginPath();
    c.arc(BUOY, Y(z), 3.1, 0, 7);
    c.fillStyle = heat(l.temp(z));
    c.fill();
    c.strokeStyle = INK.cream;
    c.lineWidth = 1.2;
    c.stroke();
  }
  // The buoy itself, rocking with the waves.
  c.save();
  c.translate(BUOY, waveAt(BUOY, l) - 1);
  c.rotate(Math.sin(l.turn * 1.7) * l.wind * 0.012 + l.wind * 0.008);
  c.fillStyle = NIGHT.flow;
  c.beginPath();
  c.roundRect(-9, -5, 18, 8, 3);
  c.fill();
  c.fillStyle = '#c56a3c';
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
  water(c, l);
  s.still(c, 'ground', ground, { box: [0, TOP - 6, W, H - TOP + 6] });
  profile(c, l);
}
