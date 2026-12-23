// The painting behind the growing trunk (rings.ts): a pine's stem cut across
// and lit from behind, on the dark ground, and the same rings laid out flat as
// a core. Widths are true to one another in both.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { blend } from '../../../../models/diagram-art/src/tone';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { inkOn, through } from './look';

export const H = 318;
export const C = [122, 122] as const;
/** The core below: from the pith to the bark. */
export const CORE = { x: 16, y: 274, w: 368, h: 24 } as const;
/** The first year's stem, mm from the pith to the first ring. */
export const PITH = 6;
const EARLY = '#ffe3a0';
const LATE = '#8a4a1c';
const LINE = '#fff0cf';

/** A ring's outline: nearly round, and the same shape all the way in. */
const round = (r: number): P[] => Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2;
  const k = r * (1 + 0.022 * Math.sin(a * 2 + 1) + 0.012 * Math.sin(a * 5 + 2) + 0.007 * Math.sin(a * 9));
  return [C[0] + Math.cos(a) * k, C[1] + Math.sin(a) * k];
});

/** Units a millimeter in the slice, and in the core. */
export const scales = (widths: readonly number[]) => {
  const total = PITH + widths.reduce((a, b) => a + b, 0);
  return { total, slice: Math.min(6.4, 100 / total), core: Math.min(9, CORE.w / total) };
};

/** Paint the ground, the slice and the core; `fresh`, 0 to 1, is how far the newest ring has grown. */
export function paintTrunk(c: Ctx, widths: readonly number[], fresh: number) {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#1d3d2d'], [1, '#10261d']]);
  c.fillRect(0, 0, 400, H);
  const grown = widths.map((w, i) => (i === widths.length - 1 ? w * fresh : w));
  const { slice: k, core } = scales(widths);
  const total = PITH + grown.reduce((a, b) => a + b, 0);
  const R = total * k;
  glow(c, C[0], C[1], R + 70, '#ffb950', 0.32);
  // Bark, in plates.
  const bark = new Path2D(through(round(R + 9), true));
  c.fillStyle = mix(COL.bark, '#1a120c', 0.25);
  c.fill(bark);
  inkOn(c, round(R + 9), fade(LINE, 0.5), 1.4);
  const rng = makeRng(4);
  c.strokeStyle = fade('#120c08', 0.7);
  c.lineWidth = 1.3;
  for (let i = 0; i < 34; i++) {
    const a = rng() * 6.283;
    c.beginPath();
    c.arc(C[0], C[1], R + 4 + rng() * 3, a, a + 0.08 + rng() * 0.12);
    c.stroke();
  }
  // Rings from the outside in: pale early wood, darkening into the late wood at its outer edge.
  let r = R;
  for (let i = grown.length - 1; i >= -1; i--) {
    const w = (i < 0 ? PITH : grown[i]) * k;
    const inner = Math.max(0, r - w);
    const g = c.createRadialGradient(C[0], C[1], inner, C[0], C[1], Math.max(inner + 0.1, r));
    const lit = 0.9 - 0.25 * (r / 105);
    for (const [at, t] of [[0, 0], [0.55, 0.08], [0.8, 0.5], [1, 1]] as const) g.addColorStop(at, mix(blend(EARLY, '#d98a3a', 1 - lit), LATE, t));
    c.fillStyle = g;
    c.fill(new Path2D(through(round(Math.max(1, r)), true)));
    r = inner;
  }
  // Rays from the pith, as fine as cells.
  c.strokeStyle = fade('#fff6d8', 0.13);
  c.lineWidth = 0.8;
  for (let i = 0; i < 90; i++) {
    const a = rng() * 6.283;
    const from = rng() * R * 0.8;
    const to = Math.min(R - 1, from + 8 + rng() * 30);
    c.beginPath();
    c.moveTo(C[0] + Math.cos(a) * from, C[1] + Math.sin(a) * from);
    c.lineTo(C[0] + Math.cos(a) * to, C[1] + Math.sin(a) * to);
    c.stroke();
  }
  glow(c, C[0] - R * 0.3, C[1] - R * 0.35, R * 0.8, '#fff3c0', 0.28);
  c.fillStyle = '#5b3416';
  c.beginPath();
  c.arc(C[0], C[1], Math.max(1.6, k * 1.2), 0, 7);
  c.fill();
  // The cambium: a lit green line between the wood and the bark.
  c.lineJoin = 'round';
  for (const [w, a] of [[7, 0.18], [3, 1]] as const) {
    c.strokeStyle = fade('#a6e06a', a);
    c.lineWidth = w;
    c.stroke(new Path2D(through(round(R + 1.4), true)));
  }
  // The core.
  let x = CORE.x;
  for (let i = -1; i < grown.length; i++) {
    const w = (i < 0 ? PITH : grown[i]) * core;
    c.fillStyle = ramp(c, x, 0, x + Math.max(0.1, w), 0, [[0, EARLY], [0.55, mix(EARLY, LATE, 0.1)], [0.8, mix(EARLY, LATE, 0.5)], [1, LATE]]);
    c.fillRect(x, CORE.y, w + 0.3, CORE.h);
    x += w;
  }
  c.fillStyle = '#a6e06a';
  c.fillRect(x, CORE.y, 2.4, CORE.h);
  c.fillStyle = COL.bark;
  c.fillRect(x + 2.4, CORE.y, 5, CORE.h);
}
