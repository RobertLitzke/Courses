// The painting behind the stoma figure (stomata.ts): a block cut out of a
// leaf through the middle of one pore. The leaf's skin runs back to the sky,
// the two guard cells arch over the pore, and below them is the damp air
// among the leaf's green cells. The sky is the weather the reader sets.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, mix, quiet, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';

export const W = 400;
export const H = 338;
/** The middle of the pore, and the front edge of the leaf's skin. */
export const CX = 204;
export const SKIN = 142;
/** Where the scene ends and the tally of molecules begins. */
export const STRIP = 270;

export const VAPOR = '#a5dcf5';
export const GAS = '#dcdfe6';

const C = {
  night: '#10172e', dusk: '#263a5c', day: '#12607f', dayLow: '#bfe8cb', hot: '#a5482c', hotLow: '#ffc572',
  air: '#0b2024', damp: '#2c6a72', wall: '#dcebb4', bright: '#a9cf63', deepLeaf: '#1f4a24', panel: '#0e1c16',
};

export interface Pore {
  /** 0 shut to 1 wide open. */
  open: number;
  light: number;
  dryAir: number;
  soil: number;
  co2: number;
  /** Water leaving and carbon dioxide entering, in the model's units. */
  water: number;
  carbon: number;
  /** Water molecules out for each carbon dioxide in; 0 when it is too dark to say. */
  ratio: number;
  /** How far the gases have drifted. */
  drift: number;
}

/** The width of the pore, drawing units. */
export const poreWidth = (open: number) => 3 + open * 27;

function sky(c: Ctx, p: Pore) {
  const lit = Math.min(1, p.light * 1.25);
  const hot = Math.max(0, (p.dryAir - 0.2) / 0.8);
  const hex = (a: string, b: string, t: number) => {
    const m = mix(a, b, t).match(/\d+/g)!.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0'));
    return `#${m.join('')}`;
  };
  const high = hex(C.night, hex(C.day, C.hot, hot), lit);
  const low = hex(C.dusk, hex(C.dayLow, C.hotLow, hot), lit);
  c.fillStyle = ramp(c, 0, 0, 0, 124, [[0, high], [0.55, mix(high, low, 0.45)], [1, low]]);
  c.fillRect(0, 0, W, 130);
  if (lit < 0.5) {
    c.globalAlpha = 1 - lit * 2;
    stars(c, W, 100, 28, '#eef0ff', 3);
    c.globalAlpha = 1;
  }
  const [x, y] = [346, 44];
  glow(c, x, y, 130, hot > 0.4 ? '#ffd98a' : '#fff2c0', 0.85 * lit);
  c.fillStyle = mix('#c9d3ee', hot > 0.5 ? '#ffe49a' : '#fff6d2', lit, 0.35 + 0.65 * Math.max(lit, 0.6));
  c.beginPath();
  c.arc(x, y, 19, 0, 7);
  c.fill();
  // Damp air hangs in bars; hot dry air has none.
  const rng = makeRng(14);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = fade('#f4fbf2', (1 - hot) * (0.08 + 0.12 * lit));
    c.beginPath();
    c.ellipse(rng() * W, 58 + rng() * 52, 40 + rng() * 70, 1 + rng() * 3, 0, 0, 7);
    c.fill();
  }
}

/** The leaf's skin behind the cut, in jigsaw cells that shrink with distance, and its waxy shine. */
function skin(c: Ctx) {
  const back = (x: number) => 108 + ((x - 210) / 200) ** 2 * 5;
  c.beginPath();
  c.moveTo(-2, SKIN + 4);
  for (let x = -2; x <= W + 4; x += 8) c.lineTo(x, back(x));
  c.lineTo(W + 2, SKIN + 4);
  c.closePath();
  c.fillStyle = ramp(c, 0, 107, 0, SKIN, [[0, '#cfe48e'], [0.3, '#8fbb57'], [1, '#4d8037']]);
  c.fill();
  c.save();
  c.clip();
  // Jigsaw cells: rows of wavy walls, wider and bolder toward the cut.
  const rows = [111, 117, 125, 135, 150];
  const rng = makeRng(20);
  c.lineJoin = 'round';
  const wall = (y: number, k: number) => {
    c.beginPath();
    for (let x = -4; x <= W + 4; x += 1.5) {
      const py = y + Math.sin(x / (2.1 + k * 1.15)) * (0.5 + k * 0.62) + Math.sin(x / (5.3 + k * 2)) * (0.3 + k * 0.3);
      if (x < -3) c.moveTo(x, py);
      else c.lineTo(x, py);
    }
    c.stroke();
  };
  rows.slice(0, 4).forEach((y0, r) => {
    const y1 = rows[r + 1];
    c.strokeStyle = fade('#eaf6c4', 0.45);
    c.lineWidth = 0.5 + r * 0.2;
    if (r) wall(y0, r);
    const w = 17 + r * 12;
    for (let x = -rng() * w; x < W + w; x += w * (0.8 + rng() * 0.4)) {
      const px = CX + (x - CX);
      const slant = (px - CX) * 0.035 * (1 + r * 0.4);
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const qx = px + slant * u + Math.sin(u * 8.5 + r * 2) * w * 0.075;
        if (i) c.lineTo(qx, y0 + u * (y1 - y0));
        else c.moveTo(qx, y0);
      }
      c.stroke();
      c.fillStyle = fade(rng() > 0.5 ? '#f6ffd9' : '#2f5a26', 0.13);
      c.beginPath();
      c.ellipse(px + w * 0.45, (y0 + y1) / 2, w * 0.32, (y1 - y0) * 0.27, 0, 0, 7);
      c.fill();
    }
  });
  glow(c, 330, 116, 120, '#fffbd0', 0.5, 0.2);
  c.restore();
}

