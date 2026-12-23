// The painting for the oil and the yolk: a mixing bowl cut open down the
// middle, a jug tipped over it, a whisk, and a lens on what the whisk has
// made. The bowl's level is true to the milliliters in it (its cut edge is a
// curve that a known volume fills to a known height), and so is the layer of
// free oil on top. The lens is not to scale: coated drops fill as much of it
// as oil fills of the sauce.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import { blend } from '../../../../models/diagram-art/src/tone';
import { COL } from './kit';
import { gouache, LOOK } from './look';

export const W = 400;
export const H = 404;
/** The counter the bowl stands on, and its front, where the charts are. */
export const COUNTER = 238;
const BOWL = { x: 152, r: 112, floor: 226, deep: 100, tilt: 0.2, bend: 2.4 };
export const LENS = { x: 334, y: 142, r: 48 };
const SPOUT = { x: 92, y: 107 };
const OIL = COL.oil;
const RIPE = '#d3a01c';

export interface Moment {
  /** Milliliters: held as coated drops, not yet taken up, and all that has been poured of `all`. */
  held: number;
  free: number;
  poured: number;
  all: number;
  /** Milliliters of yolk and lemon the oil goes into. */
  water: number;
  /** Milliliters a second leaving the jug now, 0 once it stops. */
  rate: number;
  split: boolean;
  /** Seconds of motion shown. */
  run: number;
}

/** How high `ml` stands in the bowl, 0 to 1 of its depth: the volume under y = |x|^2.4 goes as height^1.83. */
const level = (ml: number) => 0.74 * (Math.max(0, ml) / 180) ** (1 / (1 + 2 / BOWL.bend));
const reach = (z: number) => BOWL.r * z ** (1 / BOWL.bend);
const surface = (z: number) => BOWL.floor - BOWL.deep * z;

/** The bowl's inside from rim to rim, `drop` outside it. */
function edge(drop = 0): [number, number][] {
  return Array.from({ length: 61 }, (_, i) => {
    const u = -1 + i / 30;
    return [BOWL.x + u * (BOWL.r + drop), BOWL.floor - BOWL.deep * Math.abs(u) ** BOWL.bend + drop * (1 - Math.abs(u) ** 5)];
  });
}
/** What stands between two heights in the bowl, as its cut face. */
function band(z0: number, z1: number): Path2D {
  const p = new Path2D();
  const side = (way: number, up: boolean) => {
    for (let i = 0; i <= 24; i++) {
      const z = up ? z0 + ((z1 - z0) * i) / 24 : z1 - ((z1 - z0) * i) / 24;
      p.lineTo(BOWL.x + way * reach(z), surface(z));
    }
  };
  side(-1, false);
  side(1, true);
  p.closePath();
  return p;
}
const top = (z: number, whole = false) => {
  const p = new Path2D();
  p.ellipse(BOWL.x, surface(z), reach(z), reach(z) * BOWL.tilt, 0, Math.PI, whole ? 3 * Math.PI : 2 * Math.PI);
  return p;
};

/** Places for drops in the lens: a loose six-sided packing, in an order that thins evenly. */
const SITES = (() => {
  const rng = makeRng(21);
  const out: { x: number; y: number; r: number; at: number }[] = [];
  const gap = 13.4;
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    const [x, y] = [(i + (j % 2 ? 0.5 : 0)) * gap, j * gap * 0.866];
    if (Math.hypot(x, y) < LENS.r + 6) out.push({ x: x + (rng() - 0.5) * 1.6, y: y + (rng() - 0.5) * 1.6, r: 6.1 + rng() * 0.9, at: rng() });
  }
  return out.sort((a, b) => a.at - b.at);
})();

