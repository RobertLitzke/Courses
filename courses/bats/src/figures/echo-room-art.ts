// What is painted over and under the echoes (echo-flight.ts): the bat seen
// from just behind, with whatever was done to it, and a plan of the flight.
// Also the plainer cellar, in lines, for a page with no WebGL.

import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { END, FROM, glowOf, HALF, HIGH, ROWS, SPRING, TO, touches, wallLevel, WING, wireLevel, wiresOf, type Bat, type Flight } from './echo-room';
import { ABOVE, BACK, EYE, LENS, VIEW } from './echo-room-shader';
import { NIGHT, wave } from './look';
import { SPEED } from './ultrasound';

export const W = 400;
/** The plan under the view: its middle line, and units to a meter. */
const PLAN = 26.6;
export const MID = 352;
export const H = 398;
const planX = (z: number) => 14 + (z - FROM + 0.3) * (372 / (END - FROM + 0.3));
const planY = (x: number) => MID + x * PLAN;

/** Where a point of the cellar falls on the view. */
export function project(f: Flight, cam: number, x: number, y: number, z: number): [number, number] {
  const w = z - f.z + BACK;
  return [W / 2 + ((x - cam) * LENS) / w, EYE - ((y - HIGH - ABOVE) * LENS) / w];
}

/** The bat from behind, its wings truly as wide as the model's. */
export function paintBat(c: Ctx, f: Flight, cam: number, bat: Bat): void {
  const [x, y] = project(f, cam, f.x, HIGH, f.z);
  const k = (WING * LENS) / BACK / 58;
  // A wingbeat takes a tenth of a second, and the figure plays ten times slow.
  const beat = f.t * Math.PI * 2 * 10;
  const up = Math.sin(beat);
  const call = f.calls[f.calls.length - 1];
  const since = call ? f.t - call.at : 1;
  c.save();
  c.translate(x, y);
  c.rotate(f.vx * 0.13);
  c.scale(k, k);
  const voice = bat === 'mouth shut' ? 0 : Math.exp(-since / 0.009);
  if (voice > 0.02) {
    glow(c, 0, -12, 62, NIGHT.call, 0.5 * voice);
    wave(c, 0, -14, 20 + (since * SPEED * 60) / 6, NIGHT.call, 1.1 * voice, -Math.PI / 2, 1.15);
  }
  const lift = -13 * up;
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    // Shoulder, wrist, then the tips of the fingers round to the ankle.
    const wrist: [number, number] = [25, -9 + lift * 0.75];
    const tips: [number, number][] = [[58, -2 + lift * 1.7], [48, 10 + lift * 1.1], [34, 15 + lift * 0.6], [20, 17 + lift * 0.25], [6, 16]];
    c.beginPath();
    c.moveTo(4, -6);
    c.quadraticCurveTo(14, -9 + lift * 0.2, ...wrist);
    c.quadraticCurveTo(45, -14 + lift * 1.4, ...tips[0]);
    for (let i = 1; i < tips.length; i++) {
      const [p, q] = [tips[i - 1], tips[i]];
      c.quadraticCurveTo((p[0] + q[0]) / 2 - 1, (p[1] + q[1]) / 2 - 5, ...q);
    }
    c.closePath();
    c.fillStyle = ramp(c, 0, 0, 58, 0, [[0, '#3a2a58'], [0.55, '#5b4580'], [1, '#7a62a4']]);
    c.fill();
    c.strokeStyle = '#b39ad8';
    c.lineWidth = 1.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(5, -6);
    c.quadraticCurveTo(14, -9 + lift * 0.2, ...wrist);
    c.quadraticCurveTo(45, -14 + lift * 1.4, ...tips[0]);
    c.stroke();
    c.lineWidth = 0.9;
    c.globalAlpha = 0.75;
    c.beginPath();
    for (const t of tips.slice(1, 4)) { c.moveTo(...wrist); c.quadraticCurveTo((wrist[0] + t[0]) / 2 + 3, (wrist[1] + t[1]) / 2, ...t); }
    c.stroke();
    c.restore();
  }
  // Tail skin, back, and the head beyond the shoulders.
  c.fillStyle = '#3b2b59';
  c.beginPath();
  c.moveTo(-7, 12); c.quadraticCurveTo(0, 28, 7, 12);
  c.fill();
  c.fillStyle = ramp(c, 0, -14, 0, 18, [[0, '#a58cc8'], [0.5, '#6d5790'], [1, '#43325f']]);
  c.beginPath();
  c.ellipse(0, 3, 8.6, 14, 0, 0, 7);
  c.fill();
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.fillStyle = '#8d75b2';
    c.beginPath();
    c.moveTo(1.5, -18); c.bezierCurveTo(4, -26, 9, -29.5, 12, -27.5); c.bezierCurveTo(14.5, -23, 12, -16, 7, -12);
    c.fill();
    c.strokeStyle = '#cdb6ee';
    c.lineWidth = 1;
    c.stroke();
    if (bat === 'ears plugged') {
      glow(c, 8.6, -21.5, 11, '#ffd58a', 0.35);
      c.fillStyle = '#ffe2a2';
      c.beginPath(); c.ellipse(8.4, -21.5, 3.6, 4.6, 0.35, 0, 7); c.fill();
    }
    c.restore();
  }
  c.fillStyle = ramp(c, 0, -23, 0, -8, [[0, '#b9a2da'], [1, '#6d5790']]);
  c.beginPath();
  c.ellipse(0, -14.5, 8, 7.6, 0, 0, 7);
  c.fill();
  if (bat === 'mouth shut') {
    // The thread that ties the mouth, knotted behind the head.
    c.strokeStyle = '#ffe9c4';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-8, -15.5); c.quadraticCurveTo(0, -10.5, 8, -15.5);
    c.moveTo(0, -13); c.quadraticCurveTo(-7, -9, -8, -2);
    c.moveTo(0, -13); c.quadraticCurveTo(7, -10, 6, -1);
    c.stroke();
    c.fillStyle = '#ffe9c4';
    c.beginPath(); c.arc(0, -13, 2, 0, 7); c.fill();
  }
  c.restore();
}

