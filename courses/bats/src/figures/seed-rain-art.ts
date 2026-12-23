// The painting behind the seed rain (diets.ts): a clearing beside a forest,
// from above at dusk, to scale from left to right. Fruit bats cross it and
// drop seeds as they go; birds keep to the edge and to a lone tree. Under it,
// on the same scale, how much ground the plants cover at each distance.

import { makeRng } from 'didactics/rng';
import { fade, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { LOOK, NIGHT } from './look';
import { batFromAbove } from './wire-room-art';

export const W = 400;
export const H = 320;
/** Cells of 15 m by 15 m. */
export const COLS = 20;
export const ROWS = 8;
const CELL = 15.9;
export const PATCH_TOP = 32;
export const PATCH_FOOT = PATCH_TOP + ROWS * CELL;
/** Meters from the forest edge to the drawing. */
export const X = (m: number) => 70 + m * (CELL / 15);
export const CHART = { x: 70, y: 220, w: COLS * CELL, h: 70 } as const;
const TREE: readonly [number, number] = [X(210), PATCH_TOP + 64];

export interface Patch {
  years: number;
  on: { bats: boolean; birds: boolean; tree: boolean };
  /** How far the fliers have got, in crossings. */
  flown: number;
  /** Each cell's own luck, 0 to 1. */
  u: readonly number[];
  /** Plants a year taking root at `d` meters. */
  rate: (d: number) => number;
  /** The share of ground covered at `d` meters, and the part of it that birds brought. */
  bands: (d: number) => { all: number; birds: number };
}

/** A crown from above: dark at the rim, lit from the upper left. */
function crown(c: Ctx, x: number, y: number, r: number, dark: string, light: string, seed: number) {
  const rng = makeRng(seed);
  const lobes = Array.from({ length: 7 }, (_, i) => [x + r * 0.5 * Math.cos(i * 0.9 + seed), y + r * 0.5 * Math.sin(i * 0.9 + seed), r * (0.5 + rng() * 0.16)] as const);
  c.fillStyle = fade('#0d0720', 0.38);
  c.beginPath();
  c.arc(x + r * 0.22, y + r * 0.28, r * 0.98, 0, 7);
  c.fill();
  for (const [k, shade] of [[1, dark], [0.74, mix(dark, light, 0.55)], [0.4, light]] as const) {
    c.fillStyle = shade;
    c.beginPath();
    for (const [a, b, q] of lobes) {
      const [lx, ly] = [x + (a - x) * k - (1 - k) * r * 0.32, y + (b - y) * k - (1 - k) * r * 0.32];
      c.moveTo(lx + q * k, ly);
      c.arc(lx, ly, q * k, 0, 7);
    }
    c.fill();
  }
}

function ground(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#1e1440'], [1, '#170e30']]);
  c.fillRect(0, 0, W, H);
  c.fillStyle = ramp(c, 0, PATCH_TOP, 0, PATCH_FOOT, [[0, '#5a4a72'], [1, '#4d3e66']]);
  c.fillRect(X(0) - 8, PATCH_TOP, X(300) - X(0) + 8, PATCH_FOOT - PATCH_TOP);
  // Tufts of grazed grass, and a few cattle paths.
  const rng = makeRng(8);
  c.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const [x, y] = [X(0) + rng() * (X(300) - X(0) - 4), PATCH_TOP + 3 + rng() * (PATCH_FOOT - PATCH_TOP - 5)];
    c.strokeStyle = fade(i % 2 ? '#8674a0' : '#392c52', 0.5);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 1 + rng() * 2, y - 2 - rng() * 1.5);
    c.stroke();
  }
  c.save();
  c.beginPath();
  c.rect(0, PATCH_TOP, X(0) + 3, PATCH_FOOT - PATCH_TOP);
  c.clip();
  for (let i = 0; i < 46; i++) crown(c, rng() * (X(0) - 6), PATCH_TOP + (i / 46) * (PATCH_FOOT - PATCH_TOP + 8), 9 + rng() * 6, '#1c4433', '#4d8a55', i + 3);
  c.restore();
}

/** A small bird from above, wings swept back, tail forked. */
function bird(c: Ctx, x: number, y: number, way: number) {
  c.save();
  c.translate(x, y);
  c.scale(1.25 * way, 1.25);
  c.fillStyle = mix(LOOK.lit(COL.bird), '#ffffff', 0.25);
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(4, 0);
    c.quadraticCurveTo(4, s * 6, -5, s * 11);
    c.quadraticCurveTo(-1, s * 6, -3, 0);
    c.fill();
    c.beginPath();
    c.moveTo(-3, 0);
    c.lineTo(-10, s * 3.4);
    c.lineTo(-7, 0);
    c.fill();
  }
  c.beginPath();
  c.ellipse(0.5, 0, 6, 2.1, 0, 0, 7);
  c.fill();
  c.restore();
}