/** One round leaf cell, a clear bag with its green bodies pressed to the wall. */
function cell(c: Ctx, x: number, y: number, rx: number, ry: number, seed: number, plump: number) {
  const n = wander(seed, 1, 0);
  const rng = makeRng(seed);
  const at = (a: number, k: number): [number, number] => {
    const r = k * plump * (1 + 0.07 * n((Math.cos(a) + 1) * 2) + 0.06 * n((Math.sin(a) + 1) * 2 + 9));
    return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r];
  };
  const ring = (k: number) => Array.from({ length: 40 }, (_, i) => at((i / 40) * Math.PI * 2, k));
  glow(c, x, y + ry * 0.35, rx * 1.35, '#04140f', 0.5, ry / rx);
  shape(c, ring(1), ramp(c, 0, y - ry, 0, y + ry, [[0, '#cfe58c'], [0.4, '#7fb04a'], [1, '#2a5a2e']]));
  shape(c, ring(0.7), ramp(c, 0, y - ry * 0.7, 0, y + ry * 0.7, [[0, '#d3ea9c'], [0.5, '#93c05e'], [1, '#467f3b']]));
  const m = Math.round((rx + ry) / 5.6);
  for (let i = 0; i < m; i++) {
    const a = (i / m) * Math.PI * 2 + rng() * 0.25;
    const [px, py] = at(a, 0.78);
    c.save();
    c.translate(px, py);
    c.rotate(Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx));
    c.fillStyle = mix(COL.leaf, C.deepLeaf, 0.25 + rng() * 0.4);
    c.beginPath();
    c.ellipse(0, 0, 4.9, 2.9, 0, 0, 7);
    c.fill();
    c.fillStyle = fade('#c8e88a', 0.6);
    c.beginPath();
    c.ellipse(-0.8, -0.9, 2.5, 0.9, 0, 0, 7);
    c.fill();
    c.restore();
  }
  shape(c, ring(1), 'rgba(0,0,0,0)');
  c.strokeStyle = C.wall;
  c.lineWidth = 1.5;
  c.stroke();
}

