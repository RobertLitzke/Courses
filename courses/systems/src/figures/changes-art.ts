// The night scene of changes.ts: a day's proposed changes along the top, the
// open road for those that publish alone, the review office with a window for
// each reviewer, and the line outside it at the end of each day of a week,
// one light for every 200 changes.

import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { LIT, LOOK, spark, streak, TONE } from './look';

export const W = 400;
export const H = 398;
export const EACH = 200;
/** The day's changes as a street from side to side, and where each share of it lies. */
export const DAY = { x: 12, y: 26, w: 376, h: 20 };
export const OFFICE = { x: 196, y: 92, w: 178, h: 34 };
/** The floor the week's lines stand on. */
export const FLOOR = 292;
export const dayX = (d: number) => 18 + d * 53.4;
const LANES = 8;

export interface Scene {
  /** Shares of the day: published alone, low to a reviewer, medium, high. */
  shares: readonly number[];
  reviewers: number;
  /** Share of the reviewers' day that is full. */
  busy: number;
  backlog: readonly number[];
  /** Wrong views a day by where they came from: published alone, reviewed low, medium, high. */
  wrong: readonly number[];
  /** Seconds the scene has run. */
  t: number;
  over: boolean;
}

const road = (c: Ctx, x: number, y: number, w: number, h: number) => {
  c.fillStyle = 'rgba(168, 192, 226, 0.1)'; c.fillRect(x - 2, y, w + 4, h);
  c.fillStyle = '#141f35'; c.fillRect(x, y, w, h);
};
/** The wrong-views scale: 0 to 600,000 a day. */
export const viewX = (v: number) => 134 + (Math.min(v, 600_000) / 600_000) * 246;

export function drawChanges(c: Ctx, art: Stage, s: Scene): void {
  art.still(c, 'ground', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, H, [[0, '#141f38'], [0.4, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
    k.fillRect(0, 0, W, H);
    glow(k, 285, 130, 210, '#5277ad', 0.26, 0.6);
    // Plots for a week of lines.
    for (let d = 0; d < 7; d++) { k.fillStyle = 'rgba(9, 14, 28, 0.42)'; k.fillRect(dayX(d) - 2, 142, 47, FLOOR - 142); }
    k.fillStyle = 'rgba(0, 0, 0, 0.22)'; k.fillRect(134, 334, 246, 44);
  });

  // The day's changes: what goes straight out, and what goes to people.
  const autoW = s.shares[0] * DAY.w;
  let x = DAY.x;
  s.shares.forEach((share, i) => {
    c.fillStyle = [LIT.answer, LIT.busy, '#d98f35', LIT.error][i];
    c.fillRect(x, DAY.y, Math.max(0, share * DAY.w - 1), DAY.h);
    x += share * DAY.w;
  });
  if (autoW > 3) road(c, DAY.x, DAY.y + DAY.h + 1, Math.max(8, Math.min(autoW, 100)), 38);
  road(c, OFFICE.x + 30, DAY.y + DAY.h + 1, 92, OFFICE.y - DAY.y - DAY.h - 6);

  // Changes on their way: a light every few steps, more lanes for more of them.
  const go = (x0: number, w: number, y0: number, y1: number, many: number, color: 'answer' | 'busy') => {
    // The road is short, so they go at half the course's pace: at the whole of it they would be gone before the eye had them.
    const lanes = Math.max(1, Math.floor(w / 11));
    const n = Math.max(1, Math.round(many * 16));
    const loop = y1 - y0 + 30;
    c.save(); c.beginPath(); c.rect(x0 - 2, y0, w + 4, y1 - y0 + 6); c.clip();
    for (let i = 0; i < n; i++) {
      const lane = x0 + ((i % lanes) + 0.5) * (w / lanes);
      const y = y0 + ((s.t * 140 + ((i % lanes) * 0.618034 + Math.floor(i / lanes) * 0.5) * loop) % loop);
      streak(c, [[lane, y], [lane, Math.max(y0, y - 18)]], 0, 1, LIT[color], 0.75);
    }
    c.restore();
  };
  if (autoW > 3) go(DAY.x, Math.max(12, Math.min(autoW, 100)), 48, 82, s.shares[0], 'answer');
  go(OFFICE.x + 30, 92, 48, OFFICE.y - 8, 1 - s.shares[0], 'busy');

  // The office: a window for each reviewer.
  const { x: ox, y: oy, w: ow, h: oh } = OFFICE;
  glow(c, ox + ow / 2, oy + oh + 6, 120, LIT.busy, 0.42 * s.busy * Math.min(1, s.reviewers / 20), 0.35);
  c.fillStyle = '#33476b'; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + 9, oy - 8); c.lineTo(ox + ow + 9, oy - 8); c.lineTo(ox + ow, oy); c.fill();
  c.fillStyle = '#141d31'; c.beginPath(); c.moveTo(ox + ow, oy); c.lineTo(ox + ow + 9, oy - 8); c.lineTo(ox + ow + 9, oy + oh - 8); c.lineTo(ox + ow, oy + oh); c.fill();
  c.fillStyle = ramp(c, 0, oy, 0, oy + oh, [[0, '#46597a'], [1, '#26334f']]); c.fillRect(ox, oy, ow, oh);
  for (let i = 0; i < 40; i++) {
    const [wx, wy] = [ox + 5 + (i % 20) * 8.5, oy + 5 + Math.floor(i / 20) * 14];
    if (i >= s.reviewers) { c.strokeStyle = 'rgba(180, 200, 230, 0.16)'; c.lineWidth = 0.8; c.strokeRect(wx + 0.4, wy + 0.4, 5.8, 9.6); continue; }
    const lit = Math.max(0, Math.min(1, s.busy * s.reviewers - i));
    c.fillStyle = '#18233a'; c.fillRect(wx, wy, 6.6, 10.4);
    if (lit > 0) { c.fillStyle = fade(LIT.busy, lit); c.fillRect(wx, wy, 6.6, 10.4); }
  }

  // The line at the end of each day, stacked from the floor.
  s.backlog.forEach((q, d) => {
    const n = Math.ceil(q / EACH);
    if (n) glow(c, dayX(d) + 21, FLOOR - Math.min(70, n / 5), 40, s.over ? LIT.error : LIT.busy, 0.22);
    for (let i = 0; i < n; i++) spark(c, dayX(d) + 2.4 + (i % LANES) * 5.5, FLOOR - 3.5 - Math.floor(i / LANES) * 3.95, 'busy', 1.75);
  });
  c.fillStyle = TONE.cream; c.fillRect(14, FLOOR, 374, 1.3);

  // Wrong map data seen, by where it slipped through.
  let at = 0;
  const hue = [LIT.answer, LIT.busy, '#d98f35', LIT.error];
  s.wrong.forEach((v, i) => { c.fillStyle = hue[i]; c.fillRect(viewX(at), 342, Math.max(0, viewX(at + v) - viewX(at)), 20); at += v; });
  c.fillStyle = TONE.cream; c.fillRect(134, 378, 246, 1.3);
  c.strokeStyle = TONE.cream; c.lineWidth = 1.3; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(viewX(100_000), 332); c.lineTo(viewX(100_000), 378); c.stroke(); c.setLineDash([]);
}
