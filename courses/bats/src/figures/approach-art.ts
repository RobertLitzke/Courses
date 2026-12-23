// The painting behind the approach figure (buzz.ts): a bat closing on a moth
// over a lake by moonlight. Sound is the only bright thing in the scene:
// violet going out, teal coming back. The view closes in as the bat does, so
// the last meter, where the buzz happens, fills the picture.

import { makeRng } from 'didactics/rng';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { fade, glow, land, mix, quiet, ramp, shape, stars, wander } from '../../../../models/diagram-art/src/paint';
import { COL } from './kit';

export const W = 400;
export const H = 330;
/** The moth's place, and the height both fly at. */
export const MOTH_X = 346;
export const FLY = 130;
/** The waterline, which carries the ruler. */
export const WATERLINE = 196;
/** Where the scene ends and the record of the hunt begins; its middle line, and its left and right ends. */
export const STRIP = 238;
export const MID = 287;
export const FROM = 14;
export const TO = 386;

export const CALL = '#c9a2ff';
export const ECHO = '#63e2d6';
export const BUZZ = '#ffab84';

const C = { night: '#0e0a24', violet: '#2c1a54', plum: '#6a3468', rose: '#c56a6c', moon: '#ffeec4', dark: '#0b0818', panel: '#0f0a1f' };

/** Drawing units per meter with the moth `d` meters away: the view closes in with the bat. */
export const zoom = (d: number) => 276 / (d + 0.52);

function night(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, 0, WATERLINE, [[0, C.night], [0.48, C.violet], [0.82, C.plum], [1, C.rose]]);
  c.fillRect(0, 0, W, WATERLINE + 2);
  stars(c, W, 130, 42, '#f4ecff', 44);
  glow(c, 306, 52, 110, '#e7b9d2', 0.36);
  const far = wander(8, 60, 0.4);
  land(c, 0, W, (x) => WATERLINE - 24 - far(x) * 11, WATERLINE + 1, '#5a3164');
  const near = wander(19, 80, 0.5);
  land(c, 0, W, (x) => WATERLINE - 9 - near(x) * 6, WATERLINE + 1, '#301b46');
  // Firs along the shore.
  const rng = makeRng(5);
  for (let x = -4; x < W + 6; x += 7 + rng() * 9) {
    const edge = Math.min(1, Math.abs(x - 210) / 200);
    const h = 8 + rng() * 10 + edge ** 2 * 26;
    const y = WATERLINE + 1;
    const w = h * 0.24;
    c.fillStyle = '#1a1030';
    c.beginPath();
    c.moveTo(x, y - h);
    for (let k = 1; k <= 4; k++) {
      c.lineTo(x + w * (k / 4), y - h + (h * k) / 4.4);
      c.lineTo(x + w * (k / 4) * 0.55, y - h + (h * k) / 4.4);
    }
    c.lineTo(x + 1, y);
    c.lineTo(x - 1, y);
    for (let k = 4; k >= 1; k--) {
      c.lineTo(x - w * (k / 4) * 0.55, y - h + (h * k) / 4.4);
      c.lineTo(x - w * (k / 4), y - h + (h * k) / 4.4);
    }
    c.closePath();
    c.fill();
  }
  // The lake, holding the last of the light and a broken moon.
  c.fillStyle = ramp(c, 0, WATERLINE, 0, STRIP, [[0, '#a9566c'], [0.2, '#4c2a5c'], [1, '#150d2c']]);
  c.fillRect(0, WATERLINE, W, STRIP - WATERLINE);
  for (let i = 0; i < 32; i++) {
    const u = rng();
    const y = WATERLINE + 2 + u * (STRIP - WATERLINE - 4);
    c.fillStyle = i % 3 ? fade(C.moon, 0.42 * (1 - u * 0.6)) : fade('#e99aa0', 0.2);
    const x = i % 3 ? 306 + (rng() + rng() - 1) * (14 + u * 26) : rng() * W;
    c.fillRect(x - 5, y, 5 + rng() * 11, 0.8 + u * 0.8);
  }
  // The night stands back from the hunt.
  quiet(c, 0, 0, W, STRIP, '#3a2352', 0.3);
  c.fillStyle = C.moon;
  c.beginPath();
  c.arc(306, 52, 27, 0, 7);
  c.fill();
  for (const [x, y, r] of [[298, 45, 6], [314, 57, 4.5], [302, 63, 3.4], [317, 42, 2.8]] as const) {
    c.fillStyle = 'rgba(214,176,132,0.4)';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
}

