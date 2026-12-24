// A player as rounded solids: pads, jersey, helmet, and arms and legs that
// bend at the elbow and knee and stride as far as he has run. Every piece is a
// capsule, so one list of them serves the light and the shadows (pocket-gl.ts)
// and the plain drawing where there is no WebGL (pocket-flat.ts).

import { COL } from './kit';
import { MEN, N, STRIDE, onOffense } from './pocket-sim';

/** Numbers a piece: end A and its radius, end B and its radius, the way its width runs and how flat it is, its color and what it is made of. */
export const PIECE = 16;
const MAX = N * 17 + 4;

export const CLOTH = 0;
export const JERSEY = 1; // plus the player's place in the sheet of numbers, over 100
export const HELMET = 2;
export const SKIN = 3;
export const LEATHER = 4;

type P3 = [number, number, number];
type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb;

const BLUE = rgb('#2f5cb4');
const RED = rgb(COL.defense);
const KIT = {
  offense: { jersey: BLUE, pants: rgb('#d9dce2'), sock: BLUE, helmet: rgb('#e6e9ef'), glove: rgb('#e9ecf2') },
  defense: { jersey: RED, pants: rgb('#5a1a1d'), sock: rgb('#e4dcd4'), helmet: rgb('#a82a24'), glove: rgb('#2a1a1c') },
} as const;
const TONES = ['#8a5a3c', '#6b4229', '#d9a583', '#4d2f20', '#b98260'].map(rgb);
/** Jersey numbers, by the ranges the NFL allows each position. */
export const NUMBERS: Readonly<Record<string, number>> = {
  X: 11, H: 10, Y: 87, Z: 18, RB: 26, LT: 72, LG: 64, C: 58, RG: 66, RT: 78, QB: 12,
  LE: 97, LDT: 93, RDT: 99, RE: 91, W: 54, M: 52, NB: 21, CL: 24, CR: 29, SL: 32, SR: 36,
};

const BIG = /^(L[TGE]|LDT|C|R[GTE]|RDT)$/;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export interface Scene {
  /** The line-up now. */
  now: Float32Array;
  t: number;
  /** Whoever is about to catch it, and how close it is (0 to 1). */
  reaching?: { who: number; near: number };
  /** Whoever carries the ball. */
  holder: number;
  /** The ball in the air. */
  ball: readonly [number, number, number] | null;
  /** Leave the passer out: the eye is in his head. */
  headless: boolean;
}

const list = new Float32Array(MAX * PIECE);

