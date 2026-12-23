// The painting for lesson 2's marquee: 123 retirements as an engraved
// landscape. Each engraved line is one start year's balance over the years,
// and the lines stand one behind another in time order, 1871 at the front.
// The view is oblique: a later start is only moved up and right, so years and
// balances keep one scale from front to back.

import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { GOLD, LOOK, NOTE, rosette, SPENT } from './look';

export const W = 400;
export const H = 344;
const LEFT = 46;
const WIDE = 268;
export const FRONT = 262;
const DEPTH = 140;
const SKEW = 48;
/** Units of height for one starting balance. */
export const UNIT = 14;

/** Where things stand: `row` counts starts from the front, of `rows`; `t` is years into retirement. */
export const place = (rows: number, years: number) => ({
  x: (row: number, t: number) => LEFT + (row / (rows - 1)) * SKEW + (t / years) * WIDE,
  y: (row: number, balance = 0) => FRONT - (row / (rows - 1)) * DEPTH - balance * UNIT,
  /** The row whose foot is nearest a height in the drawing. */
  row: (y: number) => Math.max(0, Math.min(rows - 1, Math.round(((FRONT - y) / DEPTH) * (rows - 1)))),
});

export interface Row {
  /** Balances as drawn now, in starting balances, one per year. */
  now: number[];
  /** The year the money ran out, or -1. */
  out: number;
}

/** The sky, its rosette and the floor the lines stand on. */
function ground(c: Ctx, rows: number, years: number): void {
  const at = place(rows, years);
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.42, LOOK.dusk[1]], [0.6, '#3f1527'], [1, LOOK.dusk[0]]]);
  c.fillRect(0, 0, W, H);
  glow(c, 292, 108, 190, '#a5485c', 0.5, 0.6);
  rosette(c, 292, 100, 78, '#f3cfc0', 0.18);
  c.fillStyle = '#260b18';
  c.beginPath();
  c.moveTo(at.x(0, 0), at.y(0));
  c.lineTo(at.x(rows - 1, 0), at.y(rows - 1));
  c.lineTo(at.x(rows - 1, years), at.y(rows - 1));
  c.lineTo(at.x(0, years), at.y(0));
  c.fill();
}

export function paintLand(c: Ctx, art: Stage, rows: readonly Row[], own: number): void {
  const n = rows.length;
  const years = rows[0].now.length - 1;
  const at = place(n, years);
  art.still(c, 'ground', (k) => ground(k, n, years));

  for (let r = n - 1; r >= 0; r--) {
    const { now, out } = rows[r];
    const far = r / (n - 1);
    const pts = now.map((b, t) => [at.x(r, t), at.y(r, b)] as const);
    const foot = at.y(r);
    // The slope hides what is behind it, darker toward the front.
    c.beginPath();
    c.moveTo(pts[0][0], foot + 1.4);
    for (const [x, y] of pts) c.lineTo(x, y);
    c.lineTo(pts[years][0], foot + 1.4);
    c.closePath();
    c.fillStyle = mix('#2c0d1b', '#6b2f45', far, 0.9);
    c.fill();
    // The cut at the last year: what was left, start by start.
    if (now[years] > 0) {
      c.strokeStyle = fade(NOTE, 0.2);
      c.lineWidth = 0.4;
      c.beginPath();
      c.moveTo(pts[years][0], foot);
      c.lineTo(pts[years][0], pts[years][1]);
      c.stroke();
    }
    if (out >= 0) continue;
    // An engraver's line: it swells and brightens where the balance climbs, thins where it falls.
    for (const up of [false, true]) {
      c.beginPath();
      for (let t = 0; t < years; t++) {
        if ((now[t + 1] >= now[t]) !== up) continue;
        c.moveTo(...pts[t]);
        c.lineTo(...pts[t + 1]);
      }
      c.strokeStyle = fade(NOTE, (up ? 0.95 : 0.6) - far * 0.15);
      c.lineWidth = up ? 0.85 : 0.55;
      c.stroke();
    }
  }
  // The front of the land, cut down to the floor.
  c.strokeStyle = fade(NOTE, 0.24);
  c.lineWidth = 0.5;
  c.beginPath();
  for (let t = 0; t < years; t += years / 100) {
    const i = Math.floor(t);
    c.moveTo(at.x(0, t), at.y(0));
    c.lineTo(at.x(0, t), at.y(0, rows[0].now[i] + (rows[0].now[i + 1] - rows[0].now[i]) * (t - i)));
  }
  c.stroke();
  // The ones that ran out show through the hills in front of them.
  rows.forEach(({ now, out }, r) => {
    if (out < 0) return;
    c.beginPath();
    for (let t = 0; t <= Math.min(out + 1, years); t++) c.lineTo(at.x(r, t), at.y(r, now[t]));
    c.strokeStyle = fade(SPENT, 0.9);
    c.lineWidth = 1.1;
    c.stroke();
    c.fillStyle = SPENT;
    c.beginPath();
    c.arc(at.x(r, Math.min(out + 1, years)), at.y(r), 1.5, 0, 7);
    c.fill();
  });

  // The reader's own retirement, in gold, engraved down to its foot.
  const { now, out } = rows[own];
  const last = out >= 0 ? Math.min(out + 1, years) : years;
  const height = (t: number) => {
    const i = Math.min(years - 1, Math.floor(t));
    return now[i] + (now[i + 1] - now[i]) * (t - i);
  };
  const line = () => {
    c.beginPath();
    for (let t = 0; t <= last; t++) c.lineTo(at.x(own, t), at.y(own, now[t]));
  };
  const foot = at.y(own);
  line();
  c.lineTo(at.x(own, last), foot);
  c.lineTo(at.x(own, 0), foot);
  c.closePath();
  c.fillStyle = fade('#3a1620', 0.3);
  c.fill();
  c.strokeStyle = fade(GOLD, 0.6);
  c.lineWidth = 0.6;
  c.beginPath();
  for (let t = 0; t <= last; t += years / 134) {
    c.moveTo(at.x(own, t), foot);
    c.lineTo(at.x(own, t), at.y(own, height(t)));
  }
  c.stroke();
  line();
  c.lineJoin = 'round';
  c.strokeStyle = fade('#1a0610', 0.7);
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = GOLD;
  c.lineWidth = 2.4;
  c.stroke();
  const [ex, ey] = [at.x(own, last), at.y(own, now[last])];
  glow(c, ex, ey, 16, GOLD, 0.6);
  c.fillStyle = out >= 0 ? SPENT : GOLD;
  c.beginPath();
  c.arc(ex, ey, 4, 0, 7);
  c.fill();
  c.strokeStyle = '#1a0610';
  c.lineWidth = 1;
  c.stroke();
}
