// The painting behind the creek and the well (baseflow.ts): a valley cut open.
// Every line of moving water is worth LINE liters a second, so the argument can
// be counted: the well takes lines that were on their way to the creek, and
// once it takes them all it takes the rest from the creek itself.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, land, mix, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import { dart, INK, NIGHT, paintHachures, wash, type Pt } from './look';

export const W = 400;
export const H = 430;
export const CREEK = 82;
export const WELL = 212;
/** The foot of the bank, the top of the banks and the rock under the aquifer. */
export const BANK = 106;
export const BANK_Y = 172;
export const ROCK = 276;
/** What one line of moving water stands for, L/s. */
export const LINE = 2.5;

/** The ground's surface at `x`. */
export const surface = (x: number) => (x < BANK ? BANK_Y : BANK_Y - 85 * ((x - BANK) / (W - BANK)) ** 1.3);

export interface Valley {
  weeks: number;
  pump: number;
  /** What the ground feeds this reach, L/s. */
  feeds: number;
  /** The creek's surface, and the water table at `x`. */
  level: number;
  table: (x: number) => number;
  /** How far the lines have run. */
  run: number;
}

const channel: Pt[] = Array.from({ length: 25 }, (_, i) => { const k = i / 24; return [58 + 48 * k, (1 - k) ** 2 * BANK_Y + 2 * k * (1 - k) * 230 + k * k * BANK_Y]; });
const channelAt = (x: number) => channel.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))[1];
const ground = (x: number) => (x <= BANK ? channelAt(Math.max(58, x)) : surface(x));

function sky(c: Ctx, weeks: number) {
  const dry = weeks / 16;
  c.fillStyle = ramp(c, 0, 0, 0, 180, [[0, '#0b3443'], [0.55, mix('#2f6b78', '#3f6a70', dry)], [1, mix('#8fb9b4', '#c9b58c', dry)]]);
  c.fillRect(0, 0, W, 200);
  const far = wander(12, 60, 0.4);
  land(c, 0, W, (x) => 112 - x * 0.09 - far(x) * 9, 210, mix('#4f818a', '#6d8480', dry));
}

function valley(c: Ctx) {
  // The hillside, firs along its top, and the rock wall across the creek.
  const rng = makeRng(9);
  for (let x = 128; x < W + 6; x += 7 + rng() * 9) {
    if (Math.abs(x - WELL) < 26) continue;
    const [y, h] = [surface(x) + 2, 9 + rng() * 13];
    for (const [a, b, k] of [[0.1, 0.62, 1], [0.4, 0.84, 0.75], [0.64, 1, 0.5]]) shape(c, [[x - h * 0.24 * k, y - h * a], [x, y - h * b], [x + h * 0.24 * k, y - h * a]], '#1d4a4b');
  }
  land(c, 58, W, ground, ROCK, ramp(c, 0, 90, 0, ROCK, [[0, '#59716a'], [1, '#3a5557']]), 1);
  const rock = ramp(c, 0, 90, 0, H, [[0, '#4a6064'], [0.4, '#28454e'], [1, '#0a2834']]);
  shape(c, [[-2, 84], [22, 88], [34, 96], [44, 130], [52, 150], [58, BANK_Y], [61, ROCK + 1], [W + 2, ROCK + 1], [W + 2, H], [-2, H]], rock);
}

function edges(c: Ctx) {
  paintHachures(c, ground, BANK + 4, W, fade('#e3efe0', 0.45), 6, 9);
  c.lineWidth = 1.3;
  c.strokeStyle = '#dbe8d6';
  c.beginPath();
  for (const [x, y] of [[-2, 84], [22, 88], [34, 96], [44, 130], [52, 150]] as Pt[]) c.lineTo(x, y);
  for (const p of channel) c.lineTo(...p);
  for (let x = BANK; x <= W + 2; x += 4) c.lineTo(x, surface(x));
  c.stroke();
  c.strokeStyle = fade('#dbe8d6', 0.5);
  c.beginPath();
  c.moveTo(61, ROCK);
  c.lineTo(W, ROCK);
  c.stroke();
}

// ---- The lines --------------------------------------------------------------------------------

interface Line { pts: Pt[]; color: string; k: number }
/** How many lines of LINE liters a second, at least one for any flow worth naming. */
export const lineCount = (flow: number) => (flow < 0.5 ? 0 : Math.max(1, Math.round(flow / LINE)));

const bend = (a: Pt, m: Pt, b: Pt, n = 12): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * m[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * m[1] + k * k * b[1]]; });

