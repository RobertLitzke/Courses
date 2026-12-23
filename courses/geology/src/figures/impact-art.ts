// The painting behind the impact figure (impact.ts): the Moon at a low sun.
// Above, a slice of black sky with the rock coming in; below, the ground from
// straight overhead, where the crater keeps one size and the scale bar changes.

import type { P } from 'didactics/draw';
import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';

export const W = 400;
export const H = 346;
/** Where the rock strikes, from the side; the top of the view from above; the middle of the crater in it. */
export const HIT: P = [292, 106];
export const GROUND = 122;
export const AT: P = [206, 236];
const R = 46;

const DUST = '#a39a93';
const LIT = '#f0e2cf';
const DARK = '#3a3540';

/** A bowl lit from the left: its near wall in shade, its far wall bright, a pale rim. */
function bowl(c: Ctx, x: number, y: number, rx: number, ry: number, strong = 1) {
  c.save();
  c.beginPath();
  c.ellipse(x, y, rx * 1.09, ry * 1.09, 0, 0, 7);
  c.fillStyle = ramp(c, x - rx, y, x + rx, y, [[0, fade(LIT, 0.75 * strong)], [1, fade(DARK, 0.45 * strong)]]);
  c.fill();
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  c.fillStyle = ramp(c, x - rx, y, x + rx, y, [[0, mix(DUST, DARK, 0.95 * strong)], [0.42, mix(DUST, DARK, 0.62 * strong)], [0.75, mix(DUST, LIT, 0.3 * strong)], [1, mix(DUST, LIT, 0.85 * strong)]]);
  c.fill();
  c.restore();
}

function plain(c: Ctx) {
  c.fillStyle = ramp(c, 0, GROUND, 0, H, [[0, '#8d8384'], [1, '#ab9f94']]);
  c.fillRect(0, GROUND, W, H - GROUND);
  const rng = makeRng(23);
  for (let i = 0; i < 26; i++) glow(c, rng() * W, GROUND + rng() * (H - GROUND), 26 + rng() * 50, i % 2 ? '#c4b8aa' : '#756e77', 0.2, 0.7);
  for (let i = 0; i < 150; i++) {
    const r = 0.8 + 8 * rng() ** 5;
    bowl(c, rng() * W, GROUND + 4 + rng() * (H - GROUND), r, r, 0.55);
  }
}

function sky(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#151a31'], [1, '#2d3350']]);
  c.fillRect(0, 0, W, GROUND);
  stars(c, W, 96, 60, '#fff3dc', 7);
  const roll = wander(5, 46, 0.4);
  const top: P[] = Array.from({ length: 101 }, (_, i) => [i * 4, HIT[1] + 2 - 3 * (roll(i * 4) - roll(HIT[0]))]);
  shape(c, [...top, [W, GROUND], [0, GROUND]], '#8a8285');
  c.fillStyle = '#1d2137';
  c.fillRect(0, GROUND - 3, W, 3);
}

const RAYS = (() => {
  const rng = makeRng(9);
  return Array.from({ length: 90 }, () => ({ a: rng() * 6.283, far: 0.45 + rng() * 0.75, wide: 0.012 + rng() * 0.03, tone: rng() }));
})();