/** Inside: damp air and round cells, and the skin's clear cells in a row above them. */
function inside(c: Ctx, soil: number) {
  c.fillStyle = ramp(c, 0, SKIN, 0, STRIP, [[0, C.damp], [0.5, mix(C.damp, C.air, 0.55)], [1, C.air]]);
  c.fillRect(0, SKIN - 2, W, STRIP - SKIN + 4);
  glow(c, CX, 196, 92, '#7fd0d6', 0.5, 0.65);
  const plump = 0.93 + 0.09 * soil;
  // The farther cells, dim in the wet air.
  c.globalAlpha = 0.42;
  [[142, 214, 20, 15], [262, 216, 21, 15], [88, 208, 20, 13], [320, 208, 22, 14], [204, 250, 24, 13], [30, 208, 18, 13], [372, 212, 18, 14]].forEach(([x, y, a, b], i) => cell(c, x, y, a, b, 70 + i, plump));
  c.globalAlpha = 1;
  const near = [
    [14, 188, 24, 19], [62, 191, 25, 20], [109, 187, 21, 17], [297, 188, 22, 18], [345, 190, 25, 20], [393, 187, 22, 19],
    [38, 230, 26, 20], [90, 232, 25, 20], [138, 246, 25, 19], [270, 246, 25, 19], [320, 231, 26, 20], [373, 231, 26, 20],
    [10, 264, 24, 16], [64, 268, 27, 17], [116, 274, 24, 14], [182, 274, 28, 15], [234, 275, 24, 14], [296, 274, 26, 14], [348, 268, 27, 17], [398, 266, 22, 17],
  ];
  near.forEach(([x, y, a, b], i) => cell(c, x, y, a, b, 11 + i, plump));
  // The leaf's own cells are the setting: quieter than the pore and its gases.
  quiet(c, 0, SKIN, W, STRIP - SKIN, '#2c5648', 0.4);
  c.fillStyle = ramp(c, 0, 172, 0, STRIP, [[0, fade('#07201c', 0)], [0.45, fade('#07201c', 0.16)], [1, fade('#07201c', 0.62)]]);
  c.fillRect(0, 172, W, STRIP - 172);
  // The skin in section: clear cells without green bodies, under a film of wax.
  const cells = [[-14, 26], [27, 32], [71, 34], [115, 32], [156, 20]];
  for (const [x0, w] of [...cells, ...cells.map(([x, wd]) => [2 * CX - x - wd, wd])]) {
    c.fillStyle = ramp(c, 0, SKIN, 0, SKIN + 30, [[0, '#e6f3c4'], [0.4, '#b4d68c'], [1, '#6d9f62']]);
    c.beginPath();
    c.roundRect(x0, SKIN - 1, w + 11, 29, [5, 5, 12, 12]);
    c.fill();
    c.strokeStyle = C.wall;
    c.lineWidth = 1.4;
    c.stroke();
    c.fillStyle = fade('#ffffff', 0.35);
    c.beginPath();
    c.ellipse(x0 + (w + 11) / 2, SKIN + 6, w * 0.36, 2, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = '#f0f6cf';
  c.fillRect(0, SKIN - 2.4, W, 2.4);
}

/** The two guard cells: their cut ends in front, arching back over the skin to meet behind the pore. */
function guards(c: Ctx, open: number) {
  const half = poreWidth(open) / 2;
  const rx = 21 + 1.5 * open;
  const ry = 15.5 + 3 * open;
  const y = SKIN + 9;
  // Behind: the far half of the pair, lying on the skin.
  const back = 27;
  c.beginPath();
  c.ellipse(CX, SKIN - 1, half + rx * 1.72, back, 0, Math.PI, 0);
  c.closePath();
  c.fillStyle = ramp(c, 0, SKIN - back, 0, SKIN, [[0, '#dcefa0'], [0.35, '#a3cb62'], [1, '#6f9f42']]);
  c.fill();
  c.strokeStyle = '#edf6c8';
  c.lineWidth = 1.4;
  c.stroke();
  c.beginPath();
  c.ellipse(CX, SKIN - 1, half + rx * 1.72, back, 0, Math.PI, 0);
  c.save();
  c.clip();
  const rng = makeRng(6);
  for (let i = 0; i < 22; i++) {
    const a = Math.PI + (0.08 + 0.84 * ((i + 0.5) / 22)) * Math.PI;
    const k = 0.62 + rng() * 0.24;
    c.fillStyle = mix(COL.leaf, C.deepLeaf, rng() * 0.45, 0.85);
    c.beginPath();
    c.ellipse(CX + Math.cos(a) * (half + rx * 1.72) * k, SKIN - 1 + Math.sin(a) * back * k, 4, 1.9, 0, 0, 7);
    c.fill();
  }
  c.restore();
  // The pore going back into the dark, its lips thick.
  c.beginPath();
  c.ellipse(CX, SKIN, half + 3.4, 17, 0, Math.PI, 0);
  c.fillStyle = '#f3f8d6';
  c.fill();
  c.beginPath();
  c.ellipse(CX, SKIN, half, 14.5, 0, Math.PI, 0);
  c.fillStyle = ramp(c, 0, SKIN - 15, 0, SKIN, [[0, '#17352f'], [1, C.damp]]);
  c.fill();
  c.fillStyle = ramp(c, 0, SKIN, 0, SKIN + 26, [[0, C.damp], [1, fade(C.damp, 0)]]);
  c.fillRect(CX - half, SKIN - 0.5, 2 * half, 27);
  for (const side of [-1, 1]) {
    const x = CX + side * (half + rx);
    c.save();
    c.translate(x, y);
    c.scale(side, 1);
    // A ledge of wall reaches over the pore from each cell, above and below.
    c.beginPath();
    c.moveTo(-rx - 1.5, -5);
    c.bezierCurveTo(-rx - 1, -ry * 0.95, -rx * 0.5, -ry - 1.5, 0, -ry);
    c.bezierCurveTo(rx * 0.75, -ry, rx, -ry * 0.4, rx, 1);
    c.bezierCurveTo(rx, ry * 0.8, rx * 0.4, ry, -rx * 0.1, ry);
    c.bezierCurveTo(-rx * 0.7, ry, -rx - 0.5, ry * 0.7, -rx, 4);
    c.closePath();
    c.fillStyle = ramp(c, 0, -ry, 0, ry, [[0, '#e3f2a6'], [0.4, '#a9d066'], [1, '#4f8a3c']]);
    c.fill();
    c.strokeStyle = '#f3f8d6';
    c.lineWidth = 2;
    c.stroke();
    // The wall is thickest along the pore: it stays put while the rest of the cell swells.
    c.beginPath();
    c.moveTo(-rx * 0.55, -ry + 1.5);
    c.quadraticCurveTo(-rx - 1, -ry * 0.55, -rx + 0.4, 0);
    c.quadraticCurveTo(-rx - 0.5, ry * 0.6, -rx * 0.5, ry - 1);
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.stroke();
    c.lineWidth = 1;
    // Water-filled middle, green bodies round it.
    c.fillStyle = ramp(c, 0, -8, 0, 9, [[0, '#dff2e4'], [1, '#9fd0b4']]);
    c.beginPath();
    c.ellipse(3.5, 0.5, 7 + 2.6 * open, 5.4 + 2.8 * open, 0, 0, 7);
    c.fill();
    for (const [a, d] of [[-2.35, 1], [-1.5, 1], [-0.7, 1], [0.1, 1.05], [0.9, 1], [1.75, 1], [2.6, 0.95]] as const) {
      c.save();
      c.translate(3 + Math.cos(a) * (12.4 + 1.6 * open) * d, 0.5 + Math.sin(a) * (9.6 + 2.6 * open) * d);
      c.rotate(a + Math.PI / 2);
      c.fillStyle = mix(COL.leaf, C.deepLeaf, 0.35);
      c.beginPath();
      c.ellipse(0, 0, 4.4, 2.5, 0, 0, 7);
      c.fill();
      c.fillStyle = fade('#cdea92', 0.65);
      c.beginPath();
      c.ellipse(-0.6, -0.8, 2.2, 0.8, 0, 0, 7);
      c.fill();
      c.restore();
    }
    c.restore();
  }
}

/** A water molecule, as this figure draws it: a small bright drop. */
function drop(c: Ctx, x: number, y: number, r: number, alpha = 1) {
  c.fillStyle = fade(VAPOR, alpha);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

/** Carbon dioxide: a dark middle with an oxygen on each side, bigger than a drop and never mistaken for one. */
function gas(c: Ctx, x: number, y: number, turn: number, r = 3, alpha = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.globalAlpha = alpha;
  c.strokeStyle = 'rgba(12,18,22,0.6)';
  c.lineWidth = 1;
  for (const dx of [-1.45, 1.45]) {
    c.fillStyle = GAS;
    c.beginPath();
    c.arc(dx * r, 0, r * 0.95, 0, 7);
    c.fill();
    c.stroke();
  }
  c.fillStyle = COL.co2;
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fill();
  c.stroke();
  c.restore();
}

/** The carbon dioxide molecule that carries the name. */
export const NAMED = [292, 84] as const;

function gases(c: Ctx, p: Pore) {
  const half = poreWidth(p.open) / 2;
  const n = Math.round(Math.min(150, p.water * 58));
  // The vapor as one soft plume, then as drops.
  glow(c, CX, SKIN - 44, 58, VAPOR, Math.min(0.55, p.water * 0.2), 1.05);
  const rng = makeRng(1987);
  for (let i = 0; i < n; i++) {
    const side = rng() * 2 - 1;
    const swirl = rng() * 6;
    const u = (rng() + p.drift * (0.05 + rng() * 0.03)) % 1;
    // From the damp space, narrowing to the pore, then fanning out into the air.
    const y = 206 - u * 172;
    const through = Math.min(1, Math.abs(y - SKIN) / (y > SKIN ? 52 : 100));
    const spread = half * 0.72 + (y > SKIN ? 46 : 74) * through ** (y > SKIN ? 1.5 : 1.25);
    const x = CX + side * spread + Math.sin(u * 9 + swirl) * 5 * through;
    if (y > SKIN - 14 && y < SKIN + 26 && Math.abs(x - CX) > half - 1) continue;
    drop(c, x, y, 1.25 + rng() * 0.75, (y < 60 ? Math.max(0, (y - 34) / 26) : 1) * 0.95);
  }
  // Still air in the leaf is full of vapor whatever the pore does.
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    drop(c, CX + Math.cos(a) * r * 52, 206 + Math.sin(a) * r * 28, 1.2, 0.4);
  }
  // Carbon dioxide in the air: more of it when there is more outside.
  const out = Math.round(p.co2 / 40);
  for (let i = 0; i < out; i++) {
    // The first stands still, by its name; the rest keep off the words at the left.
    const left = i % 4 === 3;
    const sway = Math.sin(p.drift * 0.3 + i * 2) * 4;
    const x = i ? (left ? 12 + rng() * 140 : 262 + ((i * 47) % 128) + rng() * 8) + sway : NAMED[0];
    const y = i ? (left ? 103 + rng() * 5 : 72 + ((i * 29) % 34) + rng() * 4) : NAMED[1];
    if (i && Math.abs(x - NAMED[0] - 14) < 26 && Math.abs(y - NAMED[1]) < 10) continue;
    gas(c, x, y, i ? rng() * 6 + p.drift * 0.1 : -0.3, 2.4, 0.95);
  }
  // And going in, to the green cells, when there is light to use it.
  const inward = p.light > 0.05 ? Math.max(1, Math.round(Math.min(6, p.carbon * 6))) : 0;
  for (let i = 0; i < inward; i++) {
    const u = (i / inward + 0.36 + p.drift * 0.045) % 1;
    const y = 84 + u * 146;
    const from = Math.max(0, (SKIN - 12 - y) / 50);
    const to = Math.max(0, (y - SKIN - 26) / 58);
    const s = i % 2 ? 1 : -1;
    gas(c, CX + s * (from ** 1.3 * 46 + to ** 1.4 * 44), y, 0.5 + i, 3.1, Math.min(1, u * 8, (1 - u) * 8));
  }
}

/** The price in molecules: one carbon dioxide, then its water in columns of ten. */
export const COL_X = 32;
export const PITCH = 4;
function tally(c: Ctx, p: Pore) {
  c.fillStyle = C.panel;
  c.fillRect(0, STRIP, W, H - STRIP);
  c.fillStyle = fade(C.bright, 0.7);
  c.fillRect(0, STRIP - 1, W, 1.4);
  if (!p.ratio) return;
  gas(c, 15, STRIP + 27, 0, 4.2);
  const n = Math.round(p.ratio);
  c.fillStyle = VAPOR;
  for (let i = 0; i < n; i++) {
    const col = Math.floor(i / 10);
    const x = COL_X + col * PITCH + Math.floor(col / 10) * 0.9;
    c.beginPath();
    c.arc(x, STRIP + 9 + (i % 10) * 3.95, 1.45, 0, 7);
    c.fill();
  }
}
/** Where the `n`th molecule's column stands. */
export const tallyX = (n: number) => COL_X + (n / 10) * PITCH + Math.floor(n / 100) * 0.9 - 2.4;

export function paintPore(c: Ctx, s: Stage, p: Pore): void {
  sky(c, p);
  s.still(c, 'skin', skin, { box: [0, 104, W, 46] });
  s.still(c, 'inside', (k) => inside(k, Math.round(p.soil * 4) / 4), { key: Math.round(p.soil * 4), box: [0, SKIN - 4, W, STRIP - SKIN + 5] });
  // Other pores across the leaf do the same.
  for (const [x, y, k] of [[52, 126, 0.5], [118, 117, 0.27], [300, 118, 0.3], [352, 128, 0.55]] as const) {
    c.fillStyle = '#cfe594';
    c.beginPath();
    c.ellipse(x, y, 25 * k, 10 * k, 0, 0, 7);
    c.fill();
    c.strokeStyle = fade('#3c6a2c', 0.8);
    c.lineWidth = 0.8;
    c.stroke();
    c.fillStyle = '#1c3d30';
    c.beginPath();
    c.ellipse(x, y, (1.6 + p.open * 9) * k, 6 * k, 0, 0, 7);
    c.fill();
  }
  guards(c, p.open);
  // Night falls on the leaf too.
  const dark = Math.max(0, 1 - p.light * 1.5);
  if (dark > 0) {
    c.fillStyle = fade('#0b1330', 0.62 * dark);
    c.fillRect(0, 106, W, STRIP - 106);
  }
  gases(c, p);
  tally(c, p);
}
