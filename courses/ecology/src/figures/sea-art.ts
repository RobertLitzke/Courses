// The shallow sea of the Aleutians (otters.ts), cut open: kelp rising from the
// rock, urchins on the floor, otters at the surface, orcas passing. Painted
// from counts, in one pane or two side by side. In the chain figure a plant is
// a sixteenth of the kelp's room.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { crest, hill, LOOK } from './look';

export const SEA = { top: 62, floor: 210, foot: 228 };

export interface Pane {
  x: number;
  w: number;
  /** Share of its room the kelp fills, 0 to 1. */
  kelp: number;
  urchins: number;
  otters: number;
  orcas: number;
  /** The urchins are small and hidden. */
  small?: boolean;
}

export function paintSea(c: Ctx, art: Stage, panes: readonly Pane[], key: string, h: number): void {
  art.still(c, 'sea', (g) => {
    for (const p of panes) {
      g.save();
      g.beginPath();
      g.rect(p.x, 0, p.w, h);
      g.clip();
      g.translate(p.x, 0);
      pane(g, p, h);
      g.restore();
    }
  }, { key });
}

function pane(c: Ctx, p: Pane, h: number): void {
  const W = p.w;
  const { top, floor, foot } = SEA;
  c.fillStyle = ramp(c, 0, 0, 0, top, [[0, '#b9cdc9'], [1, '#eeebcf']]);
  c.fillRect(0, 0, W, top + 1);
  hill(c, W, crest(top - 9, 7, 60, 14), 22, '#6f8c84', 0.35);
  c.fillStyle = ramp(c, 0, top, 0, foot, [[0, '#8fc0bb'], [0.35, '#4c8f95'], [1, '#1f5260']]);
  c.fillRect(0, top, W, foot - top);
  // Light coming down through the water.
  for (let k = 0; k < W / 50; k++) {
    const x = 20 + k * 57;
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x + 16, top);
    c.lineTo(x - 12, floor);
    c.lineTo(x - 48, floor);
    c.closePath();
    c.fillStyle = ramp(c, 0, top, 0, floor, [[0, 'rgba(255,250,214,0.26)'], [1, 'rgba(255,250,214,0)']]);
    c.fill();
  }
  const rough = wander(5, 34, 0.6);
  const ground = (x: number) => floor + rough(x) * 5;
  const bare = 1 - Math.min(1, p.kelp * 2);
  land(c, 0, W, ground, foot + 14, ramp(c, 0, floor - 6, 0, foot + 6, [[0, mix('#6d6a4c', '#b7a096', bare)], [1, mix('#3b3d2f', '#6d5e58', bare)]]));
  const rng = makeRng(71);
  for (let i = 0; i < W / 9; i++) {
    c.fillStyle = fade(rng() < 0.5 ? '#2d2a24' : '#efe3cf', 0.16);
    c.beginPath();
    const x = rng() * W;
    c.ellipse(x, ground(x) + 5 + rng() * 10, 3 + rng() * 8, 1.4 + rng() * 2, 0, 0, 7);
    c.fill();
  }
  // Places for the kelp, spread by filling the widest gaps first, so a thinned forest is thin everywhere.
  const places = [8, 3, 12, 0, 6, 14, 10, 4, 1, 15, 7, 11, 5, 13, 2, 9];
  const plants = W > 300 ? 16 : 9;
  const order = plants === 16 ? places : [4, 1, 7, 2, 6, 0, 8, 3, 5];
  const n = p.kelp * plants;
  for (let i = 0; i < Math.ceil(n - 0.08); i++) kelp(c, ((order[i] + 0.5) / plants) * W + (rng() - 0.5) * 9, ground, Math.min(1, n - i), order[i]);
  const seat = makeRng(13);
  for (let i = 0; i < p.urchins; i++) {
    const [row, of] = [i % 2, Math.ceil(p.urchins / 2)];
    const x = p.urchins < 9 ? (0.12 + (0.76 * (i + 0.5)) / p.urchins) * W + seat() * 14 : ((Math.floor(i / 2) + 0.25 + row * 0.5) / of) * W + (seat() - 0.5) * 4;
    urchin(c, x, ground(x) + (row ? 8 : 0) - (p.small ? -3 : 2), p.small ? 2.6 : 5.2 + seat() * 0.8);
  }
  for (let i = 0; i < p.orcas; i++) orca(c, 74 + i * 92, 126 + (i % 2) * 34, 62);
  for (let i = 0; i < p.otters; i++) otter(c, ((i + 0.5) / p.otters) * W + ((i * 37) % 11) - 5, top - 1, i % 3 === 1);
  c.strokeStyle = 'rgba(255,252,232,0.75)';
  c.lineWidth = 1.4;
  c.beginPath();
  for (let x = 0; x <= W; x += 3) c.lineTo(x, top + Math.sin(x * 0.13) * 1.3);
  c.stroke();
  const w = wander(41, 70, 0.4);
  land(c, 0, W, (x) => foot + w(x) * 2, h, ramp(c, 0, foot, 0, h, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]));
}