function lens(c: Ctx, m: Moment): void {
  const { x, y, r } = LENS;
  glow(c, x + 3, y + 6, r * 1.25, '#26301a', 0.3);
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  c.fillStyle = mix(COL.water, '#ffffff', 0.55);
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.translate(x, y);
  const blob = (px: number, py: number, rad: number, coat: boolean) => {
    if (coat) { c.fillStyle = COL.protein; c.beginPath(); c.arc(px, py, rad + 0.5, 0, 7); c.fill(); }
    c.fillStyle = blend(RIPE, '#2a2412', 0.18);
    const R = coat ? rad - 1.1 : rad;
    c.beginPath(); c.arc(px, py, R, 0, 7); c.fill();
    c.save(); c.clip();
    c.fillStyle = coat ? '#ecc552' : '#e3b22f';
    c.beginPath(); c.arc(px - R * 0.16, py - R * 0.2, R, 0, 7); c.fill();
    c.restore();
    c.strokeStyle = fade('#fffdf2', 0.8);
    c.lineWidth = 1.3;
    c.lineCap = 'round';
    c.beginPath(); c.arc(px, py, R * 0.62, 3.5, 4.5); c.stroke();
  };
  if (m.split) {
    // The drops have run together: oil in pools, with a few drops left between.
    for (const s of SITES.filter((_, i) => i % 4 === 0)) blob(s.x, s.y, s.r, true);
    for (const [px, py, rad] of [[-20, -16, 26], [23, 9, 23], [-14, 30, 15], [18, -31, 13]]) blob(px, py, rad, false);
  } else {
    const share = m.held / (m.held + m.water) / (m.all / (m.all + m.water));
    const jig = (i: number) => Math.sin(m.run * 2.2 + i * 1.7) * 1.5 * (1 - share);
    const n = m.held > 0.3 ? Math.max(1, Math.round(share * SITES.length)) : 0;
    SITES.slice(0, n).forEach((s, i) => blob(s.x + jig(i), s.y + jig(i + 9), s.r, true));
    // Oil nobody has coated yet lies in bare pools.
    if (m.free > 0.4) blob(14, -22, Math.min(19, 5 + 5.2 * Math.sqrt(m.free)), false);
    if (m.free > 3) blob(-22, 14, Math.min(16, 3 + 3.4 * Math.sqrt(m.free)), false);
  }
  c.restore();
  c.strokeStyle = '#46502b';
  c.lineWidth = 3.4;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.strokeStyle = fade('#fffdf2', 0.75);
  c.lineWidth = 1.4;
  c.beginPath(); c.arc(x, y, r - 4, 3.5, 4.3); c.stroke();
}

function whisk(c: Ctx, x: number, y: number, lean: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.lineCap = 'round';
  for (const [w, color] of [[16, '#7d8672'], [9, '#a3ab97'], [2.5, '#cbd1bf']] as const) {
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-2.4, -58);
    c.bezierCurveTo(-w, -40, -w * 1.25, 4, 0, 4);
    c.bezierCurveTo(w * 1.25, 4, w, -40, 2.4, -58);
    c.stroke();
  }
  const handle = new Path2D();
  handle.roundRect(-5, -112, 10, 56, 5);
  gouache(c, handle, '#8a5f36', 2, 0.35);
  c.strokeStyle = fade('#fffdf2', 0.6);
  c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-2, -106); c.lineTo(-2, -72); c.stroke();
  c.restore();
}

