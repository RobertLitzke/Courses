// Branch lesson S1, Sabine's lecture hall: Sabine's law made playable. A room's
// size and what its surfaces are made of give its reverberation time; the
// figure draws the room's answer to one clap (its impulse response, the same
// one the synth's reverb uses) and plays a clap in it.
//
// For: working out why size and softness set how long a room rings: a sound
// goes further between bounces in a big room, and a soft wall takes more of it
// at each one.
// A marquee: the room in section with one path of the clap through it above,
// fading a little at every wall, and the decay it makes below. The room always
// fills the frame, so the person in it shows the scale.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { sounder } from '../audio/tone';
import { impulse, REVERB, sabine } from '../core/reverb';
import { choices, figure, slider } from './kit';
import { beam, LIT, LOOK, TONE } from './look';
import { clapper, roomShell, type Surface } from './scene-art';

const W = 400;
const H = 346;
const X0 = 48;
const X1 = 382;
const Y = 318;
const TALL = 96;
/** The room's inside, twice as long as it is high. */
const ROOM = { x: 28, y: 37, w: 232, h: 116 };
const SHOWN = 4;
/** Rooms, by volume in cubic metres. */
const ROOMS = [
  { name: 'a bathroom', v: 15 },
  { name: 'a classroom', v: 250 },
  { name: 'a lecture hall', v: 2000 },
  { name: 'a concert hall', v: 18000 },
  { name: 'a cathedral', v: 60000 },
];
/** How much of the sound a surface soaks up at each bounce (its absorption coefficient). */
const SURFACES: { name: string; a: number; face: Surface }[] = [
  { name: 'Tile and plaster', a: 0.03, face: 'tile' },
  { name: 'Wood', a: 0.1, face: 'wood' },
  { name: 'Seats and people', a: 0.3, face: 'seats' },
  { name: 'Curtains and cushions', a: 0.6, face: 'cushions' },
];

/** A room's surface area, from its volume, if it were a box twice as long as it is wide and high. */
const area = (v: number) => {
  const side = Math.cbrt(v / 2);
  // Floor and ceiling, two long walls (each 2 × side²), and two end walls (each side²).
  return 10 * side * side;
};

/** Bounces before a sound is 60 dB down, if every one takes a share `a` as Sabine's law has it, and the meters between them. */
export const bounces = (a: number) => Math.log(1e6) / a;
export const between = (v: number) => (4 * v) / area(v);

