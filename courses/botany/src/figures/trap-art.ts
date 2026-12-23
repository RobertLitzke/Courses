// The painting behind the flytrap (traps.ts): one trap from the side, lit
// from behind on the dark ground. The far lobe stands up; the near lobe leans
// toward the reader and swings up to close. A touch sends a ring of light
// across the leaf.

import type { P } from 'didactics/draw';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { inkOn, washOn } from './look';

export const H = 336;
/** Where the scene ends and the leaf's memory begins. */
export const STRIP = 206;
const [CX, HINGE, R] = [200, 116, 92];
const LINE = '#eaf3bf';

export interface TrapView {
  /** 0 open to 1 shut. */
  shut: number;
  /** How far juice has flooded in, 0 to 1. */
  juice: number;
  /** A touch's signal crossing the leaf, 0 to 1; 1 is over. */
  pulse: number;
  /** What the leaf still remembers, in touches. */
  charge: number;
}

/** Trigger hairs, as a place on a lobe: along the hinge (-1 to 1) and up from it (0 to 1). */
const HAIRS: readonly (readonly [number, number])[] = [[-0.36, 0.42], [0.02, 0.62], [0.38, 0.42]];

export function paintTrap(c: Ctx, v: TrapView) {
  c.fillStyle = ramp(c, 0, 0, 0, STRIP, [[0, '#24503a'], [1, '#153126']]);
  c.fillRect(0, 0, 400, STRIP);
  glow(c, CX, 70, 210, '#dff08a', 0.42);
  // How high each lobe's rim stands over the hinge: the near one starts below it.
  const far = -82 + 6 * v.shut;
  const near = 52 + (-78 - 52) * v.shut;
  const at = (high: number, u: number, k: number): P => [CX + R * u * (k > 1 ? 1 + (k - 1) * 0.75 : 1), HINGE + high * k];
  /** The rim at an angle along it. The hinge dips at its ends, and the lobe leaning out is a little nearer. */
  const edge = (high: number, a: number): P => [CX - R * Math.cos(a) * (1 + (high > 0 ? 0.13 : 0.05) * Math.sin(a)), HINGE - 7 * Math.cos(a) ** 2 + high * Math.sin(a) ** 0.8];
  const rim = (high: number, n = 26): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (i / n); return edge(high, a); });
  // The flat green leaf stalk it grows on.
  washOn(c, [[CX - 4, HINGE + 2], [CX - 20, HINGE + 34], [CX - 46, HINGE + 62], [CX - 62, STRIP + 8], [CX + 2, STRIP + 8], [CX + 14, HINGE + 44], [CX + 7, HINGE + 2]], fade('#5f9a3c', 0.8), fade('#2f6a2c', 0.8));
  inkOn(c, [[CX, HINGE + 2], [CX - 6, HINGE + 36], [CX - 22, STRIP]], fade(LINE, 0.7), 2, false);
  const lobe = (high: number, back: boolean) => {
    const pts = rim(high);
    const inside = back || high > 0;
    const flat = Math.abs(high) < 12;
    // The teeth along its edge; the near lobe's fall between the far one's.
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * ((i + (back ? 0.5 : 0.98)) / 14);
      const [x, y] = edge(high, a);
      const lean = back ? 1 : v.shut;
      const tip: P = [x - Math.cos(a) * 24, y + (high < 0 ? -1 : 1) * (10 + 20 * Math.sin(a)) * (flat ? 0.5 : 1)];
      const mid: P = [(x + tip[0]) / 2 - Math.cos(a) * 3, (y + tip[1]) / 2 - lean * 2];
      inkOn(c, [[x, y], mid, tip], fade(back ? '#b5cf6c' : '#d9ec92', back ? 0.8 : 1), 4.2, false);
    }
    const top = HINGE + high;
    const red = mix('#c2453a', '#8f2f2c', v.juice, 0.95);
    const fill = inside
      ? ramp(c, 0, HINGE, 0, top, [[0, fade('#e07a4a', 0.95)], [0.55, red], [0.86, fade('#c9803a', 0.95)], [1, fade('#a8c455', 0.95)]])
      : ramp(c, 0, HINGE, 0, top, [[0, mix('#7fae45', '#7a3a2c', v.juice * 0.7, 0.9)], [1, mix('#b9d862', '#a8763a', v.juice * 0.6, 0.9)]]);
    washOn(c, [...pts, [CX + R * 0.5, HINGE - 1], [CX, HINGE + 1], [CX - R * 0.5, HINGE - 1]], fill, fade('#2f6a2c', 0.8));
    // Veins fanning out from the hinge.
    for (let i = 0; i < 9; i++) {
      const u = -0.8 + i * 0.2;
      const e = Math.sqrt(1 - u * u * 0.98) ** 0.8;
      inkOn(c, [[CX + R * u * 0.72, HINGE], [CX + R * u * 0.88, HINGE + high * e * 0.45], [CX + R * u, HINGE + high * e * 0.86]], fade(inside ? '#ffd9a8' : LINE, 0.3), 1.3, false);
    }
    inkOn(c, [...pts, [CX + R * 0.5, HINGE - 1], [CX, HINGE + 1], [CX - R * 0.5, HINGE - 1]], fade(LINE, 0.9), 2.2);
    return pts;
  };
  const signal = (high: number) => {
    if (v.pulse >= 1) return;
    c.save();
    c.beginPath();
    rim(high).forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    c.clip();
    const [hx, hy] = at(high, HAIRS[1][0], HAIRS[1][1]);
    c.lineWidth = 9;
    c.strokeStyle = fade('#ffe2f0', 0.75 * (1 - v.pulse));
    c.beginPath();
    c.ellipse(hx, hy, 6 + v.pulse * 130, Math.max(3, (6 + v.pulse * 130) * Math.abs(high) / 92), 0, 0, 7);
    c.stroke();
    c.restore();
  };
  const hairs = (high: number) => HAIRS.forEach(([u, up], i) => {
    const [x, y] = at(high, u, up);
    inkOn(c, [[x, y], [x + 1, y - 9], [x + (i - 1) * 3 + 2, y - 19]], '#fff3d8', 2.6, false);
  });
  lobe(far, true);
  signal(far);
  if (v.shut < 0.6) hairs(far);
  // What it caught shows as a shadow through the lit leaf.
  if (v.shut > 0.8) {
    c.save();
    c.translate(CX - 4, HINGE - 40);
    c.fillStyle = fade('#1a1a10', 0.85);
    for (const [x, y, w, h, a] of [[0, 0, 19, 9.5, -0.2], [19, -5, 7, 6.5, 0]] as const) { c.beginPath(); c.ellipse(x, y, w, h, a, 0, 7); c.fill(); }
    c.strokeStyle = fade('#1a1a10', 0.85);
    c.lineWidth = 1.6;
    for (const d of [-8, 0, 8]) { c.beginPath(); c.moveTo(d, 6); c.lineTo(d - 5, 15); c.lineTo(d - 3, 21); c.stroke(); }
    c.fillStyle = fade('#1a1a10', 0.4);
    c.beginPath(); c.ellipse(-12, -11, 19, 7, 0.45, 0, 7); c.fill();
    c.restore();
  }
  if (v.juice > 0) {
    c.save();
    c.beginPath();
    rim(near).forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    c.clip();
    c.fillStyle = ramp(c, 0, HINGE - 60, 0, HINGE, [[0, fade('#ffcf6a', 0.05)], [1, fade('#ffcf6a', 0.5 * v.juice)]]);
    c.fillRect(CX - R, HINGE - 58 * v.juice, 2 * R, 60);
    c.restore();
  }
  c.save();
  c.globalAlpha = 1 - 0.16 * v.shut;
  lobe(near, false);
  c.restore();
  if (v.shut < 0.4) hairs(near);
  signal(near);
  // The dark under the memory.
  c.fillStyle = ramp(c, 0, STRIP, 0, H, [[0, '#10261d'], [1, '#0c1d16']]);
  c.fillRect(0, STRIP, 400, H - STRIP);
  c.fillStyle = fade(LINE, 0.35);
  c.fillRect(0, STRIP, 400, 1);
}
/** The memory's color on the dark ground. */
export const MEMORY = mix(COL.hormone, '#ffffff', 0.45);
