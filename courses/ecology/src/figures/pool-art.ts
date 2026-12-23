// The rock of Mukkaw Bay at low tide (seastar.ts), seen face on: a grid of
// patches, each filled by one kind, painted as itself. The row at the foot of
// the scene shows every kind once, and dims the ones that are gone.

import { makeRng } from 'didactics/rng';
import { glow, land, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { LOOK } from './look';

export const ROCK = { high: 378, top: 46, cols: 24, rows: 12, foot: 226 };
const W = 400;
const CW = W / ROCK.cols;
const CH = (ROCK.foot - ROCK.top) / ROCK.rows;
export const MUSSEL_LIT = '#9fb8dd';
export const KINDS_LIT = '#e0b9a0';

export interface RockScene { cells: readonly number[]; stars: boolean; key: string }

type Rng = () => number;
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, turn: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fill();
};
const frond = (c: Ctx, x: number, y: number, a: number, len: number, color: string, width: number, bend: number) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.6, x + Math.cos(a + bend) * len, y + Math.sin(a + bend) * len);
  c.stroke();
};
const some = (n: number, r: Rng, wide: number, draw: (x: number, y: number, i: number) => void) => {
  for (let i = 0; i < n; i++) draw((r() - 0.5) * wide, (r() - 0.5) * wide, i);
};

