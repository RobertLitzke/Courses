// The painting behind the stoma figure (stomata.ts): a leaf cut through and
// lit from above, as it hangs. The pore is on its shaded underside. Light
// comes down through the tall green cells, and water vapor and carbon dioxide
// pass each other in the pore. Not to scale: molecules are far smaller, and a
// real pore is about a tenth as wide as the leaf is thick.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';
import { bodies, cell, co2On, DROP, inkOn, washOn } from './look';

export const W = 400;
export const H = 358;
/** The middle of the pore, and the leaf's lower skin. */
export const CX = 204;
export const SKIN = 184;
/** Where the scene ends and the count of molecules begins. */
export const STRIP = 292;
/** The pore seen from below, in a round window. */
export const EYE = { x: 345, y: 250, r: 33 } as const;

const TOP = 34;
const LINE = '#eaf3bf';

export interface Pore {
  /** 0 shut to 1 wide open. */
  open: number;
  light: number;
  dryAir: number;
  co2: number;
  /** Water vapor outside, percent. */
  outside: number;
  /** Water leaving and carbon dioxide entering, in the model's units. */
  water: number;
  carbon: number;
  /** Water molecules out for each carbon dioxide in; 0 when it is too dark to say. */
  ratio: number;
  /** How far the gases have drifted. */
  drift: number;
}

/** The width of the pore, drawing units. */
export const poreWidth = (open: number) => 2 + open * 26;
/** The leaf arches a little. */
const sag = (x: number) => ((x - CX) / 200) ** 2 * 9;

/** Shade above and the air below, warm when it is hot and dry. */
function air(c: Ctx, p: Pore) {
  const hot = Math.max(0, (p.dryAir - 0.15) / 0.85);
  const lit = Math.min(1, p.light * 1.2);
  const layer = (stops: readonly [number, string][], alpha: number, y0: number, y1: number) => {
    c.globalAlpha = alpha;
    c.fillStyle = ramp(c, 0, y0, 0, y1, stops);
    c.fillRect(0, y0, W, y1 - y0);
    c.globalAlpha = 1;
  };
  layer([[0, '#16283a'], [1, '#0f1f2a']], 1, 0, STRIP);
  layer([[0, '#7fae4e'], [1, '#3d7441']], lit, 0, 60);
  layer([[0, '#2b6450'], [0.45, '#24574a'], [1, '#17382f']], lit, SKIN - 8, STRIP);
  layer([[0, '#a55a2c'], [0.5, '#8f4727'], [1, '#54261b']], hot * (0.25 + 0.75 * lit), SKIN - 8, STRIP);
  // The sun, over the leaf.
  glow(c, 262, -10, 260, '#fff3a8', lit, 0.4);
  glow(c, 262, -2, 80, '#fffbe0', lit, 0.55);
}

type Tint = { top: string; low: string; edge: string; body: string; line: number; damp: [string, string] };
const LIT: Tint = { top: '#e4ee72', low: '#4f8f3c', edge: '#2f6a2c', body: '#2f7a2c', line: 0.95, damp: ['#5fa86a', '#1f5a50'] };
const DIM: Tint = { top: '#3b6b56', low: '#1f4a3e', edge: '#12332c', body: '#17402f', line: 0.42, damp: ['#1d4038', '#122c2c'] };

/** One green cell: washes, green bodies round the wall, and the line over them. */
function green(c: Ctx, pts: readonly P[], t: Tint, depth: number, n: number, alpha: number) {
  const ys = pts.map((q) => q[1]);
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  // Light is used up on its way down.
  const [a, b] = [mix(t.top, t.low, depth, alpha), mix(t.top, t.low, Math.min(1, depth + 0.42), alpha)];
  washOn(c, pts, ramp(c, 0, y0, 0, y1, [[0, a], [1, b]]), fade(t.edge, 0.5 * alpha));
  bodies(pts, n).forEach(({ at, turn }, i) => {
    c.save();
    c.translate(at[0], at[1]);
    c.rotate(turn);
    c.fillStyle = mix(t.body, t.top, 0.12 + (i % 3) * 0.1, 0.85);
    c.beginPath();
    c.ellipse(0, 0, 3.7, 2, 0, 0, 7);
    c.fill();
    c.restore();
  });
  inkOn(c, pts, fade(LINE, t.line * alpha), 1.7);
}