export function paintPatch(c: Ctx, s: Stage, p: Patch): void {
  s.still(c, 'ground', ground);
  s.still(c, 'plants', (q) => {
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < COLS; i++) {
      const d = (i + 0.5) * 15;
      const luck = p.u[i * ROWS + r];
      // The year its luck comes up, and how long it has been growing since.
      const age = p.years - -Math.log(1 - luck) / Math.max(1e-9, p.rate(d));
      if (age <= 0) continue;
      const j = makeRng(i * 31 + r * 7 + 1);
      const size = (4.6 + 4.4 * Math.min(1, age / 9)) * (0.85 + j() * 0.4);
      crown(q, X(d) + (j() - 0.5) * 8, PATCH_TOP + (r + 0.5) * CELL + (j() - 0.5) * 7, size, '#37743f', mix('#a6cf72', '#79b562', Math.min(1, age / 9)), i * 13 + r);
    }
    if (p.on.tree) crown(q, ...TREE, 15, '#1c4433', '#5f9a55', 5);
  }, { key: JSON.stringify([p.years, p.on]), box: [X(0) - 10, PATCH_TOP - 10, X(300) - X(0) + 20, PATCH_FOOT - PATCH_TOP + 20] });
  c.save();
  c.beginPath();
  c.rect(0, PATCH_TOP - 6, W, PATCH_FOOT - PATCH_TOP + 10);
  c.clip();
  if (p.on.bats) [0, 0.37, 0.71].forEach((off, i) => {
    const k = (p.flown + off) % 1;
    const x = -10 + k * (W + 30);
    const at = (q: number) => PATCH_TOP + [30, 66, 104][i] + 9 * Math.sin(q * 0.02 + i * 2);
    // Seeds it has let go, falling behind it.
    for (let n = 1; n <= 4; n++) {
      const sx = x - n * 24;
      if (sx < X(0)) break;
      c.fillStyle = fade(NIGHT.moth, 1 - n * 0.18);
      c.beginPath();
      c.arc(sx, at(sx) + n * 1.5, 3.1 - n * 0.35, 0, 7);
      c.fill();
    }
    batFromAbove(c, x, at(x), 0.18 * Math.cos(x * 0.02 + i * 2), x * 0.12);
  });
  if (p.on.birds) [0, 0.5].forEach((off, i) => {
    // Out from the trees a little way and back; or round the lone tree.
    const k = (p.flown * 0.8 + off) % 1;
    const out = 0.5 - 0.5 * Math.cos(k * 2 * Math.PI);
    if (i && p.on.tree) bird(c, TREE[0] + 26 * Math.cos(k * 6.28), TREE[1] + 17 * Math.sin(k * 6.28), Math.sin(k * 6.28) > 0 ? -1 : 1);
    else bird(c, X(-28 + out * 58), PATCH_TOP + [48, 92][i] + 8 * Math.sin(k * 6.28), k < 0.5 ? 1 : -1);
  });
  c.restore();
  // The share of ground covered at each distance, birds' part below, bats' above.
  const Y = (v: number) => CHART.y + CHART.h * (1 - v);
  c.fillStyle = fade('#000000', 0.2);
  c.fillRect(CHART.x, CHART.y, CHART.w, CHART.h);
  const area = (top: (d: number) => number, low: (d: number) => number, fill: string) => {
    c.beginPath();
    for (let d = 0; d <= 300; d += 3) c.lineTo(X(d), Y(top(d)));
    for (let d = 300; d >= 0; d -= 3) c.lineTo(X(d), Y(low(d)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  area((d) => p.bands(d).birds, () => 0, fade(LOOK.lit(COL.bird), 0.75));
  area((d) => p.bands(d).all, (d) => p.bands(d).birds, fade(NIGHT.call, 0.7));
  c.strokeStyle = LOOK.color.cream;
  c.lineWidth = 2;
  c.beginPath();
  for (let d = 0; d <= 300; d += 3) c.lineTo(X(d), Y(p.bands(d).all));
  c.stroke();
  c.fillStyle = fade(LOOK.color.cream, 0.22);
  c.fillRect(CHART.x, Y(1), CHART.w, 0.8);
  c.fillRect(CHART.x, Y(0.5), CHART.w, 0.8);
  c.fillStyle = LOOK.color.cream;
  c.fillRect(CHART.x, Y(0), CHART.w, 1.2);
}