/** One patch of each kind, about 17 units across and centered on 0, 0. The order is KINDS' in seastar.ts. */
const KIND: readonly ((c: Ctx, r: Rng) => void)[] = [
  () => {},
  // California mussel: blue-black shells packed on end, a pale worn beak to each.
  (c, r) => some(5, r, 15, (x, y) => {
    const a = -1.2 + r() * 0.9;
    oval(c, x + 0.6, y + 0.9, 6, 3.1, a, 'rgba(12,14,22,0.55)');
    oval(c, x, y, 6, 2.9, a, r() < 0.4 ? '#34405f' : '#262e47');
    oval(c, x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4 - 0.7, 3.4, 0.8, a, 'rgba(158,176,214,0.6)');
    oval(c, x - Math.cos(a) * 4.8, y - Math.sin(a) * 4.8, 1.1, 0.9, a, '#c4bfae');
  }),
  // Goose barnacle: pale plates on dark stalks.
  (c, r) => some(6, r, 14, (x, y) => {
    oval(c, x, y + 2.4, 1.5, 3, 0, '#4d4035');
    shape(c, [[x - 2.4, y + 1], [x, y - 4], [x + 2.4, y + 1], [x, y + 2.4]], '#ded8c6');
    oval(c, x, y - 0.4, 0.45, 2, 0, '#4d4035');
  }),
  // Acorn barnacle.
  (c, r) => some(5, r, 13, (x, y) => {
    oval(c, x, y, 3.4, 3.1, 0, '#f0ebdc');
    oval(c, x, y, 3.4, 1.1, r() * 3, 'rgba(150,140,118,0.4)');
    oval(c, x, y, 1.3, 1, 0.4, '#4a443c');
  }),
  // Small acorn barnacle.
  (c, r) => some(13, r, 15, (x, y) => {
    oval(c, x, y, 1.8, 1.6, 0, '#d8cda9');
    oval(c, x, y, 0.65, 0.5, 0.4, '#5a4c36');
  }),
  // Limpet: a low ribbed cone.
  (c, r) => some(2, r, 8, (x, y, i) => {
    const [px, py] = [x + (i ? 4 : -4), y];
    oval(c, px + 0.5, py + 0.8, 4.6, 3.9, 0, 'rgba(20,16,10,0.4)');
    oval(c, px, py, 4.5, 3.7, 0, '#b8965d');
    for (let k = 0; k < 8; k++) frond(c, px, py, k * 0.79, 4, 'rgba(92,66,34,0.6)', 0.6, 0);
    oval(c, px, py, 1.2, 1, 0, '#efe0bb');
  }),
  // Chiton: eight plates in a girdle.
  (c, r) => {
    const a = r() * 3;
    c.save();
    c.rotate(a);
    oval(c, 0, 0, 7.4, 4.6, 0, '#4a3b30');
    for (let k = -3; k <= 3; k++) oval(c, k * 1.6, 0, 1.1, 2.9 - Math.abs(k) * 0.3, 0, k % 2 ? '#93806a' : '#7b6853');
    c.restore();
  },
  // Anemone.
  (c) => {
    oval(c, 0, 0, 7.4, 6.8, 0, '#2e6f49');
    for (let k = 0; k < 18; k++) frond(c, 0, 0, k * 0.35, 7.8, k % 2 ? '#7cc795' : '#57a874', 1.5, 0.12);
    oval(c, 0, 0, 3, 2.6, 0, '#2d6a49');
    oval(c, 0, 0, 1.2, 0.8, 0, '#cfe5b7');
  },
  // Coralline alga: stiff pink tufts.
  (c, r) => some(4, r, 9, (x, y) => { for (let k = 0; k < 5; k++) frond(c, x, y + 2, -2.6 + k * 0.52, 5.6, k % 2 ? '#e7a5bd' : '#d17c9f', 1.5, 0.2); }),
  // Sea palm: a stalk and a mop of fronds, from above.
  (c, r) => {
    for (let k = 0; k < 13; k++) frond(c, 0, -1, k * 0.483 + r() * 0.3, 8.4, k % 2 ? '#8f7a2e' : '#6e5c1f', 1.7, 0.6);
    oval(c, 0, -1, 1.8, 1.5, 0, '#c1a955');
  },
  // Red alga: ribbons.
  (c, r) => { for (let k = 0; k < 8; k++) frond(c, -6 + k * 1.8, 5, -1.9 + r() * 0.8, 9 + r() * 4, k % 2 ? '#a92f48' : '#7e2036', 2.3, (r() - 0.5) * 1.2); },
  // Sponge: a crust with holes.
  (c, r) => {
    some(5, r, 9, (x, y) => oval(c, x, y, 4.8, 4, 0, '#dba23d'));
    some(5, r, 10, (x, y) => oval(c, x, y, 0.9, 0.8, 0, '#8a5a17'));
  },
  // Tube worms: white tubes, lilac plumes.
  (c, r) => some(6, r, 12, (x, y) => {
    frond(c, x, y, r() * 6, 5.5, '#dcdce4', 1.6, 1.4);
    oval(c, x, y, 1.9, 1.7, 0, '#9a93cf');
  }),
  // Rockweed: forked olive fronds.
  (c, r) => { for (let k = 0; k < 9; k++) frond(c, (r() - 0.5) * 9, 4 - r() * 5, -2.4 + r() * 1.8, 7 + r() * 3, k % 2 ? '#8f8a3c' : '#6a6a26', 2, (r() - 0.5) * 1.6); },
];

/** An ochre sea star, seen from above, its arms a little bent. */
function star(c: Ctx, x: number, y: number, r: number, turn: number): void {
  const outline = (k: number, dy: number) => {
    c.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = turn + (i * Math.PI) / 5;
      const arm = i % 2 === 0;
      const [px, py] = [x + Math.cos(a) * r * (arm ? 1 : 0.42) * k, y + dy + Math.sin(a) * r * (arm ? 1 : 0.42) * k];
      if (!i) c.moveTo(px, py);
      else {
        const mid = turn + ((i - 0.5) * Math.PI) / 5 + (arm ? -0.07 : 0.07);
        c.quadraticCurveTo(x + Math.cos(mid) * r * 0.74 * k, y + dy + Math.sin(mid) * r * 0.74 * k, px, py);
      }
    }
    c.closePath();
  };
  c.lineJoin = 'round';
  outline(1, 2);
  c.fillStyle = c.strokeStyle = 'rgba(16,12,10,0.4)';
  c.lineWidth = 5;
  c.fill();
  c.stroke();
  outline(1, 0);
  c.fillStyle = c.strokeStyle = '#d5702b';
  c.lineWidth = 4;
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(248,205,150,0.9)';
  for (let i = 0; i < 5; i++) {
    const a = turn + (i * Math.PI * 2) / 5;
    for (let k = 0.12; k < 1; k += 0.13) for (const side of [-1, 0, 1]) oval(c, x + Math.cos(a) * r * k - Math.sin(a) * side * (1 - k) * r * 0.2, y + Math.sin(a) * r * k + Math.cos(a) * side * (1 - k) * r * 0.2, 0.62, 0.62, 0, 'rgba(250,214,165,0.9)');
  }
}