/** A glass jug tipped about its spout, the oil left in it lying level with the spout. */
function jug(c: Ctx, m: Moment): void {
  const a = 0.95 + 0.33 * (m.poured / m.all);
  const turn = (x: number, y: number): [number, number] => [SPOUT.x + x * Math.cos(a) - y * Math.sin(a), SPOUT.y + x * Math.sin(a) + y * Math.cos(a)];
  const pts = ([[0, 0], [-6, 4], [-6, 42], [-42, 42], [-42, 0]] as [number, number][]).map(([x, y]) => turn(x, y));
  const body = new Path2D();
  pts.forEach(([x, y]) => body.lineTo(x, y));
  body.closePath();
  const grip = new Path2D();
  const [g0, g1, g2, g3] = [turn(-42, 10), turn(-54, 12), turn(-54, 32), turn(-42, 34)];
  grip.moveTo(...g0); grip.bezierCurveTo(...g1, ...g2, ...g3);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = '#8fa39f'; c.lineWidth = 4.5; c.stroke(grip);
  c.fillStyle = fade('#cfdeda', 0.75); c.fill(body);
  c.save(); c.clip(body);
  c.fillStyle = RIPE; c.fillRect(0, SPOUT.y - (m.poured < m.all ? 0.5 : -40), 200, 90);
  c.restore();
  c.strokeStyle = '#7f9490'; c.lineWidth = 2.4; c.stroke(body);
}

