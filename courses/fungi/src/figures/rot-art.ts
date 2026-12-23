// The painted block for lesson 8: a piece of hardwood on the forest floor,
// going pale and stringy under white rot, or dark, shrunken and cracked into
// cubes under brown rot. `k`, 0 to 1, is how far the rot has gone.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { LIT_FOOD, LOOK, PALE_THREAD, spores } from './look';
import { net } from './pieces';

export type Rot = 'white' | 'brown';
const FACE = [250, 118] as const;
/** How the top recedes: right and up. */
const BACK = [58, -40] as const;
const FLOOR = 176;

/** The dark wood behind and the floor the block lies on. */
export function paintFloor(c: Ctx, w: number, h: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, h, [[0, '#24131e'], [0.55, LOOK.dusk[1]], [0.62, '#3a2430'], [1, '#22131c']]);
  c.fillRect(0, 0, w, h);
  glow(c, 190, 120, 230, '#8a5a5e', 0.42, 0.6);
  const lift = wander(4, 60);
  c.fillStyle = ramp(c, 0, FLOOR - 40, 0, h, [[0, '#4a3038'], [0.4, '#38222c'], [1, '#22131c']]);
  c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) c.lineTo(x, FLOOR - 34 + lift(x) * 6);
  c.lineTo(w, h); c.fill();
  // Old leaves and grit.
  const rng = makeRng(14);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [rng() * w, FLOOR - 24 + rng() * 60];
    c.save(); c.translate(x, y); c.rotate(rng() * 3); c.scale(1, 0.45);
    c.fillStyle = mix('#7a4a3a', '#5a3a4a', rng(), 0.55);
    c.beginPath(); c.ellipse(0, 0, 3 + rng() * 8, 2 + rng() * 4, 0, 0, 7); c.fill();
    c.restore();
  }
  c.fillStyle = fade('#d8b0a4', 0.18);
  for (const [x, y] of spores([0, FLOOR - 30, w, 90], () => 0.3, 5, 9)) c.fillRect(x, y, 1.1, 1.1);
}

/** One face with the grain running across it, `w` by `h`, its top left at the origin. */
function grainFace(c: Ctx, w: number, h: number, rot: Rot, k: number, dim: number, seed: number): void {
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const base = rot === 'white' ? mix('#c4965f', '#eadcc2', k) : mix('#c4965f', '#5b3221', k);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const rng = makeRng(seed);
  // Long fibers, each its own shade; white rot parts them into strings.
  for (let i = 0; i < 34; i++) {
    const y = ((i + rng()) / 34) * h;
    const sway = wander(seed + i, 70);
    const light = rng();
    c.beginPath();
    for (let x = -4; x <= w + 4; x += 7) c.lineTo(x, y + sway(x) * (2.4 + (rot === 'white' ? 3 * k : 0)));
    c.lineWidth = 1 + rng() * 1.4;
    c.strokeStyle = rot === 'white'
      ? (i % 3 === 0 ? mix('#7d5433', '#8d745a', k, 0.45 + 0.35 * k) : mix('#a8743f', '#fffaf0', k, 0.35 + 0.6 * k * light))
      : mix('#8a5a34', '#2c150d', k, 0.3 + 0.35 * light);
    c.stroke();
  }
  if (rot === 'white' && k > 0.25) {
    // Pockets eaten out along the grain, spongy.
    const n = 46 * (k - 0.25);
    for (let i = 0; i < n; i++) {
      const [x, y, r] = [rng() * w, rng() * h, 3 + rng() * 8];
      c.fillStyle = fade('#6d5541', 0.5); c.beginPath(); c.ellipse(x, y, r * 1.7, r * 0.34, 0, 0, 7); c.fill();
      c.strokeStyle = fade('#fffaf0', 0.8); c.lineWidth = 0.9; c.beginPath(); c.ellipse(x, y + 0.9, r * 1.7, r * 0.34, 0, 0.2, 2.9); c.stroke();
    }
  }
  if (rot === 'brown' && k > 0.15) {
    // Cracks across the grain and along it, wider as the block shrinks.
    const q = (k - 0.15) / 0.85;
    const [cols, rows] = [9, 5];
    const xs = Array.from({ length: cols + 1 }, (_, i) => (i / cols) * w + (i % cols ? (rng() - 0.5) * 9 : 0));
    const ys = Array.from({ length: rows + 1 }, (_, i) => (i / rows) * h + (i % rows ? (rng() - 0.5) * 7 : 0));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      c.fillStyle = rng() < 0.5 ? fade('#1d0c08', 0.24 * q * rng()) : fade('#b06a42', 0.3 * q * rng());
      c.fillRect(xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j]);
      c.fillStyle = fade('#e0a27a', 0.35 * q); c.fillRect(xs[i], ys[j] + 0.5, xs[i + 1] - xs[i], 1.1);
    }
    const crack = (pts: [number, number][], wide: number) => {
      c.beginPath(); pts.forEach((p) => c.lineTo(...p)); c.strokeStyle = fade('#180906', 0.92); c.lineWidth = wide; c.stroke();
    };
    c.lineJoin = 'round';
    for (let i = 1; i < cols; i++) if (rng() < 0.35 + q) crack(Array.from({ length: 9 }, (_, m) => [xs[i] + (rng() - 0.5) * 3.4, (m / 8) * h]), 0.6 + 3 * q * (0.6 + 0.6 * rng()));
    for (let j = 1; j < rows; j++) if (rng() < 0.2 + q) crack(Array.from({ length: 16 }, (_, m) => [(m / 15) * w, ys[j] + (rng() - 0.5) * 3]), 0.7 + 3.2 * q * (0.6 + 0.6 * rng()));
  }
  c.fillStyle = fade(dim < 0 ? '#fff3df' : '#180a12', Math.abs(dim)); c.fillRect(0, 0, w, h);
  c.restore();
}