type P = [number, number];

/** A bat flying right, its nose at (x, y), wings at `beat` (radians through a wingbeat). */
export function bat(c: Ctx, x: number, y: number, k: number, beat: number, mouth: number) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const up = (Math.sin(beat) + 1) / 2;
  const between = (a: P, b: P): P => [a[0] + (b[0] - a[0]) * up, a[1] + (b[1] - a[1]) * up];
  const wing = (shade: string, bone: string, dx: number, dy: number, s: number) => {
    const at = (p: P): P => [-15 + dx + p[0] * s, 1 + dy + p[1] * s];
    const shoulder = at([2, -3]);
    const wrist = at(between([9, 19], [6, -27]));
    const tips = ([[[14, 41], [10, -51]], [[-6, 40], [-9, -47]], [[-20, 29], [-24, -34]], [[-25, 17], [-29, -16]]] as [P, P][]).map(([a, b]) => at(between(a, b)));
    const ankle = at([-19, 5]);
    const edge = [...tips, ankle];
    c.beginPath();
    c.moveTo(...shoulder);
    c.quadraticCurveTo((shoulder[0] + wrist[0]) / 2 + 4 * s, (shoulder[1] + wrist[1]) / 2, ...wrist);
    c.quadraticCurveTo(wrist[0] + 3 * s, (wrist[1] + tips[0][1]) / 2, ...tips[0]);
    for (let i = 1; i < edge.length; i++) {
      const [p, q] = [edge[i - 1], edge[i]];
      // Skin hung between the fingers pulls in toward the wrist.
      c.quadraticCurveTo((p[0] + q[0]) / 2 + (wrist[0] - (p[0] + q[0]) / 2) * 0.32, (p[1] + q[1]) / 2 + (wrist[1] - (p[1] + q[1]) / 2) * 0.32, ...q);
    }
    c.closePath();
    c.fillStyle = shade;
    c.fill();
    c.strokeStyle = bone;
    c.lineWidth = 1.5 * s;
    c.beginPath();
    c.moveTo(...shoulder);
    c.quadraticCurveTo((shoulder[0] + wrist[0]) / 2 + 4 * s, (shoulder[1] + wrist[1]) / 2, ...wrist);
    c.stroke();
    c.lineWidth = 0.9 * s;
    for (const tip of tips) {
      c.beginPath();
      c.moveTo(...wrist);
      c.quadraticCurveTo((wrist[0] + tip[0]) / 2 + 2 * s, (wrist[1] + tip[1]) / 2, ...tip);
      c.stroke();
    }
  };
  wing(mix(COL.wing, COL.bat, 0.55), '#7f6b99', 4, -2, 0.8);
  // Tail membrane, body, head.
  shape(c, [[-26, 2], [-41, 6], [-37, 9.5], [-27, 8]], mix(COL.wing, COL.bat, 0.3));
  const fur = ramp(c, 0, -8, 0, 10, [[0, '#8d74a8'], [0.45, mix(COL.bat, '#8a7a9c', 0.35)], [1, COL.bat]]);
  c.fillStyle = fur;
  c.beginPath();
  c.moveTo(-31, 4);
  c.bezierCurveTo(-26, -5, -16, -7, -9, -5);
  c.bezierCurveTo(-8, 5, -18, 11, -31, 4);
  c.fill();
  wing(mix(COL.wing, '#d6c2ee', 0.32), '#f0e4fb', 0, 0, 1);
  // Moonlight along the back.
  c.strokeStyle = fade('#f4e6ff', 0.75);
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(-28, 1);
  c.bezierCurveTo(-24, -4.4, -16, -6.6, -10, -5.2);
  c.stroke();
  // Ears, tall and forward.
  for (const [ex, s] of [[-8.5, 0.92], [-6, 1]] as const) {
    c.fillStyle = s < 1 ? COL.bat : '#8f78aa';
    c.beginPath();
    c.moveTo(ex - 2.4, -4);
    c.quadraticCurveTo(ex - 3.6, -12 * s, ex + 0.8, -15.5 * s);
    c.quadraticCurveTo(ex + 3.4, -9 * s, ex + 2.5, -4);
    c.fill();
  }
  c.fillStyle = '#e0a3b8';
  c.beginPath();
  c.moveTo(-6.8, -5);
  c.quadraticCurveTo(-7.2, -10, -5.2, -13);
  c.quadraticCurveTo(-3.8, -9, -4.4, -5);
  c.fill();
  c.fillStyle = fur;
  c.beginPath();
  c.ellipse(-6.6, -0.8, 6, 5.2, 0.1, 0, 7);
  c.fill();
  // Snout, open to call.
  c.beginPath();
  c.moveTo(-5, -4);
  c.quadraticCurveTo(0, -4, 0.6, -1.3);
  c.lineTo(-3, 0.3);
  c.lineTo(-0.8, 1 + 2.4 * mouth);
  c.quadraticCurveTo(-4, 5, -7, 4);
  c.fill();
  c.fillStyle = '#fff3d6';
  c.beginPath();
  c.arc(-4.3, -2.2, 1.05, 0, 7);
  c.fill();
  c.restore();
}

