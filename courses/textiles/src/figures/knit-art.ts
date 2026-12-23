// The cloth in the knit figure: where every yarn runs at a given pull, and the
// painting of it. Three pieces the same size at rest, 200 by 144 units, held
// between two rods. In none of them does a yarn get longer; its path changes.
//
// Weave: the weft waves over and under the warp, and 4% of its length is in
// the waves. A pull flattens them and bends the warp more instead.
// Bias: the same weave turned 45 degrees. The square mesh leans into diamonds.
// Knit: loops, drawn with a standard curve for a plain knit stitch. For each
// width the height is solved so that the yarn in a loop keeps its length.

import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { LIT, LOOK, yarn, type Pt } from './look';

export type Kind = 'woven' | 'bias' | 'knitted';
/** How far each stretches, as a share of its width, at a full pull. Round, typical figures for a cotton cloth. */
export const STRETCH = { woven: 0.03, bias: 0.2, knitted: 0.6 } as const;

export const W = 400;
export const H = 330;
export const CX = 200;
export const CY = 122;
export const REST = { w: 200, h: 144 } as const;
const STRIP = 236;

/** Half the angle between the two sets of yarn, in degrees, when the bias is `strain` longer: 45 at rest. */
export const lean = (strain: number) => (Math.acos((1 + strain) * Math.SQRT1_2) * 180) / Math.PI;

/** One plain knit stitch, `w` wide and `2c` tall, from the foot of one loop round its head to the next foot. */
const stitchAt = (t: number, w: number, c: number): Pt => [(w * t) / (2 * Math.PI) + 0.17 * w * Math.sin(2 * t), -c * Math.cos(t)];
/** The yarn in one stitch. */
export function loopLength(w: number, c: number): number {
  let sum = 0;
  let [x, y] = stitchAt(-Math.PI, w, c);
  for (let i = 1; i <= 48; i++) {
    const [u, v] = stitchAt(-Math.PI + (i * Math.PI) / 24, w, c);
    sum += Math.hypot(u - x, v - y);
    [x, y] = [u, v];
  }
  return sum;
}
const LOOP = { w: 20, c: 13.2, row: 16 } as const;
const YARN = loopLength(LOOP.w, LOOP.c);
/** How tall the loops are, as a share of their height at rest, when `strain` wider. */
export function loopHeight(strain: number): number {
  let [lo, hi] = [0.1, 1.2];
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (loopLength(LOOP.w * (1 + strain), LOOP.c * mid) > YARN) hi = mid;
    else lo = mid;
  }
  return lo;
}

/** The size of a piece at a pull of 0 to 1: how much longer, and its height in the middle as a share of its height at rest. */
export function size(kind: Kind, pull: number): { strain: number; tall: number } {
  const strain = STRETCH[kind] * pull;
  const tall = kind === 'woven' ? 1 : kind === 'bias' ? Math.sin((lean(strain) * Math.PI) / 180) / Math.SQRT1_2 : loopHeight(strain);
  return { strain, tall };
}

/** Where a point of the cloth at rest (from its middle) lies now. The rods hold the ends at full height, so the narrowing comes in away from them. */
function place(kind: Kind, pull: number): (x: number, y: number) => Pt {
  const { strain, tall } = size(kind, pull);
  return (x, y) => {
    const k = Math.min(1, Math.max(0, (REST.w / 2 - Math.abs(x)) / (REST.w * 0.3)));
    return [CX + x * (1 + strain), CY + y * (1 - (1 - tall) * k * k * (3 - 2 * k))];
  };
}

/** The top or bottom edge of the piece now. */
export const outline = (kind: Kind, pull: number): Pt[] => {
  const at = place(kind, pull);
  const xs = Array.from({ length: 21 }, (_, i) => -REST.w / 2 + i * 10);
  return [...xs.map((x) => at(x, -REST.h / 2)), ...xs.reverse().map((x) => at(x, REST.h / 2))];
};

/** The ground: indigo with one soft light, and the darker shelf the single yarn lies on. */
export function ground(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, STRIP, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, CX - 30, CY - 20, 250, '#6f86d6', 0.34, 0.75);
  c.fillStyle = ramp(c, 0, STRIP, 0, H, [[0, '#10153a'], [1, '#1a2252']]);
  c.fillRect(0, STRIP, W, H - STRIP);
}

