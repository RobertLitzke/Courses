// The painting behind the vowel figure: a head cut down the middle, facing
// right, whose jaw and tongue move with the two formants, and the beams of the
// buzz standing under the filter they make. Simplified: the nose passage is
// left out (it is shut off in a vowel), and the mouth is not to scale.

import { fade, glow, ramp, shape, sweep } from '../../../../models/diagram-art/src/paint';
import type { Ctx } from '../../../../models/diagram-art/src/stage';
import { beam, LIT, TONE } from './look';

type P = [number, number];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** Where the moving parts sit for two formants: the jaw drops with F1, and the tongue's hump goes forward with F2. */
export function mouthAt(f1: number, f2: number) {
  const low = clamp((f1 - 250) / 650);
  const front = clamp(Math.log(f2 / 700) / Math.log(2500 / 700));
  const open = 1 + low * 20;
  const round = clamp((1050 - f2) / 200) * (1 - low * 0.6);
  return { open, front, round, hump: [91 + front * 27, 86 + low * 20 - front * 2] as P, chin: [146 + round * 2, 129 + open] as P, lips: [153 + round * 6, 99 + open / 2] as P };
}

/** The head, its open airway lit by the sound inside, and the tongue. `run` (0 to 1) is how far the pulses have come, `on` how brightly they show. */
export function head(c: Ctx, f1: number, f2: number, run: number): void {
  const m = mouthAt(f1, f2);
  const { open: o, round: r } = m;
  const lipGap = Math.max(2.2, o * (1 - 0.45 * r));
  const lowLip = 97 + lipGap;
  const face: P[] = [[126, -12], [136, 6], [140, 26], [137, 40], [140, 48], [149, 62], [156, 73], [155, 79], [146, 82], [145, 86], [149 + r * 5, 91], [150 + r * 5, 95], [143 + r * 3, 97]];
  const jaw: P[] = [[143 + r * 3, lowLip], [149 + r * 5, lowLip + 2], [148 + r * 4, lowLip + 8], [142, 111 + o], [145, 118 + o], [144, 127 + o], [136, 134 + o], [122, 137 + o * 0.9], [106, 141 + o * 0.7], [95, 152 + o * 0.3], [92, 170], [94, 200]];
  const back: P[] = [[34, 200], [37, 168], [34, 146], [21, 124], [9, 92], [7, 54], [18, 16], [34, -12]];
  // The mass of the head: darker toward the back, a light edge along the face.
  c.save();
  sweep(c, face); sweep(c, jaw, true); sweep(c, back, true); c.closePath();
  c.fillStyle = ramp(c, 10, 0, 150, 40, [[0, '#231c40'], [1, '#4b3c78']]);
  c.fill();
  c.clip();
  glow(c, 120, 100, 70, LIT.filter, 0.16);
  c.restore();
  // The way the sound takes: up from the vocal folds, over the tongue, out at the lips.
  const roof: P[] = [[150 + r * 5, 97], [143, 98], [139, 97], [137, 89], [129, 81], [115, 77], [100, 78], [87, 82], [76, 87], [68, 96], [65, 112], [66, 136], [70, 158], [72, 172]];
  const tongue: P[] = [[79, 172], [79, 158], [76 + m.front * 7, 146], [m.hump[0] - 16 + m.front * 3, m.hump[1] + 25], [m.hump[0] - 10, m.hump[1] + 7], [m.hump[0], m.hump[1]], [m.hump[0] + 11, m.hump[1] + 5], [128, 99 + o * 0.85], [134, 102 + o], [138, 101 + o], [143, lowLip], [150 + r * 5, lowLip]];
  const airway = () => { sweep(c, roof); sweep(c, tongue, true); c.closePath(); };
  c.save();
  airway();
  c.fillStyle = '#0c1020';
  c.fill();
  c.clip();
  const path: P[] = [[75, 170], [73, 150], [71, 128], [74, 104], [m.hump[0] - 6, (m.hump[1] + 78) / 2], [m.hump[0] + 12, (m.hump[1] + 84) / 2], [134, 94 + o * 0.45], [160, 98 + o * 0.5]];
  // Pulses of the buzz, one after another up the throat.
  const total = path.length - 1;
  glow(c, 75, 168, 30, LIT.wave, 0.7);
  sweep(c, path);
  c.strokeStyle = fade(LIT.wave, 0.22);
  c.lineWidth = 11;
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const at = ((i + run) / 6) * total;
    const k = Math.min(total - 1, Math.floor(at));
    const [a, b] = [path[k], path[k + 1]];
    glow(c, a[0] + (b[0] - a[0]) * (at - k), a[1] + (b[1] - a[1]) * (at - k), 11, LIT.wave, 0.8);
  }
  c.restore();
  // The tongue and jaw are the filter's moving parts, so they wear its color.
  c.save();
  sweep(c, tongue.slice(0, 9));
  c.lineTo(132, 112 + o); c.quadraticCurveTo(110, 124 + o * 0.8, 92, 150); c.lineTo(84, 172); c.closePath();
  c.fillStyle = ramp(c, 0, 82, 0, 160, [[0, '#a387ee'], [0.55, '#6d56b0'], [1, '#493a78']]);
  c.fill();
  c.restore();
  c.lineCap = c.lineJoin = 'round';
  airway();
  c.strokeStyle = fade('#cfc4f2', 0.55);
  c.lineWidth = 1.2;
  c.stroke();
  // Teeth, upper and lower, and the vocal folds.
  shape(c, [[137.5, 89], [142, 90], [141, 97], [138.6, 97]], '#ece8f6');
  shape(c, [[137, 109 + o], [141.6, 109 + o], [141, 101.5 + o], [138.4, 101.5 + o]], '#ece8f6');
  shape(c, [[66, 171], [73.8, 168], [73.8, 174]], LIT.filter);
  shape(c, [[85, 171], [77.2, 168], [77.2, 174]], LIT.filter);
  sweep(c, face); c.strokeStyle = fade('#d9cffb', 0.85); c.lineWidth = 1.6; c.stroke();
  sweep(c, jaw); c.strokeStyle = ramp(c, 0, 140, 0, 186, [[0, fade('#d9cffb', 0.85)], [1, fade('#d9cffb', 0)]]); c.stroke();
  // The neck goes down into the dark.
  c.fillStyle = ramp(c, 0, 160, 0, 190, [[0, fade('#17142a', 0)], [1, '#17142a']]);
  c.fillRect(0, 160, 158, 45);
}