export function linesOf(v: Valley): Line[] {
  const out: Line[] = [];
  const net = v.feeds - v.pump;
  const toCreek = lineCount(net);
  const total = Math.max(toCreek, lineCount(v.feeds));
  const toWell = total - toCreek;
  const fromCreek = lineCount(-net);
  const y = (x: number, lane: number) => { const top = v.table(x) + 8; return top + lane * (ROCK - 7 - top); };
  const place = (i: number, n: number) => (i + 0.5) / n;
  for (let i = 0; i < total; i++) {
    const lane = place(i, total);
    // The well stands open near the rock, so it takes the deep water first; what passes above it goes on to the creek.
    const taken = i >= total - toWell;
    const stop = taken ? WELL + 26 : BANK + 26;
    const pts: Pt[] = [];
    for (let x = W + 14; x > stop; x -= 6) pts.push([x, y(Math.min(x, W), lane)]);
    const last = pts[pts.length - 1];
    if (taken) pts.push(...bend(last, [WELL + 14, last[1]], [WELL + 5, 240 + 30 * lane]));
    else pts.push(...bend(last, [BANK + 6, Math.max(214, last[1] - 6)], [CREEK + 14 - lane * 10, channelAt(CREEK + 14 - lane * 10) - 1]));
    out.push({ pts, color: NIGHT_GROUND, k: i });
  }
  for (let i = 0; i < fromCreek; i++) {
    const lane = place(i, fromCreek);
    const x0 = CREEK - 4 + lane * 18;
    out.push({ pts: [...bend([x0, channelAt(x0) - 3], [x0 + 12, 234 + lane * 12], [x0 + 44, 246 + lane * 14]), ...bend([x0 + 46, 246 + lane * 14], [WELL - 30, 250 + lane * 16], [WELL - 5, 242 + lane * 28])], color: NIGHT.water, k: i + 5 });
  }
  return out;
}
export const NIGHT_GROUND = '#8fe6d2';

function strands(c: Ctx, v: Valley) {
  for (const l of linesOf(v)) {
    c.lineWidth = 0.9;
    c.strokeStyle = fade(l.color, 0.4);
    c.beginPath();
    for (const p of l.pts) c.lineTo(...p);
    c.stroke();
    const at = [0];
    for (let i = 1; i < l.pts.length; i++) at.push(at[i - 1] + Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]));
    const long = at[at.length - 1];
    const on = (d: number): Pt => { let i = 1; while (i < at.length - 1 && at[i] < d) i++; const k = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1))); return [l.pts[i - 1][0] + (l.pts[i][0] - l.pts[i - 1][0]) * k, l.pts[i - 1][1] + (l.pts[i][1] - l.pts[i - 1][1]) * k]; };
    for (let d = (v.run + l.k * 41) % 92; d < long; d += 92) {
      dart(c, [24, 20, 16, 12, 8, 4, 0].map((b) => on(Math.max(0, d - b))), l.color, Math.min(1, (long - d) / 10 + 0.3), 2.6);
      const [p, q] = [on(d), on(Math.max(0, d - 3))];
      const a = Math.atan2(p[1] - q[1], p[0] - q[0]);
      shape(c, [[p[0] + Math.cos(a) * 4, p[1] + Math.sin(a) * 4], [p[0] + Math.cos(a + 2.3) * 3.6, p[1] + Math.sin(a + 2.3) * 3.6], [p[0] + Math.cos(a - 2.3) * 3.6, p[1] + Math.sin(a - 2.3) * 3.6]], l.color);
    }
  }
}

export function paintValley(c: Ctx, art: Stage, v: Valley): void {
  art.still(c, 'sky', (k) => sky(k, v.weeks), { key: v.weeks, box: [0, 0, W, 212] });
  art.still(c, 'valley', valley, { box: [0, 60, W, H - 60] });
  // The full ground under the water table, in two flat steps; the creek stands at the same level.
  const top: Pt[] = [[58, v.level], [BANK, v.level]];
  for (let x = BANK + 4; x <= W; x += 4) top.push([x, v.table(x)]);
  c.save();
  c.beginPath();
  for (const p of channel) c.lineTo(...p);
  for (let x = BANK; x <= W; x += 4) c.lineTo(x, surface(x));
  c.lineTo(W, ROCK);
  c.lineTo(61, ROCK);
  c.closePath();
  c.clip();
  wash(c, top, [[58, ROCK], [W, ROCK]], '#2b7f7c', '#c9fff0');
  wash(c, top.map(([x, y]) => [x, y + (ROCK - y) * 0.5]), [[58, ROCK], [W, ROCK]], '#1f6a6c', '#0a3a42');
  c.restore();
  // The creek.
  const wet = channel.filter(([, y]) => y >= v.level);
  if (wet.length > 1) { shape(c, wet, '#5fb1d6'); c.strokeStyle = '#f4fbf4'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(...wet[0]); c.lineTo(...wet[wet.length - 1]); c.stroke(); }
  strands(c, v);
  art.still(c, 'edges', edges, { box: [0, 60, W, 240] });
  // The well: a hole that stands full to the water table, and its pump.
  const y = surface(WELL);
  c.fillStyle = '#0c2e39';
  c.fillRect(WELL - 5, y - 3, 10, ROCK - y - 1);
  c.fillStyle = '#8fd9de';
  c.fillRect(WELL - 4, v.table(WELL), 8, Math.max(0, ROCK - 5 - v.table(WELL)));
  c.strokeStyle = '#efe3ee';
  c.lineWidth = 1.3;
  c.beginPath();
  for (const s of [-5, 5]) { c.moveTo(WELL + s, y - 3); c.lineTo(WELL + s, 238); }
  c.stroke();
  c.setLineDash([2.5, 2.5]);
  c.beginPath();
  for (const s of [-5, 5]) { c.moveTo(WELL + s, 240); c.lineTo(WELL + s, ROCK - 3); }
  c.stroke();
  c.setLineDash([]);
  if (v.pump > 0) glow(c, WELL, y - 10, 30, '#eba9d3', 0.16 + 0.3 * (v.pump / 40));
  shape(c, [[WELL - 13, y - 2], [WELL - 13, y - 14], [WELL, y - 22], [WELL + 13, y - 14], [WELL + 13, y - 2]], v.pump > 0 ? '#eba9d3' : '#7d7488');
  c.strokeStyle = INK.cream;
  c.lineWidth = 1;
  c.stroke();
}
