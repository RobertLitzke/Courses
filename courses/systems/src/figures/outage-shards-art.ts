// The night scene of outage-shards.ts: 28 customers' houses in rows, an
// avenue, and the eight machines they share, nearest the eye. Streets are
// painted once; windows and what has gone dark each frame.

import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import type { Pt } from 'sysdiagram/route';
import { LIT, LOOK, tower } from './look';

export const W = 400;
export const H = 396;
export const houseX = (c: number) => 34 + (c % 7) * 53;
export const houseY = (c: number) => 34 + Math.floor(c / 7) * 45;
export const serverX = (s: number) => 34 + s * 47.4;
const ALLEY = 21;
const AVENUE = 218;
export const DOCK = 276;

/** The way from a customer's door to a server's, out on the left of each street. */
export function wayTo(c: number, s: number): Pt[] {
  const [x, y] = [houseX(c) + ALLEY, houseY(c)];
  const [a, sx] = [AVENUE, serverX(s)];
  return [[houseX(c) + 12, y], [x, y], [x, a], [sx, a], [sx, DOCK - 15]];
}

function street(c: Ctx, pts: readonly Pt[], wide: number, color: string): void {
  c.strokeStyle = color; c.lineWidth = wide; c.lineJoin = 'miter';
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}

function ground(c: Ctx, cells: boolean): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#17233b'], [0.55, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  glow(c, 200, 280, 260, '#5277ad', 0.28, 0.5);
  const all: [Pt[], number][] = [
    [[[24, AVENUE], [388, AVENUE]], 17],
    ...Array.from({ length: 7 }, (_, i): [Pt[], number] => [[[houseX(i) + ALLEY, 26], [houseX(i) + ALLEY, AVENUE + 8]], 11]),
    ...Array.from({ length: 8 }, (_, i): [Pt[], number] => [[[serverX(i), AVENUE - 8], [serverX(i), DOCK - 10]], 15]),
  ];
  for (const [p, w] of all) street(c, p, w + 3, 'rgba(168, 192, 226, 0.1)');
  for (const [p, w] of all) street(c, p, w, '#131d33');
  if (cells) for (let k = 0; k < 4; k++) {
    c.strokeStyle = 'rgba(180, 200, 230, 0.55)'; c.lineWidth = 1.2; c.setLineDash([5, 4]);
    c.strokeRect(serverX(2 * k) - 22.5, DOCK - 32, 94, 72); c.setLineDash([]);
  }
}

export type State = 'fine' | 'degraded' | 'down';
export interface Scene {
  cells: boolean;
  states: readonly State[];
  poison: number;
  dead: ReadonlySet<number>;
  /** How lit each server's two windows are, 0 to 1. */
  work: readonly number[];
}

export function drawTown(c: Ctx, art: Stage, s: Scene): void {
  art.still(c, 'ground', (k) => ground(k, s.cells), { key: Number(s.cells) });
  s.states.forEach((state, i) => {
    const [x, y] = [houseX(i), houseY(i)];
    if (i === s.poison) glow(c, x, y, 34, LIT.error, 0.55);
    c.globalAlpha = state === 'down' ? 0.55 : 1;
    tower(c, { x: x - 13, y: y - 8, w: 24, h: 16, deep: 7, color: i === s.poison ? '#b86a5e' : '#5d7294' });
    // The light in the window: the service works for them, works on what is left, or does not.
    c.fillStyle = state === 'fine' ? fade('#dfe8f6', 0.8) : state === 'degraded' ? LIT.busy : '#131b2c';
    c.fillRect(x - 8, y - 4, 5.5, 7); c.fillRect(x + 1, y - 4, 5.5, 7);
    c.globalAlpha = 1;
    if (state === 'down') {
      c.strokeStyle = LIT.error; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 11, y - 8); c.lineTo(x + 9, y + 8); c.moveTo(x + 9, y - 8); c.lineTo(x - 11, y + 8); c.stroke();
    }
  });
  s.work.forEach((lit, i) => {
    const x = serverX(i);
    const dead = s.dead.has(i);
    if (!dead && lit > 0.05) glow(c, x, DOCK + 14, 34, LIT.busy, 0.4 * lit, 0.5);
    if (dead) glow(c, x, DOCK, 34, LIT.error, 0.22);
    c.globalAlpha = dead ? 0.5 : 1;
    tower(c, { x: x - 17, y: DOCK - 13, w: 34, h: 26, deep: 8, windows: [dead ? 0 : lit, dead ? 0 : lit] });
    c.globalAlpha = 1;
    if (dead) {
      c.strokeStyle = LIT.error; c.lineWidth = 3.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 15, DOCK - 13); c.lineTo(x + 15, DOCK + 13); c.moveTo(x + 15, DOCK - 13); c.lineTo(x - 15, DOCK + 13); c.stroke();
    }
  });
}