export const roomFigure = figure(['room-sabine'], (ctx, t) => {
  const art = stage(W, H, draw, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  let room = 2;
  let surface = 2;
  const times = new Set<string>();
  /** Sabine's time, and the time the figure can play: 8 seconds at most. */
  const law = () => sabine(ROOMS[room].v, area(ROOMS[room].v) * SURFACES[surface].a);
  const seconds = () => Math.min(8, Math.max(0.15, law()));

  const sound = sounder(ctx, (ac, out) => {
    let src: AudioBufferSourceNode | null = null;
    const level = ac.createGain();
    level.gain.value = 0.6;
    level.connect(out);
    const make = () => {
      const ir = impulse(REVERB.room, seconds(), ac.sampleRate);
      // A clap every so often, with the room's answer.
      const len = Math.round(ac.sampleRate * Math.max(2, seconds() + 0.6));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      d.set(ir.subarray(0, len));
      let seed = 4;
      for (let i = 0; i < 400; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        d[i] += (seed / 2147483648 - 1) * 0.6 * (1 - i / 400);
      }
      src?.stop();
      src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(level);
      src.start();
    };
    make();
    return { update: make, stop: () => src?.stop() };
  }, 'Clap');

  /** One path of the clap through the room, wall to wall: its corners, and how far along each is. */
  const path = (from: readonly [number, number], n: number) => {
    let [px, py] = from;
    let [dx, dy] = [Math.cos(-0.52), Math.sin(-0.52)];
    const pts: [number, number, number][] = [[px, py, 0]];
    let gone = 0;
    for (let i = 0; i < n; i++) {
      const tx = dx > 0 ? (ROOM.x + ROOM.w - px) / dx : (ROOM.x - px) / dx;
      const ty = dy > 0 ? (ROOM.y + ROOM.h - py) / dy : (ROOM.y - py) / dy;
      const t = Math.min(tx, ty);
      px += dx * t;
      py += dy * t;
      gone += t;
      if (tx < ty) dx = -dx;
      else dy = -dy;
      pts.push([px, py, gone]);
    }
    return pts;
  };
  /** How much of the path the clap has run, 0 to 1. */
  let along = 1;
  function draw(c: Ctx): void {
    const { v } = ROOMS[room];
    const { a, face } = SURFACES[surface];
    const body = Math.min(104, (1.7 / Math.cbrt(v / 2)) * ROOM.h);
    const foot = ROOM.y + ROOM.h;
    art.still(c, 'room', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.55, '#17142a'], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
      glow(s, 150, 95, 200, '#5b45a8', 0.3);
      roomShell(s, ROOM.x, ROOM.y, ROOM.w, ROOM.h, face, body);
      s.strokeStyle = fade(TONE.pale, 0.2);
      s.lineWidth = 0.8;
      s.beginPath();
      for (const db of [0, 20, 40]) { const y = Y - ((60 - db) / 60) * TALL; s.moveTo(X0, y); s.lineTo(X1, y); }
      s.stroke();
    }, { key: `${room}-${surface}` });
    const stand = () => clapper(c, ROOM.x + Math.max(9, body * 0.24), foot, body);
    const hands = stand();
    // The path, losing the same share at every wall, until it is 60 dB down.
    const n = Math.round(bounces(a));
    const pts = path(hands, n);
    const reach = along * pts[pts.length - 1][2];
    c.save();
    c.beginPath();
    c.rect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
    c.clip();
    const thick = n > 100 ? 0.8 : n > 30 ? 1.2 : 1.7;
    for (let i = Math.min(n, pts.length - 1); i > 0; i--) {
      if (pts[i - 1][2] > reach) continue;
      const k = Math.min(1, (reach - pts[i - 1][2]) / (pts[i][2] - pts[i - 1][2]));
      const [p, q] = [pts[i - 1], pts[i]];
      const on = (1 - (i - 1) / n) ** 1.4;
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k);
      beam(c, LIT.time, thick, on * (n > 100 ? 0.32 : n > 30 ? 0.7 : 0.95));
      if (n <= 100 && k === 1) glow(c, q[0], q[1], 7, LIT.time, on * 0.9);
      if (k < 1) glow(c, p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 12, '#ffffff', 0.4 + 0.6 * on);
    }
    stand();
    glow(c, hands[0], hands[1], 9, '#ffffff', 0.8);
    c.restore();
    // The decay, in decibels, so an even fall is a straight line.
    const T = law();
    const rate = 2000;
    const ir = impulse(REVERB.room, T, rate);
    const cols = 167;
    const per = Math.round((SHOWN * rate) / cols);
    // The synth's gap before the tail grows with the time it rings; the first sound back in a real room takes one trip between walls.
    const late = Math.max(0, Math.round((0.012 + 0.006 * T - between(v) / 343) * rate));
    const env = Array.from({ length: cols }, (_, k) => {
      let m = 0;
      for (let i = k * per + late; i < Math.min(ir.length, (k + 1) * per + late); i++) m = Math.max(m, Math.abs(ir[i]));
      return m;
    });
    // The tail's start is 0 dB; the early reflections stand above it. Each column is
    // carried back to the start along the law's straight line, and the middle one taken.
    const back = env.map((m, k) => ({ m, t: (k * per) / rate })).filter((e) => e.m > 0 && e.t > 0.045 + 0.006 * T && e.t < 0.9 * T).map((e) => e.m * Math.pow(10, (3 * e.t) / T)).sort((p, q) => p - q);
    const peak = back[Math.floor(back.length / 2)] ?? Math.max(...env, 1e-9);
    const cw = (X1 - X0) / cols;
    const lit = (along * T) / SHOWN;
    env.forEach((m, k) => {
      const db = Math.max(-60, 20 * Math.log10(m / peak + 1e-9));
      const h = Math.min(TALL * 1.07, ((db + 60) / 60) * TALL);
      if (h < 0.4) return;
      c.fillStyle = fade(LIT.time, k / cols <= lit ? 0.9 : 0.25);
      c.fillRect(X0 + k * cw, Y - h, cw - 0.5, h);
    });
    c.strokeStyle = fade(TONE.pale, 0.8);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(X0, Y);
    c.lineTo(X1, Y);
    for (let s = 0; s <= SHOWN; s++) { const x = X0 + (s / SHOWN) * (X1 - X0); c.moveTo(x, Y); c.lineTo(x, Y + 4); }
    c.stroke();
  }
  // The clap runs its path once, each time the room changes or the reader claps: about 2 seconds, however long the room rings.
  const flow = stir(art.node, ctx, (dt) => {
    along = Math.min(1, along + Math.max(0, dt) / 2);
    art.flow();
    if (sound.playing || along < 1) {
      if (along >= 1 && sound.playing) return;
      flow.wake();
    }
  });
  const clap = () => { along = flow.wake() ? 0 : 1; };
  sound.button.addEventListener('click', clap);

  const { cream, pale } = LOOK;
  const secs = (t: number) => `${t.toFixed(t < 1 ? 2 : t < 10 ? 1 : 0)} s`;
  const paint = () => {
    const T = law();
    const { v, name } = ROOMS[room];
    const { a, name: walls } = SURFACES[surface];
    const x60 = X0 + (Math.min(T, SHOWN) / SHOWN) * (X1 - X0);
    const side = 282;
    const half = T > SHOWN * 0.55;
    redraw(g,
      cream(18, 19, `${name[0].toUpperCase()}${name.slice(1)}, ${v.toLocaleString('en-US')} m³, ${walls.toLowerCase()}`),
      cream(side, 45, `${a * 100}%`, { as: 'figure' }),
      pale(side, 61, 'of the sound lost'),
      pale(side, 75, 'at each bounce'),
      cream(side, 103, `${between(v).toFixed(between(v) < 10 ? 1 : 0)} m`, { as: 'title' }),
      pale(side, 118, 'between bounces'),
      cream(side, 144, `about ${Math.round(bounces(a))}`, { as: 'title' }),
      pale(side, 158, 'bounces to 60 dB,'),
      pale(side, 171, 'by Sabine’s law'),
      cream(18, 192, 'What is left of one clap', { color: LIT.time }),
      ...[0, 20, 40, 60].map((db) => pale(X0 - 6, Y - ((60 - db) / 60) * TALL + 4, db ? `−${db}` : '0 dB', { anchor: 'end' })),
      ...[0, 1, 2, 3, 4].map((s) => pale(X0 + (s / SHOWN) * (X1 - X0), Y + 18, `${s} s`, { anchor: s === 4 ? 'end' : 'middle' })),
      ...(T <= SHOWN ? [svg('path', { d: `M${x60.toFixed(1)},${Y - TALL + 8}V${Y}`, stroke: TONE.cream, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' })] : []),
      cream(half ? Math.min(X1, T > SHOWN ? X1 : x60 - 7) : x60 + 7, T > SHOWN ? 192 : Y - TALL + 18, T > SHOWN ? `60 dB down at ${secs(T)}, off the chart` : `60 dB down at ${secs(T)}`, { anchor: half ? 'end' : 'start', edge: '#1c1733' }),
    );
    clap();
    art.paint();
    f.readout.textContent = `Sabine: 0.161 × ${ROOMS[room].v.toLocaleString('en-US')} m³ ÷ ${Math.round(area(ROOMS[room].v) * SURFACES[surface].a).toLocaleString('en-US')} m² of absorption = ${secs(T)}.` +
      (T < 0.6 ? ` Dry: good for speech.${a >= 0.6 ? ' In a room this soft the law runs long: the real time is shorter still.' : ''}` : T > 2.5 ? `${T > 15 ? ' Longer than any real hall rings, because people and the air itself soak up sound too.' : ' Long: words blur, organs and choirs sound grand.'}${T > 8 ? ' The clap you hear is cut to 8 s.' : ''}` : ' In between: good for music.');
    sound.update();
    times.add(T < 0.6 ? 'short' : T > 2.5 ? 'long' : 'mid');
    if (times.has('short') && times.has('long')) t.done();
  };
  const sr = slider('Room', 0, ROOMS.length - 1, 1, room, (v) => ROOMS[v].name, (v) => { room = v; paint(); }, 'time');
  const pick = choices(SURFACES.map((s) => s.name), (i) => { surface = i; paint(); });
  f.controls.append(sr.node, pick.node, sound.button);
  pick.pick(surface);
  return f.node;
});