/** The flight from above: its track with a dot for each call, the wires the bat has heard, and at the end all of them. */
export function paintPlan(c: Ctx, f: Flight): void {
  const [top, foot] = [planY(-HALF), planY(HALF)];
  c.fillStyle = '#0b0719';
  c.fillRect(0, VIEW, W, H - VIEW);
  c.fillStyle = ramp(c, 0, 0, W, 0, [[0, '#1d1338'], [1, '#150d2b']]);
  c.fillRect(8, top, W - 16, foot - top);
  c.save();
  c.beginPath();
  c.rect(8, top, W - 16, foot - top);
  c.clip();
  // The call on its way out, and the echoes meeting it on their way home, at the plan's scale.
  const sx = 372 / (END - FROM + 0.3);
  for (const k of f.calls.slice(-3)) {
    const out = (f.t - k.at) * SPEED;
    if (out < 9) wave(c, planX(k.z), planY(k.x), out * sx, NIGHT.call, 1.1 * (1 - out / 9), 0, 1.1);
  }
  c.lineWidth = 1.6;
  c.strokeStyle = fade('#e6d8ff', 0.55);
  c.beginPath();
  for (const [x, z] of f.track) c.lineTo(planX(z), planY(x));
  c.lineTo(planX(f.z), planY(f.x));
  c.stroke();
  for (const k of f.calls) if (k.at >= 0) {
    c.fillStyle = NIGHT.call;
    c.beginPath(); c.arc(planX(k.z), planY(k.x), 1.9, 0, 7); c.fill();
  }
  ROWS.forEach((z, i) => {
    for (const w of wiresOf(f.gaps[i])) {
      const [x, y] = [planX(z), planY(w)];
      const heard = f.known.has(`${i}:${w}`);
      if (f.touched[i] === w) {
        glow(c, x, y, 12, NIGHT.hit, 0.8);
        c.strokeStyle = NIGHT.hit;
        c.lineWidth = 1.6;
        c.beginPath();
        for (let a = 0; a < 6; a++) { const [p, q] = [Math.cos(a * 1.047), Math.sin(a * 1.047)]; c.moveTo(x + p * 4, y + q * 4); c.lineTo(x + p * 7.5, y + q * 7.5); }
        c.stroke();
        c.fillStyle = NIGHT.hit;
        c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill();
      } else if (heard) {
        const lit = z > f.z ? glowOf(f, w, HIGH, z, wireLevel, 74).lit : 0;
        if (lit > 0) glow(c, x, y, 9, NIGHT.echo, lit);
        c.fillStyle = fade(NIGHT.echo, 0.6 + 0.4 * lit);
        c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill();
      } else if (f.over) {
        c.strokeStyle = fade('#cdbfe8', 0.75);
        c.lineWidth = 1;
        c.beginPath(); c.arc(x, y, 2, 0, 7); c.stroke();
      }
    }
  });
  // The doorway at the end.
  c.fillStyle = '#0b0719';
  c.fillRect(planX(END), top, 30, foot - top);
  const [x, y] = [planX(Math.min(f.z, TO)), planY(f.x)];
  glow(c, x, y, 13, '#cdb4ff', 0.6);
  c.fillStyle = '#f3e9ff';
  c.beginPath();
  c.moveTo(x + 6, y); c.quadraticCurveTo(x, y - 2, x - 3, y - WING * PLAN * 2); c.lineTo(x - 2.5, y); c.lineTo(x - 3, y + WING * PLAN * 2); c.quadraticCurveTo(x, y + 2, x + 6, y);
  c.fill();
  c.restore();
  c.strokeStyle = fade('#8d72c4', 0.6);
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(8, top); c.lineTo(planX(END), top); c.lineTo(planX(END), planY(-0.6));
  c.moveTo(8, foot); c.lineTo(planX(END), foot); c.lineTo(planX(END), planY(0.6));
  c.stroke();
}