export function paintBowl(c: Ctx, art: Stage, m: Moment): void {
  art.still(c, 'counter', (k) => {
    k.fillStyle = ramp(k, 0, 0, 0, COUNTER, [[0, LOOK.paper[0]], [1, LOOK.paper[1]]]);
    k.fillRect(0, 0, W, COUNTER);
    k.fillStyle = ramp(k, 0, COUNTER, 0, H, [[0, '#e9ecd9'], [1, '#dde1c8']]);
    k.fillRect(0, COUNTER, W, H - COUNTER);
    k.fillStyle = '#a9b283';
    k.fillRect(0, COUNTER, W, 1.6);
    glow(k, BOWL.x + 6, COUNTER, 100, '#26301a', 0.4, 0.09);
  });
  const total = m.held + m.water;
  const z = level(m.split ? total + m.free : total);
  const zFree = level(total + m.free);
  const share = m.held / m.all;
  // A yolk is deep yellow; the finer and more the drops, the paler and thicker the sauce.
  const sauce = blend('#e6a935', '#f3e4a6', Math.min(1, share * 1.5));

  // The far half of the bowl.
  const inside = new Path2D();
  inside.ellipse(BOWL.x, surface(1), BOWL.r, BOWL.r * BOWL.tilt, 0, Math.PI, 2 * Math.PI);
  edge().reverse().forEach(([x, y]) => inside.lineTo(x, y));
  inside.closePath();
  c.fillStyle = ramp(c, BOWL.x - BOWL.r, 0, BOWL.x + BOWL.r, 0, [[0, '#7d9a98'], [0.4, '#a9c0b8'], [1, '#8aa5a0']]);
  c.fill(inside);
  c.strokeStyle = '#dfe9df';
  c.lineWidth = 2.4;
  c.beginPath(); c.ellipse(BOWL.x, surface(1), BOWL.r, BOWL.r * BOWL.tilt, 0, Math.PI, 2 * Math.PI); c.stroke();

  // The top of the sauce, then free oil lying on it.
  c.fillStyle = m.split ? '#dcb64e' : blend(sauce, '#ffffff', 0.18);
  c.fill(top(z));
  const oily = m.free > 0.15;
  if (oily && !m.split) { c.fillStyle = mix(RIPE, OIL, 0.4, Math.min(0.95, 0.45 + m.free / 6)); c.fill(top(zFree)); }

  // The whisk, down to where it goes into the sauce; it stirs while there is motion.
  const y = surface(Math.max(z, zFree)) - reach(z) * BOWL.tilt * 0.35;
  const x = BOWL.x + 14 + Math.sin(m.run * 6) * Math.min(26, reach(z) * 0.3);
  c.save();
  c.beginPath(); c.rect(0, 0, W, y); c.clip();
  whisk(c, x, y + 15, 0.5 + Math.sin(m.run * 6) * 0.06);
  c.restore();
  c.strokeStyle = fade('#fffdf2', 0.7);
  c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(x + 3, y, 17, 4, 0, 0, 7); c.stroke();

  // The cut face.
  const face = band(0, z);
  if (m.split) {
    // Curds adrift in oil.
    gouache(c, face, '#d9a92f', 4, 0.22);
    c.save(); c.clip(face);
    const rng = makeRng(8);
    for (let i = 0; i < 46; i++) {
      const [u, v, r] = [rng() * 2 - 1, rng() ** 0.7, 4 + rng() * 6];
      const curd = new Path2D();
      curd.ellipse(BOWL.x + u * reach(z), surface(z) + 5 + v * BOWL.deep * z, r * 1.25, r * 0.7, rng(), 0, 7);
      gouache(c, curd, '#f3e2ac', 1.8, 0.24);
    }
    c.restore();
  } else {
    gouache(c, face, sauce, 5, 0.16);
    if (oily) { const layer = band(z, Math.max(zFree, z + 0.014)); c.fillStyle = RIPE; c.fill(layer); }
  }
  const zTop = Math.max(z, zFree);
  c.strokeStyle = oily ? '#fbeaa8' : '#fffdf2';
  c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(BOWL.x - reach(zTop) + 2, surface(zTop)); c.lineTo(BOWL.x + reach(zTop) - 2, surface(zTop)); c.stroke();

  // The oil on its way down: drops when slow, a thread, then a stream.
  const land = surface(zTop) - 2;
  const fall = SPOUT.x + 5;
  if (m.rate > 0 && m.rate < 0.5) {
    const n = 1 + Math.round(m.rate * 5);
    for (let i = 0; i < n; i++) {
      const k = (m.run * 0.8 + i / n + 0.35) % 1;
      const dy = SPOUT.y + 6 + (land - SPOUT.y - 10) * k * k;
      const drop = new Path2D();
      drop.moveTo(fall, dy - 9); drop.bezierCurveTo(fall + 1.5, dy - 4, fall + 5, dy - 1, fall + 5, dy + 2); drop.arc(fall, dy + 2, 5, 0, Math.PI); drop.bezierCurveTo(fall - 5, dy - 1, fall - 1.5, dy - 4, fall, dy - 9);
      gouache(c, drop, '#deac25', 1.6, 0.3);
    }
  } else if (m.rate > 0) {
    const w = 1.5 + 2.7 * Math.sqrt(m.rate);
    c.lineCap = 'round';
    for (const [k, color] of [[1, '#b98a17'], [0.72, '#e2b233'], [0.22, '#fbeaa8']] as const) {
      c.strokeStyle = color;
      c.lineWidth = w * k;
      c.beginPath(); c.moveTo(SPOUT.x, SPOUT.y + 1); c.quadraticCurveTo(fall, SPOUT.y + 2, fall, SPOUT.y + 16); c.lineTo(fall + Math.sin(m.run * 8) * 0.5, land); c.stroke();
    }
    c.fillStyle = fade(RIPE, 0.8);
    c.beginPath(); c.ellipse(fall, land + 1, w + 7, 3, 0, 0, 7); c.fill();
  }
  jug(c, m);

  // The bowl's cut edge.
  const wall = new Path2D();
  [...edge(), ...edge(9).reverse()].forEach(([px, py]) => wall.lineTo(px, py));
  wall.closePath();
  gouache(c, wall, '#5f8590', 3, 0.34);
  c.strokeStyle = fade('#f2f8ee', 0.8);
  c.lineWidth = 1.3;
  c.beginPath(); edge().forEach(([px, py]) => c.lineTo(px, py)); c.stroke();

  // From a spot in the sauce to the lens on it.
  const spot = [BOWL.x + reach(z) * 0.62, surface(z) + Math.min(14, BOWL.deep * z * 0.3)] as const;
  c.strokeStyle = '#46502b';
  c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(spot[0] + 5, spot[1]); c.lineTo(LENS.x - LENS.r * 0.86, LENS.y + LENS.r * 0.5); c.stroke();
  c.beginPath(); c.arc(spot[0], spot[1], 5, 0, 7); c.stroke();
  lens(c, m);
}
