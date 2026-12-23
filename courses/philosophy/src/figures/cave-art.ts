// The painting of Plato's cave: a section through the hill, cave wall on the
// left, daylight at the top right. The shadow's size and place come from the
// lines drawn from the fire past the statue to the wall, so it is true to the
// geometry of the drawing.

import { fade, glow, mix, ramp, shape, sweep, trace, wander } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { COL } from './kit';
import { CLAY, GLAZE, meander, onGlaze } from './look';
import { horse, owl, person, type Paint } from './vase';

export const W = 400;
export const H = 285;
export const FLOOR = 238;
/** The middle of the cave wall, the fire, the top of the low wall, and the height the statues are carried at. */
export const WALL = 60;
export const FIRE = { x: 316, y: 164 } as const;
export const LOW = { x: 203, top: 167 } as const;
export const HELD = 151;
export const STATUE = 19;
export const GROUND = 90;
export const POOL = { x: 304, y: 95 } as const;
export const REAL = 262;
export const SUN = { x: 266, y: 24 } as const;

export type Thing = 'horse' | 'man' | 'owl';
export const THINGS: readonly Thing[] = ['horse', 'man', 'owl'];

/** How many times its own size the shadow of a thing held at `x` is: the ratio of the two distances from the fire. */
export const magnify = (x: number): number => (FIRE.x - WALL) / (FIRE.x - x);
/** Where a point at height `y`, held at `x`, falls on the cave wall. */
export const cast = (x: number, y: number): number => FIRE.y + (y - FIRE.y) * magnify(x);

export function thing(c: Ctx, what: Thing, x: number, y: number, h: number, face: number, p: Paint): void {
  if (what === 'horse') horse(c, x, y, h, face, p);
  else if (what === 'owl') owl(c, x, y, h, face, p);
  else person(c, x, y, h, { face, stride: 0.5 }, p);
}

export interface View {
  what: Thing;
  /** Where the statue is held. */
  held: number;
  /** The freed prisoner. */
  him: { x: number; y: number; face: number; rise: number; stride: number; shade: boolean; lean: number };
  /** 1 while his eyes cannot make out the wall, back from the sun. */
  blind: number;
  /** A small unsteadiness of the fire, about -1 to 1. */
  flicker: number;
}

const ROOF: readonly [number, number][] = [[102, 62], [128, 66], [150, 78], [176, 88], [204, 98], [232, 108], [262, 114], [300, 116], [330, 122]];
/** The way up: its foot, and where it comes out. */
export const RAMP = { foot: [384, FLOOR], top: [341, GROUND] } as const;