const PITCH = 12.5;
/** A plain weave as short bumps, one at each crossing: whichever yarn is on top. */
function weave(c: Ctx, kind: Kind, pull: number): void {
  const at = place(kind, pull);
  const turn = kind === 'bias' ? Math.SQRT1_2 : 0;
  // From yarn numbers to the cloth at rest: straight, or turned 45 degrees.
  const lay = (i: number, j: number): Pt => (turn ? [(i - j) * PITCH * turn, (i + j) * PITCH * turn] : [i * PITCH, j * PITCH]);
  const n = turn ? 14 : 8;
  const half = turn ? 0 : 0.5;
  const wide = PITCH * 0.76;
  const bumps: Record<'warp' | 'weft' | 'one', Pt[][]> = { warp: [], weft: [], one: [] };
  for (let a = -n; a <= n; a++) {
    for (let b = -n; b <= n; b++) {
      const [i, j] = [a + half, b + half];
      const [x, y] = lay(i, j);
      if (Math.abs(x) > REST.w / 2 || Math.abs(y) > REST.h / 2) continue;
      const weft = (a + b) % 2 === 0;
      const reach = 0.33;
      const [p, q] = weft ? [lay(i - reach, j), lay(i + reach, j)] : [lay(i, j - reach), lay(i, j + reach)];
      bumps[weft ? (b === 0 ? 'one' : 'weft') : 'warp'].push([at(...p), at(...q)]);
    }
  }
  // Under everything the yarns run on, dark, from one bump to the next.
  c.save();
  c.lineWidth = wide * 0.86;
  for (const [set, dye] of [[bumps.warp, LIT.warp], [bumps.weft, LIT.weft], [bumps.one, LIT.yarn]] as const) {
    c.strokeStyle = mix(dye, '#0d1130', 0.72);
    c.beginPath();
    for (const [p, q] of set) {
      const [mx, my, dx, dy] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) * 1.2, (q[1] - p[1]) * 1.2];
      c.moveTo(mx - dx, my - dy);
      c.lineTo(mx + dx, my + dy);
    }
    c.stroke();
  }
  c.restore();
  yarn(c, bumps.warp, wide, LIT.warp);
  yarn(c, bumps.weft, wide, LIT.weft);
  yarn(c, bumps.one, wide, LIT.yarn);
}

const FRONT: readonly (readonly [number, number])[] = [[-2.5, -0.72], [0.72, 2.5]];
/** One row of loops: the whole yarn, and the legs that lie in front. `at` puts a point on the page. */
function loops(n: number, w: number, c: number, at: (x: number, y: number) => Pt): { all: Pt[]; legs: Pt[][] } {
  const line = (k: number, from: number, to: number) => Array.from({ length: 15 }, (_, i): Pt => {
    const [x, y] = stitchAt(from + ((to - from) * i) / 14, w, c);
    return at((k + 0.5) * w + x, y);
  });
  const ks = Array.from({ length: n }, (_, k) => k);
  return { all: ks.flatMap((k) => [...line(k, -Math.PI, 0), ...line(k, 0, Math.PI)]), legs: ks.flatMap((k) => FRONT.map(([a, b]) => line(k, a, b))) };
}

