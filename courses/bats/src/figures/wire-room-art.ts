// The painting behind the wire room (dark.ts): a dark room from above, wires
// hanging in rows, one bat. The wires are dim until the bat's call reaches
// them; then each lights and sends its own small ring back. Under the room,
// four heads show what was done to the bat, over a dot for every row of wires
// it crossed.

import { makeRng } from 'didactics/rng';
import { fade, glow, mix, ramp } from '../../../../models/diagram-art/src/paint';
import type { Ctx, Stage } from '../../../../models/diagram-art/src/stage';
import type { Flight } from './dark';
import { lit, NIGHT, wave } from './look';

export const W = 400;
/** The room's floor, and the whole picture with the record under it. */
export const ROOM = 240;
export const H = 360;
/** The rows of wires: where each crosses the room, and its wires. 60 units are 30 cm. */
export const COLS = [130, 220, 310] as const;
export const WIRES: readonly (readonly number[])[] = [[60, 120, 180], [30, 90, 150, 210], [60, 120, 180]];
/** Half the bat's wingspan: 20 cm across, on the same scale. */
export const HALF = 20;
/** Where a flight starts and ends. */
export const X0 = 14;
export const X1 = 416;
/** How many times faster than the bat its sound is drawn. Real sound is about 70 times faster. */
const S = 9;
const RANGE = 140;
const SPREAD = 1.05;

/** The bat's height at `x` on a flight: a bat that hears curves from gap to gap, one that cannot holds a line. */
export function yAt(f: Flight, x: number): number {
  const xs = [X0, ...COLS, X1];
  const i = Math.max(0, Math.min(xs.length - 2, xs.findIndex((_, j) => x < xs[j + 1])));
  const k = Math.max(0, Math.min(1, (x - xs[i]) / (xs[i + 1] - xs[i])));
  return f.path[i] + (f.path[i + 1] - f.path[i]) * (f.steers ? k * k * (3 - 2 * k) : k);
}

/** Where along a flight the bat calls: again once the last echo is home, so faster as it nears a row. */
const callsOn = (() => {
  const xs: number[] = [];
  for (let x = X0; x < X1 - 30;) {
    xs.push(x);
    const next = COLS.find((q) => q > x + 6);
    x += next ? Math.max(10, Math.min(30, ((next - x) * 2.5) / S)) : 30;
  }
  return xs;
})();

function room(c: Ctx) {
  c.fillStyle = ramp(c, 0, 0, W, ROOM, [[0, '#2a1a52'], [0.5, '#1f133f'], [1, '#150c2d']]);
  c.fillRect(0, 0, W, ROOM);
  // Floorboards, barely there.
  const rng = makeRng(3);
  for (let y = 0; y < ROOM; y += 20) {
    c.fillStyle = fade('#0c0720', 0.35);
    c.fillRect(0, y, W, 0.8);
    c.fillRect(rng() * W, y, 0.8, 20);
    c.fillStyle = fade('#8d72c4', 0.02 + rng() * 0.035);
    c.fillRect(0, y, W, 20);
  }
}

/** The wires from above: a thin cut end, and a little of its length leaning away from the middle of the room. */
function wires(c: Ctx) {
  COLS.forEach((x, i) => WIRES[i].forEach((y) => {
    c.strokeStyle = fade('#0a0618', 0.5);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (x - 200) * 0.05 + 3, y + (y - 120) * 0.05 + 4);
    c.stroke();
    c.fillStyle = '#8f80b4';
    c.beginPath();
    c.arc(x, y, 2.6, 0, 7);
    c.fill();
  }));
}

