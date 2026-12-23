// The painting in the rain figure: a jacket's shell cut across, with rain
// coming down on it and a wearer's skin below. Each shell shows what it is
// made of: a cloth alone, or the same cloth with a rubber slab, an even film
// or a film full of pores under it.

import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { LIT, LOOK, yarn, type Pt } from './look';

export const [W, H] = [400, 326];
/** The right edge of the scene, the top and foot of the shell, and the skin. */
export const SIDE = 276;
export const [HEAD, FOOT, SKIN] = [118, 156, 282];
const CLOTH = 128;

export interface Drop { x: number; y: number; on: boolean }

export function backdrop(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  c.save();
  c.beginPath();
  c.rect(0, 0, SIDE, H);
  c.clip();
  c.fillStyle = ramp(c, 0, 30, 0, HEAD, [[0, 'rgba(110,140,190,0)'], [1, 'rgba(110,140,190,0.28)']]);
  c.fillRect(0, 0, SIDE, FOOT);
  c.fillStyle = ramp(c, 0, FOOT, 0, SKIN, [[0, 'rgba(120,70,80,0.25)'], [1, 'rgba(205,120,95,0.5)']]);
  c.fillRect(0, FOOT, SIDE, SKIN - FOOT);
  glow(c, SIDE * 0.4, SKIN + 10, 190, '#f0a67f', 0.4, 0.5);
  c.fillStyle = ramp(c, 0, SKIN, 0, H, [[0, '#dea088'], [0.12, '#cf8c73'], [1, '#a8644f']]);
  c.beginPath();
  c.moveTo(0, SKIN + 3);
  c.quadraticCurveTo(SIDE / 2, SKIN - 7, SIDE, SKIN + 3);
  c.lineTo(SIDE, H);
  c.lineTo(0, H);
  c.fill();
  c.strokeStyle = '#f0c0aa';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(0, SKIN + 3);
  c.quadraticCurveTo(SIDE / 2, SKIN - 7, SIDE, SKIN + 3);
  c.stroke();
  c.restore();
  c.fillStyle = fade('#000000', 0.16);
  c.fillRect(SIDE, 0, W - SIDE, H);
}

/** Falling rain: each drop with a wedge of trail. On a shell that keeps rain out they break on its face; through one that does not they reach the skin. */
export function streaks(c: Ctx, drops: readonly Drop[], dry: boolean): void {
  const foot = dry ? HEAD - 4 : SKIN - 4;
  for (const d of drops) {
    const y = Math.min(d.y, foot);
    if (y < 60) continue;
    if (d.y > foot) {
      c.strokeStyle = '#a9d2f5';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      const s = Math.min(1, (d.y - foot) / 14);
      for (const w of [-1, 1]) { c.moveTo(d.x + w * 3, foot); c.quadraticCurveTo(d.x + w * (5 + 5 * s), foot - 9 * (1 - s * 0.4), d.x + w * (7 + 7 * s), foot - 3); }
      c.stroke();
      continue;
    }
    c.fillStyle = ramp(c, 0, y - 26, 0, y, [[0, 'rgba(120,180,235,0)'], [1, 'rgba(140,195,245,0.75)']]);
    c.beginPath();
    c.moveTo(d.x, y - 26);
    c.lineTo(d.x + 3.6, y - 2);
    c.arc(d.x, y - 2, 3.8, 0, Math.PI);
    c.fill();
    c.fillStyle = '#dff0ff';
    c.beginPath();
    c.arc(d.x - 1.1, y - 3, 1.2, 0, 7);
    c.fill();
  }
}

/** The shell cut across: 0 rubberized, 1 coated, 2 membrane, 3 windproof cloth alone. */
export function shell(c: Ctx, kind: number): void {
  const wave = (s: 1 | -1): Pt[] => Array.from({ length: 140 }, (_, i): Pt => [i * 2, CLOTH + s * 7 * Math.sin((i * 2 * Math.PI) / 23)]);
  // Behind the cloth, so nothing shows between its threads that is not there.
  c.fillStyle = fade('#0a0f2c', 0.55);
  c.fillRect(0, CLOTH - 7, SIDE, 14);
  yarn(c, [wave(-1)], 5, mixed(LIT.warp));
  for (let x = 11.5; x < SIDE; x += 23) {
    c.fillStyle = ramp(c, x - 6, CLOTH - 7, x + 6, CLOTH + 7, [[0, '#f7ecd2'], [0.5, '#d9b98a'], [1, '#7d6440']]);
    c.beginPath();
    c.arc(x, CLOTH, 6.2, 0, 7);
    c.fill();
  }
  yarn(c, [wave(1)], 5, LIT.warp);
  const top = CLOTH + 9;
  if (kind === 0) {
    c.fillStyle = ramp(c, 0, top, 0, FOOT, [[0, '#6b6f80'], [0.25, '#3c3f50'], [1, '#1f2130']]);
    c.fillRect(0, top - 2, SIDE, FOOT - top + 2);
  } else if (kind === 1) {
    c.fillStyle = ramp(c, 0, top, 0, top + 9, [[0, '#cfd8ea'], [1, '#7f8cad']]);
    c.fillRect(0, top, SIDE, 9);
  } else if (kind === 2) {
    c.fillStyle = ramp(c, 0, top, 0, top + 13, [[0, '#ffffff'], [1, '#b9c6de']]);
    c.fillRect(0, top, SIDE, 13);
    c.strokeStyle = '#33406f';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let x = 4; x < SIDE; x += 7) { c.moveTo(x, top); c.bezierCurveTo(x + 5, top + 4, x - 4, top + 8, x + 1, top + 13); }
    c.stroke();
  }
}
const mixed = (hex: string) => mix(hex, '#0d1130', 0.45);

/** Sweat that could not get out, as beads hanging from the shell in a row, then a second row. */
export function beads(c: Ctx, n: number): void {
  for (let i = 0; i < n; i++) {
    const [x, y] = [20 + ((i * 5) % 13) * 19.6, FOOT + 2];
    c.fillStyle = ramp(c, x - 6, y, x + 6, y + 16, [[0, '#c9e5fb'], [0.5, '#5fa3dc'], [1, '#2f6ea9']]);
    c.beginPath();
    c.moveTo(x - 5.5, y);
    c.bezierCurveTo(x - 6, y + 7, x - 7, y + 17, x, y + 17);
    c.bezierCurveTo(x + 7, y + 17, x + 6, y + 7, x + 5.5, y);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x - 2.2, y + 9.5, 1.6, 0, 7);
    c.fill();
  }
}