/** A moth in the moonlight, seen from the side and above; `beat` runs its wings. */
export function moth(c: Ctx, x: number, y: number, k: number, beat: number, struck: number) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  glow(c, 0, 0, 22, struck > 0 ? ECHO : C.moon, 0.28 + 0.6 * struck);
  const lift = 0.62 + 0.38 * Math.sin(beat);
  for (const [side, shade] of [[-0.75, 0.45], [1, 0]] as const) {
    c.save();
    c.scale(side, 1);
    c.fillStyle = mix(COL.moth, '#5a3416', shade);
    c.beginPath();
    c.moveTo(0, 1);
    c.quadraticCurveTo(6, 11, 11, 7);
    c.quadraticCurveTo(12, 1, 0, -1);
    c.fill();
    c.fillStyle = mix('#ffd486', COL.moth, 0.25 + shade);
    c.beginPath();
    c.moveTo(0, -3);
    c.quadraticCurveTo(7, -14 * lift - 2, 16, -13 * lift);
    c.quadraticCurveTo(15, -2 * lift, 0, 2);
    c.fill();
    c.fillStyle = mix('#6a3c18', COL.moth, 0.2);
    c.beginPath();
    c.arc(9, -7 * lift, 1.9, 0, 7);
    c.fill();
    c.strokeStyle = fade('#6a3c18', 0.6);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(13.4, -12 * lift);
    c.quadraticCurveTo(11.4, -6 * lift, 11.6, -3 * lift);
    c.stroke();
    c.restore();
  }
  c.fillStyle = '#fff0cc';
  c.beginPath();
  c.ellipse(0, 0, 2.6, 6.2, 0.12, 0, 7);
  c.fill();
  c.strokeStyle = fade('#a06a2a', 0.7);
  c.lineWidth = 0.8;
  for (const yy of [0.5, 2.4, 4.2]) {
    c.beginPath();
    c.moveTo(-2, yy);
    c.lineTo(2, yy);
    c.stroke();
  }
  c.strokeStyle = '#ffe6b0';
  c.beginPath();
  c.moveTo(0.6, -5);
  c.quadraticCurveTo(3, -9, 6.4, -9.6);
  c.moveTo(-0.6, -5);
  c.quadraticCurveTo(-2.4, -9, -5.4, -9.8);
  c.stroke();
  c.restore();
}

/** One call in the air: its first and last wavefronts, meters from where they set out. */
export interface Packet { x: number; from: number; to: number; dir: 1 | -1 }