/** A bat from above, flying right, its middle at (x, y). */
export function batFromAbove(c: Ctx, x: number, y: number, turn: number, beat: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(HALF / 17, HALF / 17);
  const k = 0.86 + 0.14 * Math.cos(beat);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(1, s * k);
    const tips: [number, number][] = [[4, 17], [-6, 15.5], [-10.5, 11], [-9.5, 3]];
    c.beginPath();
    c.moveTo(5, 1.5);
    c.quadraticCurveTo(8, 5, 9, 8.5);
    c.quadraticCurveTo(9, 13, ...tips[0]);
    for (let i = 1; i < tips.length; i++) {
      const [p, q] = [tips[i - 1], tips[i]];
      c.quadraticCurveTo((p[0] + q[0]) / 2 + 2.6, (p[1] + q[1]) / 2 - 0.8, ...q);
    }
    c.lineTo(-7, 0);
    c.closePath();
    c.fillStyle = ramp(c, 9, 0, -10, 0, [[0, '#d9c6ef'], [1, '#8f79b0']]);
    c.fill();
    c.strokeStyle = '#f3e9ff';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(4, 1.5);
    c.quadraticCurveTo(8, 5, 9, 8.5);
    for (const t of tips.slice(0, 3)) { c.moveTo(9, 8.5); c.lineTo(...t); }
    c.stroke();
    c.restore();
  }
  c.fillStyle = ramp(c, 0, -4, 0, 4, [[0, '#5d4b78'], [1, '#33283f']]);
  c.beginPath();
  c.ellipse(-1, 0, 8.5, 3.7, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.ellipse(8, 0, 4, 3.2, 0, 0, 7);
  c.fill();
  c.fillStyle = '#c9afe0';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(6, s * 1.6);
    c.lineTo(4.6, s * 5.4);
    c.lineTo(9, s * 2.8);
    c.fill();
  }
  c.restore();
}

/** A mark on a wire the bat touched. */
function touchAt(c: Ctx, x: number, y: number, a: number, n = 1) {
  const out = 7 + 1.5 * Math.min(8, n);
  c.strokeStyle = fade(NIGHT.hit, a);
  c.lineWidth = 1.5;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4 + 0.3;
    c.moveTo(x + 4.5 * Math.cos(t), y + 4.5 * Math.sin(t));
    c.lineTo(x + out * Math.cos(t), y + out * Math.sin(t));
  }
  c.stroke();
}

export interface Night {
  flights: readonly Flight[];
  /** The flight in the air, and where the bat is on it; past the last flight, the bat has gone. */
  k: number;
  x: number;
  calls: boolean;
  hears: boolean;
  /** Which bat this is, for the kept picture of its past flights. */
  who: number;
}

/** The room with every flight so far, and the bat with its sound in the air. */
export function paintRoom(c: Ctx, s: Stage, n: Night): void {
  s.still(c, 'room', (p) => { room(p); wires(p); }, { box: [0, 0, W, ROOM] });
  c.save();
  c.beginPath();
  c.rect(0, 0, W, ROOM);
  c.clip();
  // Past flights, kept as a long exposure would keep them.
  const past = n.flights.slice(0, n.k);
  s.still(c, 'past', (p) => {
    p.lineWidth = 1.1;
    for (const f of past) line(p, f, X1, 0.3);
    // A wire touched more often wears a bigger mark.
    COLS.forEach((x, i) => WIRES[i].forEach((y) => {
      const n = past.filter((f) => f.hits[i] === y).length;
      if (n) { lit(p, x, y, 2.6, NIGHT.hit, 0.25 + n * 0.06); touchAt(p, x, y, 0.95, n); }
    }));
  }, { key: `${n.who}-${n.k}`, box: [0, 0, W, ROOM] });
  const f = n.flights[n.k];
  if (f) {
    const [x, y] = [n.x, yAt(f, n.x)];
    c.lineWidth = 1.3;
    line(c, f, x, 0.75);
    if (n.k === 0 && n.calls) sound(c, f, x, y, n.hears);
    f.hits.forEach((w, i) => { if (w !== null && x > COLS[i] - 6) { lit(c, COLS[i], w, 2.6, NIGHT.hit, x < COLS[i] + 40 ? 0.9 : 0.4); touchAt(c, COLS[i], w, 1); } });
    glow(c, x, y, 36, '#cdb4ff', 0.28);
    batFromAbove(c, x, y, Math.atan2(yAt(f, x + 2) - yAt(f, x - 2), 4) * 0.8, x * 0.16);
  }
  c.restore();
}

function line(c: Ctx, f: Flight, to: number, a: number) {
  c.strokeStyle = fade('#e6d8ff', a);
  c.beginPath();
  for (let x = X0; x <= to; x += 5) c.lineTo(x, yAt(f, x));
  c.lineTo(to, yAt(f, to));
  c.stroke();
}

