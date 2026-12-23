// The painted board under two bulbs in a line: a battery lying on its side at
// the left, two bulbs standing in sockets, and one copper loop through them.
// Everything here is drawn from the voltages and powers the figure solved for.

import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { fade, glow, mix, ramp } from '../../../../../models/diagram-art/src/paint';
import { bead, copper, LOOK, volt } from './look';

export const W = 400;
export const H = 314;
type Pt = readonly [number, number];

const TOP = 184;
const BACK = 276;
/** Where the bulbs stand. */
export const AT = { a: 178, b: 312 } as const;
/** The three stretches of copper, in the order the current takes them. */
export const RUNS: readonly (readonly Pt[])[] = [
  [[82, 202], [98, 202], [116, TOP], [AT.a - 24, TOP]],
  [[AT.a + 24, TOP], [AT.b - 24, TOP]],
  [[AT.b + 24, TOP], [354, TOP], [376, 206], [376, BACK - 20], [356, BACK], [122, BACK], [98, 252], [82, 252]],
];

export interface Lit {
  /** The voltage on each stretch, and the highest there can be. */
  v: readonly [number, number, number];
  top: number;
  /** Each bulb's power, in watts. */
  a: number;
  b: number;
}

/** How bright a filament looks for its power, 0 dark to about 1.2: eyes take light roughly as its square root. */
const bright = (watts: number) => Math.min(1.25, Math.sqrt(Math.max(0, watts) / 0.95));
/** A filament's color, dull orange when barely lit, near white when hot. */
const hot = (k: number) => (k < 0.6 ? ['#e2571e', '#ffb03a', k / 0.6] : ['#ffb03a', '#fff3cd', (k - 0.6) / 0.6]) as [string, string, number];

/** The bare board: mask, a few buried traces and vias, and the white rings printed where parts stand. */
export function board(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  // Darker toward the edges, so the bulbs are the light in the room.
  const shade = c.createRadialGradient(240, 170, 70, 220, 170, 270);
  shade.addColorStop(0, 'rgba(4,20,15,0)');
  shade.addColorStop(1, 'rgba(4,20,15,0.62)');
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  // Copper under the mask, barely lighter than it.
  c.save();
  c.strokeStyle = fade('#3f8f6c', 0.13);
  c.lineWidth = 6;
  c.lineJoin = 'round';
  for (const p of [[[-5, 60], [60, 60], [96, 24], [96, -5]], [[-5, 78], [68, 78], [116, 30], [116, -5]], [[405, 46], [372, 46], [350, 24], [350, -5]], [[232, 320], [232, 306], [250, 296], [405, 296]]] as Pt[][]) {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  c.restore();
  // Silkscreen.
  c.strokeStyle = fade('#f3f1ea', 0.42);
  c.lineWidth = 1.3;
  for (const x of [AT.a, AT.b]) {
    c.beginPath();
    c.ellipse(x, TOP, 41, 20, 0, 0, 7);
    c.stroke();
  }
}

/** The loop, the battery and the two bulbs, lit by what flows. */
export function scene(c: Ctx, s: Lit): void {
  const lamps = [[AT.a, bright(s.a)], [AT.b, bright(s.b)]] as const;
  // Each bulb throws its light on the board round it.
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [x, k] of lamps) {
    glow(c, x, TOP + 6, 200, '#4f8a4a', 0.62 * k, 0.55);
    glow(c, x, TOP + 4, 96, '#d59a3c', 0.55 * k, 0.5);
  }
  c.restore();
  RUNS.forEach((run, i) => copper(c, run, volt(s.v[i], s.top, true), s.v[i] / s.top));
  battery(c);
  for (const [x, k] of lamps) bulb(c, x, k);
}