/** A burst of sound as rings, close together at the high-pitched front and wider behind. */
function burst(c: Ctx, p: Packet, k: number, color: string) {
  const [r0, r1] = [Math.max(0, p.from) * k, p.to * k];
  if (r1 <= 0.5) return;
  const mid = p.dir === 1 ? 0 : Math.PI;
  c.lineCap = 'round';
  let step = 5;
  for (let r = r1, i = 0; r >= Math.max(1, r0) && i < 22; r -= step, step = Math.min(13, step * 1.16), i++) {
    const front = i === 0 ? 1 : 0.72;
    // A beam: brightest straight ahead, thinning to the sides.
    for (const [half, a, w] of [[0.62, 0.12, 7], [0.62, 0.36, 1.2], [0.42, 0.5, 1.9], [0.22, 0.8, 2.5]] as const) {
      c.strokeStyle = fade(color, a * front);
      c.lineWidth = w;
      c.beginPath();
      c.arc(p.x, FLY, r, mid - half, mid + half);
      c.stroke();
    }
  }
}

export interface Hunt {
  /** Seconds since the start. */
  now: number;
  /** Meters still to go. */
  d: number;
  out: Packet[];
  back: Packet[];
  caught: boolean;
  /** 0 to 1: how lately an echo left the moth. */
  struck: number;
  mouth: number;
}

/** Everything that moves: the ruler on the water, the sound, the moth and the bat. */
export function paintHunt(c: Ctx, s: Stage, h: Hunt): void {
  s.still(c, 'night', night, { box: [0, 0, W, STRIP] });
  const k = zoom(h.d);
  // Meters from the moth, laid along the waterline; tenths once there is room.
  for (let t = 0; ; t++) {
    const x = MOTH_X - (t / 10) * k;
    if (x < 4) break;
    const whole = t % 10 === 0;
    if (!whole && k < 90) continue;
    c.fillStyle = fade('#ffe9d2', whole ? 0.95 : 0.5);
    c.fillRect(x - 0.6, WATERLINE + 2, 1.2, whole ? 8 : 4);
  }
  c.fillStyle = fade('#ffe9d2', 0.75);
  c.fillRect(0, WATERLINE + 1.4, MOTH_X, 1.1);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, STRIP);
  c.clip();
  for (const p of h.out) burst(c, p, k, CALL);
  for (const p of h.back) burst(c, p, k, ECHO);
  const nose = MOTH_X - h.d * k;
  if (h.caught) moth(c, nose + 7, FLY + 4, 0.9, 0, 0);
  else moth(c, MOTH_X, FLY, 1.15 + 0.35 / (h.d + 0.4), h.now * 170, h.struck);
  bat(c, nose, FLY, 1.25 + 0.3 / (h.d + 0.6), h.now * 2 * Math.PI * 10, h.mouth);
  c.restore();
  c.fillStyle = C.panel;
  c.fillRect(0, STRIP, W, H - STRIP);
  c.fillStyle = fade(CALL, 0.5);
  c.fillRect(0, STRIP - 0.6, W, 1.2);
}

/** One call and its echo on the record: `x` where the call starts, `w` its length, `e` where the echo is back. */
export interface Mark { x: number; w: number; e: number; past: boolean; heard: boolean }

/** The record of the hunt: each call a stroke falling in pitch, each echo the same below the line. */
export function paintRecord(c: Ctx, marks: readonly Mark[], buzzFrom: number, at: number): void {
  if (buzzFrom < TO) {
    c.fillStyle = fade(BUZZ, 0.2);
    c.beginPath();
    c.roundRect(buzzFrom - 2, MID - 25, TO - buzzFrom + 5, 45, 3);
    c.fill();
  }
  c.fillStyle = fade('#d8cdf0', 0.35);
  c.fillRect(FROM, MID - 0.4, TO - FROM, 0.8);
  c.lineCap = 'round';
  for (const past of [false, true]) {
    c.lineWidth = 1.35;
    c.beginPath();
    for (const m of marks) if (m.past === past) { c.moveTo(m.x, MID - 21); c.lineTo(m.x + m.w, MID - 3); }
    c.strokeStyle = fade(CALL, past ? 1 : 0.3);
    c.stroke();
    c.beginPath();
    for (const m of marks) if (m.heard === past && m.e <= TO) { c.moveTo(m.e, MID + 3); c.lineTo(m.e + m.w, MID + 16); }
    c.strokeStyle = fade(ECHO, past ? 1 : 0.28);
    c.stroke();
  }
  glow(c, at, MID - 3, 24, '#fff3da', 0.45, 1.2);
  c.fillStyle = '#fff3da';
  c.fillRect(at - 0.8, MID - 28, 1.6, 50);
}
