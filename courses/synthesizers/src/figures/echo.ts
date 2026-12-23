// Lesson 8, Echoes on purpose: a clap and a wall. Sound goes about 343 meters
// a second, so the echo of a clap comes back after twice the distance; under
// about a twentieth of a second the ear hears it as part of the clap.
//
// For: working out that an echo is only a delay, set by the distance there and
// back, and that a short enough one is not heard as an echo at all.
// A marquee, with no guess: the clap goes out to the wall and back above, and
// lands on the line of time below. The distances and times are to scale.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { sounder } from '../audio/tone';
import { figure, slider } from './kit';
import { beam, LIT, LOOK, TONE } from './look';
import { clapper } from './scene-art';

const W = 400;
const H = 346;
/** The hands, the ground, and the scale of the scene: 100 meters across it. */
const HANDS = 62;
const GROUND = 158;
const PER_M = 3.05;
/** The line of time under the scene: its middle, and seconds across it. */
const LINE = 262;
const SPAN = 0.6;
const T0 = 28;
const tx = (s: number) => T0 + (s / SPAN) * (382 - T0);
/** The motion is this many times slower than sound. */
const SLOW = 7;
/** The speed of sound in air at about 20 °C, metres a second. */
export const SOUND = 343;
/** Below this gap the ear fuses an echo with the sound that made it (seconds; it varies with the sound, 30 to 50 ms for a clap). */
export const FUSE = 0.05;

/** The gap before a wall `metres` (meters) away sends a clap back. */
export const echoDelay = (metres: number) => (2 * metres) / SOUND;

/** A clap as a wave, `s` seconds after it: sharp, and gone in about a fiftieth of a second. Drawn, not measured. */
const burst = (s: number) => (s < 0 ? 0 : Math.exp(-s / 0.009) * Math.sin(2 * Math.PI * 110 * s + 1.2 * Math.sin(2 * Math.PI * 47 * s)));

