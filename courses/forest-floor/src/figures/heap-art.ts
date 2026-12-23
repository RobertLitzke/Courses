// The painted scene of 'heap' (heap.ts): a compost heap cut in half, glowing
// where it is hot, with the bacteria and the two kinds of fungi drawn where
// the temperature lets them work.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { PALE_THREAD } from './look';

export const W = 400;
/** The middle of the heap's foot, and how far it reaches sideways and up. */
export const HEAP = { x: 200, base: 206, wide: 180, high: 170 } as const;
export const HUES = { bacteria: '#ff9a86', warm: '#ffce3d', fungi: PALE_THREAD } as const;

export interface HeapScene {
  /** The temperature at `r`, 0 at the core and 1 at the skin. */
  temp: (r: number) => number;
  /** How far out from the core a temperature is reached, or 0 where the heap is cooler throughout. */
  reach: (t: number) => number;
  core: number;
  /** Seconds of motion so far, and how lately the heap was turned, 1 to 0. */
  clock: number;
  stirred: number;
}

const rng = makeRng(1991);
const step = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A point of the heap: `r` from the core to the skin, `a` from the right foot over to the left. */
const at = (r: number, a: number): [number, number] => [HEAP.x + Math.cos(a) * r * HEAP.wide, HEAP.base - Math.sin(a) * r * HEAP.high];
const spot = (most: number) => ({ r: Math.sqrt(rng()) * most, a: 0.03 + rng() * (Math.PI - 0.06) });

const straw = Array.from({ length: 520 }, (_, i) => { const p = spot(0.97); const [x, y] = at(p.r, p.a); return { x, y, turn: rng() * Math.PI, long: 5 + rng() * 9, kind: i % 3 }; });
/** One little fungus: three or four bent threads from a point. */
function tuft(most: number, size: number) {
  const p = spot(most);
  const [x, y] = at(p.r, p.a);
  const arms = Array.from({ length: 4 }, (_, i) => {
    let a = (i / 4) * 6.28 + rng() * 1.2;
    let [px, py] = [x, y];
    return [[x, y] as [number, number], ...Array.from({ length: 4 }, () => { a += (rng() - 0.5) * 1.1; px += Math.cos(a) * size; py += Math.sin(a) * size; return [px, py] as [number, number]; })];
  });
  return { r: p.r, arms };
}
const fungi = Array.from({ length: 135 }, () => tuft(0.95, 4.6));
const warm = Array.from({ length: 135 }, () => tuft(0.93, 4.1));
const germs = Array.from({ length: 210 }, () => ({ ...spot(0.95), phase: rng() * 6.3, loop: 4 + rng() * 7, way: rng() < 0.5 ? 1 : -1 }));

/** The heap's own color at a temperature. */
function tone(t: number): string {
  if (t < 40) return mix('#4a3323', '#5d3a20', (t - 15) / 25);
  if (t < 60) return mix('#5d3a20', '#9a4a1c', (t - 40) / 20);
  return mix('#b23a20', '#ff6a32', (t - 60) / 10);
}

function dome(c: Ctx, k = 1): void {
  c.beginPath();
  c.ellipse(HEAP.x, HEAP.base, HEAP.wide * k, HEAP.high * k, 0, Math.PI, 2 * Math.PI);
  c.closePath();
}

const drift = wander(3, 20);

