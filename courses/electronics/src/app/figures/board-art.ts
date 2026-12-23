// What the painted boards share: the bare board under one part's light, a
// loop of copper with beads of current on it, and an axial resistor with its
// color bands.

import type { Ctx } from '../../../../../models/diagram-art/src/stage';
import { fade, glow, mix, ramp } from '../../../../../models/diagram-art/src/paint';
import { bead, LOOK } from './look';

export type Pt = readonly [number, number];

/** The mask, darker toward the edges, and a few buried traces kept to its rim. `at` is where the light falls. */
export function bareBoard(c: Ctx, w: number, h: number, at: Pt): void {
  c.fillStyle = ramp(c, 0, 0, 0, h, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, w, h);
  const shade = c.createRadialGradient(at[0], at[1], 70, at[0], at[1], 270);
  shade.addColorStop(0, 'rgba(4,20,15,0)');
  shade.addColorStop(1, 'rgba(4,20,15,0.6)');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  c.save();
  c.strokeStyle = fade('#3f8f6c', 0.12);
  c.lineWidth = 6;
  c.lineJoin = 'round';
  for (const p of [[[-5, 120], [20, 120], [44, 96], [44, 70]], [[w + 5, h - 60], [w - 14, h - 60], [w - 30, h - 44], [w - 30, h + 5]], [[60, h + 5], [60, h - 8], [48, h - 20], [-5, h - 20]]] as Pt[][]) {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  c.restore();
}

/** Beads of current on a run of copper, `run` units along and `gap` apart. */
export function beads(c: Ctx, path: readonly Pt[], run: number, gap = 27): void {
  let start = 0;
  const total = path.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
  for (let d = ((run % gap) + gap) % gap; d < total; d += gap) {
    if (d < 7) continue;
    start = 0;
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1];
      const len = Math.hypot(path[i][0] - x0, path[i][1] - y0);
      if (d <= start + len) {
        const [dx, dy] = [(path[i][0] - x0) / len, (path[i][1] - y0) / len];
        bead(c, x0 + dx * (d - start), y0 + dy * (d - start), dx, dy, Math.min(7, d - start));
        break;
      }
      start += len;
    }
  }
}

const BANDS = ['#1c1a19', '#6d3b1f', '#c8372d', '#e0782c', '#e9c53a', '#3f8a49', '#3459a8', '#7d4a9e', '#8b8f92', '#eceae2'];

/** The four bands on a resistor of `ohms`, two figures, a multiplier and gold for 5%. */
export function bandsOf(ohms: number): string[] {
  const power = Math.floor(Math.log10(ohms) + 1e-9) - 1;
  const two = Math.round(ohms / 10 ** power);
  return [BANDS[Math.floor(two / 10)], BANDS[two % 10], BANDS[power], '#c79b35'];
}

/** A solder joint on the board. */
export function joint(c: Ctx, x: number, y: number): void {
  c.fillStyle = ramp(c, 0, y - 6, 0, y + 6, [[0, '#f1f3ee'], [0.5, '#b4b9b6'], [1, '#6d7472']]);
  c.beginPath();
  c.ellipse(x, y, 9, 5.6, 0, 0, 7);
  c.fill();
}

/**
 * An axial resistor lying along x, its body `len` long and centered at x, y,
 * standing on two bent leads that reach the board at `feet`. `heat` is 0
 * cold, 1 at its rating: past that its coat goes brown, then black.
 */
export function resistor(c: Ctx, x: number, y: number, len: number, r: number, feet: readonly [Pt, Pt], bands: readonly string[], heat = 0): void {
  const char = Math.max(0, Math.min(1, (heat - 1) / 3));
  c.fillStyle = 'rgba(2,14,10,0.42)';
  c.beginPath();
  c.ellipse(x + 3, feet[0][1] + 5, len * 0.56, r * 0.42, 0, 0, 7);
  c.fill();
  c.lineCap = c.lineJoin = 'round';
  for (const [line, w] of [['#59605d', 4.6], ['#c9cecb', 2.6]] as const) {
    c.strokeStyle = line;
    c.lineWidth = w;
    c.beginPath();
    for (const [fx, fy] of feet) {
      const m = Math.sign(fx - x);
      c.moveTo(x + m * len * 0.4, y);
      c.lineTo(fx - m * 6, y);
      c.quadraticCurveTo(fx, y, fx, y + 6);
      c.lineTo(fx, fy);
    }
    c.stroke();
  }
  if (heat > 0) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, x, y, len * (0.8 + 0.18 * Math.min(4, heat)), '#e2391c', Math.min(0.85, 0.42 * Math.sqrt(heat)), 0.6);
    c.restore();
  }
  // Thicker at both ends, like the caps under the coat.
  const body = () => {
    const [a, b, cap] = [x - len / 2, x + len / 2, len * 0.2];
    c.beginPath();
    c.moveTo(a + r * 0.6, y - r);
    c.quadraticCurveTo(a + cap * 0.9, y - r, a + cap, y - r * 0.8);
    c.lineTo(b - cap, y - r * 0.8);
    c.quadraticCurveTo(b - cap * 0.9, y - r, b - r * 0.6, y - r);
    c.quadraticCurveTo(b, y - r, b, y);
    c.quadraticCurveTo(b, y + r, b - r * 0.6, y + r);
    c.quadraticCurveTo(b - cap * 0.9, y + r, b - cap, y + r * 0.8);
    c.lineTo(a + cap, y + r * 0.8);
    c.quadraticCurveTo(a + cap * 0.9, y + r, a + r * 0.6, y + r);
    c.quadraticCurveTo(a, y + r, a, y);
    c.quadraticCurveTo(a, y - r, a + r * 0.6, y - r);
    c.closePath();
  };
  c.save();
  body();
  c.fillStyle = mix('#dcc094', '#2a1c14', char * 0.86);
  c.fill();
  c.clip();
  const at = [-0.33, -0.12, 0.06, 0.33];
  bands.forEach((color, i) => {
    c.fillStyle = mix(color, '#1a120d', char * 0.7);
    c.fillRect(x + at[i] * len - len * 0.035, y - r, len * 0.07, 2 * r);
  });
  // Its own red heat from within, then the round of the body over everything.
  c.fillStyle = fade('#ff4a1e', Math.min(0.55, 0.2 * heat));
  c.fillRect(x - len, y - r, 2 * len, 2 * r);
  c.fillStyle = ramp(c, 0, y - r, 0, y + r, [[0, 'rgba(255,255,255,0.2)'], [0.24, 'rgba(255,255,255,0.42)'], [0.45, 'rgba(255,255,255,0)'], [1, 'rgba(20,8,4,0.6)']]);
  c.fillRect(x - len, y - r, 2 * len, 2 * r);
  c.restore();
}
