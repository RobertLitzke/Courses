// The paint of the cone figure (focus.ts): a camera cut open in the dark, the
// beam from one small light going through it, and the picture that results.

import { fade, glow, land, mix, ramp, shape, sweep, wander } from '../../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../../models/diagram-art/src/stage';
import { makeRng } from 'didactics/rng';
import { COL } from './kit';
import { GLOW, LOOK, beam, element, iris } from './look';

export const W = 400;
export const H = 400;
/** The lens axis, the lens, the sensor, and the scale of distances (across from the right: paintCone turns the bench round). */
export const AXIS = 80;
export const LENS = 262;
export const SENSOR = 346;
export const RULE = 156;
/** Half the lens opening at f/2.8, as drawn. */
export const OPEN = 34;
const GLASS = 43;
/** The print: the picture's frame. */
export const PRINT = { x: 10, y: 204, w: 380, h: 186 } as const;
/** Where the light sits in the print, and the loupe that enlarges it 11 times more. */
export const SPOT = { x: 262, y: 258 } as const;
const LOUPE = { x: 346, y: 254, r: 31, zoom: 11 } as const;
const BIRD = { x: 142, y: 304 } as const;

export interface View {
  /** The light's place along the scale, and the focused distance's, from the right. */
  x: number; focusX: number;
  /** The sharp band's ends on the scale. */
  band: readonly [number, number];
  n: number;
  /** Half the opening as drawn; the disc's half width on the sensor; where the rays cross, from the lens. */
  half: number; disc: number; meet: number;
  /** The disc of a light at the horizon, half width. */
  far: number;
  /** The widest half disc that still looks sharp, in print units. */
  limit: number;
  sharp: boolean;
}

const roundRect = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

export function paintCone(c: Ctx, art: Stage, v: View): void {
  // The bench is drawn with its light on the left and shown the other way
  // round, so that farther is to the right, the way the slider runs.
  c.save();
  c.translate(W, 0);
  c.scale(-1, 1);
  art.still(c, 'room', room);
  // The band of distances that looks sharp, on the scale.
  const [near, far] = v.band;
  c.fillStyle = fade(COL.focus, 0.85);
  roundRect(c, near, RULE - 5, Math.max(3, far - near), 10, 4);
  c.fill();
  c.strokeStyle = GLOW.focus;
  c.lineWidth = 1.5;
  c.stroke();
  small(c, v.focusX, RULE - 6);
  c.setLineDash([3, 4]);
  c.strokeStyle = fade(GLOW.focus, 0.6);
  c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(v.focusX, 28); c.lineTo(v.focusX, RULE - 32); c.stroke();
  c.setLineDash([]);

  const L = COL.light;
  iris(c, LENS, AXIS, GLASS, v.half, GLOW.aperture, 'far');
  beam(c, v.x, 0, LENS, v.half, AXIS, L);
  const at = LENS + v.meet;
  if (at < SENSOR) {
    beam(c, LENS, v.half, at, 0, AXIS, L);
    beam(c, at, 0, SENSOR, v.disc, AXIS, L);
    glow(c, at, AXIS, 9, '#fff3d2', 0.9);
  } else {
    beam(c, LENS, v.half, SENSOR, v.disc, AXIS, L);
    // Where the rays were headed, had the sensor not been in the way.
    c.save();
    c.beginPath(); c.rect(SENSOR, 0, W - SENSOR, H); c.clip();
    c.setLineDash([3, 3]);
    c.strokeStyle = fade(L, 0.6);
    c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(SENSOR, AXIS - v.disc); c.lineTo(at, AXIS); c.lineTo(SENSOR, AXIS + v.disc); c.stroke();
    c.restore();
  }
  iris(c, LENS, AXIS, GLASS, v.half, GLOW.aperture, 'near');
  element(c, LENS - 13, AXIS, GLASS, 6, 9, 2);
  element(c, LENS + 13, AXIS, GLASS - 4, 6, 2, 8);
  // The light on the sensor.
  glow(c, SENSOR, AXIS, 10 + v.disc, L, 0.55);
  c.lineCap = 'round';
  c.strokeStyle = '#fff0cb';
  c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(SENSOR, AXIS - Math.max(0.6, v.disc)); c.lineTo(SENSOR, AXIS + Math.max(0.6, v.disc)); c.stroke();
  // The light itself.
  glow(c, v.x, AXIS, 24, '#ffbe57', 0.85);
  c.fillStyle = '#fff6df';
  c.beginPath(); c.arc(v.x, AXIS, 3.4, 0, 7); c.fill();
  c.restore();

  c.save();
  roundRect(c, PRINT.x, PRINT.y, PRINT.w, PRINT.h, 3);
  c.clip();
  art.still(c, 'behind', (p) => behind(p, v.far), { key: v.n, box: [PRINT.x, PRINT.y, PRINT.w, PRINT.h] });
  art.still(c, 'bird', (p) => { twig(p); p.translate(BIRD.x, BIRD.y); bluebird(p); }, { box: [PRINT.x, PRINT.y, 260, PRINT.h] });
  bokeh(c, SPOT.x, SPOT.y, v.disc, '#ffd07c', 1);
  loupe(c, v);
  c.restore();
}

