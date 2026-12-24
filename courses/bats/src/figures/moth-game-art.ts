// The painting behind the moth game (moths.ts): a summer meadow at night, the
// moth on the right and a bat coming in from the left behind its calls. Under
// it, what the moth's two ear cells say, a mark for every spike, running back
// four seconds. Sound is the only bright thing besides the two animals.

import { makeRng } from 'didactics/rng';
import { fade, glow, land, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { bat, moth } from './approach-art';
import { NIGHT, wave } from './look';

export const W = 400;
export const H = 300;
/** Where the moth flies, how high, and how many units a meter of distance takes. */
export const MOTH = 352;
export const FLY = 116;
export const PER_M = 7.8;
/** The line the distances stand on, and the feet of the two rows of the recording. */
export const GROUND = 168;
export const ROWS = [226, 256] as const;
const STRIP = 200;
/** Units a second for a sound in the drawing. */
const SOUND = 280;

export interface Ring { /** How far off the bat was, meters, when it called. */ from: number; born: number }
export interface Burst { at: number; a1: number; a2: number }
export interface Game {
  d: number;
  finds: number;
  state: 'waiting' | 'flying' | 'escaped' | 'caught';
  move: 'turn' | 'dive' | 'click' | 'none';
  /** Seconds since the round ended. */
  over: number;
  now: number;
  rings: readonly Ring[];
  bursts: readonly Burst[];
  /** How big this bat is beside a big brown. */
  k: number;
}

function meadow(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#150c30'], [0.6, '#2a1a52'], [1, '#4a2f6a']]);
  c.fillRect(0, 0, W, GROUND + 2);
  const far = wander(4, 70, 0.5);
  land(c, 0, W, (x) => GROUND - 13 - far(x) * 9, GROUND + 2, '#2c1c4a');
  c.fillStyle = '#170e2e';
  c.fillRect(0, GROUND - 1, W, STRIP - GROUND + 1);
  // Seed heads along the ground, thinning toward the middle.
  const rng = makeRng(11);
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = rng() * W;
    const h = 6 + rng() * 13;
    const lean = (rng() - 0.5) * 7;
    c.strokeStyle = fade('#1c1238', 0.95);
    c.lineWidth = 1 + rng() * 0.8;
    c.beginPath();
    c.moveTo(x, GROUND + 1);
    c.quadraticCurveTo(x, GROUND - h * 0.6, x + lean, GROUND - h);
    c.stroke();
    if (i % 3 === 0) { c.fillStyle = '#1c1238'; c.beginPath(); c.ellipse(x + lean, GROUND - h, 1.5, 3.4, lean * 0.06, 0, 7); c.fill(); }
  }
  c.fillStyle = ramp(c, 0, STRIP, 0, H, [[0, '#120a26'], [1, '#1c1238']]);
  c.fillRect(0, STRIP, W, H - STRIP);
  c.fillStyle = fade(NIGHT.call, 0.45);
  c.fillRect(0, STRIP, W, 1);
  c.fillStyle = fade('#cdbfe8', 0.35);
  for (const y of ROWS) c.fillRect(60, y + 2, 328, 0.8);
}

/** Where the moth is `s` seconds after a round ends, from where it was. */
function mothAt(g: Game): [number, number] {
  const s = g.over;
  if (g.state === 'escaped' && g.move === 'turn') return [MOTH + 26 * s, FLY - 34 * s];
  if (g.state === 'escaped' && g.move === 'dive') return [MOTH - 6 + 9 * Math.cos(s * 7) + 6 * s, FLY + Math.min(48, 30 * s + 5 * Math.sin(s * 9))];
  return [MOTH, FLY + 1.6 * Math.sin(g.now * 5)];
}