export function heapScene(c: Ctx, s: HeapScene): void {
  const { x, base, wide, high } = HEAP;
  const hot = step(40, 66, s.core);
  glow(c, x, base - 40, 250, '#ff7a3a', 0.42 * hot, 0.85);
  // Steam off the top while the middle is hot.
  c.lineCap = 'round';
  for (let i = 0; i < 9 && hot > 0.05; i++) {
    const life = (s.clock * 0.45 + i / 9) % 1;
    const [sx, sy] = [x - 96 + i * 24, base - high * Math.sqrt(1 - ((i * 24 - 96) / wide) ** 2)];
    glow(c, sx + drift(i * 50 + life * 60) * 12, sy + 6 - life * 52, 12 + life * 16, '#f3e2df', 0.3 * hot * Math.sin(life * Math.PI));
  }
  c.save();
  dome(c);
  c.clip();
  c.save();
  c.translate(x, base);
  c.scale(1, high / wide);
  const heat = c.createRadialGradient(0, 0, 0, 0, 0, wide);
  for (let k = 0; k <= 24; k++) heat.addColorStop(k / 24, tone(s.temp(k / 24)));
  c.fillStyle = heat;
  c.fillRect(-wide, -wide, 2 * wide, wide);
  c.restore();
  glow(c, x, base - 6, 120, '#ffb25e', 0.6 * step(52, 68, s.core), 0.8);
  // Straw, leaves and stalks; a turning tosses them.
  ['#d6b06a', '#2f1d12', '#8d9a4c'].forEach((color, kind) => {
    c.strokeStyle = fade(color, kind === 1 ? 0.5 : 0.34);
    c.lineWidth = 1.7;
    c.beginPath();
    straw.forEach((p, i) => {
      if (p.kind !== kind) return;
      const toss = s.stirred * 22 * Math.sin(i * 2.1 + s.stirred * 7);
      const a = p.turn + s.stirred * 3;
      const [dx, dy] = [Math.cos(a) * p.long * 0.5, Math.sin(a) * p.long * 0.5];
      c.moveTo(p.x + toss - dx, p.y - Math.abs(toss) - dy);
      c.lineTo(p.x + toss + dx, p.y - Math.abs(toss) + dy);
    });
    c.stroke();
  });
  // Each fungus stands as far out along its threads as the heat there allows.
  const threads = (tufts: typeof fungi, color: string, width: number, share: (t: number) => number) => {
    for (const f of tufts) {
      const k = share(s.temp(f.r)) * (1 - 0.6 * s.stirred);
      if (k < 0.04) continue;
      const trace = () => {
        c.beginPath();
        for (const arm of f.arms) {
          c.moveTo(arm[0][0], arm[0][1]);
          for (let i = 1; i < arm.length && i <= Math.ceil(k * 4); i++) c.lineTo(arm[i][0], arm[i][1]);
        }
        c.stroke();
      };
      c.strokeStyle = `rgba(32, 16, 10, ${(0.6 * k).toFixed(2)})`;
      c.lineWidth = width + 1.8;
      trace();
      c.strokeStyle = fade(color, Math.min(1, 0.25 + 0.75 * k));
      c.lineWidth = width;
      trace();
    }
  };
  c.lineJoin = 'round';
  threads(fungi, HUES.fungi, 1.3, (t) => 1 - step(42, 46, t));
  threads(warm, HUES.warm, 1.5, (t) => step(39, 43, t) * (1 - step(58, 61, t)));
  // Bacteria are everywhere, and quickest where it is hot.
  for (const g of germs) {
    const t = s.temp(g.r);
    const quick = 0.35 + 0.65 * step(25, 62, t);
    const [gx, gy] = at(g.r, g.a);
    const a = g.phase + s.clock * 5 * g.way;
    c.fillStyle = 'rgba(40, 10, 8, 0.75)';
    const [px, py] = [gx + Math.cos(a) * g.loop, gy + Math.sin(a * 1.0) * g.loop * 0.7];
    const size = 1.1 + 1.3 * quick;
    c.beginPath();
    c.arc(px, py, size + 0.9, 0, 7);
    c.fill();
    c.fillStyle = mix(HUES.bacteria, '#ffe3da', quick * 0.7);
    c.beginPath();
    c.arc(px, py, size, 0, 7);
    c.fill();
  }
  c.fillStyle = ramp(c, 0, base - high, 0, base, [[0, 'rgba(255,255,255,0.10)'], [0.3, 'rgba(0,0,0,0)'], [0.86, 'rgba(0,0,0,0)'], [1, 'rgba(20,8,8,0.55)']]);
  c.fillRect(0, 0, W, base);
  c.restore();
  // The lines no fungus, and no ordinary fungus, passes.
  c.setLineDash([5, 4]);
  c.lineWidth = 1.8;
  for (const [t, color] of [[60, '#ffe9dc'], [45, HUES.warm]] as const) {
    const k = s.reach(t);
    if (k < 0.06) continue;
    c.strokeStyle = color;
    c.beginPath();
    c.ellipse(x, base, wide * k, high * k, 0, Math.PI, 2 * Math.PI);
    c.stroke();
  }
  c.setLineDash([]);
  c.strokeStyle = '#d9b98f';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x, base, wide, high, 0, Math.PI, 2 * Math.PI);
  c.stroke();
}
