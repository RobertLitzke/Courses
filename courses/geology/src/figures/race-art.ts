// The painting behind the race between a river and a ridge (race.ts): you look
// down the valley from upstream at the ridge across it, its beds lifted and
// bent, the low sun behind the gap the river has cut.

import type { P } from 'didactics/draw';
import { fade, glow, land, mix, ramp, shape, stars, sweep, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { dryBrush } from './look';

export const W = 400;
export const H = 330;
/** The valley floor upstream, where the river runs at the start. */
export const BASE = 292;
export const Z = (m: number) => BASE - m * 0.1;
/** Where the river crosses. */
export const XR = 158;
/** Half the width of the valley floor, units; meters a valley side climbs per unit; meters a canyon wall does. */
const FLOOR = 7;
const VALLEY = 11;
const WALL = 45;
/** The ridge runs full height to here, and is gone by END + 50. */
const END = 306;
const along = (x: number) => (x <= END ? 1 : x >= END + 50 ? 0 : 0.5 + 0.5 * Math.cos(((x - END) / 50) * Math.PI));
/** Half the width of the valley at height m above its floor. */
export const half = (m: number) => FLOOR + m / VALLEY;

export interface Scene {
  lead: number;
  ridge: number;
  /** The river's bed in the gap, meters above the valley floor. */
  bed: number;
  diverted: boolean;
  run: number;
}

const BEDS = ['#7d4a3d', '#c08a5c', '#8d8178', '#d1a878', '#a2624a', '#b9a48e', '#87604c'] as const;
const THICK = 210;
const uneven = wander(21, 34, 0.5);
const line = (y: (x: number) => number, from = 0, to = W, step = 4): P[] => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i): P => [from + i * step, y(from + i * step)]);

export function paintRace(c: Ctx, s: Stage, o: Scene): void {
  const { lead, ridge, bed, diverted } = o;
  s.still(c, 'sky', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, BASE, [[0, '#1c2546'], [0.4, '#54598a'], [0.75, '#d08d77'], [1, '#f6c98f']]);
    k.fillRect(0, 0, W, H);
    stars(k, W, 90, 26, '#fff3dc', 3);
  });
  glow(c, XR, Z(bed) - 6, 150, '#ffd890', 0.85, 0.9);
  // Country beyond the ridge, seen past its end.
  land(c, 0, W, (x) => Z(lead) - 9 - 4 * uneven(x + 300), H, '#8a6a70');
  // The ridge: the beds of the plain, lifted, and let down again at its end.
  const top = (x: number) => lead + ridge * along(x);
  const notch = (x: number) => bed + Math.max(0, Math.abs(x - XR) - FLOOR) * WALL;
  const skyline = line((x) => Z(Math.min(top(x), notch(x))) + (ridge > 40 ? 0.9 * uneven(x * 2) : 0), 0, W, 1);
  c.save();
  shape(c, [...skyline, [W, H], [0, H]], BEDS[0]);
  c.clip();
  for (let k = 0; k < 10; k++) {
    const roof = line((x) => Z(top(x) - k * THICK) + 1.6 * uneven(x + k * 90));
    const fill = BEDS[(k + 3) % BEDS.length];
    shape(c, [...roof, [W, H], [0, H]], fill);
    dryBrush(c, roof, blend(fill, '#fff0d2', 0.55), k + 2, 0.75);
  }
  // Shade over the face turned to us, deepest low down.
  c.fillStyle = ramp(c, 0, Z(lead + ridge), 0, BASE, [[0, fade('#2a2036', 0.12)], [1, fade('#2a2036', 0.42)]]);
  c.fillRect(0, 0, W, H);
  c.restore();
  if (ridge > 40) {
    // Low light along the crest and down the walls of the gap.
    dryBrush(c, skyline.filter(([x]) => x < XR - half(0) - 1), '#ffe6b8', 4, 1);
    dryBrush(c, skyline.filter(([x]) => x > XR + half(0) + 1), '#ffe6b8', 6, 1);
    c.strokeStyle = fade('#ffdca0', 0.9); c.lineWidth = 1.6;
    sweep(c, skyline.filter(([x, y]) => x > XR + FLOOR && x < XR + 48 && y > Z(top(x)) + 2 && y < Z(bed)).concat([[XR + FLOOR, Z(bed)]]).sort((a, b) => a[0] - b[0])); c.stroke();
  }
  // The plain in front of it, with the river's valley cut into it.
  const ground = (x: number) => Math.min(lead, Math.max(0, Math.abs(x - XR) - FLOOR) * VALLEY);
  const front = line((x) => Z(ground(x)), 0, W, 1);
  c.save();
  shape(c, [...front, [W, H], [0, H]], ramp(c, 0, Z(lead), 0, H, [[0, '#6f5a44'], [1, '#33273a']]));
  c.clip();
  for (let k = 1; k < 6; k++) {
    const y = Z(lead) + k * 21;
    dryBrush(c, line((x) => y + 1.5 * uneven(x + k * 50)), '#a98a68', k + 9, 0.32);
  }
  c.restore();
  dryBrush(c, front.filter(([x]) => x < XR - half(lead)), '#b7c07e', 5, 1);
  dryBrush(c, front.filter(([x]) => x > XR + half(lead)), '#b7c07e', 8, 1);
  // The river, or the lake that fills its valley up to the lip of the gap.
  const water = diverted ? lead : Math.max(bed, 14);
  const [l, r, y] = [XR - half(water), XR + half(water), Z(water)];
  shape(c, [[l, y], [r, y], [XR + FLOOR, Z(0)], [XR - FLOOR, Z(0)]], ramp(c, 0, y, 0, Z(0) + 1, [[0, '#8cc7de'], [1, '#245a7c']]));
  dryBrush(c, [[l + 1, y], [(l + r) / 2, y], [r - 1, y]], '#f4fbff', 7, 1);
  // It runs out of the drawing toward the gap, so a few glints slip upward.
  if (!diverted) for (let k = 0; k < 3; k++) {
    const u = (k / 3 + o.run * 0.9) % 1;
    c.strokeStyle = fade('#ffffff', 0.7 * Math.sin(u * Math.PI)); c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(XR - 4 + k * 2, Z(0) - u * (Z(0) - y) - 1); c.lineTo(XR + 2 + k * 2, Z(0) - u * (Z(0) - y) - 1); c.stroke();
  }
  else {
    // Over the plain and round the end of the ridge.
    const path: P[] = [[r - 4, y], [r + 60, y - 1], [END + 20, y - 1], [W + 10, y - 4]];
    c.lineCap = 'round';
    c.strokeStyle = '#245a7c'; c.lineWidth = 8; sweep(c, path); c.stroke();
    c.strokeStyle = '#8cc7de'; c.lineWidth = 5; sweep(c, path); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; c.setLineDash([16, 34]); c.lineDashOffset = -o.run * 240;
    sweep(c, path); c.stroke(); c.setLineDash([]);
  }
  c.fillStyle = mix('#33273a', '#1b1526', 0.5, 0.75);
  c.fillRect(0, H - 32, W, 32);
}
