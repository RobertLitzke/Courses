// The painted log for lesson 16: a trunk on the forest floor, or propped off
// it, sinking, softening and greening as its wood goes, with the fruiting
// bodies of whichever fungi are at work in it.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp, sweep, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { LOOK, PALE_THREAD, spores } from './look';
import { net } from './pieces';

export interface LogLook { fir: boolean; ground: boolean; /** Share of the wood left. */ left: number; pioneers: number; rotters: number; fighters: number; late: number }

const FLOOR = 164;
const [X0, X1] = [58, 366];

export function paintWood(c: Ctx, w: number, h: number): void {
  c.fillStyle = ramp(c, 0, 0, 0, h, [[0, '#241420'], [0.4, LOOK.dusk[1]], [0.55, '#34202b'], [1, '#22131c']]);
  c.fillRect(0, 0, w, h);
  glow(c, 220, 96, 240, '#8f6263', 0.4, 0.55);
  const lift = wander(9, 55);
  c.fillStyle = ramp(c, 0, 128, 0, 210, [[0, '#543843'], [1, '#2a1822']]);
  c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) c.lineTo(x, 142 + lift(x) * 5);
  c.lineTo(w, h); c.fill();
  const rng = makeRng(23);
  for (let i = 0; i < 90; i++) {
    c.save(); c.translate(rng() * w, 146 + rng() * 56); c.rotate(rng() * 3); c.scale(1, 0.45);
    c.fillStyle = mix('#7d5044', '#50323f', rng(), 0.55);
    c.beginPath(); c.ellipse(0, 0, 3 + rng() * 7, 2 + rng() * 3, 0, 0, 7); c.fill(); c.restore();
  }
  c.fillStyle = fade('#e0b9ad', 0.18);
  for (const [x, y] of spores([0, 144, w, 58], () => 0.3, 5, 9)) c.fillRect(x, y, 1.1, 1.1);
}

const ROOTS = net(0, 0, { from: -2.5, to: -0.6, threads: 7, reach: () => 34, seed: 12 });

function cap(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.fillStyle = '#f3e3cd'; c.beginPath(); c.moveTo(x - r * 0.18, y - r * 1.1); c.lineTo(x - r * 0.26, y + 2); c.lineTo(x + r * 0.26, y + 2); c.lineTo(x + r * 0.18, y - r * 1.1); c.fill();
  c.fillStyle = ramp(c, x - r, 0, x + r, 0, [[0, mix(color, '#ffffff', 0.25)], [1, mix(color, '#24131e', 0.35)]]);
  c.beginPath(); c.moveTo(x - r, y - r); c.bezierCurveTo(x - r, y - r * 2, x + r, y - r * 2, x + r, y - r); c.quadraticCurveTo(x, y - r * 0.8, x - r, y - r); c.fill();
}