/** The leaf in section but for its guard cells, in daylight or in the dark. */
function leaf(c: Ctx, t: Tint) {
  c.beginPath();
  for (let x = -4; x <= W + 4; x += 8) c.lineTo(x, TOP - 2 + sag(x));
  for (let x = W + 4; x >= -4; x -= 8) c.lineTo(x, SKIN + 2 + sag(x));
  c.closePath();
  c.fillStyle = ramp(c, 0, TOP, 0, SKIN, [[0, t.damp[0]], [1, t.damp[1]]]);
  c.fill();
  // The tall cells under the upper skin: a farther row showing through a nearer one.
  for (const [k, alpha] of [[0.5, 0.45], [0, 0.72]] as const) {
    for (let i = -1; i < 24; i++) {
      const x = 6 + (i + k) * 17.6;
      const h = 53 + ((i * 7 + 3) % 5) * 1.8;
      green(c, cell(x, TOP + 13 + h / 2 + sag(x), 16.4, h, 40 + i + k * 99, 0.75, 0.035), t, 0.02, 11, alpha);
    }
  }
  // The loose cells below, with air between them, and the space over the pore.
  const loose: readonly (readonly [number, number, number, number, number])[] = [
    [118, 119, 38, 25, 0.4], [288, 120, 40, 25, 0.4], [158, 111, 32, 18, 0.4], [250, 112, 34, 18, 0.4], [334, 114, 36, 22, 0.4], [386, 118, 38, 24, 0.4], [76, 112, 34, 20, 0.4],
    [102, 146, 36, 28, 0.8], [138, 141, 34, 27, 0.8], [274, 142, 34, 28, 0.8], [311, 145, 38, 29, 0.8], [352, 143, 38, 29, 0.8], [392, 148, 36, 28, 0.8],
    [124, 166, 32, 18, 0.75], [292, 167, 34, 18, 0.75], [331, 169, 36, 18, 0.75], [372, 171, 36, 18, 0.75],
  ];
  loose.forEach(([x, y, w, h, alpha], i) => green(c, cell(x, y + sag(x) * 0.8, w, h, 7 + i * 3, 0.15, 0.085), t, 0.42 + (y - 110) / 190, 9, alpha));
  // A vein, with the pipes that bring the water.
  const [vx, vy] = [33, 141];
  washOn(c, cell(vx, vy, 66, 62, 3, 0.1, 0.02), fade(t === LIT ? '#b9cf86' : '#28493f', 0.95), fade(t.edge, 0.6));
  inkOn(c, cell(vx, vy, 66, 62, 3, 0.1, 0.02), fade(LINE, t.line), 1.8);
  [[-14, -10, 14], [2, -15, 16], [17, -8, 13], [-3, 1, 13], [12, 6, 11], [-17, 5, 11]].forEach(([x, y, d], i) => {
    const pipe = cell(vx + x, vy + y, d, d, 60 + i, 0.04, 0.03);
    washOn(c, pipe, fade(t === LIT ? '#5aa3cb' : '#2f5f7c', 0.9), fade(COL.water, 0.8), [0, 0]);
    inkOn(c, pipe, fade('#f4f3d0', t.line), 2.2);
  });
  for (let i = 0; i < 9; i++) inkOn(c, cell(vx - 14 + (i % 5) * 7, vy + 17 + Math.floor(i / 5) * 6, 6, 5, 80 + i, 0.3), fade(LINE, t.line * 0.7), 1);
  // Shafts of the light that gets past the tall cells.
  if (t === LIT) {
    for (const [x, w, a] of [[142, 15, 0.16], [184, 20, 0.24], [232, 24, 0.28], [283, 18, 0.24], [330, 16, 0.18], [96, 12, 0.12]] as const) {
      const lean = (x - 262) * 0.14;
      c.fillStyle = ramp(c, 0, 92, 0, SKIN, [[0, fade('#fbf6a0', 0)], [0.22, fade('#fbf6a0', a * 0.4)], [0.65, fade('#e6f39a', a * 0.22)], [1, fade('#d8f0a0', 0)]]);
      // Laid four times, each wider, so a shaft has no hard edge.
      for (const k of [0.4, 0.7, 1, 1.3]) {
        c.beginPath();
        c.moveTo(x - w * 0.35 * k, 90);
        c.lineTo(x + w * 0.35 * k, 90);
        c.lineTo(x + lean + w * k, SKIN);
        c.lineTo(x + lean - w * k, SKIN);
        c.fill();
      }
    }
  }
  // The two skins: clear cells, waxed on the outside.
  const skin = (y: number, h: number, wax: number, from: number, to: number, seed: number) => {
    const n = Math.round((to - from) / 31);
    for (let i = 0; i < n; i++) {
      const w = (to - from) / n;
      const x = from + (i + 0.5) * w;
      const pts = cell(x, y + sag(x), w + 0.6, h, seed + i, 0.9, 0.03);
      washOn(c, pts, fade(t === LIT ? '#eff5c0' : '#456a5c', 0.62), fade(t.edge, 0.4), [0.6, 0.6]);
      inkOn(c, pts, fade(LINE, t.line), 1.5);
    }
    const edge: P[] = Array.from({ length: 14 }, (_, i) => { const x = from + ((to - from) * i) / 13; return [x, y + wax * (h / 2 + 1) + sag(x)]; });
    inkOn(c, edge, fade('#fbfbdc', t.line), 2.6, false);
  };
  skin(TOP + 6, 15, -1, -14, 414, 200);
  skin(SKIN, 16, 1, -14, CX - 52, 230);
  skin(SKIN, 16, 1, CX + 52, 418, 250);
}

