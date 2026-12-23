// Lesson 3, The falling Moon: Newton's cannon, the course's first marquee.
//
// What it is for: working out that an orbit is a fall. A ball fired sideways
// always falls away from the straight line; whether it lands, circles or
// leaves turns on how fast the ground curves away beneath it.
//
// A playground: the reader sets the speed and fires. The dashed line is where
// the ball would go with no gravity, and the short lines from it are how far
// it has fallen at every second minute. Shots already fired stay, faintly, to
// compare. Distances are to scale, the 400 km mountain too; the cannon is not.
// The view draws back to fit a long ellipse. No air.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade } from '../../../../models/diagram-art/src/paint';
import { ball, cannon, earth, fine, lit, mountain, type XY } from './cannon-art';
import { big, figure, frame, slider } from './kit';
import { GOLD, INKS, LOOK, night } from './look';

const TAU = Math.PI * 2;
/** The Earth's pull, km³/s², and radius, km. */
const GM = 398600;
const RE = 6371;
/** The mountain-top cannon fires from this far above the ground, km (above the air). */
export const UP = 400;
const R0 = RE + UP;
export const circular = Math.sqrt(GM / R0);
export const escape = Math.sqrt((2 * GM) / R0);

/** Seconds between the points of a path. */
const GAP = 32;

/** The shot's path, km, until it lands, closes a loop or is far out of the drawing. `around` is how far round the ground it got, km. */
export function shot(v: number): { path: XY[]; landed: boolean; around: number } {
  let [x, y, vx, vy] = [0, R0, v, 0];
  const path: XY[] = [[x, y]];
  const dt = 8;
  let angle = 0;
  let last = Math.atan2(x, y);
  for (let k = 1; k < 40000; k++) {
    const r3 = Math.hypot(x, y) ** 3;
    vx -= (GM * x * dt) / r3 / 2;
    vy -= (GM * y * dt) / r3 / 2;
    x += vx * dt;
    y += vy * dt;
    const r3b = Math.hypot(x, y) ** 3;
    vx -= (GM * x * dt) / r3b / 2;
    vy -= (GM * y * dt) / r3b / 2;
    const a = Math.atan2(x, y);
    let d = a - last;
    if (d < -Math.PI) d += TAU;
    angle += d;
    last = a;
    const r = Math.hypot(x, y);
    const landed = r < RE;
    if (k % (GAP / dt) === 0 || landed) path.push([x, y]);
    if (landed) return { path, landed, around: angle * RE };
    if (angle >= TAU || r > 14 * RE) break;
  }
  return { path, landed: false, around: angle * RE };
}

/** An orbit's farthest height above the ground, km, and the time once round, minutes; for a speed from circular up to escape. */
export function loop(v: number): { high: number; minutes: number } {
  const a = 1 / (2 / R0 - (v * v) / GM);
  return { high: 2 * a - R0 - RE, minutes: (TAU * Math.sqrt(a ** 3 / GM)) / 60 };
}

const W = 400;
const H = 326;
/** The Earth's radius in the drawing when the view is closest, and where the mountain top stands. */
const NEAR = 118;
const TOP: XY = [W / 2, 60];
/** Kept shots, besides the one in hand. */
const KEEP = 3;

const tens = (km: number) => Math.round(km / 10) * 10;
const span = (minutes: number) => (minutes < 100 ? `${Math.round(minutes)} minutes` : minutes < 2880 ? `${(minutes / 60).toFixed(1)} hours` : `${Math.round(minutes / 1440)} days`);

