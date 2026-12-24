// The time scale under the hall of tail-hall.ts: how long one machine takes, and
// how long whole queries take, on one log scale with the query's clock on it.

import { fade, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { LIT, TONE } from './look';
import { percentile } from './tail';
import { HALL_H, W } from './tail-hall-art';
import { longer, SLOW } from './tail-hall-model';

export const H = 430;
/** The time scale: a log one, whose cursor moves at an even pace, so that 8 ms can be seen and 800 ms is not a wait. */
export const [T0, T1, X0, X1, FLOOR, TOP] = [4, 2000, 16, 384, 404, 356];
export const DECADE = 1.3;
export const X = (ms: number) => X0 + (Math.log(Math.max(T0, Math.min(T1, ms)) / T0) / Math.log(T1 / T0)) * (X1 - X0);
export const timeAt = (x: number) => T0 * (T1 / T0) ** Math.max(0, Math.min(1, (x - X0) / (X1 - X0)));
export const BINS = 60;
export const binOf = (ms: number) => Math.min(BINS - 1, Math.floor(((X(ms) - X0) / (X1 - X0)) * BINS));

/** Queries piled up: how many in each bin, and how tall one of them is drawn. */
export interface Pile { bars: Float32Array; brick: number }

/** One machine's answers in blue, whole queries piled over them, an earlier pile dashed, and the clock at `now`, ms. */
export function drawScale(c: Ctx, { bars, brick }: Pile, times: readonly number[], before: Pile | null, now: number | null): void {
  c.fillStyle = ramp(c, 0, HALL_H, 0, H, [[0, '#0f1829'], [1, '#141f35']]);
  c.fillRect(0, HALL_H, W, H - HALL_H);
  const w = (X1 - X0) / BINS;
  const tall = FLOOR - TOP;
  const share = (b: number) => longer(b ? timeAt(X0 + b * w) : 0) - longer(timeAt(X0 + (b + 1) * w));
  const most = Math.max(...Array.from({ length: BINS }, (_, b) => share(b)));
  c.fillStyle = fade(LIT.request, 0.42);
  for (let b = 0; b < BINS; b++) { const h = (share(b) / most) * tall; if (h > 0.02) c.fillRect(X0 + b * w, FLOOR - Math.max(1.6, h), w + 0.3, Math.max(1.6, h)); }
  for (let b = 0; b < BINS; b++) if (bars[b]) {
    const h = bars[b] * brick;
    c.fillStyle = fade(X0 + (b + 0.5) * w > X(SLOW) ? LIT.busy : LIT.answer, 0.94);
    c.fillRect(X0 + b * w + 0.5, FLOOR - h, w - 1, h);
    if (brick > 3) { c.fillStyle = '#141f35'; for (let k = 1; k < bars[b]; k++) c.fillRect(X0 + b * w, FLOOR - k * brick - 0.4, w, 0.8); }
  }
  if (before) {
    c.strokeStyle = TONE.pale; c.lineWidth = 1.3; c.setLineDash([3, 2.5]); c.beginPath();
    before.bars.forEach((v, b) => { if (!v && !before!.bars[b - 1]) return; const y = FLOOR - v * before!.brick; c.lineTo(X0 + b * w, y); c.lineTo(X0 + (b + 1) * w, y); });
    c.stroke(); c.setLineDash([]);
  }
  c.fillStyle = TONE.pale; c.fillRect(X0, FLOOR, X1 - X0, 1.2);
  if (times.length >= 20) {
    const list = [...times].sort((a, b) => a - b);
    for (const [p, a] of [[0.5, 1], [0.99, 0.8]] as const) { c.fillStyle = fade(TONE.cream, a); c.fillRect(X(percentile(list, p)) - 0.9, TOP - 3, 1.8, FLOOR - TOP + 3); }
  }
  if (now !== null) {
    const x = X(now);
    c.fillStyle = '#ffffff'; c.fillRect(x - 1, TOP - 6, 2, FLOOR - TOP + 6);
    c.beginPath(); c.arc(x, FLOOR, 6.5, 0, 7); c.fill();
  }
}