export const echoFigure = figure(['separate'], (ctx, t) => {
  let metres = 3;
  // How long ago the clap was, in the scene.
  let now = 0;
  const art = stage(W, H, draw, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);

  function draw(c: Ctx): void {
    const wallX = HANDS + metres * PER_M;
    const gap = echoDelay(metres);
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.5, '#1a1630'], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
      glow(s, 60, 120, 150, '#5b45a8', 0.32);
      s.fillStyle = ramp(s, 0, GROUND, 0, GROUND + 26, [[0, '#3a2f63'], [1, fade('#241d3d', 0)]]);
      s.fillRect(0, GROUND, W, 26);
      s.strokeStyle = fade(TONE.pale, 0.5);
      s.lineWidth = 1.1;
      s.beginPath();
      s.moveTo(0, GROUND);
      s.lineTo(W, GROUND);
      for (const m of [0, 20, 40, 60, 80, 100]) { const x = HANDS + m * PER_M; s.moveTo(x, GROUND); s.lineTo(x, GROUND + 5); }
      s.stroke();
    });
    // The wall, with the light of the scene on the face the sound meets.
    c.fillStyle = ramp(c, wallX, 0, wallX + 46, 0, [[0, '#8f7fc4'], [0.14, '#574a86'], [1, '#2a2348']]);
    c.fillRect(wallX, 40, W - wallX, GROUND - 40);
    c.strokeStyle = fade('#14111f', 0.4);
    c.lineWidth = 1;
    c.beginPath();
    for (let y = 52, i = 0; y < GROUND; y += 12, i++) {
      c.moveTo(wallX, y); c.lineTo(W, y);
      for (let x = wallX + (i % 2 ? 11 : 22); x < W; x += 22) { c.moveTo(x, y); c.lineTo(x, y + 12); }
    }
    c.stroke();
    const [hx, hy] = clapper(c, HANDS - 21, GROUND, 82);
    // The clap spreads from the hands; its echo spreads as if from as far behind the wall.
    c.save();
    c.beginPath();
    c.rect(0, 0, wallX, GROUND);
    c.clip();
    const far = 2 * wallX - hx;
    const front = (from: number, r: number, color: string, on: number) => {
      if (r <= 1 || on <= 0) return;
      c.beginPath();
      c.arc(from, hy, r, from === hx ? -0.62 : Math.PI - 0.62, from === hx ? 0.62 : Math.PI + 0.62);
      beam(c, color, 3, on);
    };
    const r = now * SOUND * PER_M;
    const width = wallX - hx;
    // Where each front has been, faint, then where it is.
    for (const [lag, on] of [[24, 0.12], [16, 0.22], [8, 0.4], [0, 1]] as const) {
      const at = r - lag;
      front(hx, at, LIT.wave, on);
      if (at > width && at < 2 * width + 30) front(far, at, LIT.time, on * 0.85);
    }
    c.restore();
    // The line of time: what reaches your ears, the clap and then its echo at about half the size.
    const heard = (s: number) => burst(s) + 0.5 * burst(s - gap);
    const part = (from: number, to: number, color: string) => {
      c.beginPath();
      for (let s = from; s < to; s += SPAN / 1200) c.lineTo(tx(s), LINE - 34 * heard(s));
      beam(c, color, 1.9);
    };
    const end = (382 - T0) / (tx(1) - T0) + 0.002;
    part((18 - T0) / (tx(1) - T0), Math.min(gap, end), LIT.wave);
    part(gap, Math.min(gap + 0.055, end), LIT.time);
    part(gap + 0.055, end, LIT.wave);
    if (now > 0 && now < SPAN) {
      c.strokeStyle = fade(TONE.cream, 0.75);
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(tx(now), LINE - 38);
      c.lineTo(tx(now), LINE + 38);
      c.stroke();
    }
  }
  const sound = sounder(ctx, (ac, out) => {
    // A clap a second: a burst of noise, and the wall's copy of it.
    const noise = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.008));
    const delay = ac.createDelay(1);
    const wall = ac.createGain();
    wall.gain.value = 0.5;
    delay.connect(wall).connect(out);
    const set = () => delay.delayTime.setValueAtTime(echoDelay(metres), ac.currentTime);
    set();
    const sources: AudioBufferSourceNode[] = [];
    let next = ac.currentTime + 0.05;
    const timer = setInterval(() => {
      while (next < ac.currentTime + 0.3) {
        const src = ac.createBufferSource();
        src.buffer = noise;
        src.connect(out);
        src.connect(delay);
        src.start(next);
        sources.push(src);
        if (sources.length > 8) sources.shift();
        next += 1;
      }
    }, 100);
    return { update: set, stop: () => { clearInterval(timer); sources.forEach((s) => s.stop()); } };
  }, 'Clap');
  // The clap keeps going out while the reader moves the wall, or while it can be heard.
  const flow = stir(art.node, ctx, (dt) => {
    // As the motion dies away it comes to rest with the echo on its way back.
    if (dt < 0.002 && !sound.playing) now = echoDelay(metres) * 0.8;
    else now += Math.max(0, dt) / SLOW;
    if (now > Math.min(SPAN, echoDelay(metres) + 0.12)) now = 0;
    art.flow();
    if (sound.playing) flow.wake();
  }, 5);
  sound.button.addEventListener('click', () => { now = 0; flow.wake(); });

  const { cream, pale } = LOOK;
  const paint = () => {
    const gap = echoDelay(metres);
    const wallX = HANDS + metres * PER_M;
    const ms = Math.round(gap * 1000);
    const late = tx(gap) > 210;
    const two = gap >= FUSE;
    // Left to rest, the scene shows the echo on its way back.
    if (!flow.wake()) now = gap * 0.8;
    redraw(g,
      pale(18, 24, 'you (not to scale)'),
      ...(wallX < 300
        ? [cream(wallX + 14, 66, `the wall, ${metres} m away`, { edge: '#322a55' })]
        : [cream(wallX - 10, 45, `the wall, ${metres} m away`, { anchor: 'end' })]),
      ...[20, 40, 60, 80].map((m) => pale(HANDS + m * PER_M, GROUND + 18, `${m} m`, { anchor: 'middle' })),
      pale(HANDS + 100 * PER_M, GROUND + 18, '100 m', { anchor: 'middle' }),
      pale(18, GROUND + 18, `${SLOW}× slower`),
      cream(18, 200, 'What you hear', { color: LIT.wave }),
      // Anything inside this window is heard as part of the clap.
      svg('rect', { x: tx(0), y: LINE - 38, width: tx(FUSE) - tx(0), height: 76, fill: TONE.cream, opacity: 0.12 }),
      svg('path', { d: `M${tx(FUSE)},${LINE - 38}v76`, stroke: TONE.cream, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }),
      pale(tx(0), LINE + 52, 'heard as one, up to 50 ms'),
      svg('path', { d: `M${tx(0)},${LINE + 60}H${tx(SPAN)}${[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((s) => `M${tx(s).toFixed(1)},${LINE + 60}v4`).join('')}`, stroke: TONE.pale, 'stroke-width': 1.2 }),
      pale(tx(0), LINE + 76, '0'),
      ...[0.2, 0.4].map((s) => pale(tx(s), LINE + 76, `${s * 1000}`, { anchor: 'middle' })),
      pale(382, LINE + 76, '600 ms', { anchor: 'end' }),
      cream(late ? tx(gap) + 14 : tx(gap) + 26, LINE - 43, `${two ? 'the echo' : 'inside the clap'}, ${ms} ms`, { anchor: late ? 'end' : 'start', color: two ? LIT.time : TONE.cream }),
    );
    art.paint();
    f.readout.textContent = gap < FUSE
      ? `The echo is back in ${ms} ms, too soon to hear apart: it fuses with the clap and only colors it. That is why a small room sounds “live” but has no echo.`
      : `${ms} ms is long enough to hear two claps. ${gap < 0.15 ? 'A gap like this, up to about a tenth of a second or so, is the slapback of a 1950s rockabilly record.' : 'A long gap like this is a canyon, or a tape echo set to a long delay.'}`;
    sound.update();
    if (gap >= FUSE * 1.2) t.done();
  };
  const s = slider('Distance to the wall', 1, 100, 1, metres, (v) => `${v} m`, (v) => { metres = v; now = 0; paint(); }, 'time');
  f.controls.append(s.node, sound.button);
  paint();
  return f.node;
});