/** The cellar in lines, by the same echoes, where there is no WebGL. */
export function paintLines(c: Ctx, f: Flight, cam: number): void {
  c.fillStyle = '#05030c';
  c.fillRect(0, 0, W, VIEW);
  c.lineCap = 'round';
  const run = (pts: [number, number][], z: number, wide: number, law: typeof wallLevel, top: number, color: string) => {
    for (let i = 1; i < pts.length; i++) {
      const lit = glowOf(f, (pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2, z, law, top).lit;
      if (lit < 0.01) continue;
      c.strokeStyle = fade(color, lit);
      c.lineWidth = wide;
      c.beginPath();
      c.moveTo(...project(f, cam, ...pts[i - 1], z));
      c.lineTo(...project(f, cam, ...pts[i], z));
      c.stroke();
    }
  };
  for (let z = END; z > f.z + 0.1; z -= 0.6) {
    const arch: [number, number][] = [[-HALF, 0], [-HALF, 0.8]];
    for (let a = 0; a <= 12; a++) arch.push([-HALF * Math.cos((a * Math.PI) / 12), SPRING + HALF * Math.sin((a * Math.PI) / 12)]);
    arch.push([HALF, 0.8], [HALF, 0], [-HALF, 0]);
    run(arch, z, 6 / (z - f.z + BACK) + 1, wallLevel, 92, NIGHT.echo);
    ROWS.forEach((r, i) => {
      if (Math.abs(r - z) > 0.3 || r < f.z) return;
      for (const w of wiresOf(f.gaps[i])) run([[w, 0], [w, 1], [w, 2], [w, SPRING + Math.sqrt(HALF ** 2 - w ** 2)]], r, 2, wireLevel, 74, '#e9fffb');
    });
  }
}

export const tally = (f: Flight): string => { const n = touches(f); return `${n} ${n === 1 ? 'wire' : 'wires'} touched`; };
