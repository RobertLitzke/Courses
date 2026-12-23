// The painted night for lesson 12's decoys: a forest floor close up, with two
// clear plastic mushrooms on it, one lit green from inside and one dark, and
// the insects that have stuck to each.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { spores } from './look';

export const LIT_X = 112;
export const DARK_X = 296;
const FOOT = 178;

export function paintNight(c: Ctx, w: number, h: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, h, [[0, '#120b14'], [0.6, '#24141f'], [1, '#1b0f18']]);
  c.fillRect(0, 0, w, h);
  const lift = wander(7, 70);
  const leaf = (x: number, y: number, r: number, a: number, fill: string, vein: string) => {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1, 0.5);
    c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.9, r, 0); c.quadraticCurveTo(0, r * 0.9, -r, 0);
    c.fillStyle = fill; c.fill();
    c.strokeStyle = vein; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke();
    c.restore();
  };
  // Fallen leaves, back to front, taking the green where the lit one shines on them.
  const rng = makeRng(17);
  for (let i = 0; i < 230; i++) {
    const d = i / 230;
    const [x, y] = [rng() * (w + 40) - 20, 142 + d * 66 + lift(i * 9) * 4];
    const near = Math.max(0, 1 - Math.hypot(x - LIT_X, (y - FOOT) * 2.2) / 135) ** 1.5;
    const base = mix('#2b1822', '#4b2f35', rng());
    leaf(x, y, 7 + d * 13 * (0.5 + rng()), (rng() - 0.5) * 2.4, near > 0.03 ? `color-mix(in srgb, ${base}, ${COL.glow} ${Math.round(near * 52)}%)` : base, fade(near > 0.15 ? '#bff5d2' : '#7c5a62', 0.16 + near * 0.5));
  }
  glow(c, LIT_X, 118, 165, COL.glow, 0.3, 0.85);
  c.fillStyle = fade('#c9f5d6', 0.22);
  for (const [x, y] of spores([0, 140, w, 70], (x, y) => 0.4 * Math.max(0, 1 - Math.hypot(x - LIT_X, (y - FOOT) * 2) / 130), 5, 3)) c.fillRect(x, y, 1.2, 1.2);
}

function decoy(c: Ctx, x: number, lit: boolean): void {
  const [cap, rim, skin] = lit ? ['#8ef0b4', '#eafff0', '#4fd08a'] : ['#6b5a66', '#a8959f', '#4d3d49'];
  if (lit) { glow(c, x, 94, 92, COL.glow, 0.85, 0.8); glow(c, x, FOOT, 60, COL.glow, 0.5, 0.35); }
  c.fillStyle = fade('#080409', 0.5); c.beginPath(); c.ellipse(x + 2, FOOT + 3, 26, 6, 0, 0, 7); c.fill();
  // Stem, then gills, then the dome, all clear plastic.
  c.fillStyle = ramp(c, x - 12, 0, x + 12, 0, [[0, fade(skin, 0.7)], [0.35, fade(rim, lit ? 0.95 : 0.5)], [1, fade(skin, 0.75)]]);
  c.beginPath(); c.moveTo(x - 9, 104); c.quadraticCurveTo(x - 9, 150, x - 13, FOOT + 2); c.quadraticCurveTo(x, FOOT + 7, x + 13, FOOT + 2); c.quadraticCurveTo(x + 9, 150, x + 9, 104); c.fill();
  c.fillStyle = fade(lit ? '#d9ffe6' : '#7d6a76', 0.9); c.beginPath(); c.ellipse(x, 104, 57, 9, 0, 0, 7); c.fill();
  c.strokeStyle = fade(skin, 0.8); c.lineWidth = 1;
  for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(x + i * 1.2, 104); c.lineTo(x + i * 6, 104 + 8.4 * Math.sqrt(1 - (i / 9.6) ** 2)); c.stroke(); }
  c.beginPath(); c.moveTo(x - 58, 105); c.bezierCurveTo(x - 58, 62, x - 30, 44, x, 44); c.bezierCurveTo(x + 30, 44, x + 58, 62, x + 58, 105); c.quadraticCurveTo(x, 94, x - 58, 105);
  const g = c.createRadialGradient(x - 8, 82, 4, x, 86, 62);
  g.addColorStop(0, lit ? '#e6ffee' : '#86747f'); g.addColorStop(0.45, cap); g.addColorStop(1, skin);
  c.fillStyle = g; c.fill();
  c.strokeStyle = fade(rim, 0.75); c.lineWidth = 1.2; c.stroke();
  // The wet shine of the glue.
  c.strokeStyle = fade('#ffffff', lit ? 0.8 : 0.35); c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 43, 80); c.quadraticCurveTo(x - 35, 60, x - 15, 53); c.stroke();
}

/** An insect about `r` long, wings back. */
export function insect(c: Ctx, x: number, y: number, r: number, a: number, body: string, wing: string): void {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = wing;
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(-r * 0.2, s * r * 0.42, r * 0.62, r * 0.3, s * 0.5, 0, 7); c.fill(); }
  c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, r * 0.62, r * 0.22, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(r * 0.62, 0, r * 0.2, 0, 7); c.fill();
  c.restore();
}

/** Where the k-th insect sticks on a cap, so that each one can be counted. */
const seat = (k: number): [number, number] => {
  const rng = makeRng(200 + k);
  const cols = [-42, -31.5, -21, -10.5, 0, 10.5, 21, 31.5, 42];
  const i = (k * 11) % 63;
  const [col, row] = [i % 9, Math.floor(i / 9)];
  const roof = 47 + 50 * (cols[col] / 58) ** 2 * 0.9;
  return [cols[col] + (rng() - 0.5) * 3, roof + 6 + row * ((95 - roof) / 7) + (rng() - 0.5) * 2];
};

export function paintDecoys(c: Ctx, lit: number, dark: number, run: number): void {
  decoy(c, LIT_X, true); decoy(c, DARK_X, false);
  for (let k = 0; k < lit; k++) { const [x, y] = seat(k); insect(c, LIT_X + x, y, 4.6, k * 2.4, '#0d2417', fade('#164a2e', 0.75)); }
  for (let k = 0; k < dark; k++) { const [x, y] = seat(k); insect(c, DARK_X + x, y, 4.6, k * 2.4, '#160c13', fade('#2b1c26', 0.8)); }
  // Tonight's comers: slow, and turning about the light.
  for (const [k, [mid, far]] of [[-0.45, 82], [Math.PI + 0.35, 74]].entries()) {
    const swing = run * 0.9 + k * 2;
    const a = mid + 0.5 * Math.sin(swing);
    insect(c, LIT_X + Math.cos(a) * far, 92 + Math.sin(a) * far, 13, a + (Math.cos(swing) > 0 ? 1 : -1) * (Math.PI / 2), '#f6e9d6', fade('#d9ffe6', 0.6));
  }
}