/** Every piece of everyone, and how many there are. */
export function bodies(s: Scene): { data: Float32Array; count: number } {
  let n = 0;
  const piece = (a: P3, ra: number, b: P3, rb: number, side: P3, flat: number, c: Rgb, kind = CLOTH) => {
    list.set([a[0], a[1], a[2], ra, b[0], b[1], b[2], rb, side[0], side[1], side[2], flat, c[0], c[1], c[2], kind], n * PIECE);
    n++;
  };
  /** The joint of a limb whose two halves are each `half` long, bending toward `way`. */
  const joint = (a: P3, b: P3, half: number, way: P3): P3 => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const out = Math.sqrt(Math.max(0, half * half - (d * d) / 4));
    return [(a[0] + b[0]) / 2 + way[0] * out, (a[1] + b[1]) / 2 + way[1] * out, (a[2] + b[2]) / 2 + way[2] * out];
  };

  for (let i = 0; i < N; i++) {
    const id = MEN[i];
    if (id === 'QB' && s.headless) continue;
    const k = i * STRIDE;
    const [x, y, vx, vy, face, ran] = [s.now[k], s.now[k + 1], s.now[k + 2], s.now[k + 3], s.now[k + 4], s.now[k + 5]];
    const off = onOffense(i);
    const wear = KIT[off ? 'offense' : 'defense'];
    const skin = TONES[(i * 7 + 2) % 5];
    const big = BIG.test(id);
    const wide = big ? 1.24 : /^(W|M|Y|RB)$/.test(id) ? 1.1 : 1;
    const f: P3 = [Math.sin(face), Math.cos(face), 0];
    const r: P3 = [Math.cos(face), -Math.sin(face), 0];
    const at = (fore: number, side: number, up: number): P3 => [x + f[0] * fore + r[0] * side, y + f[1] * fore + r[1] * side, up];
    const v = Math.hypot(vx, vy);
    const run = clamp(v / 6.5);
    // Which way he moves against the way he faces: 1 ahead, -1 backpedaling.
    const [go, over] = v > 0.2 ? [(vx * f[0] + vy * f[1]) / v, (vx * r[0] + vy * r[1]) / v] : [1, 0];

    // Set before the snap, then up and moving.
    const up = clamp(s.t / 0.35);
    const down = id === 'QB' ? 0.05 : big ? (off ? 0.8 : 1) : off ? 0.18 : 0.42;
    const low = lerp(down, big ? 0.42 : lerp(0.3, 0.1, run), up);
    const hips = 1.03 - low * 0.36;
    const lean = lerp(big && !off ? 0.72 : 0.16 + low * 0.34, big ? 0.34 : 0.12 + 0.2 * run * go, up);
    const chest = lerp(1.62 - low * 0.6, 1.62 - low * 0.5 - lean * 0.1, up);
    const tall = big ? 1.03 : id === 'H' || id === 'NB' ? 0.96 : 1;
    const Z = (z: number) => z * tall;

    const phase = ran * 3.1 + i * 1.3;
    const pelvis = at(0, 0, Z(hips));
    const top = at(lean, 0, Z(chest));
    piece(at(-0.02, -0.055 * wide, Z(hips)), 0.152 * wide, at(-0.02, 0.055 * wide, Z(hips)), 0.152 * wide, f, 1, wear.pants);
    const numeral = JERSEY + (i + 0.5) / 100;
    piece([pelvis[0], pelvis[1], pelvis[2] + 0.13], 0.222 * wide, [top[0], top[1], top[2] - 0.1], 0.232 * wide, r, 0.82, wear.jersey, numeral);
    piece(at(lean - 0.02, -0.2 * wide, Z(chest - 0.02)), 0.135, at(lean - 0.02, 0.2 * wide, Z(chest - 0.02)), 0.135, f, 1.18, wear.jersey);
    const nod = big && !off && s.t < 0.2 ? 0.2 : 0.09;
    piece(at(lean + nod, 0, Z(chest + 0.23)), 0.172, at(lean + nod, 0, Z(chest + 0.23) + 0.015), 0.172, r, 1.12, wear.helmet, HELMET);

    for (const side of [-1, 1]) {
      // Legs: a stride as long as his speed, the foot off the grass as it comes through.
      const p = phase + (side > 0 ? Math.PI : 0);
      const reach = Math.sin(p) * (0.1 + 0.48 * run) * clamp(v * 1.4);
      const lift = Math.max(0, Math.cos(p)) * 0.42 * run;
      const stand = lerp(big ? 0.27 : 0.2, 0.13, run) * (1 + low * 0.35);
      const stagger = (1 - up) * (id === 'X' || id === 'Z' || id === 'H' || id === 'Y' ? side * 0.26 : side * 0.08);
      const hip = at(0, side * 0.11 * wide, Z(hips - 0.05));
      const foot = at(reach * go - 0.06 * run + stagger, side * stand * wide + reach * over, 0.09 + lift);
      const knee = joint(hip, foot, 0.5 * tall, f);
      piece(hip, 0.125 * wide, knee, 0.085 * wide, r, 1, wear.pants);
      piece(knee, 0.082 * wide, foot, 0.056 * wide, r, 1, wear.sock);
      piece([foot[0] - f[0] * 0.05, foot[1] - f[1] * 0.05, foot[2] - 0.03], 0.058, [foot[0] + f[0] * 0.16, foot[1] + f[1] * 0.16, foot[2] - 0.045], 0.048, r, 1, off ? KIT.offense.glove : KIT.defense.glove);

      // Arms: on the knees, pumping, fending off a blocker, or up for the ball.
      const shoulder = at(lean, side * 0.31 * wide, Z(chest - 0.02));
      const pump = -Math.sin(p) * run;
      let hand: P3 = at(lean + 0.2 + pump * 0.34, side * 0.27 * wide, Z(chest - 0.42 + Math.abs(pump) * 0.12));
      if (big && s.t > 0) { const e = at(lean + 0.5, side * 0.2, Z(chest - 0.08)); hand = hand.map((q, j) => lerp(q, e[j], up)) as P3; }
      if (s.t < 0.35) {
        const e = big && !off ? (side > 0 ? at(lean + 0.24, 0.16, 0.08) : at(0.34, side * 0.26, 0.6)) : id === 'C' ? at(0.42, side * 0.06, 0.28) : at(0.26 + low * 0.1, side * 0.24 * wide, lerp(0.98, 0.62, low));
        hand = hand.map((q, j) => lerp(e[j], q, up)) as P3;
      }
      if (id === 'QB') hand = at(0.24, side * 0.09 + 0.12, 1.42);
      if (s.holder === i && id !== 'QB') hand = side > 0 ? at(lean + 0.16, 0.2, Z(chest - 0.32)) : hand;
      if (s.reaching?.who === i) { const e = at(lean + 0.42, side * 0.1, 1.62); hand = hand.map((q, j) => lerp(q, e[j], s.reaching!.near)) as P3; }
      const d = Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1], hand[2] - shoulder[2]);
      if (d > 0.68) hand = hand.map((q, j) => shoulder[j] + ((q - shoulder[j]) * 0.68) / d) as P3;
      const out: P3 = [r[0] * side * 0.55 - f[0] * 0.35, r[1] * side * 0.55 - f[1] * 0.35, -0.75];
      const elbow = joint(shoulder, hand, 0.35, out);
      piece(shoulder, 0.1 * wide, elbow, 0.074 * wide, r, 1, wear.jersey);
      piece(elbow, 0.064 * wide, hand, 0.048 * wide, r, 1, skin, SKIN);
      piece(hand, 0.056, hand, 0.056, r, 1, wear.glove);
    }
    if (s.holder === i) {
      const a = id === 'QB' ? at(0.24, 0.1, 1.46) : at(lean + 0.14, 0.24, Z(chest - 0.3));
      piece([a[0] - f[0] * 0.09, a[1] - f[1] * 0.09, a[2]], 0.07, [a[0] + f[0] * 0.09, a[1] + f[1] * 0.09, a[2]], 0.07, r, 1, rgb('#8a4b22'), LEATHER);
    }
  }
  if (s.ball) {
    const [x, y, z] = s.ball;
    piece([x, y - 0.07, z], 0.085, [x, y + 0.07, z], 0.085, [1, 0, 0], 1, rgb('#9a5526'), LEATHER);
  }
  return { data: list, count: n };
}