export const cannonFigure = figure(['circle'], (ctx, t) => {
  let v = 5;
  let now = shot(v);
  /** How far along its path the ball is, in turns for an orbit. */
  let u = 0;
  let flying = false;
  let flash = 0;
  let kept: { v: number; path: XY[]; landed: boolean }[] = [];

  const art = stage(W, H, draw, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  const round = () => Math.abs(v - circular) < 0.12;
  const kind = () => (v >= escape ? 'gone' : now.landed ? 'lands' : round() ? 'circle' : 'ellipse');
  /** Pixels to a kilometer: as near as shows the whole path, down to a small Earth. */
  const zoom = () => {
    const far = v >= escape ? Infinity : now.landed || round() ? R0 : loop(v).high + RE;
    return Math.max(30 / RE, Math.min(NEAR / RE, (H - TOP[1] - 14) / (R0 + far)));
  };
  /** The way with no gravity: how far it goes in two minutes as drawn, and how many of those to draw. */
  const straight = (k: number): [number, number] => {
    const pace = v * 120 * k;
    const until = now.landed ? Math.ceil((now.path.length * GAP) / 120) + 1 : 7;
    return [pace, pace > 6 ? Math.min(until, 7, Math.floor((W - 6 - TOP[0]) / pace)) : 0];
  };
  const at = (k: number) => ([x, y]: XY): XY => [TOP[0] + x * k, TOP[1] + (R0 - y) * k];
  /** The ball, km, and the path behind it. */
  const where = (): { p: XY; done: XY[] } => {
    const n = now.path.length - 1;
    const i = (u > 1 ? u % 1 : u) * n;
    const [a, b] = [now.path[Math.floor(i)], now.path[Math.min(n, Math.floor(i) + 1)]];
    const m = i % 1;
    const p: XY = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
    return { p, done: u >= 1 ? now.path : [...now.path.slice(0, Math.floor(i) + 1), p] };
  };
  const thin = (pts: readonly XY[]) => { const step = Math.ceil(pts.length / 400); return step < 2 ? pts : pts.filter((_, i) => i % step === 0 || i === pts.length - 1); };

  function draw(c: Ctx): void {
    const k = zoom();
    const put = at(k);
    const [cx, cy] = put([0, 0]);
    const y0 = TOP[1] + (R0 / RE) * NEAR;
    art.still(c, 'night', (s) => night(s, W, H));
    c.save();
    c.translate(cx, cy);
    c.scale((k * RE) / NEAR, (k * RE) / NEAR);
    c.translate(-TOP[0], -y0);
    art.still(c, 'earth', (s) => earth(s, TOP[0], y0, NEAR), { box: [TOP[0] - 136, y0 - 136, 272, 272] });
    c.restore();
    mountain(c, TOP[0], cy - RE * k, TOP[1] + 0.5);

    for (const old of kept) if (old.v !== v) fine(c, thin(old.path).map(put), 0.6);
    // Straight on, and the fall from it at every second minute.
    const [pace, marks] = straight(k);
    if (marks) {
      fine(c, [TOP, [TOP[0] + pace * marks, TOP[1]]], 0.8, [4, 3.5], 1.1);
      for (let m = 1; m <= marks; m++) {
        const j = Math.round((m * 120) / GAP * 100) / 100;
        const a = now.path[Math.floor(j)];
        const b = now.path[Math.floor(j) + 1];
        if (!b) break;
        const q = put([a[0] + (b[0] - a[0]) * (j % 1), a[1] + (b[1] - a[1]) * (j % 1)]);
        fine(c, [[TOP[0] + pace * m, TOP[1]], q], 0.62, [], 0.9);
        c.fillStyle = INKS.cream;
        c.beginPath(); c.arc(TOP[0] + pace * m, TOP[1], 1.3, 0, 7); c.fill();
      }
    }
    fine(c, thin(now.path).map(put), 0.75, [1.5, 4], 1.4);
    const { p, done } = where();
    lit(c, thin(done).map(put));
    if (now.landed && u >= 1) {
      // The ground covered, along the curve.
      c.beginPath();
      c.arc(cx, cy, RE * k - 3, -Math.PI / 2, -Math.PI / 2 + now.around / RE);
      c.strokeStyle = fade(GOLD, 0.95);
      c.lineWidth = 2.4;
      c.stroke();
    }
    cannon(c, TOP[0], TOP[1] + 3.4, Math.max(0.72, (k * RE) / NEAR), flash);
    ball(c, ...put(p));
  }

  const words = () => {
    const k = zoom();
    const put = at(k);
    const { p } = where();
    const [x, y] = put(p);
    const w = kind();
    const up = Math.max(0, Math.hypot(...p) - RE);
    const parts: SVGElement[] = [
      LOOK.cream(12, 26, { lands: 'Falls to the ground', circle: 'Falls round and round', ellipse: 'Swings out and back', gone: 'Never comes back' }[w], { as: 'title' }),
      ...(u > 0 ? [LOOK.pale(12, 43, `after ${span((Math.min(u, 1) * (now.path.length - 1) * GAP) / 60)}`)] : []),
    ];
    const [pace, marks] = straight(k);
    if (marks && pace > 9) parts.push(LOOK.pale(Math.min(W - 10, Math.max(TOP[0] + 118, TOP[0] + pace * marks)), TOP[1] - 9, 'with no gravity', { anchor: 'end' }));
    if (u > 0 && x > -10 && x < W + 10 && y < H + 10) {
      // Beside the ball, on the side away from the Earth.
      const r = Math.hypot(...p);
      const right = x < 330 && (p[0] >= 0 || x < 70);
      const [tx, ty] = [Math.max(8, Math.min(W - 8, x + (right ? 12 : -12))), Math.max(82, Math.min(H - 12, y - (p[1] / r) * 10 + 4))];
      const landed = now.landed && u >= 1;
      parts.push(LOOK.cream(tx, ty, landed ? `${big(tens(now.around))} km round` : `${big(tens(up))} km up`, { anchor: right ? 'start' : 'end', edge: 'rgba(8,13,38,0.8)' }));
    }
    // Where earlier shots came down, and how fast they went, the latest first; a name with no room is left out.
    const taken: number[] = now.landed && u >= 1 ? [y] : [];
    if (k * RE > 90) for (const old of [...kept].reverse()) {
      const [x1, y1] = put(old.path[old.path.length - 1]);
      if (!old.landed || (old.v === v && u >= 1)) continue;
      parts.push(svg('circle', { cx: x1, cy: y1, r: 2.6, fill: INKS.cream }));
      if (taken.some((b) => Math.abs(b - y1) < 15)) continue;
      taken.push(y1);
      parts.push(LOOK.cream(x1 - 8, y1 + 6, `${Number(old.v.toFixed(2))} km/s`, { as: 'note', anchor: 'end', edge: 'rgba(8,13,38,0.8)' }));
    }
    redraw(g, ...parts);
  };

  const say = () => {
    const speed = `${v.toFixed(2)} km/s`;
    const w = kind();
    if (v === 0) f.readout.textContent = 'With no sideways speed the ball drops straight down the mountain.';
    else if (w === 'lands') f.readout.textContent = `At ${speed} the ball lands ${big(tens(now.around))} km round the curve. Faster, and the ground curves away beneath it for longer before it comes down.`;
    else if (w === 'circle') f.readout.textContent = `At ${speed} the ball falls just about as fast as the ground curves away below it. It never lands: an orbit, once round every ${span(loop(v).minutes)}.`;
    else if (w === 'ellipse') f.readout.textContent = `At ${speed} the ground curves away faster than the ball falls, so it climbs to ${big(tens(loop(v).high))} km, then falls back to the mountain top: an ellipse, once round every ${span(loop(v).minutes)}.`;
    else f.readout.textContent = `At ${speed} the ball never comes back. Gravity keeps slowing it, but weakens so fast with distance that it can never stop it. Leaving for good takes ${escape.toFixed(1)} km/s from here.`;
  };
  const show = () => { art.paint(); words(); };

  const arrive = () => {
    kept = [...kept.filter((o) => Math.abs(o.v - v) > 0.12), { v, path: now.path, landed: now.landed }].slice(-KEEP - 1);
    if (round() && t.goal === 'circle') t.done();
  };
  const loops = () => kind() === 'circle' || kind() === 'ellipse';
  /** Seconds the ball takes over its path, or once round. */
  const lasts = () => (now.landed ? 1.1 + now.path.length / 60 : Math.min(9, 4 + now.path.length / 90));
  const flight = stir(art.node, ctx, (dt) => {
    if (!flying && flash <= 0) return;
    flash = Math.max(0, flash - dt * 2.2);
    const before = u;
    if (flying) u += Math.max(0, dt) / lasts();
    if (before < 1 && u >= 1) arrive();
    if (!loops() && u >= 1) { u = 1; flying = false; }
    // An orbit goes on for two turns, then coasts to rest.
    if (flying && u < 2) flight.wake();
    show();
  });
  const fire = () => {
    [u, flying, flash] = [0, true, 1];
    if (!flight.wake()) {
      // No motion wanted, or none to be seen: straight to the end.
      [u, flying, flash] = [loops() ? 1.13 : 1, false, 0];
      arrive();
    }
    show();
  };

  const s = slider('Speed of the shot', 0, 12, 0.05, v, (x) => `${x.toFixed(2)} km/s`, (x) => {
    v = x;
    now = shot(v);
    [u, flying, flash] = [0, false, 0];
    say();
    show();
  }, 'light');
  // Letting go of the slider fires, and so does the button.
  s.input.addEventListener('change', fire);
  f.controls.append(s.node, el('button.btn', { type: 'button', onclick: fire }, 'Fire'));
  say();
  words();
  // The first shot goes off when the figure comes on screen.
  flying = true;
  flash = 1;
  return f.node;
});