/** A loupe on the light: its disc against the ring that passes for a point. */
function loupe(c: Ctx, v: View): void {
  const { x, y, r, zoom } = LOUPE;
  c.strokeStyle = 'rgba(243,241,236,0.5)';
  c.lineWidth = 1;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(SPOT.x + 3 + v.disc, SPOT.y + s * 4); c.lineTo(x - r * 0.75, y + s * r * 0.66); c.stroke(); }
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, 7);
  c.fillStyle = '#2a333f'; c.fill();
  c.save(); c.clip();
  bokeh(c, x, y, v.disc * zoom, '#ffd07c', 1);
  c.fillStyle = ramp(c, x - r, y - r, x + r, y + r, [[0, 'rgba(255,255,255,0.2)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.2)']]);
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
  c.strokeStyle = '#10141a'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.strokeStyle = '#d9dadb'; c.lineWidth = 2.2; c.stroke();
  c.beginPath(); c.arc(x, y, v.limit * zoom + 1, 0, 7);
  c.strokeStyle = '#17351f'; c.lineWidth = 3.4; c.stroke();
  c.strokeStyle = GLOW.focus; c.lineWidth = 1.8; c.stroke();
  c.restore();
}

/** A disc of light: the wider it is spread, the fainter, with the slightly brighter rim a lens gives it. */
function bokeh(c: Ctx, x: number, y: number, r: number, color: string, power: number): void {
  const R = Math.max(1.3, r);
  c.save();
  const a = Math.min(1, power * (0.8 + 1.6 / (R + 1)));
  // Close to a point it is bright enough to flare a little.
  if (R < 2) glow(c, x, y, 9, color, 0.75 * power);
  const g = c.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, fade(color, a * 0.84)); g.addColorStop(0.84, fade(color, a * 0.88)); g.addColorStop(1, fade(color, a));
  c.fillStyle = R < 1.6 ? fade('#fff1cf', Math.min(1, a)) : g;
  c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  c.restore();
}