export interface Line { x: number; full: number; out: number }
/** The spectrum: each harmonic faint to the height the throat gives it, and burning to the height the mouth lets out, under the filter's curve. */
export function spectrum(c: Ctx, lines: readonly Line[], curve: readonly P[], base: number, top: number): void {
  const [x0, x1] = [curve[0][0], curve[curve.length - 1][0]];
  // What lies over the curve is taken away: a thin violet shade.
  sweep(c, curve);
  c.lineTo(x1, top); c.lineTo(x0, top); c.closePath();
  c.fillStyle = ramp(c, 0, top, 0, base, [[0, fade(LIT.filter, 0.02)], [1, fade(LIT.filter, 0.17)]]);
  c.fill();
  c.lineCap = 'round';
  for (const l of lines) {
    c.beginPath(); c.moveTo(l.x, base); c.lineTo(l.x, base - l.full);
    c.strokeStyle = fade(LIT.harmonic, 0.24); c.lineWidth = 2.6; c.stroke();
  }
  for (const l of lines) {
    const on = 0.16 + 0.84 * Math.min(1, l.out / l.full) ** 1.5;
    c.beginPath(); c.moveTo(l.x, base - 1); c.lineTo(l.x, base - Math.max(1.5, l.out));
    beam(c, LIT.harmonic, 3, on);
    if (l.out > 20) glow(c, l.x, base, l.out * 0.35, LIT.harmonic, 0.22 * on, 0.3);
  }
  sweep(c, curve);
  beam(c, LIT.filter, 1.5, 0.7);
  c.beginPath(); c.moveTo(x0, base); c.lineTo(x1, base);
  c.strokeStyle = fade(TONE.pale, 0.7); c.lineWidth = 1; c.stroke();
}