export function paintLog(c: Ctx, s: LogLook): void {
  const gone = 1 - s.left;
  const thick = 92 * Math.sqrt(0.14 + 0.86 * s.left);
  const base = s.ground ? FLOOR + 6 : FLOOR - 22;
  const slump = wander(s.fir ? 31 : 13, 46);
  const sag = 13 * gone * (s.ground ? 1 : 0.3);
  const top = (x: number) => base - thick + (slump(x) * 0.5 + 0.5) * sag * 1.7;
  const low = (x: number) => base + slump(x + 300) * 2;
  const mid = (k: number) => X0 + k * (X1 - X0);
  c.fillStyle = fade('#0e060b', 0.5); c.beginPath(); c.ellipse(222, FLOOR + 7, 172, 11, 0, 0, 7); c.fill();
  if (!s.ground) for (const x of [118, 312]) {
    c.fillStyle = ramp(c, x - 24, 0, x + 24, 0, [[0, '#8c7a78'], [1, '#4a3a40']]);
    c.beginPath(); c.moveTo(x - 26, FLOOR + 10); c.bezierCurveTo(x - 24, base - 2, x + 20, base - 6, x + 26, FLOOR + 10); c.fill();
  }
  const outline: [number, number][] = [];
  for (let x = X0; x <= X1; x += 6) outline.push([x, top(x)]);
  outline.push([X1 + 7, base - thick * 0.45]);
  for (let x = X1; x >= X0; x -= 6) outline.push([x, low(x)]);
  c.save();
  sweep(c, outline); c.closePath(); c.clip();
  // Bark over wood: the bark drops off in plates, and the wood under it goes from tan to red-brown crumble.
  const wood = mix('#b98a5c', '#6f3d29', gone * 1.1);
  c.fillStyle = wood; c.fillRect(X0 - 4, base - thick - 6, 330, thick + 16);
  const rng = makeRng(s.fir ? 5 : 3);
  for (let i = 0; i < 60; i++) { const y = base - rng() * thick; c.strokeStyle = fade(rng() < 0.5 ? '#3a1c12' : '#e6b88c', 0.22); c.lineWidth = 0.8 + rng(); c.beginPath(); const x = mid(rng()); c.moveTo(x, y); c.lineTo(x + 20 + rng() * 60, y + (rng() - 0.5) * 3); c.stroke(); }
  const bark = s.fir ? ['#6b4436', '#4a2c26'] : ['#6d5a4c', '#463730'];
  for (let i = 0; i < 260; i++) {
    const [u, v, hang] = [rng(), rng(), rng()];
    if (hang < gone * 1.35 - 0.12) continue;
    const [x, y] = [mid(u), base - thick * 1.06 * v];
    c.fillStyle = mix(bark[0], bark[1], rng()); c.beginPath(); c.roundRect(x - 13, y - 3, s.fir ? 25 : 21, s.fir ? 8 : 6.5, 2.5); c.fill();
    c.strokeStyle = fade('#1d0f12', 0.55); c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 13, y + 4); c.lineTo(x + 10, y + 3.6); c.stroke();
  }
  // Crumbling into blocks near the end.
  if (gone > 0.45) {
    c.strokeStyle = fade('#24100a', 0.75 * (gone - 0.45) * 1.6);
    for (let i = 0; i < 80 * (gone - 0.45); i++) { const [x, y] = [mid(rng()), base - rng() * thick]; c.lineWidth = 1 + rng() * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rng() - 0.5) * 5, y + 8 + rng() * 12); c.moveTo(x - 8, y + 4); c.lineTo(x + 10, y + 3); c.stroke(); }
  }
  // Round: light along the top, dark beneath.
  c.fillStyle = ramp(c, 0, base - thick, 0, base + 4, [[0, fade('#ffe9cf', 0.3)], [0.3, fade('#ffe9cf', 0.02)], [0.55, fade('#1a0c12', 0.1)], [1, fade('#1a0c12', 0.72)]]);
  c.fillRect(X0 - 6, base - thick - 8, 340, thick + 20);
  // Moss creeps over the top as the wood softens.
  const moss = Math.max(0, gone - 0.3) / 0.7 * (s.ground ? 1 : 0.5);
  for (let i = 0; i < 520 * moss; i++) { const x = mid(rng()); const y = top(x) + rng() ** 2 * thick * 0.5 * (0.35 + moss); c.fillStyle = mix('#5f8a45', '#2f5230', rng(), 0.85); c.beginPath(); c.arc(x, y, 1.6 + rng() * 2.6, 0, 7); c.fill(); }
  c.restore();
  // The broken end: rings, and dark walls between fungi while they fight over it.
  const [ex, ey, rx, ry] = [X0 + 3, base - thick / 2 + 1 + sag * 0.35, thick * 0.24, thick / 2 - sag * 0.32];
  c.save(); c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, 7);
  c.fillStyle = mix('#d6ab7a', '#7c4530', gone * 1.1); c.fill(); c.clip();
  if (s.fighters + s.rotters > 0.25 && gone > 0.05) for (const [a, b, tint] of [[-2, 0.4, '#f1dfba'], [0.4, 2.3, '#b9824f'], [2.3, 4.28, '#8d5436']] as const) {
    c.beginPath(); c.moveTo(ex, ey); c.ellipse(ex, ey, rx * 1.4, ry * 1.4, 0, a, b); c.closePath();
    c.fillStyle = fade(tint, 0.75 * Math.min(1, s.fighters + s.rotters)); c.fill();
    c.strokeStyle = fade('#1d0d08', Math.min(1, 0.3 + s.fighters)); c.lineWidth = 1 + 1.4 * s.fighters; c.stroke();
  }
  c.strokeStyle = fade('#5b341f', 0.4); c.lineWidth = 0.9;
  for (let k = 1; k < 6; k++) { c.beginPath(); c.ellipse(ex, ey, (rx * k) / 6, (ry * k) / 6, 0, 0, 7); c.stroke(); }
  c.restore();
  c.strokeStyle = mix(bark[0], '#8a5a44', gone); c.lineWidth = 3 - 2 * gone; c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, 7); c.stroke();

  // Who is at work, by what it puts up. Black crusts and knobs: the fungi already inside.
  const pick = makeRng(41);
  for (let i = 0; i < 16; i++) { const [u, v] = [pick(), pick()]; if (i < s.pioneers * 16 && gone > 0.004) { const x = mid(0.08 + u * 0.88); c.fillStyle = '#150b10'; c.beginPath(); c.arc(x, base - thick * (0.25 + 0.6 * v), 2.6 + v * 1.6, 0, 7); c.fill(); c.fillStyle = fade('#fff', 0.35); c.beginPath(); c.arc(x - 1, base - thick * (0.25 + 0.6 * v) - 1.2, 0.8, 0, 7); c.fill(); } }
  // Shelves in tiers: the first true rotters.
  for (let i = 0; i < 13; i++) {
    const [u, v, z] = [pick(), pick(), pick()];
    if (i + 1 >= s.rotters * 15) continue;
    const [x, y, r] = [mid(0.12 + 0.82 * u), base - thick * (0.3 + 0.45 * v), 9 + z * 7];
    for (const [k, tone] of ['#5b3526', '#a8643a', '#dcae7c', '#f7e9d3'].entries()) { c.fillStyle = tone; c.beginPath(); c.ellipse(x, y + (3 - k) * -0.9, r * (0.5 + (3 - k) * 0.17), r * 0.4 * (0.45 + (3 - k) * 0.18), 0, 0, Math.PI); c.fill(); }
  }
  // Capped mushrooms along the top and the foot: the invaders, then the soil fungi.
  for (let i = 0; i < 12; i++) { const [u, z] = [pick(), pick()]; if (i + 1 < s.fighters * 13) { const x = mid(0.06 + 0.88 * u); cap(c, x, top(x) + 2, 6 + z * 5, COL.cap); } }
  if (s.ground && s.late > 0.2) {
    for (const x of [110, 190, 262, 330]) {
      c.save(); c.translate(x, FLOOR + 12); c.globalAlpha = 0.6 * Math.min(1, s.late);
      c.strokeStyle = PALE_THREAD; c.lineWidth = 1.3; c.stroke(new Path2D(ROOTS.main)); c.lineWidth = 0.7; c.stroke(new Path2D(ROOTS.fine)); c.restore();
    }
    for (const x of [92, 236, 352]) cap(c, x, FLOOR + 16, 7 * s.late, '#c79a72');
    // A fir log rots so slowly that seedlings stand on it: a nurse log.
    if (s.fir) for (const [i, x] of [140, 208, 276, 322].entries()) {
      const r = (13 + i * 3) * s.late; const y = top(x) + 3;
      c.fillStyle = '#6b4a34'; c.fillRect(x - 1, y - r * 1.2, 2, r * 1.2);
      c.fillStyle = '#5f9a5c'; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(x, y - r * (2.1 - k * 0.45)); c.lineTo(x - r * (0.3 + k * 0.16), y - r * (1.35 - k * 0.45)); c.lineTo(x + r * (0.3 + k * 0.16), y - r * (1.35 - k * 0.45)); c.fill(); }
    }
  }
}