function knit(c: Ctx, pull: number): void {
  const at = place('knitted', pull);
  const wide = 6.3;
  const rows = Array.from({ length: 8 }, (_, r) => ({ one: r === 4, ...loops(10, LOOP.w, LOOP.c, (x, y) => at(x - REST.w / 2, (r - 3.5) * LOOP.row + y)) }));
  const dye = (one: boolean) => (one ? LIT.yarn : LIT.cloth);
  for (const r of rows) yarn(c, [r.all], wide, mixHex(dye(r.one), 0.2));
  for (const r of rows) yarn(c, r.legs, wide, dye(r.one), { cap: 'butt' });
}
const mixHex = (hex: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('')}`;

/** Where the inner edges of the rods are. */
export const rods = (kind: Kind, pull: number): [number, number] => {
  const half = (REST.w / 2) * (1 + STRETCH[kind] * pull);
  return [CX - half, CX + half];
};

export function cloth(c: Ctx, kind: Kind, pull: number): void {
  const edge = outline(kind, pull);
  // Its shadow on the ground, then its own dark, seen between the yarns.
  for (const [dy, a] of [[9, 0.16], [6, 0.2], [3, 0.25]] as const) {
    c.fillStyle = fade('#070a20', a);
    c.beginPath();
    edge.forEach(([x, y], i) => (i ? c.lineTo(x + dy * 0.5, y + dy) : c.moveTo(x + dy * 0.5, y + dy)));
    c.fill();
  }
  if (kind === 'knitted') knit(c, pull);
  else weave(c, kind, pull);
  for (const x of rods(kind, pull)) rod(c, x);
}

/** A turned wooden rod with the end of the cloth lashed to it. */
function rod(c: Ctx, x: number): void {
  const [top, tall, r] = [CY - 90, 180, 7];
  c.fillStyle = fade('#070a20', 0.35);
  c.beginPath();
  c.roundRect(x - r + 4, top + 7, 2 * r, tall, r);
  c.fill();
  c.fillStyle = ramp(c, x - r, 0, x + r, 0, [[0, '#8a6a4c'], [0.3, '#d8b88e'], [0.55, '#b08a62'], [1, '#553c30']]);
  c.beginPath();
  c.roundRect(x - r, top, 2 * r, tall, r);
  c.fill();
  yarn(c, Array.from({ length: 12 }, (_, i): Pt[] => [[x - r + 0.5, CY - 63 + i * 12], [x + r - 0.5, CY - 68 + i * 12]]), 2.4, '#e9e2d0', { edge: 1 });
}

/** The followed yarn by itself, larger: its waves from the side, its crossing, or its loops. */
export function single(c: Ctx, kind: Kind, pull: number): void {
  const { strain, tall } = size(kind, pull);
  if (kind === 'woven') {
    // Edge-on. The two sets touch where they cross, so as the weft flattens the warp is pushed further out.
    const wave = 60 * (1 + strain);
    const y0 = 292;
    const high = (wave / Math.PI) * Math.sqrt(1.04 / (1 + strain) - 1);
    const x0 = CX - 2.5 * wave;
    const line: Pt[] = Array.from({ length: 121 }, (_, i) => [x0 + (i / 120) * 5 * wave, y0 - high * Math.sin((i / 120) * 10 * Math.PI)]);
    yarn(c, [line], 10, LIT.yarn);
    for (let k = 0; k < 10; k++) {
      const [x, y] = [x0 + (k + 0.5) * (wave / 2), y0 + (k % 2 ? -1 : 1) * (10.5 - high)];
      c.fillStyle = fade('#0a0d26', 0.6);
      c.beginPath(); c.arc(x, y, 6.2, 0, 7); c.fill();
      const body = c.createRadialGradient(x - 2, y - 2.4, 0.5, x, y, 5.6);
      body.addColorStop(0, mix(LIT.warp, '#ffffff', 0.5));
      body.addColorStop(0.5, LIT.warp);
      body.addColorStop(1, mix(LIT.warp, '#0d1130', 0.5));
      c.fillStyle = body;
      c.beginPath(); c.arc(x, y, 5.2, 0, 7); c.fill();
    }
  } else if (kind === 'bias') {
    const a = (lean(strain) * Math.PI) / 180;
    const [dx, dy] = [Math.cos(a) * 35, Math.sin(a) * 35];
    for (const x of [CX - 84, CX, CX + 84].map((v) => CX + (v - CX) * (1 + strain))) {
      yarn(c, [[[x - dx, 294 + dy], [x + dx, 294 - dy]]], 9, LIT.warp);
      yarn(c, [[[x - dx, 294 - dy], [x + dx, 294 + dy]]], 9, LIT.yarn);
    }
  } else {
    const k = 1.75;
    const w = LOOP.w * k * (1 + strain);
    const { all } = loops(5, w, LOOP.c * k * tall, (x, y) => [CX - 2.5 * w + x, 294 + y]);
    yarn(c, [all], 9, LIT.yarn);
  }
}