function rock(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 0, 0, H, [[0, '#241a17'], [1, GLAZE]]);
  c.fillRect(0, 0, W, H);
  // The hollow of the cave, red with firelight toward the fire.
  c.save();
  c.beginPath();
  c.moveTo(102, 62);
  sweep(c, ROOF, true);
  c.lineTo(346, FLOOR);
  c.lineTo(102, FLOOR);
  c.closePath();
  c.moveTo(341, GROUND);
  for (const [x, y] of [[374, GROUND], [W, 150], [W, FLOOR], [384, FLOOR]]) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = ramp(c, 100, 0, W, 0, [[0, '#4a2619'], [0.6, '#6d3520'], [0.85, '#532a1c'], [1, '#3c2119']]);
  c.fill();
  c.clip();
  glow(c, FIRE.x, FIRE.y, 150, COL.light, 0.34);
  c.restore();
  // Floor.
  c.fillStyle = '#2c1b16';
  c.fillRect(0, FLOOR, W, 10);
  // Daylight.
  c.save();
  const hill: [number, number][] = [[214, 0], [224, 26], [218, 50], [232, 74], [236, GROUND]];
  c.beginPath();
  c.moveTo(W, 0);
  c.lineTo(214, 0);
  sweep(c, hill, true);
  c.lineTo(W, GROUND);
  c.closePath();
  c.clip();
  c.fillStyle = ramp(c, 0, 0, 0, GROUND, [[0, '#f0d0a8'], [1, '#f8e6d0']]);
  c.fillRect(200, 0, 200, GROUND);
  glow(c, SUN.x, SUN.y, 90, '#fff3cf', 0.9);
  c.restore();
  // The sun, as a painted disc.
  c.strokeStyle = COL.light;
  c.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    c.beginPath();
    c.moveTo(SUN.x + Math.cos(a) * 14.5, SUN.y + Math.sin(a) * 14.5);
    c.lineTo(SUN.x + Math.cos(a) * 18.5, SUN.y + Math.sin(a) * 18.5);
    c.stroke();
  }
  c.fillStyle = COL.light;
  c.beginPath();
  c.arc(SUN.x, SUN.y, 12, 0, 7);
  c.fill();
  // An olive tree on the hill.
  c.strokeStyle = GLAZE;
  c.lineCap = 'round';
  for (const [w, pts] of [[4, [[388, 92], [385, 74], [388, 58]]], [2, [[386, 72], [378, 60], [372, 52]]], [1.6, [[387, 62], [394, 50], [396, 40]]], [1.4, [[388, 60], [386, 46], [384, 36]]]] as [number, [number, number][]][]) {
    c.lineWidth = w;
    sweep(c, pts);
    c.stroke();
  }
  c.fillStyle = GLAZE;
  const at = wander(9, 5);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4;
    const r = 3 + Math.sqrt(i) * 3.1;
    c.save();
    c.translate(385 + Math.cos(a) * r * 1.05, 42 + Math.sin(a) * r * 0.72);
    c.rotate(at(i * 5) * 1.6);
    c.beginPath();
    c.ellipse(0, 0, 3.4, 1.15, 0, 0, 7);
    c.fill();
    c.restore();
  }
  // The turf line, with the pool let into it.
  c.strokeStyle = CLAY.red;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(236, GROUND);
  c.lineTo(341, GROUND);
  c.moveTo(374, GROUND);
  c.lineTo(W, GROUND);
  c.stroke();
  // The mound under the fire, and steps up the way out.
  shape(c, [[296, FLOOR], [300, 186], [306, 179], [343, 179], [348, FLOOR]], '#2a1a15');
  shape(c, [[346, FLOOR], [330, 122], [341, GROUND], [384, FLOOR]], '#2a1a15');
  c.strokeStyle = CLAY.dim;
  c.lineWidth = 1.2;
  const steps: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const y = FLOOR - ((FLOOR - GROUND) * i) / 12;
    const x = 384 - (43 * i) / 12;
    if (i) steps.push([384 - (43 * (i - 1)) / 12, y]);
    steps.push([x, y]);
  }
  trace(c, steps);
  c.stroke();
  // Low wall, coursed.
  c.fillStyle = '#a4583a';
  c.fillRect(LOW.x - 5, LOW.top, 10, FLOOR - LOW.top);
  c.strokeStyle = GLAZE;
  c.lineWidth = 0.8;
  for (let y = LOW.top + 9; y < FLOOR; y += 9) { c.beginPath(); c.moveTo(LOW.x - 5, y); c.lineTo(LOW.x + 5, y); c.stroke(); }
  c.strokeStyle = CLAY.dim;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(18, FLOOR);
  c.lineTo(W, FLOOR);
  c.stroke();
  // The one border.
  c.strokeStyle = CLAY.dim;
  c.lineWidth = 1;
  c.stroke(new Path2D(meander(8, W - 8, H - 11, 6)));
}

/** The cave wall, turned a little toward us so its face shows. */
const FACE: readonly [number, number][] = [[18, 48], [102, 62], [102, FLOOR], [18, FLOOR]];

function wall(c: Ctx, v: View): void {
  const edge = cast(LOW.x, LOW.top);
  c.save();
  trace(c, FACE);
  c.closePath();
  c.clip();
  c.fillStyle = ramp(c, 18, 0, 102, 0, [[0, '#c96d40'], [1, '#e59a62']]);
  c.fillRect(18, 40, 84, 200);
  // Below this line the low wall keeps the fire off it.
  c.fillStyle = '#4a251a';
  c.fillRect(18, edge, 84, FLOOR - edge);
  const k = magnify(v.held) * (1 + v.flicker * 0.012);
  const foot = cast(v.held, HELD + STATUE / 2) + v.flicker * 0.5;
  c.translate(WALL, foot);
  c.scale(0.8, 1);
  thing(c, v.what, 0, 0, STATUE * k, -1, { fill: '#1a1110' });
  c.restore();
  // His eyes, used to the sun, make out almost nothing here.
  if (v.blind > 0) {
    c.save();
    trace(c, FACE);
    c.closePath();
    c.fillStyle = fade('#1b1210', 0.8 * v.blind);
    c.fill();
    c.restore();
  }
}