/** The calls in the air: each ring as far out as it has got, and an echo from every wire it has met. */
function sound(c: Ctx, f: Flight, x: number, y: number, hears: boolean) {
  const known = new Map<string, number>();
  for (const x0 of callsOn) {
    if (x0 > x) break;
    const [ex, ey] = [x0 + 9, yAt(f, x0)];
    const r = S * (x - x0);
    if (r < RANGE + 25 && r > 2) {
      // The call lights the floor it is passing over.
      const beam = c.createRadialGradient(ex, ey, Math.max(0, r - 48), ex, ey, r);
      beam.addColorStop(0, fade(NIGHT.call, 0));
      beam.addColorStop(1, fade(NIGHT.call, 0.14 * (1 - r / (RANGE + 25))));
      c.fillStyle = beam;
      for (const half of [SPREAD, SPREAD * 0.7, SPREAD * 0.4]) {
        c.beginPath();
        c.moveTo(ex, ey);
        c.arc(ex, ey, r, -half, half);
        c.fill();
      }
    }
    if (r < RANGE + 25) wave(c, ex, ey, r, NIGHT.call, 1.9 * (1 - r / (RANGE + 25)) ** 0.7, 0, SPREAD);
    COLS.forEach((wx, i) => WIRES[i].forEach((wy) => {
      const d = Math.hypot(wx - ex, wy - ey);
      if (wx < ex + 3 || d > RANGE || Math.abs(Math.atan2(wy - ey, wx - ex)) > SPREAD || r < d) return;
      const back = r - d;
      const home = Math.hypot(wx - x, wy - y);
      const loud = 1 - (0.55 * d) / RANGE;
      // The ring from the wire, until it has passed the bat.
      if (back < home + 14) {
        const dir = Math.atan2(y - wy, x - wx);
        wave(c, wx, wy, back, NIGHT.echo, loud * (hears ? 1.5 : 0.8) * Math.max(0, 1 - back / (home + 16)) ** 0.45, dir, 0.85);
      }
      const flash = Math.max(0, 1 - back / 60);
      const held = hears && back > home && x < wx + 4 ? 0.62 * loud : 0;
      const key = `${wx} ${wy}`;
      known.set(key, Math.max(known.get(key) ?? 0, flash * loud, held));
    }));
  }
  for (const [at, a] of known) { const [wx, wy] = at.split(' ').map(Number); lit(c, wx, wy, 3, NIGHT.echo, a * 1.2); }
}

// ---- The record ----------------------------------------------------------------