/** The two guard cells in section, swelling and drawing apart as they fill. */
function guards(c: Ctx, p: Pore, dark: number) {
  const half = poreWidth(p.open) / 2;
  const lum = 1 - dark * 0.6;
  for (const s of [-1, 1]) {
    // The outer end stays joined to the skin; the inner one moves.
    const [inner, outer] = [CX + s * (half + 1), CX + s * 53];
    const w = Math.abs(outer - inner);
    const mid = (inner + outer) / 2;
    const h = 21 + 9 * p.open;
    const pts = cell(mid, SKIN - 1, w, h, 5, 0.08, 0.02).map(([x, y]): P => [x, y - (1 - Math.abs(x - mid) / w) * 2 * p.open]);
    c.fillStyle = mix('#2c6b4e', '#10272a', dark);
    c.fill(new Path2D(`M${pts.map((q) => q.join(',')).join('L')}Z`));
    washOn(c, pts, ramp(c, 0, SKIN - h / 2, 0, SKIN + h / 2, [[0, mix('#e9f08a', '#46755f', dark)], [1, mix('#7db64a', '#24503f', dark)]]), fade('#2f6a2c', 0.6), [0, 0]);
    // Water in the middle: it is what swells the cell.
    const wet = cell(mid + s * 2, SKIN - 1, w * (0.34 + 0.2 * p.open), h * (0.3 + 0.26 * p.open), 9, 0.1, 0.02);
    washOn(c, wet, mix('#8fd0ea', '#3c6d84', dark), fade(COL.water, 0.8), [0, 0]);
    for (const { at, turn } of bodies(pts, 10, 0.8)) {
      c.save();
      c.translate(at[0], at[1]);
      c.rotate(turn);
      c.fillStyle = mix('#2f7a2c', '#17402f', dark);
      c.beginPath();
      c.ellipse(0, 0, 3.4, 1.8, 0, 0, 7);
      c.fill();
      c.restore();
    }
    inkOn(c, pts, mix('#f7fad2', '#9db8a4', dark), 2);
    // The wall along the pore is thick, so the cell bows away from it.
    const lip: P[] = [[-0.34, 0.16], [-0.16, 0.03], [0, 0.015], [0.16, 0.03], [0.34, 0.16]].map(([v, u]) => [inner + s * u * w, SKIN - 1 + v * h]);
    inkOn(c, lip, fade('#fffbe0', lum), 5.5, false);
  }
}