/** The lights on the copper, `run` units along: the same distance apart everywhere, since the current is. */
export function stream(c: Ctx, run: number, moving: boolean): void {
  if (!moving) return;
  const gap = 27;
  let start = 0;
  for (const path of RUNS) {
    const segs = path.slice(1).map((p, i) => ({ from: path[i], to: p, len: Math.hypot(p[0] - path[i][0], p[1] - path[i][1]) }));
    const total = segs.reduce((n, g) => n + g.len, 0);
    for (let d = (((run - start) % gap) + gap) % gap; d < total; d += gap) {
      if (d < 7) continue;
      let left = d;
      for (const g of segs) {
        if (left <= g.len) {
          const [dx, dy] = [(g.to[0] - g.from[0]) / g.len, (g.to[1] - g.from[1]) / g.len];
          bead(c, g.from[0] + dx * left, g.from[1] + dy * left, dx, dy, Math.min(7, left));
          break;
        }
        left -= g.len;
      }
    }
    start += total;
  }
}

/** A nine-volt battery on its side, its two snaps to the right. */
export function battery(c: Ctx): void {
  const [x, y, w, d, h] = [-8, 182, 76, 80, 26];
  c.fillStyle = 'rgba(2,16,11,0.55)';
  c.beginPath();
  c.roundRect(x, y + 12, w + 10, d + h - 4, 9);
  c.fill();
  // The front, then the top over it.
  c.fillStyle = ramp(c, 0, y + d, 0, y + d + h, [[0, '#2b2f36'], [1, '#14171b']]);
  c.beginPath();
  c.roundRect(x, y + d - 10, w, h + 10, [0, 0, 5, 3]);
  c.fill();
  c.fillStyle = ramp(c, 0, y, 0, y + d, [[0, '#4a505a'], [0.5, '#3a3f48'], [1, '#33373f']]);
  c.beginPath();
  c.roundRect(x, y, w, d, 5);
  c.fill();
  // The + half of the wrapper, in copper.
  c.fillStyle = ramp(c, 0, y, 0, y + d, [[0, '#d98a4c'], [1, '#a95a2a']]);
  c.beginPath();
  c.roundRect(46, y, 16, d, 0);
  c.fill();
  c.fillStyle = ramp(c, 0, y + d, 0, y + d + h, [[0, '#8a4520'], [1, '#4f2712']]);
  c.fillRect(46, y + d, 16, h - 1);
  c.strokeStyle = fade('#ffffff', 0.28);
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(x, y + 1);
  c.lineTo(x + w - 5, y + 1);
  c.stroke();
  // The snaps: a small one for +, a wide one for -.
  for (const [cy, r] of [[202, 7], [252, 10]] as const) {
    c.fillStyle = ramp(c, 0, cy - r, 0, cy + r, [[0, '#f2efe4'], [0.45, '#a9aba6'], [1, '#54585a']]);
    c.beginPath();
    c.roundRect(67, cy - r, 13, 2 * r, 3);
    c.fill();
    c.fillStyle = fade('#22262a', 0.5);
    c.fillRect(71, cy - r, 1.4, 2 * r);
  }
}