/** A little brown bat's face, `who`: 0 as it is, 1 eyes covered, 2 ears plugged, 3 mouth tied. */
function face(c: Ctx, x: number, y: number, k: number, who: number, on: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.lineCap = 'round';
  if (who !== 3) for (const [r, a] of [[20.5, 0.9], [24.5, 0.55]]) {
    c.strokeStyle = fade(NIGHT.call, a * (on ? 1 : 0.6));
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(0, 4, r - 3, Math.PI / 2 - 0.55, Math.PI / 2 + 0.55);
    c.stroke();
  }
  // Wings half open behind the head.
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.beginPath();
    c.moveTo(7, 6);
    c.quadraticCurveTo(15, 0, 25, -13);
    c.quadraticCurveTo(35, -7, 41, 9);
    c.quadraticCurveTo(35, 5, 30, 12);
    c.quadraticCurveTo(24, 6, 18, 13);
    c.quadraticCurveTo(12, 9, 7, 13);
    c.closePath();
    c.fillStyle = ramp(c, 6, 0, 41, 0, [[0, '#3a2b57'], [1, '#6d5792']]);
    c.fill();
    c.strokeStyle = '#a48cc6';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(12, 3);
    c.lineTo(25, -13);
    c.quadraticCurveTo(35, -7, 41, 9);
    c.moveTo(25, -13);
    c.quadraticCurveTo(29, -2, 30, 12);
    c.moveTo(25, -13);
    c.quadraticCurveTo(21, 0, 18, 13);
    c.moveTo(25, -13);
    c.lineTo(25.5, -17);
    c.stroke();
    c.restore();
  }
  const fur = ramp(c, 0, -14, 0, 14, [[0, '#a08abd'], [0.55, '#6d5887'], [1, '#4a3b60']]);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.beginPath();
    c.moveTo(4, -9);
    c.bezierCurveTo(5, -18, 11, -24, 15.5, -22.5);
    c.bezierCurveTo(21, -19, 19, -7, 12.5, 0);
    c.closePath();
    c.fillStyle = '#7d6699';
    c.fill();
    c.beginPath();
    c.moveTo(7.5, -8);
    c.bezierCurveTo(8.5, -15, 12, -20, 14.8, -19.4);
    c.bezierCurveTo(18, -16, 16, -8, 12.4, -3.5);
    c.closePath();
    c.fillStyle = '#d3a0b8';
    c.fill();
    // The narrow flap that stands in the ear.
    c.strokeStyle = '#8b6f9c';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(10.6, -5);
    c.quadraticCurveTo(10.4, -10, 12.6, -13.5);
    c.stroke();
    if (who === 2) {
      c.fillStyle = ramp(c, 0, -14, 0, -4, [[0, '#ffe2a2'], [1, '#d99a3c']]);
      c.beginPath();
      c.ellipse(12.4, -9.8, 4.6, 5.4, 0.45, 0, 7);
      c.fill();
    }
    c.restore();
  }
  c.fillStyle = fur;
  c.beginPath();
  // Fur: a broad round head with a ruffled edge.
  for (let i = 0; i <= 44; i++) {
    const t = (i / 44) * 2 * Math.PI;
    const q = 1 + (i % 2 ? 0.022 : -0.012);
    c.lineTo(15 * q * Math.sin(t), -0.5 + (12.6 + (Math.cos(t) < 0 ? 0 : -0.6)) * q * -Math.cos(t));
  }
  c.closePath();
  c.fill();
  // A short dark muzzle with a small nose at the front of it.
  c.fillStyle = '#54426b';
  c.beginPath();
  c.ellipse(0, 5.6, 6.6, 5, 0, 0, 7);
  c.fill();
  c.fillStyle = '#231731';
  c.beginPath();
  c.moveTo(-2.9, 2.2);
  c.quadraticCurveTo(0, 0.6, 2.9, 2.2);
  c.quadraticCurveTo(2.4, 4.8, 0, 5);
  c.quadraticCurveTo(-2.4, 4.8, -2.9, 2.2);
  c.fill();
  if (who !== 3) {
    c.fillStyle = '#e58aa6';
    c.beginPath();
    c.ellipse(0, 8.2, 3.8, 1.9, 0, 0, 7);
    c.fill();
  } else {
    // Thread, wound round the muzzle and knotted.
    c.strokeStyle = '#ffe9c4';
    c.lineWidth = 1.5;
    for (const yy of [6.4, 8.6]) { c.beginPath(); c.moveTo(-7.6, yy - 1.6); c.quadraticCurveTo(0, yy + 2, 7.6, yy - 1.6); c.stroke(); }
    c.beginPath();
    c.moveTo(0, 9); c.quadraticCurveTo(-5, 11, -6, 16); c.moveTo(0, 9); c.quadraticCurveTo(5, 11, 6, 16);
    c.stroke();
  }
  if (who === 1) {
    c.fillStyle = ramp(c, 0, -7, 0, 1, [[0, '#fff3da'], [1, '#d5c3ae']]);
    c.beginPath();
    c.moveTo(-15, -6.5); c.quadraticCurveTo(0, -9, 15, -6.5); c.lineTo(15.2, 0); c.quadraticCurveTo(0, 1.6, -15.2, 0);
    c.fill();
  } else for (const s of [-1, 1]) {
    c.fillStyle = '#140d1e';
    c.beginPath(); c.arc(s * 7.4, -2.8, 1.9, 0, 7); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(s * 7.4 + 0.6, -3.5, 0.7, 0, 7); c.fill();
  }
  c.restore();
}

/** One bat's results so far: how many flights are over, and which. */
export interface Tally { flights: readonly Flight[]; flown: number }

/** The strip under the room: each bat's head over its dots, a column a flight and a dot a row of wires. */
export function paintRecord(c: Ctx, s: Stage, tallies: readonly Tally[], now: number): void {
  s.still(c, 'heads', (p) => {
    p.fillStyle = ramp(p, 0, ROOM, 0, H, [[0, '#120a26'], [1, '#1c1238']]);
    p.fillRect(0, ROOM, W, H - ROOM);
    p.fillStyle = mix('#6f55a8', '#b48ce0', 0.4, 0.17);
    p.beginPath();
    p.roundRect(now * 98 + 6, ROOM + 6, 94, H - ROOM - 12, 7);
    p.fill();
    for (let i = 0; i < 4; i++) face(p, 53 + i * 98, ROOM + 36, 1.08, i, i === now);
  }, { key: now, box: [0, ROOM, W, H - ROOM] });
  tallies.forEach((t, i) => {
    for (let k = 0; k < 20; k++) for (let r = 0; r < 3; r++) {
      const done = k < t.flown;
      const hit = done && t.flights[k].hits[r] !== null;
      c.fillStyle = hit ? NIGHT.hit : fade('#cdbfe8', done ? 0.5 : 0.16);
      c.beginPath();
      c.arc(53 + i * 98 + (k - 9.5) * 4.2, ROOM + 84 + r * 5, hit ? 2 : 1, 0, 7);
      c.fill();
    }
  });
}
