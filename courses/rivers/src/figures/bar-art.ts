// The painting behind the Columbia bar (bar.ts): the sea cut open from the
// Pacific to the river's mouth. The swell's shape comes from the model at every
// column, so a wave shortens, grows and breaks where the numbers say it does.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, land, ramp, shape, wander } from '../../../../models/diagram-art/src/paint';
import { dart, INK, NIGHT, paintHachures, wash, type Pt } from './look';

export const W = 400;
export const H = 456;
/** The still surface, the bar's place, and drawing units per meter: down, and for the waves, which are drawn twice as tall. */
export const SEA = 138;
export const BAR_X = 238;
const DEEP = 4.6;
const TALL = 9.2;
export const Y = (depth: number) => SEA + depth * DEEP;

export interface Column {
  x: number;
  /** How far round its cycle the wave is here, radians. */
  turn: number;
  /** Trough to crest, m. */
  height: number;
  breaking: boolean;
}
export interface Bar {
  columns: readonly Column[];
  phase: number;
  /** How far the current's lines have run, and the current itself, m/s: positive runs in. */
  drift: number;
  current: number;
  share: (x: number) => number;
  depthAt: (x: number) => number;
}

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, SEA + 40, [[0, '#0b3443'], [0.6, '#386d78'], [1, '#a9c4ba']]);
  c.fillRect(0, 0, W, SEA + 50);
  const cloud = makeRng(23);
  for (let i = 0; i < 16; i++) glow(c, cloud() * W, 18 + cloud() * 66, 40 + cloud() * 60, i % 2 ? '#c3d6d2' : '#0a2c39', 0.08, 0.22);
  // The cape on the Washington side, with firs on it.
  const w = wander(19, 34, 0.5);
  const cape = (x: number) => 138 - Math.max(0, Math.min(1, (x - 286) / 62)) * (30 + w(x) * 9);
  land(c, 284, W, cape, SEA + 40, '#3b6c73');
  const rng = makeRng(6);
  for (let x = 330; x < W; x += 4 + rng() * 5) { const [y, h] = [cape(x) + 1, 5 + rng() * 7]; shape(c, [[x - h * 0.24, y], [x, y - h], [x + h * 0.24, y]], '#2a585f'); }
}

function bed(c: Ctx, depthAt: (x: number) => number) {
  const top = (x: number) => Y(depthAt(x));
  land(c, 0, W, top, H, ramp(c, 0, Y(12), 0, H, [[0, '#6d7567'], [0.3, '#35505a'], [1, '#0a2834']]), 2);
  paintHachures(c, top, 3, W, fade('#e3efe0', 0.45), 5, 10);
  c.strokeStyle = '#ecd9ab';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = 0; x <= W; x += 4) c.lineTo(x, top(x));
  c.stroke();
}

export function paintBar(c: Ctx, art: Stage, b: Bar): void {
  art.still(c, 'sky', sky, { box: [0, 0, W, SEA + 50] });
  const eta = (k: Column) => SEA - (k.height / 2) * TALL * Math.cos(b.phase + k.turn);
  const top: Pt[] = b.columns.map((k) => [k.x, eta(k)]);
  // The sea in flat steps of 6 m; the upper ones rise and fall with the swell, less and less.
  ['#4fa3b4', '#2f8496', '#216c7f', '#18586b', '#114658'].forEach((fill, i) => {
    const calm = [1, 0.5, 0.22, 0.08, 0][i];
    const line = top.map(([x, y]): Pt => [x, SEA + (y - SEA) * calm + i * 6 * DEEP]);
    wash(c, line, [[0, H], [W, H]], fill, i ? '#0a3a42' : '#eafaf6');
  });
  // The current: lines near the surface, longer and quicker where it runs harder.
  const way = Math.sign(b.current);
  if (Math.abs(b.current) >= 0.15) for (let lane = 0; lane < 3; lane++) for (let i = 0; i < 5; i++) {
    const x = ((((i * 84 + lane * 31 + b.drift) % 420) + 420) % 420) - 10;
    const s = b.share(x);
    const long = 8 + 17 * Math.abs(b.current) * s;
    if (s < 0.12) continue;
    const y = SEA + 26 + lane * 11;
    dart(c, [1, 0.8, 0.6, 0.4, 0.2, 0].map((q): Pt => [x - way * long * q, y]), NIGHT.flow, 0.35 + 0.65 * s, 3);
    shape(c, [[x + way * 6, y], [x - way * 2, y - 4.4], [x - way * 2, y + 4.4]], fade(NIGHT.flow, 0.35 + 0.65 * s));
  }
  c.strokeStyle = '#f4fbf4';
  c.lineWidth = 2.2;
  c.lineJoin = 'round';
  c.beginPath();
  for (const p of top) c.lineTo(...p);
  c.stroke();
  // Breaking crests: the top of the wave thrown forward and down, white.
  b.columns.forEach((k, i) => {
    const n = b.columns[i + 1];
    if (!k.breaking || !n || Math.sin(b.phase + k.turn) > 0 || Math.sin(b.phase + n.turn) <= 0 || Math.cos(b.phase + k.turn) < 0) return;
    const [x, y, r] = [k.x, eta(k), Math.max(5, Math.min(11, k.height * 2.6))];
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(x - r, y + r * 0.35);
    c.quadraticCurveTo(x - 1, y - r * 0.75, x + r * 0.9, y + r * 0.15);
    c.quadraticCurveTo(x + r * 1.35, y + r * 0.6, x + r * 0.95, y + r * 1.15);
    c.quadraticCurveTo(x + r * 0.55, y + r * 0.45, x - r, y + r * 0.35);
    c.fill();
  });
  art.still(c, 'bed', (k) => bed(k, b.depthAt), { box: [0, SEA + 40, W, H - SEA - 40] });
  // A small boat waiting inside the mouth, riding the swell.
  const k = b.columns[Math.round(368 / 2)];
  if (k && !k.breaking) {
    const y = eta(k) + 1;
    shape(c, [[352, y - 5], [386, y - 6], [380, y + 3], [357, y + 3]], INK.cream);
    shape(c, [[361, y - 6], [361, y - 15], [371, y - 15], [374, y - 6]], '#eba9d3');
  }
}
