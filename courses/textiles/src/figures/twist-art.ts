// The painting in the twist figure: a yarn close up, as the fibers in it. Each
// fiber is a helix round the yarn, and only the half of it that faces the
// reader is drawn, so the slant is the true one: a yarn 1 mm across drawn 36
// units wide, at `t` turns a centimeter.

import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { LIT, LOOK, yarn, type Pt } from './look';

export const [W, H] = [400, 344];
export const X = 104;
const [TOP, FOOT] = [52, 232];
/** Units to a centimeter along the yarn. */
const CM = 360;
export const WOOL = '#e6dcc2';

export function ground(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, X - 10, 130, 210, '#6f86d6', 0.36, 0.9);
  // The shelf a dropped weight lands on.
  c.fillStyle = ramp(c, 0, 318, 0, H, [[0, '#10153a'], [1, '#1a2252']]);
  c.fillRect(0, 318, W, H - 318);
  // The beam and its hook.
  c.fillStyle = ramp(c, 0, 34, 0, 46, [[0, '#d8b88e'], [0.4, '#b08a62'], [1, '#553c30']]);
  c.fillRect(X - 62, 34, 124, 11);
}

const SHADES = 6;
const TORN = 58;
/** The front of a bundle of `n` fibers wound round a line `at(y)`, `r` in radius, from y0 to y1. `rate` is turns a unit, positive for Z. */
function bundle(c: Ctx, at: (y: number) => number, r: number, y0: number, y1: number, torn: 0 | 1 | -1, rate: number, n: number, dye: string, wide: number, front: (y: number) => boolean = () => true, round = false): void {
  const paths = Array.from({ length: SHADES }, () => new Path2D());
  const body = new Path2D();
  const STEP = 3;
  // Where the yarn has parted, each fiber ends at its own length, and the body fades out before them.
  const from = (k: number) => (torn < 0 ? y0 + TORN * (((k * 7) % n) / n) : y0);
  const upto = (k: number) => (torn > 0 ? y1 - TORN * (((k * 7) % n) / n) : y1);
  const solid = (y: number) => (torn > 0 ? y < y1 - TORN * 0.7 : torn < 0 ? y > y0 + TORN * 0.7 : true);
  for (let y = y0; y < y1; y += STEP) {
    if (!front(y)) continue;
    const z = Math.min(y1, y + STEP + 0.6);
    if (solid(y)) { body.moveTo(at(y) - r, y); body.lineTo(at(y) + r, y); body.lineTo(at(z) + r, z); body.lineTo(at(z) - r, z); body.closePath(); }
    for (let k = 0; k < n; k++) {
      if (y < from(k) || y > upto(k)) continue;
      const turn = (v: number) => (k / n) * 2 * Math.PI - 2 * Math.PI * rate * v;
      const [a, b] = [turn(y), turn(z)];
      if (Math.cos(a) < 0.02 || Math.cos(b) < 0.02) continue;
      const [s, t] = [Math.sin(a), Math.sin(b)];
      const shade = Math.max(0, Math.min(SHADES - 1, Math.floor(((s + 1) / 2) * SHADES)));
      paths[shade].moveTo(at(y) + s * r * 0.95, y);
      paths[shade].lineTo(at(z) + t * r * 0.95, z);
    }
  }
  c.fillStyle = mix(dye, '#0d1130', 0.62);
  c.fill(body);
  c.lineWidth = wide;
  // Lit from the upper left: brightest a third of the way in.
  if (round) {
    const all = new Path2D();
    for (const p of paths) all.addPath(p);
    const x = at(y0);
    c.strokeStyle = ramp(c, x - r, 0, x + r, 0, [[0, mix(dye, '#0d1130', 0.3)], [0.32, mix(dye, '#ffffff', 0.6)], [0.6, dye], [1, mix(dye, '#0d1130', 0.6)]]);
    c.lineCap = 'round';
    c.stroke(all);
    return;
  }
  [0.22, -0.3, -0.38, -0.08, 0.16, 0.42].forEach((k, i) => {
    c.strokeStyle = k < 0 ? mix(dye, '#ffffff', -k * 1.3) : mix(dye, '#0d1130', k);
    c.stroke(paths[i]);
  });
}

/** Loose ends standing off the yarn: fewer the harder it is twisted. */
function fuzz(c: Ctx, y0: number, y1: number, r: number, many: number): void {
  c.strokeStyle = fade(WOOL, 0.6);
  c.lineWidth = 0.9;
  c.beginPath();
  for (let i = 0; i < many; i++) {
    const y = y0 + ((i * 67) % 100) / 100 * (y1 - y0);
    const side = i % 2 ? 1 : -1;
    const long = 9 + ((i * 31) % 11);
    c.moveTo(X + side * r * 0.9, y);
    c.quadraticCurveTo(X + side * (r + long * 0.7), y - long * 0.4, X + side * (r + long), y + (i % 3 ? long * 0.7 : -long * 0.7));
  }
  c.stroke();
}