/** The same pore from below, between its two bean-shaped cells. */
function eye(c: Ctx, p: Pore, dark: number) {
  const { x, y, r } = EYE;
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = mix('#86b95a', '#1d4038', dark);
  c.fill();
  c.clip();
  // Jigsaw cells of the skin.
  c.strokeStyle = fade(LINE, 0.55 - 0.3 * dark);
  c.lineWidth = 1.1;
  for (const [a, b] of [[-32, 16], [-20, -20], [18, -23], [31, 9], [12, 25], [-14, 27]]) {
    c.beginPath();
    for (let i = 0; i <= 18; i++) {
      const u = 0.55 + i / 18;
      const w = Math.sin(i * 1.15) * 2.4;
      c.lineTo(x + a * u + (-b / 33) * w, y + b * u + (a / 33) * w);
    }
    c.stroke();
  }
  const gap = 0.7 + 7.6 * p.open;
  const wide = 11.5 + 2.6 * p.open;
  c.fillStyle = '#0b1f1b';
  c.beginPath();
  c.ellipse(x, y, gap + 1, 15.5, 0, 0, 7);
  c.fill();
  for (const s of [-1, 1]) {
    const pts: P[] = [];
    for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 12; pts.push([x + s * (gap + wide) * Math.cos(a), y + 22 * Math.sin(a)]); }
    for (let i = 12; i >= 0; i--) { const a = -Math.PI / 2 + (Math.PI * i) / 12; pts.push([x + s * gap * Math.cos(a), y + 15.5 * Math.sin(a)]); }
    washOn(c, pts, mix('#cfe27a', '#3b6b56', dark), fade('#2f6a2c', 0.7), [0, 0]);
    for (let i = 0; i < 7; i++) {
      const a = -1.1 + i * 0.37;
      c.fillStyle = mix('#2f7a2c', '#17402f', dark);
      c.beginPath();
      c.ellipse(x + s * (gap + wide * 0.55) * Math.cos(a), y + 18.5 * Math.sin(a), 2.1, 2.6, 0, 0, 7);
      c.fill();
    }
    inkOn(c, s > 0 ? pts : [...pts].reverse(), mix('#f7fad2', '#9db8a4', dark), 1.7);
  }
  c.restore();
  c.strokeStyle = fade(LINE, 0.9);
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.stroke();
}

function drops(c: Ctx, at: readonly (readonly [number, number, number])[], alpha: number) {
  c.fillStyle = fade(DROP, alpha);
  c.beginPath();
  for (const [x, y, r] of at) {
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, 7);
  }
  c.fill();
}