function fire(c: Ctx, f: number): void {
  glow(c, FIRE.x, FIRE.y + 2, 44 + f * 2, '#ffd98a', 0.75);
  const tongue = (x: number, h: number, w: number, color: string) => {
    const [b, sway] = [180, f * 1.6];
    c.beginPath();
    c.moveTo(FIRE.x + x - w, b);
    c.bezierCurveTo(FIRE.x + x - w * 1.5, b - h * 0.5, FIRE.x + x + w * 0.3, b - h * 0.55, FIRE.x + x + sway, b - h);
    c.bezierCurveTo(FIRE.x + x + w * 0.9, b - h * 0.6, FIRE.x + x + w * 1.6, b - h * 0.35, FIRE.x + x + w, b);
    c.fillStyle = color;
    c.fill();
  };
  tongue(-7, 20 - f, 4.5, CLAY.red);
  tongue(7, 23 + f, 4.5, CLAY.red);
  tongue(0, 32 + f * 1.5, 7, COL.light);
  tongue(1, 17 + f, 3.6, '#fff0c2');
  c.strokeStyle = CLAY.dim;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(303, 182); c.lineTo(329, 178);
  c.moveTo(304, 178); c.lineTo(328, 182);
  c.stroke();
}

const RED: Paint = { fill: CLAY.bright, line: GLAZE, cloak: CLAY.red, hair: '#5a2a1c' };

export function paintCave(c: Ctx, art: Stage, v: View): void {
  art.still(c, 'rock', rock);
  wall(c, v);
  // The light that makes the shadow's edges.
  const [hi, lo] = [HELD - STATUE / 2, HELD + STATUE / 2];
  const beam: [number, number][] = [[FIRE.x, FIRE.y], [WALL, cast(v.held, hi)], [WALL, cast(v.held, lo)]];
  c.strokeStyle = fade('#ffd98a', 0.5 * (1 - v.blind * 0.6));
  c.lineWidth = 0.9;
  for (const p of beam.slice(1)) { trace(c, [beam[0], p]); c.stroke(); }
  fire(c, v.flicker);

  // The things themselves, up in the daylight, and the pool that shows them.
  const real = v.what === 'horse' ? 44 : v.what === 'man' ? 46 : 27;
  const day: Paint = { fill: GLAZE, line: '#f8e6d0', cloak: v.what === 'man' ? '#8c3a22' : GLAZE, hair: '#8c3a22' };
  if (v.what === 'owl') { c.fillStyle = '#8c3a22'; c.fillRect(REAL - 10, GROUND - 13, 18, 13); }
  thing(c, v.what, REAL, GROUND - (v.what === 'owl' ? 13 : 0), real, 1, day);
  c.save();
  c.beginPath();
  c.ellipse(POOL.x, POOL.y, 19, 7.5, 0, 0, 7);
  c.fillStyle = '#9fb9bd';
  c.fill();
  c.clip();
  c.translate(POOL.x, POOL.y - 7);
  c.scale(1.5, -1);
  thing(c, v.what, 0, 0, 13, 1, { fill: '#3b4a50' });
  c.restore();
  c.strokeStyle = CLAY.red;
  c.lineWidth = 1.2;
  c.beginPath();
  c.ellipse(POOL.x, POOL.y, 19, 7.5, 0, 0, 7);
  c.stroke();

  // The others, chained at leg and neck.
  for (const x of [128, 151]) prisoner(c, x);
  // The carrier, behind the low wall, with the statue on a pole.
  c.strokeStyle = CLAY.red;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(v.held, HELD + STATUE / 2);
  c.lineTo(v.held, 190);
  c.stroke();
  person(c, v.held + 2, FLOOR, 57, { face: -1, stride: 0.5, hands: 'up' }, { fill: '#b9603a', line: GLAZE, cloak: '#7c3b25', hair: '#3c1e16' });
  c.fillStyle = CLAY.bright;
  c.fillRect(v.held - 7, HELD + STATUE / 2, 14, 2);
  thing(c, v.what, v.held, HELD + STATUE / 2, STATUE, -1, { ...RED, line: '#4a2014', cloak: CLAY.bright, hair: CLAY.bright });

  const { him } = v;
  person(c, him.x, him.y, 50, { face: him.face, rise: him.rise, stride: him.stride, lean: him.lean, hands: him.shade ? 'shade' : 'down' },
    { fill: '#f0a878', line: GLAZE, cloak: him.y < GROUND + 30 && him.x < 345 ? COL.other : mix(COL.other, onGlaze(COL.other), 0.55), hair: '#3c1e16' });
}

function prisoner(c: Ctx, x: number): void {
  person(c, x, FLOOR, 50, { face: -1, rise: 0 }, { fill: '#a65735', line: GLAZE, cloak: '#6e3522', hair: '#33190f' });
  chain(c, x);
}
/** A chain from the ankles to a ring in the floor. */
export function chain(c: Ctx, x: number, alpha = 1): void {
  c.strokeStyle = fade(COL.rock, alpha);
  c.lineWidth = 1.3;
  c.setLineDash([2, 1.6]);
  sweep(c, [[x - 12, FLOOR - 3], [x - 7, FLOOR + 3], [x + 2, FLOOR + 3], [x + 5, FLOOR]]);
  c.stroke();
  c.setLineDash([]);
}