/** The hanging yarn. `gap` is how far its two halves have drawn apart, 0 when it holds. */
export function hanging(c: Ctx, twist: number, dir: 'Z' | 'S', plied: boolean, gap: number): void {
  const way = dir === 'Z' ? 1 : -1;
  const mid = (TOP + FOOT) / 2;
  const R = 22 - 5 * (1 - Math.exp(-twist / 3));
  const halves: [number, number, 1 | -1][] = gap > 0.5 ? [[TOP, mid + 24, 1], [mid - 24 + gap, FOOT + gap, -1]] : [[TOP, FOOT, 1]];
  for (const [y0, y1, end] of halves) {
    const torn = gap > 0.5 ? end : 0;
    if (!plied) {
      // The steeper the fibers lie, the closer their turns: fewer are drawn, each still with a groove beside it.
      const rate = twist / CM;
      const cos = Math.cos(Math.atan(2 * Math.PI * R * rate));
      const n = Math.round(19 * Math.max(0.4, Math.min(1, cos * 1.25)));
      bundle(c, () => X, R, y0, y1, torn, way * rate, n, WOOL, Math.max(1.6, ((0.76 * 2 * Math.PI * R) / n) * cos), undefined, true);
    }
    else {
      // Two singles wound round each other the other way, at about two thirds of their own twist.
      const rate = (-way * twist * 0.66) / CM;
      const r = R * 0.72;
      const lay = (j: number) => (y: number) => X + r * 0.92 * Math.sin(j * Math.PI - 2 * Math.PI * rate * y);
      const near = (j: number) => (y: number) => Math.cos(j * Math.PI - 2 * Math.PI * rate * y) >= 0;
      for (const over of [false, true]) for (const j of [0, 1]) {
        const isNear = near(j);
        bundle(c, lay(j), r, y0, y1, torn, (way * twist * 0.34) / CM, 13, j ? LIT.yarn : WOOL, 3.6, (y) => isNear(y) === over);
      }
    }
    fuzz(c, y0 + 8, y1 - 8, R, Math.round((plied ? 7 : 13) * Math.exp(-twist / 9)) + 2);
  }
  weight(c, FOOT + gap);
  c.strokeStyle = '#c9cfe0';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(X, 47, 7, Math.PI * 0.95, Math.PI * 0.05);
  c.stroke();
}

/** An iron weight with a ring, its top at y. */
function weight(c: Ctx, y: number): void {
  c.strokeStyle = '#8e97ad';
  c.lineWidth = 5;
  c.beginPath();
  c.arc(X, y + 2, 9, 0, 7);
  c.stroke();
  c.fillStyle = ramp(c, X - 34, 0, X + 34, 0, [[0, '#4a5166'], [0.28, '#a3acc2'], [0.6, '#5b6379'], [1, '#262b3d']]);
  c.beginPath();
  c.moveTo(X - 24, y + 12);
  c.lineTo(X + 24, y + 12);
  c.lineTo(X + 33, y + 58);
  c.quadraticCurveTo(X + 34, y + 63, X + 28, y + 63);
  c.lineTo(X - 28, y + 63);
  c.quadraticCurveTo(X - 34, y + 63, X - 33, y + 58);
  c.fill();
}

/** A slack length hung between two pegs: a plain loop, or one that has wound round itself. `turns` is how far. */
export function slack(c: Ctx, x: number, y: number, dir: 'Z' | 'S', plied: boolean, turns: number): void {
  const half = 38;
  const lean = (dir === 'Z') === !plied ? 'Z' : 'S';
  const pts: Pt[] = [];
  if (turns <= 0) {
    for (let i = 0; i <= 40; i++) { const u = i / 20 - 1; pts.push([x + u * half, y + 62 * (1 - Math.abs(u) ** 2.4)]); }
    yarn(c, [pts], plied ? 9 : 6.5, plied ? '#dfaeb0' : WOOL, { twist: lean });
  } else {
    // The two legs meet, wind round each other `turns` times, and end in a small loop.
    const [join, long] = [y + 22, 12 + turns * 12];
    const r = 4.6;
    const leg = (s: 1 | -1): Pt[] => [
      ...Array.from({ length: 13 }, (_, i): Pt => { const k = i / 12; return [x + s * (half + (0 - half) * (3 * k * k - 2 * k ** 3)), y + (join - y) * k]; }),
      ...Array.from({ length: 40 }, (_, i): Pt => { const k = (i + 1) / 40; return [x + s * r * Math.sin(k * turns * Math.PI), join + long * k]; }),
    ];
    const end = join + long;
    const [a, b] = [leg(-1), leg(1)];
    yarn(c, [a], 6.5, WOOL, { twist: lean });
    yarn(c, [b], 6.5, WOOL, { twist: lean });
    // The legs trade places at every half turn. The yarn untwists by winding on itself the other way,
    // so at each crossing the leg on top is the one that runs like the middle of the other letter.
    const at = (k: number) => 13 + Math.round((Math.min(k, turns) * 40) / turns) - 1;
    for (let k = 1; k < turns; k++) yarn(c, [((k % 2 === 1) === (dir === 'Z') ? a : b).slice(at(k - 0.45), at(k + 0.45) + 1)], 6.5, WOOL, { twist: lean, cap: 'butt' });
    yarn(c, [Array.from({ length: 25 }, (_, i): Pt => { const q = (i / 24) * 2 * Math.PI; return [x + 7.5 * Math.sin(q), end + 8.5 - 8.5 * Math.cos(q)]; })], 6.5, WOOL, { twist: lean });
  }
  for (const s of [-1, 1]) {
    c.fillStyle = '#b08a62';
    c.beginPath(); c.arc(x + s * half, y - 1, 5.6, 0, 7); c.fill();
    c.fillStyle = '#d8b88e';
    c.beginPath(); c.arc(x + s * half - 1.4, y - 2.4, 2.6, 0, 7); c.fill();
  }
}