function gases(c: Ctx, p: Pore) {
  const half = poreWidth(p.open) / 2;
  const rng = makeRng(1987);
  // Vapor standing in the air: always thick inside the leaf, and as thick outside as the air is damp.
  const still: [number, number, number][] = [];
  for (let i = 0; i < 46; i++) {
    const a = rng() * 7;
    const r = Math.sqrt(rng());
    still.push([CX + Math.cos(a) * r * 44, 149 + Math.sin(a) * r * 19, 1.3]);
  }
  drops(c, still, 0.6);
  const out: [number, number, number][] = [];
  for (let i = 0; i < Math.round(p.outside * 40); i++) out.push([(i * 61.8 + rng() * 9) % W, SKIN + 22 + rng() * (STRIP - SKIN - 26), 1.1]);
  drops(c, out, 0.3);
  // Vapor leaving: through the pore, then fanning out and thinning.
  glow(c, CX, SKIN + 40, 62, DROP, Math.min(0.5, p.water * 0.2), 0.9);
  const near: [number, number, number][] = [];
  const far: [number, number, number][] = [];
  const n = Math.round(Math.min(150, p.water * 62));
  for (let i = 0; i < n; i++) {
    const side = rng() * 2 - 1;
    const swirl = rng() * 6;
    const u = (rng() + p.drift * (0.05 + rng() * 0.03)) % 1;
    const y = 140 + u * 146;
    const off = Math.min(1, Math.abs(y - SKIN) / (y < SKIN ? 46 : 100));
    const x = CX + side * (half * 0.7 + (y < SKIN ? 40 : 84) * off ** 1.3) + Math.sin(u * 9 + swirl) * 5 * off;
    const r = 1.3 + rng() * 0.7;
    if (Math.abs(y - SKIN) < 14 && Math.abs(x - CX) > half - 1.5) continue;
    (u < 0.75 ? near : far).push([x, y, r]);
  }
  drops(c, near, 0.95);
  drops(c, far, 0.5);
  // Carbon dioxide outside, more of it when there is more.
  const spots: readonly P[] = [[NAMED[0], NAMED[1]], [300, 262], [152, 214], [288, 216], [130, 279], [392, 212], [272, 280], [306, 280], [392, 286], [274, 256], [140, 246], [176, 256], [262, 214], [180, 236], [290, 234], [240, 216], [160, 262], [235, 262]];
  const count = Math.round(p.co2 / 40);
  spots.slice(0, count).forEach(([x, y], i) => co2On(c, x + (i ? Math.sin(p.drift * 0.3 + i * 2) * 4 : 0), y, i * 1.3 - 0.3 + p.drift * 0.08 * Math.min(1, i), 2.6, 0.95));
  // And going in, up to the green cells, when there is light to use it.
  const inward = p.light > 0.05 ? Math.max(1, Math.round(Math.min(6, p.carbon * 6))) : 0;
  for (let i = 0; i < inward; i++) {
    const u = (i / inward + 0.3 + p.drift * 0.045) % 1;
    const y = 262 - u * 146;
    const from = Math.max(0, (y - SKIN - 12) / 66);
    const to = Math.max(0, (SKIN - 18 - y) / 50);
    const s = i % 2 ? 1 : -1;
    co2On(c, CX + s * (from ** 1.3 * 46 + to ** 0.8 * 54), y, 0.5 + i, 3.3, Math.min(1, u * 8, (1 - u) * 8));
  }
}
/** The carbon dioxide molecule that carries the name. */
export const NAMED = [262, 238] as const;

/** The price in molecules: one carbon dioxide, then its water in columns of ten. */
const COL_X = 34;
const PITCH = 3.95;
function count(c: Ctx, p: Pore) {
  c.fillStyle = '#0d1f18';
  c.fillRect(0, STRIP, W, H - STRIP);
  inkOn(c, Array.from({ length: 9 }, (_, i): P => [i * 50, STRIP]), fade(LINE, 0.6), 1.4, false);
  if (!p.ratio) return;
  co2On(c, 17, STRIP + 27, 0, 4.2);
  const at: [number, number, number][] = [];
  for (let i = 0; i < Math.round(p.ratio); i++) {
    const col = Math.floor(i / 10);
    at.push([COL_X + col * PITCH + Math.floor(col / 10) * 0.9, STRIP + 9 + (i % 10) * 3.95, 1.45]);
  }
  drops(c, at, 1);
}
/** Where the `n`th molecule's column stands. */
export const tallyX = (n: number) => COL_X + (n / 10) * PITCH + Math.floor(n / 100) * 0.9 - 2.4;

export function paintPore(c: Ctx, s: Stage, p: Pore): void {
  const lit = Math.min(1, p.light * 1.25);
  air(c, p);
  const box = [0, TOP - 14, W, SKIN - TOP + 40] as const;
  s.still(c, 'dim', (k) => leaf(k, DIM), { box });
  c.globalAlpha = lit;
  s.still(c, 'lit', (k) => leaf(k, LIT), { box });
  c.globalAlpha = 1;
  // The light that gets through the tall cells.
  c.globalCompositeOperation = 'screen';
  glow(c, 262, 28, 190, '#f7ec7a', 0.42 * lit, 0.5);
  c.globalCompositeOperation = 'source-over';
  guards(c, p, 1 - lit);
  gases(c, p);
  eye(c, p, 1 - lit);
  count(c, p);
}