export function paintRock(c: Ctx, art: Stage, s: RockScene): void {
  art.still(c, 'rock', rock);
  art.still(c, 'life', (g) => life(g, s), { key: s.key });
  art.still(c, 'row', (g) => roll(g, s), { key: s.key, box: [0, ROCK.foot - 10, W, 60] });
}

function rock(c: Ctx): void {
  // A gray-green morning on the water, and the rock's crest against it.
  c.fillStyle = ramp(c, 0, 0, 0, ROCK.top + 8, [[0, '#dfe5cf'], [0.75, '#eef0dc'], [1, '#cfd9cb']]);
  c.fillRect(0, 0, W, ROCK.top + 10);
  const w = wander(12, 60, 0.5);
  land(c, 0, W, (x) => ROCK.top - 1 + w(x) * 3, ROCK.high, ramp(c, 0, ROCK.top, 0, ROCK.foot, [[0, '#a89f8a'], [1, '#6f6b60']]));
  const r = makeRng(8);
  for (let i = 0; i < 260; i++) oval(c, r() * W, ROCK.top + 6 + r() * 180, 3 + r() * 10, 1 + r() * 2.6, -0.3 + r() * 0.4, r() < 0.5 ? 'rgba(60,54,46,0.13)' : 'rgba(224,216,194,0.13)');
  c.fillStyle = ramp(c, 0, ROCK.foot - 12, 0, ROCK.high, [[0, LOOK.dusk[0]], [0.3, '#223029'], [1, LOOK.dusk[1]]]);
  land(c, 0, W, (x) => ROCK.foot + 1 + w(x + 300) * 3, ROCK.high, c.fillStyle);
}

function life(c: Ctx, s: RockScene): void {
  c.save();
  c.beginPath();
  c.rect(0, ROCK.top - 4, W, ROCK.foot - ROCK.top + 4);
  c.clip();
  c.lineCap = 'round';
  // Low growers first, the mussels over them.
  for (const pass of [0, 1]) s.cells.forEach((kind, k) => {
    if ((kind === 1) !== (pass === 1)) return;
    const r = makeRng(k * 7919 + kind * 31 + 5);
    c.save();
    c.translate((k % ROCK.cols + 0.5) * CW + (r() - 0.5) * 2, ROCK.top + (Math.floor(k / ROCK.cols) + 0.5) * CH + (r() - 0.5) * 2);
    KIND[kind](c, r);
    c.restore();
  });
  if (s.stars) for (const [x, y, size, turn] of [[78, 96, 25, 0.3], [262, 172, 28, 0.9], [344, 88, 23, 0.1]]) star(c, x, y, size, turn);
  c.restore();
}

/** Every kind once, in a row: those gone are faint. */
function roll(c: Ctx, s: RockScene): void {
  const there = new Set(s.cells);
  c.lineCap = 'round';
  for (let k = 1; k <= 14; k++) {
    const x = 18 + (k - 1) * 28;
    const y = 246;
    const on = k === 14 ? s.stars : there.has(k);
    c.save();
    c.globalAlpha = on ? 1 : 0.17;
    if (on) glow(c, x, y, 17, '#e9ecd6', 0.35);
    if (k === 14) star(c, x, y, 8.5, 0.3);
    else {
      c.translate(x, y);
      if (k === 1) glow(c, 0, 0, 17, '#cfdcf0', 0.8);
      KIND[k](c, makeRng(k * 13 + 2));
    }
    c.restore();
  }
}