/** The sawn end: rings round a point off the corner, and the same rot in it. */
function endFace(c: Ctx, w: number, h: number, rot: Rot, k: number): void {
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.fillStyle = rot === 'white' ? mix('#b0804c', '#ddccb0', k) : mix('#b0804c', '#4a2719', k);
  c.fillRect(0, 0, w, h);
  c.lineWidth = 1.2;
  for (let r = 12; r < 190; r += 9) { c.strokeStyle = rot === 'white' ? mix('#7d5433', '#a08a70', k, 0.55) : mix('#7d5433', '#1f0e09', k, 0.6); c.beginPath(); c.ellipse(w * 0.3, h * 1.15, r * 0.55, r, 0, 0, 7); c.stroke(); }
  if (rot === 'brown' && k > 0.15) {
    c.strokeStyle = fade('#180906', 0.9); c.lineWidth = 0.6 + 2.4 * k;
    for (const y of [0.22, 0.44, 0.63, 0.82]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w * 0.5, h * y + 3); c.lineTo(w, h * y - 2); c.stroke(); }
    c.beginPath(); c.moveTo(w * 0.5, 0); c.lineTo(w * 0.46, h); c.stroke();
  }
  c.fillStyle = fade('#180a12', 0.3); c.fillRect(0, 0, w, h);
  c.restore();
}

const THREADS = net(6, 122, { from: -1.5, to: -0.06, threads: 11, reach: (a) => 210 - 90 * Math.abs(a), seed: 21 });

export function paintBlock(c: Ctx, rot: Rot, k: number): void {
  // Brown rot shrinks the block; white rot leaves its size and lets it sag a little.
  const s = rot === 'brown' ? 1 - 0.15 * k : 1 - 0.03 * k;
  const [w, h] = [FACE[0] * s, FACE[1] * s];
  const [bx, by] = [BACK[0] * s, BACK[1] * s];
  const [x, y] = [48 + (FACE[0] - w) * 0.45, FLOOR + 22 - h];
  c.fillStyle = fade('#0e060b', 0.5);
  c.beginPath(); c.ellipse(x + w * 0.56, FLOOR + 21, w * 0.66, 16, 0, 0, 7); c.fill();
  c.save(); c.transform(1, 0, -bx / 40, -by / 40, x + bx, y + by); grainFace(c, w, 40, rot, k, -0.16, 60); c.restore();
  c.save(); c.transform(bx / 40, by / 40, 0, 1, x + w, y); endFace(c, 40, h, rot, k); c.restore();
  c.save(); c.translate(x, y); grainFace(c, w, h, rot, k, 0.02, 70);
  // The fungus itself, creeping up from the soil at one corner.
  if (k > 0) {
    c.beginPath(); c.rect(0, 0, w, h); c.clip();
    c.globalAlpha = rot === 'brown' ? 1 - 0.72 * k : 1;
    glow(c, 0, h, 60 + 190 * k, LIT_FOOD, 0.28 * Math.min(1, 3 * k) * (1 - 0.6 * k), 0.8);
    c.beginPath(); c.arc(0, h, 40 + 330 * k, 0, 7); c.clip();
    c.lineCap = 'round';
    c.strokeStyle = fade(PALE_THREAD, 0.55); c.lineWidth = 0.8; c.stroke(new Path2D(THREADS.fine));
    c.strokeStyle = fade('#fff1da', 0.8); c.lineWidth = 1.5; c.stroke(new Path2D(THREADS.main));
  }
  c.restore();
  if (rot === 'brown' && k > 0.6) {
    // Cubes that have dropped out of it.
    const rng = makeRng(8);
    for (let i = 0; i < Math.round(26 * (k - 0.6)); i++) {
      const [cx, cy, r] = [x + 20 + rng() * (w + 50), FLOOR + 24 + rng() * 12, 5 + rng() * 5];
      shape(c, [[cx, cy], [cx + r, cy], [cx + r, cy + r * 0.8], [cx, cy + r * 0.8]], '#4e2a1b');
      shape(c, [[cx, cy], [cx + r * 0.4, cy - r * 0.4], [cx + r * 1.4, cy - r * 0.4], [cx + r, cy]], '#7c4a30');
      shape(c, [[cx + r, cy], [cx + r * 1.4, cy - r * 0.4], [cx + r * 1.4, cy + r * 0.4], [cx + r, cy + r * 0.8]], '#2e160e');
    }
  }
  if (rot === 'white' && k > 0.5) {
    // Loose strings hanging off the end.
    c.strokeStyle = fade('#f6ead2', 0.85); c.lineWidth = 1.1;
    const rng = makeRng(6);
    c.beginPath();
    for (let i = 0; i < 22 * (k - 0.4); i++) { const yy = y + 10 + rng() * (h - 16); c.moveTo(x + 2, yy); c.quadraticCurveTo(x - 9, yy + rng() * 6, x - 11 - rng() * 9, yy + 5 + rng() * 14); }
    c.stroke();
  }
}

/** The colors of the wood's three parts on the dark ground. */
export const PARTS = { cellulose: LIT_FOOD, hemicellulose: '#ecd6a4', lignin: LOOK.lit(COL.lignin) } as const;