/** One plant from the rock to the surface, `size` of its full height, its blades trailing with the current. */
function kelp(c: Ctx, x: number, ground: (x: number) => number, size: number, k: number): void {
  const base = ground(x) + 2;
  const tall = (base - SEA.top - 3) * (0.25 + 0.75 * size);
  const at = (s: number): [number, number] => [x + Math.sin(s * 3.1 + k) * 7 * s + s * s * 9, base - s * tall];
  c.lineCap = 'round';
  c.strokeStyle = '#4a5a22';
  c.lineWidth = 2;
  c.beginPath();
  for (let s = 0; s <= 1.001; s += 0.05) c.lineTo(...at(s));
  c.stroke();
  const blades = Math.round(tall / 7);
  for (let i = 1; i <= blades; i++) {
    const s = i / blades;
    const [bx, by] = at(s);
    const side = i % 2 ? 1 : -1;
    const len = 14 + 6 * Math.sin(i * 2.3 + k);
    c.fillStyle = mix('#5f7d2c', '#a9a948', s * 0.75);
    c.beginPath();
    c.moveTo(bx, by);
    c.quadraticCurveTo(bx + side * len * 0.5 + 2, by - 6, bx + side * len + 4, by + 1);
    c.quadraticCurveTo(bx + side * len * 0.5 + 2, by + 2, bx, by + 1.4);
    c.fill();
  }
  // A canopy lies along the surface where a plant reaches it.
  if (size > 0.9) {
    const [tx, ty] = at(1);
    c.strokeStyle = '#97993c';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(tx, ty + 1);
    c.quadraticCurveTo(tx + 10, ty - 2, tx + 24, ty + 1.5);
    c.stroke();
  }
}

function urchin(c: Ctx, x: number, y: number, r: number): void {
  c.strokeStyle = '#4b1f3f';
  c.lineWidth = Math.max(0.7, r * 0.2);
  c.lineCap = 'round';
  c.beginPath();
  for (let k = 0; k < 15; k++) {
    const a = -Math.PI * 1.12 + (k / 14) * Math.PI * 1.24;
    c.moveTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
    c.lineTo(x + Math.cos(a) * r * 1.65, y + Math.sin(a) * r * 1.65);
  }
  c.stroke();
  c.fillStyle = '#6e2f5c';
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  glow(c, x - r * 0.3, y - r * 0.4, r * 0.8, '#d79ac4', 0.6);
}

/** An otter on its back at the surface, or diving. */
function otter(c: Ctx, x: number, y: number, dives: boolean): void {
  c.save();
  c.translate(x, dives ? y + 24 : y);
  if (dives) c.rotate(1.05);
  c.fillStyle = '#4c3526';
  c.beginPath();
  c.moveTo(-23, -1);
  c.quadraticCurveTo(-14, -8, 2, -7);
  c.quadraticCurveTo(12, -6, 15, -3);
  c.quadraticCurveTo(13, 5, 0, 5.4);
  c.quadraticCurveTo(-13, 5, -23, 1.6);
  c.fill();
  c.beginPath();
  c.ellipse(-23, -3, 5.4, 2, -0.6, 0, 7);
  c.fill();
  c.fillStyle = '#b99a78';
  c.beginPath();
  c.ellipse(17.5, -4, 5.6, 4.8, 0, 0, 7);
  c.fill();
  c.fillStyle = '#2c1f17';
  for (const [dx, dy, s] of [[20.6, -5, 1.3], [17.4, -6.2, 0.8]] as const) {
    c.beginPath();
    c.arc(dx, dy, s, 0, 7);
    c.fill();
  }
  if (!dives) {
    c.strokeStyle = '#38261b';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(3, -6);
    c.lineTo(8, -9);
    c.stroke();
  }
  c.restore();
}

function orca(c: Ctx, x: number, y: number, size: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.fillStyle = '#131b1f';
  c.beginPath();
  c.moveTo(50, 2);
  c.bezierCurveTo(46, -14, 22, -20, 6, -19);
  c.lineTo(-3, -45);
  c.quadraticCurveTo(-12, -40, -14, -16);
  c.quadraticCurveTo(-34, -10, -46, -2);
  c.quadraticCurveTo(-58, -12, -66, -10);
  c.quadraticCurveTo(-60, 1, -54, 3);
  c.quadraticCurveTo(-62, 8, -64, 16);
  c.quadraticCurveTo(-52, 14, -44, 6);
  c.quadraticCurveTo(-10, 19, 18, 16);
  c.quadraticCurveTo(44, 14, 50, 2);
  c.fill();
  c.beginPath();
  c.ellipse(18, 21, 6, 13, 0.5, 0, 7);
  c.fill();
  c.fillStyle = '#eef0e6';
  c.beginPath();
  c.ellipse(29, -7, 7, 3.4, 0.15, 0, 7);
  c.moveTo(49, 5);
  c.quadraticCurveTo(24, 10, -6, 9);
  c.quadraticCurveTo(-26, 12, -36, 7);
  c.quadraticCurveTo(-10, 19, 18, 16);
  c.quadraticCurveTo(42, 14, 49, 5);
  c.fill();
  c.restore();
}