/** The scene. `e` is the crater's length over its width; `hit` runs from 0 as the rock strikes to 1 when all has landed. */
export function paintImpact(c: Ctx, s: Stage, o: { v: number; angle: number; e: number; hit: number }): void {
  const { v, angle, e, hit } = o;
  const grown = 1 - (1 - hit) ** 3;
  s.still(c, 'plain', plain, { box: [0, GROUND, W, H - GROUND] });
  const fast = v >= 3;
  // How lopsided the spray is, and whether the way the rock came from stays bare.
  const lop = Math.max(0, Math.min(1, (45 - angle) / 35));
  const bare = (a: number) => angle < 25 && Math.cos(a) < -0.4;
  const [x, y] = AT;
  c.save();
  c.beginPath();
  c.rect(0, GROUND, W, H - GROUND);
  c.clip();
  if (fast) {
    const blanket: P[] = [];
    for (let k = 0; k <= 90; k++) {
      const a = (k / 90) * Math.PI * 2;
      const rr = (angle < 25 ? 1 - 0.5 * Math.max(0, Math.min(1, (-Math.cos(a) - 0.1) / 0.6)) : 1) * R * (1.75 + 0.95 * lop * Math.cos(a) + 0.07 * Math.sin(k * 0.7) + 0.05 * Math.sin(k * 1.9)) * (0.6 + 0.4 * grown);
      blanket.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]);
    }
    shape(c, blanket, fade('#ded3c4', 0.62));
    for (const q of RAYS) {
      if (bare(q.a)) continue;
      const reach = R * (2.1 + 2.6 * q.far * (1 + 0.9 * lop * Math.cos(q.a))) * grown;
      const at = (r: number, da: number): P => [x + r * Math.cos(q.a + da), y + r * Math.sin(q.a + da)];
      shape(c, [at(R, -q.wide * 1.6), at(reach, -q.wide * 0.3), at(reach, q.wide * 0.3), at(R, q.wide * 1.6)], fade(q.tone > 0.5 ? '#fbf3e4' : '#e6dccd', 0.18 + 0.26 * q.tone));
    }
  } else {
    // Slow: the rock plows in and leaves a low heap ahead of it.
    c.fillStyle = fade('#d3c8ba', 0.75);
    c.beginPath();
    c.ellipse(x + R * e * (0.12 + 0.3 * lop), y, R * e * 1.2, R * 1.2, 0, 0, 7);
    c.fill();
  }
  bowl(c, x, y, R * e * (0.5 + 0.5 * grown), R * (0.5 + 0.5 * grown));
  // A smooth floor of shattered rock.
  c.fillStyle = fade('#7d7479', 0.7);
  c.beginPath();
  c.ellipse(x + 2, y + 2, R * e * 0.42 * grown, R * 0.42 * grown, 0, 0, 7);
  c.fill();
  if (hit < 1 && fast) glow(c, x, y, 120, '#ffd9a0', (1 - hit) ** 1.5);
  c.restore();

  s.still(c, 'sky', sky, { box: [0, 0, W, GROUND] });
  const a = (angle * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const at = (d: number): P => [HIT[0] - ux * d, HIT[1] - uy * d];
  c.save();
  c.beginPath();
  c.rect(0, 0, W, GROUND - 3);
  c.clip();
  // The path in, and the rock on it: nearer when it is fast enough to see it land.
  const far = 92;
  const [px, py] = at(far + 34);
  c.lineCap = 'round';
  c.setLineDash([5, 6]);
  c.strokeStyle = fade('#ffd9a8', 0.85);
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(...at(4)); c.lineTo(px, py); c.stroke();
  c.setLineDash([]);
  if (hit >= 1) {
    const [rx, ry] = at(far * (angle > 60 ? 0.72 : 1));
    glow(c, rx, ry, 20, '#ffb36a', 0.5);
    shape(c, [[-8, -2], [-4, -7], [3, -7], [8, -1], [6, 6], [-3, 7]].map(([dx, dy]): P => [rx + dx, ry + dy]), '#cbb9a6');
    shape(c, [[-2, 1], [4, -4], [8, -1], [6, 6], [-3, 7]].map(([dx, dy]): P => [rx + dx, ry + dy]), '#8d7c74');
  } else {
    glow(c, HIT[0], HIT[1], 20 + 60 * Math.min(1, v / 12) * (0.4 + hit), '#ffcf8a', (1 - hit) * (fast ? 1 : 0.35), 0.8);
  }
  // The hollow it leaves, seen edge on.
  c.fillStyle = '#4a434b';
  c.beginPath();
  c.ellipse(HIT[0], HIT[1] + 1, 13 * e, 7 * grown, 0, 0, Math.PI);
  c.fill();
  c.restore();
}
