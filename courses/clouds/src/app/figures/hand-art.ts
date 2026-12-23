// A hand held up against the sky at arm's length, painted at its true angular
// size, for measuring clouds and haloes. The back of a right hand: `closed`
// has three fingers side by side and the thumb out, `spread` reaches from the
// thumb's tip to the little finger's.

import { fade, ramp } from '../../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import type { Pt } from './look';

interface Digit { from: Pt; to: Pt; wide: number }

const SKIN = { lit: '#f7c9a6', mid: '#c98b86', shade: '#7c5583', line: '#5a3b6e' } as const;

function paintHand(c: Ctx, digits: readonly Digit[], palm: readonly Pt[], box: readonly [number, number, number, number], nail: number): void {
  const [x0, y0, x1, y1] = box;
  const shapes = (grow: number, fill: string | CanvasGradient) => {
    c.strokeStyle = fill;
    c.fillStyle = fill;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 10 + grow;
    c.beginPath();
    palm.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
    c.stroke();
  };
  const finger = (d: Digit, grow: number, fill: string | CanvasGradient) => {
    const len = Math.hypot(d.to[0] - d.from[0], d.to[1] - d.from[1]);
    const k = (len - d.wide / 2) / len; // the round tip ends exactly at `to`
    c.strokeStyle = fill;
    c.lineCap = 'round';
    c.lineWidth = d.wide + grow;
    c.beginPath();
    c.moveTo(...(d.from as [number, number]));
    c.lineTo(d.from[0] + (d.to[0] - d.from[0]) * k, d.from[1] + (d.to[1] - d.from[1]) * k);
    c.stroke();
  };
  const skin = ramp(c, x1, y0, x0, y1, [[0, SKIN.lit], [0.45, SKIN.mid], [1, SKIN.shade]]);
  c.save();
  shapes(1.6, SKIN.line);
  for (const d of digits) finger(d, 0, SKIN.line);
  shapes(0, skin);
  for (const d of digits) {
    finger(d, -1.8, skin);
    // The nail, and a crease at each joint.
    const [dx, dy] = [d.to[0] - d.from[0], d.to[1] - d.from[1]];
    const len = Math.hypot(dx, dy);
    const [ux, uy] = [dx / len, dy / len];
    c.save();
    c.translate(d.to[0] - ux * d.wide * 0.62, d.to[1] - uy * d.wide * 0.62);
    c.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    c.fillStyle = fade('#ffe9da', 0.9);
    c.beginPath();
    c.ellipse(0, 0, (d.wide * nail) / 2, d.wide * 0.45, 0, 0, 7);
    c.fill();
    c.restore();
    c.lineWidth = 1;
    c.strokeStyle = fade(SKIN.line, 0.5);
    for (const at of [0.36, 0.64]) {
      const [x, y] = [d.to[0] - dx * at, d.to[1] - dy * at];
      c.beginPath();
      c.moveTo(x - uy * d.wide * 0.24, y + ux * d.wide * 0.24);
      c.lineTo(x + uy * d.wide * 0.24, y - ux * d.wide * 0.24);
      c.stroke();
    }
  }
  c.restore();
}

/** Three fingers `3 * f` wide from `x`, their tips near `y`, with `deg` units to a degree: thumb 2°, little-finger nail 1°. */
export function closedHand(c: Ctx, x: number, y: number, deg: number): void {
  const f = (5 / 3) * deg;
  const little = 1.35 * deg;
  const up = (i: number, tip: number): Digit => ({ from: [x + f * (i + 0.5), y + 96], to: [x + f * (i + 0.5), y + tip], wide: f });
  paintHand(c, [
    { from: [x + 6, y + 138], to: [x - 34, y + 66], wide: 2 * deg },
    up(0, 12), up(1, 0), up(2, 8),
    { from: [x + 3 * f + little / 2, y + 98], to: [x + 3 * f + little / 2, y + 34], wide: little },
  ], [[x + 6, y + 88], [x + 3 * f + little - 6, y + 90], [x + 3 * f + little - 7, y + 130], [x + 3 * f - 4, y + 200], [x + 14, y + 200], [x + 5, y + 146]], [x - 34, y, x + 66, y + 190], 0.76);
}

/** An open hand with its thumb's tip on `sun` and its little finger's tip `span` units to the right of it. */
export function spreadHand(c: Ctx, sun: Pt, span: number): void {
  const k = span / 100;
  const at = (x: number, y: number): Pt => [sun[0] + x * k, sun[1] + y * k];
  paintHand(c, [
    { from: at(42, 66), to: at(0, 0), wide: 16 * k },
    { from: at(45, 40), to: at(30, -52), wide: 14.5 * k },
    { from: at(57, 36), to: at(57, -66), wide: 15.5 * k },
    { from: at(69, 38), to: at(81, -52), wide: 14.5 * k },
    { from: at(76, 48), to: at(100, 0), wide: 12.5 * k },
  ], [at(43, 40), at(57, 34), at(70, 38), at(79, 50), at(79, 78), at(76, 150), at(46, 150), at(43, 86), at(37, 68)], [...at(0, -60), ...at(100, 130)], 0.62);
}