export function paintGame(c: Ctx, s: Stage, g: Game): void {
  s.still(c, 'meadow', meadow);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, STRIP);
  c.clip();
  // How far off this bat can find a moth: a dim stretch of air in front of you.
  const near = MOTH - g.finds * PER_M;
  c.fillStyle = ramp(c, near, 0, MOTH + 14, 0, [[0, fade(NIGHT.call, 0.24)], [1, fade(NIGHT.call, 0.1)]]);
  c.fillRect(near, 54, MOTH + 14 - near, GROUND - 54);
  c.fillStyle = fade(NIGHT.call, 0.7);
  c.fillRect(near - 0.6, 54, 1.2, GROUND - 54);
  // The distances, a tick for each ten meters and small ones between.
  for (let m = 0; m <= 44; m += 2) {
    c.fillStyle = fade('#f6eeff', m % 10 ? 0.35 : 0.9);
    c.fillRect(MOTH - m * PER_M - 0.6, GROUND + 1, 1.2, m % 10 ? 3 : 6);
  }
  const [mx, my] = mothAt(g);
  // The calls in the air, and once it has found you, the echo each one brings back.
  let struck = 0;
  if (g.state === 'flying') for (const r of g.rings) {
    const x = MOTH - r.from * PER_M;
    const gone = (g.now - r.born) * SOUND;
    const all = MOTH - x;
    if (gone < all) wave(c, x, FLY, gone, NIGHT.call, 1.7 * (1 - 0.55 * (gone / Math.max(all, 260))), 0, 0.42);
    else {
      const back = gone - all;
      struck = Math.max(struck, 1 - back / 30);
      if (r.from <= g.finds + 1 && back < g.d * PER_M) wave(c, mx - 4, my, back, NIGHT.echo, 1.5 * (1 - back / (all + 30)), Math.PI, 0.5);
    }
  }
  if (g.move === 'click') for (let i = 0; i < 5; i++) {
    const r = (g.over - i * 0.09) * 190;
    if (r > 0 && r < 150) wave(c, mx - 6, my, r, '#ff9cc0', 1.4 * (1 - r / 150), Math.PI, 0.6);
  }
  // The bat: in from the left; past you if you got away.
  const far = g.over * 135;
  const bx = MOTH - 8 - g.d * PER_M + (g.state === 'escaped' ? far : 0);
  const by = FLY + (g.state === 'escaped' ? (g.move === 'click' ? -30 * g.over : g.move === 'dive' ? -10 * g.over : 14 * g.over) : 0);
  if (g.state !== 'caught') moth(c, mx, my, 1.05, g.now * 34, Math.max(0, struck));
  glow(c, bx - 16, by, 42, '#cdb4ff', 0.2);
  if (g.state === 'waiting') c.globalAlpha = 0.8;
  bat(c, g.state === 'caught' ? MOTH + 4 : bx, by, 0.78 * g.k, 0.9 + g.now * 17, g.state === 'flying' ? 0.9 : 0.3);
  c.globalAlpha = 1;
  if (g.state === 'caught') {
    c.strokeStyle = NIGHT.hit;
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * Math.PI + 0.2;
      c.moveTo(MOTH + 4 + 13 * Math.cos(a), FLY + 13 * Math.sin(a));
      c.lineTo(MOTH + 4 + 21 * Math.cos(a), FLY + 21 * Math.sin(a));
    }
    c.stroke();
  }
  c.restore();
  // The recording: now on the right, four seconds of spikes running back to the left.
  c.lineCap = 'round';
  c.strokeStyle = NIGHT.moth;
  c.lineWidth = 1.2;
  c.beginPath();
  for (const b of g.bursts) {
    const x = 388 - (g.now - (g.state === 'flying' ? 0 : g.over) - b.at) * 78;
    [b.a1, b.a2].forEach((n, i) => {
      for (let k = 0; k < n; k++) {
        const at = x - (n - k) * 1.9;
        if (at > 60) { c.moveTo(at, ROWS[i]); c.lineTo(at, ROWS[i] - 15); }
      }
    });
  }
  c.stroke();
}
