// The painting behind the falling seeds (seeds.ts): three seeds on the dark
// ground, lit from behind so that light comes through a maple's wing and a
// dandelion's hairs, on their way down in a crowd.

import type { P } from 'didactics/draw';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { inkOn, washOn } from './look';

export const H = 342;
export const GROUND = 226;
export const X0 = 40;
/** Units a meter across and up: heights are drawn 7 times too tall. */
export const ACROSS = 1.7;
export const UP = 11.9;

type Kind = 'pea' | 'maple' | 'dandelion';
const LINE = '#f3f6cf';

/** One seed about (x, y), turned by `turn` radians and `k` times life in this scene. */
export function seedOn(c: Ctx, kind: Kind, x: number, y: number, turn: number, k: number, fine = false): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(k, k);
  if (kind === 'pea') {
    const pts: P[] = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * 6.283) * 5.6, Math.sin((i / 16) * 6.283) * 5]);
    washOn(c, pts, ramp(c, 0, -5, 0, 5, [[0, '#e0a04c'], [1, '#7a4a1c']]), '#5b3416', [0, 0]);
    inkOn(c, pts, LINE, 0.9);
  } else if (kind === 'maple') {
    const wing: P[] = [[-9, 0], [-4, -4], [4, -7.5], [15, -9.5], [24, -7], [27, -1.5], [23, 2.6], [14, 3.4], [4, 3], [-4, 4]];
    washOn(c, wing, ramp(c, -8, 0, 27, 0, [[0, '#a8662a'], [0.3, '#e0a546'], [1, '#ffe39a']]), fade('#fff0b8', 0.7), [0, 0]);
    c.strokeStyle = fade('#7a4a1c', 0.7);
    c.lineWidth = fine ? 0.35 : 0.6;
    c.beginPath();
    for (let i = 0; i < (fine ? 11 : 5); i++) {
      const t = i / (fine ? 10 : 4);
      c.moveTo(-2, -2.5);
      c.quadraticCurveTo(8, -7 + t * 3, 12 + t * 13, -8 + t * 10);
    }
    c.stroke();
    inkOn(c, wing, LINE, 1);
    const nut: P[] = Array.from({ length: 14 }, (_, i) => [-7 + Math.cos((i / 14) * 6.283) * 5.4, Math.sin((i / 14) * 6.283) * 4.4]);
    washOn(c, nut, '#8a5420', '#4a2a10', [0, 0]);
    inkOn(c, nut, LINE, 0.9);
  } else {
    c.strokeStyle = fade('#ffffff', fine ? 0.8 : 0.75);
    c.lineWidth = fine ? 0.4 : 0.8;
    c.beginPath();
    const n = fine ? 38 : 13;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.06 + 0.88 * (i / (n - 1)));
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * 11, Math.sin(a) * (9.5 + (i % 3) * 0.8));
    }
    c.moveTo(0, 0);
    c.lineTo(0, 11);
    c.stroke();
    c.fillStyle = '#c98a4a';
    c.beginPath();
    c.ellipse(0, 14, 1.7, 4, 0, 0, 7);
    c.fill();
  }
  c.restore();
}

export interface Flight {
  kind: Kind;
  /** Where the crowd is let go, meters up. */
  release: number;
  /** How far each seed in the crowd goes, meters. */
  lands: readonly number[];
  /** 0 as the first is let go, 1 when all are down. */
  run: number;
}

export function paintFlight(c: Ctx, v: Flight): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#28513a'], [0.6, '#1d3d2d'], [1, '#10261d']]);
  c.fillRect(0, 0, 400, H);
  glow(c, 330, 66, 120, '#fff3b0', 0.34, 0.8);
  c.fillStyle = '#0c1c14';
  c.fillRect(0, GROUND, 400, H - GROUND);
  c.fillStyle = LINE;
  c.fillRect(X0 - 14, GROUND - 0.8, 400, 1.6);
  const top = GROUND - v.release * UP;
  // The parent: a stem as tall as the seeds are let go, and leaves enough to say what it is.
  const lean: P[] = [[X0, GROUND], [X0 - 1, (GROUND + top) / 2], [X0, top]];
  c.strokeStyle = v.kind === 'maple' ? '#b58a58' : '#7fbe55';
  c.lineWidth = v.kind === 'maple' ? 5 : 2.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(...lean[0]);
  c.quadraticCurveTo(...lean[1], ...lean[2]);
  c.stroke();
  // Seeds on their way: one in eight of the crowd, each on its own straight path.
  const flying = v.lands.filter((_, i) => i % 8 === 0);
  flying.forEach((d, i) => {
    const u = Math.max(0, Math.min(1, (v.run * 1.5 - (i / flying.length) * 0.5) / 1));
    const x = X0 + 4 + Math.min(206, d) * ACROSS * u;
    const y = top + (GROUND - 4 - top) * u;
    const spin = v.kind === 'maple' ? (u < 1 ? i + u * 34 : (i % 5) * 0.3 - 0.6) : v.kind === 'dandelion' ? Math.sin(i + u * 9) * 0.35 : 0;
    seedOn(c, v.kind, x, y, spin, v.kind === 'maple' ? 0.72 : 0.8);
  });
  // The same seed, large.
  seedOn(c, v.kind, v.kind === 'maple' ? 318 : 330, v.kind === 'dandelion' ? 68 : 72, v.kind === 'maple' ? -0.25 : 0, v.kind === 'pea' ? 4.4 : v.kind === 'maple' ? 2.7 : 3.5, true);
}