/** A bulb standing in its socket at `x`, `k` how bright. */
export function bulb(c: Ctx, x: number, k: number): void {
  const [gy, r, neck] = [102, 34, 146];
  const light = mix(...hot(k));
  // The socket: a black collar on the board, with a tab to the copper either side.
  c.fillStyle = 'rgba(2,14,10,0.5)';
  c.beginPath(); c.ellipse(x + 2, TOP + 5, 31, 14, 0, 0, 7); c.fill();
  c.fillStyle = '#b7bcb8';
  c.beginPath(); c.roundRect(x - 32, TOP - 3.5, 64, 7, 2); c.fill();
  c.fillStyle = ramp(c, x - 23, 0, x + 23, 0, [[0, '#15181a'], [0.3, '#3b4144'], [0.55, '#24282b'], [1, '#0d0f10']]);
  c.beginPath(); c.moveTo(x - 23, 166); c.lineTo(x - 23, TOP); c.ellipse(x, TOP, 23, 10, 0, Math.PI, 0, true); c.lineTo(x + 23, 166); c.closePath(); c.fill();
  c.fillStyle = mix('#2d3235', '#a8763c', Math.min(0.7, k * 0.6));
  c.beginPath(); c.ellipse(x, 166, 23, 10, 0, 0, 7); c.fill();
  c.fillStyle = '#0c0e0f';
  c.beginPath(); c.ellipse(x, 166, 15, 6, 0, 0, 7); c.fill();
  // The brass screw.
  c.fillStyle = ramp(c, x - 12, 0, x + 12, 0, [[0, '#6b4a20'], [0.28, '#f0d08a'], [0.5, '#c0903f'], [1, '#57391a']]);
  c.beginPath(); c.moveTo(x - 12, neck - 2); c.lineTo(x - 12, 166); c.ellipse(x, 166, 12, 4.5, 0, Math.PI, 0, true); c.lineTo(x + 12, neck - 2); c.closePath(); c.fill();
  c.strokeStyle = fade('#3c2610', 0.6);
  c.lineWidth = 1.3;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 12, neck + 3.5 + i * 5.5); c.quadraticCurveTo(x, neck + 9 + i * 5.5, x + 12, neck + 5 + i * 5.5); c.stroke(); }

  // Light around the glass.
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(c, x, gy, 70 + 46 * k, '#ff9a2e', 0.52 * k);
  glow(c, x, gy, 54, '#ffbd55', 0.5 * k);
  c.restore();

  const glass = () => {
    c.beginPath();
    c.moveTo(x - 11, neck);
    c.bezierCurveTo(x - 12, neck - 10, x - r, gy + 24, x - r, gy);
    c.arc(x, gy, r, Math.PI, 0);
    c.bezierCurveTo(x + r, gy + 24, x + 12, neck - 10, x + 11, neck);
    c.closePath();
  };
  c.save();
  glass();
  c.clip();
  const inside = c.createRadialGradient(x, gy, 2, x, gy + 4, 46);
  inside.addColorStop(0, fade('#ffe2a0', 0.08 + 0.66 * Math.min(1.25, k)));
  inside.addColorStop(0.5, fade('#ffb84d', 0.06 + 0.4 * Math.min(1, k)));
  inside.addColorStop(1, fade('#d9efe4', 0.2));
  c.fillStyle = inside;
  c.fillRect(x - 40, 60, 80, 90);
  // The glass stem and the two wires that hold the filament.
  c.fillStyle = fade('#e9f6ee', 0.25);
  c.beginPath(); c.moveTo(x - 7, neck); c.lineTo(x - 3.5, 124); c.lineTo(x + 3.5, 124); c.lineTo(x + 7, neck); c.fill();
  c.strokeStyle = mix('#8f9a96', '#ffcf8a', Math.min(1, k * 0.7));
  c.lineWidth = 1.5;
  for (const m of [-1, 1]) { c.beginPath(); c.moveTo(x + m * 2.5, 128); c.quadraticCurveTo(x + m * 6, 112, x + m * 15, gy - 2); c.stroke(); }
  // The coil.
  const coil = () => {
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const px = x - 15 + 30 * t + Math.sin(t * Math.PI * 18) * 1.4;
      const py = gy - 2 - Math.sin(t * Math.PI) * 6 + Math.cos(t * Math.PI * 18) * 3;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
  };
  c.lineJoin = 'round';
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(c, x, gy - 4, 30, '#ffc65e', Math.min(1, 0.9 * k));
  coil(); c.strokeStyle = fade('#ff9d2f', 0.5 * Math.min(1, k)); c.lineWidth = 6; c.stroke();
  c.restore();
  coil(); c.strokeStyle = k < 0.03 ? '#77706a' : light; c.lineWidth = 1.7 + 0.8 * Math.min(1, k); c.stroke();
  c.restore();

  // The glass itself: a bright rim, a window's reflection.
  glass();
  c.strokeStyle = ramp(c, x - r, gy - r, x + r, gy + r, [[0, fade('#ffffff', 0.75)], [0.45, fade('#cfeee0', 0.3)], [1, fade('#ffe2b0', 0.55)]]);
  c.lineWidth = 1.5;
  c.stroke();
  c.strokeStyle = fade('#ffffff', 0.6);
  c.lineCap = 'round';
  c.lineWidth = 3.4;
  c.beginPath(); c.arc(x, gy, r - 7, Math.PI * 1.08, Math.PI * 1.36); c.stroke();
  c.lineWidth = 2.4;
  c.beginPath(); c.arc(x, gy, r - 7, Math.PI * 1.42, Math.PI * 1.46); c.stroke();
}