/** The dark bench: the camera's shell, its sensor, and the scale of distances. */
function room(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, LOOK.dusk[0]], [1, LOOK.dusk[1]]]);
  c.fillRect(0, 0, W, H);
  // Barrel and body, cut open.
  const shell = (x: number, y: number, w: number, h: number) => {
    roundRect(c, x, y, w, h, 7);
    c.fillStyle = ramp(c, 0, y, 0, y + h, [[0, '#55575b'], [0.12, '#313337'], [0.88, '#26282b'], [1, '#15161a']]);
    c.fill();
  };
  shell(302, AXIS - 58, 74, 116);
  shell(230, AXIS - 51, 84, 102);
  c.fillStyle = '#17181b';
  c.fillRect(230, AXIS - 45, 84, 90);
  roundRect(c, 304, AXIS - 47, 64, 94, 3); c.fill();
  c.fillStyle = ramp(c, 0, AXIS - 45, 0, AXIS + 45, [[0, 'rgba(255,255,255,0.07)'], [0.3, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.25)']]);
  c.fillRect(230, AXIS - 45, 138, 90);
  // The sensor.
  c.fillStyle = ramp(c, SENSOR, 0, SENSOR + 7, 0, [[0, '#a48be0'], [1, '#4c3780']]);
  roundRect(c, SENSOR, AXIS - 40, 6, 80, 1.5);
  c.fill();
  // The scale.
  c.strokeStyle = 'rgba(255,255,255,0.32)';
  c.lineWidth = 1;
  c.beginPath(); c.moveTo(14, RULE); c.lineTo(222, RULE); c.stroke();
  // The print's white border.
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.fillRect(PRINT.x - 2, PRINT.y + 1, PRINT.w + 6, PRINT.h + 5);
  c.fillStyle = '#e9e9e8';
  c.fillRect(PRINT.x - 3, PRINT.y - 3, PRINT.w + 6, PRINT.h + 6);
}

/** Dusk behind the bird, every edge and lamp of it spread by the disc the aperture gives. */
function behind(c: Ctx, r: number): void {
  const { x, y, w, h } = PRINT;
  c.fillStyle = ramp(c, 0, y, 0, y + h, [[0, '#33475f'], [0.45, '#6d7788'], [0.66, '#b98f78'], [0.74, '#5a5558'], [1, '#262b33']]);
  c.fillRect(x, y, w, h);
  const hill = wander(31, 90);
  const wood = wander(8, 9, 0.7);
  // An edge out of focus is the same edge drawn from every point of the disc.
  const passes = 14;
  for (let i = 0; i < passes; i++) {
    const a = i * 2.4;
    const k = r * Math.sqrt((i + 0.5) / passes);
    const [dx, dy] = [Math.cos(a) * k, Math.sin(a) * k];
    const alpha = 1 - 0.03 ** (1 / passes);
    land(c, x - 12, x + w + 12, (u) => y + 112 + dy + hill(u - dx) * 12, y + h, fade('#4b5568', alpha));
    land(c, x - 12, x + w + 12, (u) => y + 134 + dy - Math.abs(wood(u - dx)) * 17, y + h, fade('#222932', alpha));
  }
  // A town along the far shore.
  const rng = makeRng(12);
  const tints = ['#ffa63f', '#ffc46b', '#ff8a45', '#ffd08a', '#8fc0f5'];
  for (let i = 0; i < 24; i++) bokeh(c, x + 6 + (i + rng() * 0.8) * 15.8, y + 126 + rng() * 36, r, tints[Math.floor(rng() * tints.length)], 0.5 + rng() * 0.4);
}

function twig(c: Ctx): void {
  const pts: [number, number][] = [[4, 366], [60, 357], [120, 361], [180, 354], [214, 345], [236, 342]];
  c.lineCap = 'round';
  for (const [w, col, dy] of [[9, '#2a2321', 0], [6.5, '#5d4a40', -0.8], [2, '#b08a6c', -3]] as const) {
    c.save(); c.translate(0, dy); sweep(c, pts); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore();
  }
  sweep(c, [[176, 354], [196, 360], [216, 372]]); c.strokeStyle = '#3c302b'; c.lineWidth = 4; c.stroke();
}

/** A bluebird about 150 tall, facing left, its feet 54 below the origin. Without `lit`, it has no light of its own: no gleam along the back or in the eye. */
export function bluebird(c: Ctx, lit = true): void {
  c.lineCap = 'round';
  // Tail, behind.
  shape(c, [[24, 26], [44, 18], [64, 72], [56, 80], [46, 77]], ramp(c, 24, 20, 62, 78, [[0, '#2f5fa8'], [1, '#1b355f']]));
  c.strokeStyle = '#16294a'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(38, 30); c.lineTo(57, 76); c.moveTo(32, 32); c.lineTo(51, 76); c.stroke();
  // Legs.
  c.strokeStyle = '#2b2622'; c.lineWidth = 2.6;
  for (const [a, b] of [[-10, -13], [4, 3]]) { c.beginPath(); c.moveTo(a, 36); c.lineTo(b, 51); c.lineTo(b - 7, 54); c.moveTo(b, 51); c.lineTo(b + 5, 54); c.stroke(); }
  const body = () => {
    c.beginPath();
    c.moveTo(-50, -47);
    c.bezierCurveTo(-47, -66, -18, -72, -6, -52);
    c.bezierCurveTo(4, -36, 28, -16, 36, 6);
    c.bezierCurveTo(40, 18, 42, 24, 38, 32);
    c.bezierCurveTo(28, 40, 14, 44, -2, 43);
    c.bezierCurveTo(-26, 42, -44, 24, -46, 0);
    c.bezierCurveTo(-47, -14, -42, -26, -49, -40);
    c.closePath();
  };
  c.save();
  body(); c.clip();
  c.fillStyle = ramp(c, -40, -60, 40, 40, [[0, '#5b93dc'], [0.5, '#3a6fb9'], [1, '#234a86']]);
  c.fillRect(-60, -80, 130, 140);
  // Rust breast, running to a pale belly.
  c.beginPath();
  c.moveTo(-56, -32); c.bezierCurveTo(-34, -34, -24, -22, -16, -4); c.bezierCurveTo(-8, 14, 6, 26, 20, 34);
  c.lineTo(20, 60); c.lineTo(-60, 60); c.closePath();
  c.fillStyle = ramp(c, -30, -30, -6, 44, [[0, '#c96f38'], [0.5, '#bd6535'], [0.78, '#cfa588'], [1, '#d9d3cb']]);
  c.fill();
  glow(c, -46, 4, 32, '#ffb27a', 0.45);
  // Soft breast feathers.
  const rng = makeRng(4);
  for (let i = 0; i < 90; i++) {
    const [fx, fy] = [-46 + rng() * 56, -28 + rng() * 70];
    if (fx > -26 + (fy + 28) * 0.62) continue;
    c.strokeStyle = fade(rng() > 0.5 ? '#f0ae82' : '#8c421e', 0.3); c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 2, fy + 5); c.stroke();
  }
  // Shade along the back and under the cheek.
  glow(c, 44, 30, 46, '#0d1c38', 0.55);
  glow(c, -22, -30, 18, '#1c3c70', 0.25);
  c.restore();
  // The folded wing.
  c.beginPath();
  c.moveTo(-10, -26); c.bezierCurveTo(12, -26, 30, -6, 40, 20); c.bezierCurveTo(46, 34, 50, 44, 50, 52);
  c.bezierCurveTo(34, 46, 10, 34, -4, 10); c.bezierCurveTo(-12, -4, -16, -18, -10, -26); c.closePath();
  c.save();
  c.fillStyle = ramp(c, -8, -24, 48, 50, [[0, '#4f8ad6'], [0.5, '#2f62ab'], [1, '#172c50']]);
  c.fill(); c.clip();
  for (let i = 0; i < 7; i++) {
    c.strokeStyle = fade('#122647', 0.75); c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(2 + i * 3.6, 16 - i * 5.4); c.quadraticCurveTo(26 + i * 2, 28 - i * 3, 50, 53 - i * 1.6); c.stroke();
  }
  for (let i = 0; i < 6; i++) { c.strokeStyle = fade('#a6cbf5', 0.5); c.lineWidth = 1.2; c.beginPath(); c.arc(-3 + i * 5.6, -14 + i * 4.2, 6, 0.4, 2); c.stroke(); }
  c.restore();
  // Light from the evening sky along the back.
  if (lit) {
    c.strokeStyle = fade('#cfe4ff', 0.7); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-40, -61); c.bezierCurveTo(-26, -70, -12, -62, -6, -52); c.bezierCurveTo(4, -36, 26, -18, 34, 2); c.stroke();
  }
  // Bill and eye.
  shape(c, [[-49, -50], [-63, -43], [-48, -41]], '#22242a');
  c.strokeStyle = '#6a6f7a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-61, -44); c.lineTo(-48, -46); c.stroke();
  c.fillStyle = mix('#22406f', '#000000', 0.2); c.beginPath(); c.ellipse(-35, -50, 6.6, 5.8, 0, 0, 7); c.fill();
  c.fillStyle = '#0c0d10'; c.beginPath(); c.arc(-35.4, -50, 4.6, 0, 7); c.fill();
  if (!lit) return;
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-37, -51.8, 1.4, 0, 7); c.fill();
}

/** The bird again, small, standing on the scale at the focused distance. */
function small(c: Ctx, x: number, feet: number): void {
  c.save();
  c.translate(x, feet - 54 * 0.17);
  c.scale(0.17, 0.17);
  bluebird(c);
  c.restore();
}
