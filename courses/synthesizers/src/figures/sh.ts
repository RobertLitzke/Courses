// Lesson 13, The computer that burbles: sample and hold. A clock ticks; at
// each tick the circuit takes the noise's value and holds it until the next.
// A slow clock gives a few big random steps; a fast one hugs the noise. The
// staircase is sent to a resonant filter's cutoff, so each step is a blip.
//
// For: working out that a held random value becomes a held filter setting, so
// the clock's speed decides whether you hear blips or a gargle.
// A marquee: the noise and the staircase above, and below, the filter the
// staircase moves and what it lets out, on one dark ground.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { sounder } from '../audio/tone';
import { Rng } from '../core/rng';
import { figure, hz, slider } from './kit';
import { beam, LIT, LOOK, TONE } from './look';
import { spectrum } from './vowel-art';

const W = 400;
const H = 342;
const X0 = 18;
const X1 = 382;
const MID = 92;
const AMP = 47;
/** The spectrum below: its floor, the height of the first harmonic, and its highest frequency. */
const BASE = 312;
const TALL = 50;
const FMAX = 4000;
const F0 = 110;
const xOf = (f: number) => X0 + ((X1 - X0) * f) / FMAX;
/** Noise points across the window: one bar. */
const N = 512;

/** One bar of noise, fixed so the picture is the same every time: lightly smoothed, so it can be drawn. */
const NOISE: number[] = (() => {
  const rng = new Rng(0x5348);
  const raw = Array.from({ length: N }, () => rng.next() * 2 - 1);
  return raw.map((_, i) => (raw[i] + raw[(i + 1) % N] + raw[(i + 2) % N]) / 2.2);
})();

/** The held value at position `i` of the bar, with `ticks` clock ticks in the bar. */
export function held(i: number, ticks: number): number {
  const step = N / ticks;
  return NOISE[Math.floor(Math.floor(i / step) * step)];
}

/** The filter's cutoff for a held value: 800 Hz, two octaves either way. */
export const cutoffAt = (v: number) => 800 * Math.pow(2, v * 2);

/** What a low-pass with its resonance at 12 dB does to a frequency (the one the reader hears). */
export function lowpass(f: number, fc: number): number {
  const r = f / fc;
  const q = Math.pow(10, 12 / 20);
  return 1 / Math.hypot(1 - r * r, r / q);
}

const CLOCKS = [2, 4, 8, 16, 32, 64];

export const shFigure = figure(['fast'], (ctx, t) => {
  const art = stage(W, H, draw, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  const live = svg('g');
  art.svg.append(g, live);
  /** Where the bar has got to, 0 to 1, and the sound's own clock while it plays. */
  let at = 0.36;
  let clock: (() => number) | null = null;
  let pick = 2;
  const ticks = () => CLOCKS[pick];
  const BAR = 2; // seconds

  const sound = sounder(ctx, (ac, out) => {
    // A saw on A2 through a resonant low-pass whose cutoff follows the staircase.
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 110;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 12;
    filter.frequency.value = 800;
    const level = ac.createGain();
    level.gain.value = 0.5;
    osc.connect(filter).connect(level).connect(out);
    osc.start();
    let next = ac.currentTime + 0.05;
    let tick = 0;
    let from = next;
    let left = 0;
    clock = () => left + Math.max(0, ac.currentTime - from) / BAR;
    const timer = setInterval(() => {
      while (next < ac.currentTime + 0.25) {
        const v = held(Math.floor(((tick % ticks()) / ticks()) * N), ticks());
        filter.frequency.setValueAtTime(cutoffAt(v), next);
        tick++;
        next += BAR / ticks();
      }
    }, 50);
    return {
      // A new clock speed starts counting from its own ticks: line the picture up with them.
      update: () => { from = next; left = (tick % ticks()) / ticks(); },
      stop: () => { clock = null; clearInterval(timer); osc.stop(); },
    };
  }, 'Hear it on a filter');

  const x = (i: number) => X0 + (i / N) * (X1 - X0);
  const heldNow = () => held(Math.min(N - 1, Math.floor(at * N)), ticks());
  const stairs = (c: Ctx, from: number, to: number) => {
    c.beginPath();
    for (let i = from; i < to; i++) {
      const y = MID - held(i, ticks()) * AMP;
      c.lineTo(x(i), y);
      c.lineTo(x(i + 1), y);
    }
  };
  function draw(c: Ctx): void {
    const k = ticks();
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.55, '#17142a'], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
      glow(s, 200, 95, 210, '#5b45a8', 0.2);
      s.strokeStyle = fade(TONE.pale, 0.12);
      s.lineWidth = 0.8;
      s.beginPath();
      s.moveTo(X0, MID); s.lineTo(X1, MID);
      for (const v of [1000, 2000, 3000]) { s.moveTo(xOf(v), BASE - 100); s.lineTo(xOf(v), BASE); }
      s.stroke();
      s.beginPath();
      NOISE.forEach((v, i) => s.lineTo(x(i), MID - v * AMP));
      s.strokeStyle = fade(TONE.pale, 0.5);
      s.lineWidth = 0.9;
      s.stroke();
    });
    const here = Math.min(N - 1, Math.floor(at * N));
    stairs(c, here, N); beam(c, LIT.filter, 1.8, 0.45);
    stairs(c, 0, here + 1); beam(c, LIT.filter, 2, 0.85);
    // The clock's ticks, each with the point of noise it took.
    for (let j = 0; j < k; j++) {
      const i = Math.floor((j * N) / k);
      const done = i <= here;
      c.beginPath(); c.moveTo(x(i), 150); c.lineTo(x(i), 160);
      beam(c, LIT.time, 1.6, done ? 0.8 : 0.35);
      if (k > 32) continue;
      c.beginPath(); c.arc(x(i), MID - held(i, k) * AMP, 2.8, 0, 7);
      c.fillStyle = done ? '#ffffff' : fade('#ffffff', 0.45);
      c.fill();
    }
    // Now, and the value held now, which is where the filter stands below.
    const v = heldNow();
    c.strokeStyle = fade(TONE.cream, 0.7);
    c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x(at * N), 38); c.lineTo(x(at * N), 162); c.stroke();
    glow(c, x(at * N), MID - v * AMP, 15, LIT.filter, 0.8);
    const fc = cutoffAt(v);
    const tall = (amp: number) => Math.sqrt(amp) * TALL;
    const curve = Array.from({ length: 183 }, (_, i): [number, number] => { const px = X0 + i * 2; return [px, BASE - tall(lowpass(((px - X0) / (X1 - X0)) * FMAX, fc))]; });
    const lines = Array.from({ length: Math.floor(FMAX / F0) }, (_, i) => ({ x: xOf((i + 1) * F0), full: tall(1 / (i + 1)), out: tall(lowpass((i + 1) * F0, fc) / (i + 1)) }));
    spectrum(c, lines, curve, BASE, BASE - 106);
  }
  /** The words that follow the moment: only touched when the held value changes. */
  let shown = NaN;
  const follow = () => {
    const fc = cutoffAt(heldNow());
    if (fc === shown) return;
    shown = fc;
    // A high cutoff has room for its name under its own wide peak; a low one has it to the right, clear of the slope.
    const under = fc >= 1800;
    redraw(live, LOOK.cream(under ? xOf(fc * 0.96) : xOf(fc * 1.13) + 9, under ? BASE - 56 : BASE - 90, `cutoff ${hz(fc)}`, { color: LIT.filter, anchor: under ? 'middle' : 'start', edge: '#1c1733' }));
  };
  // The bar runs while the reader changes the clock, or while it can be heard.
  const flow = stir(art.node, ctx, (dt) => {
    at = (clock ? clock() : at + Math.max(0, dt) / BAR) % 1;
    follow();
    art.flow();
    if (sound.playing) flow.wake();
  }, 4);
  sound.button.addEventListener('click', () => flow.wake());

  const { cream, pale } = LOOK;
  const paint = () => {
    const k = ticks();
    redraw(g,
      cream(X0, 24, 'Held value', { color: LIT.filter }),
      pale(X1, 24, 'gray: the noise it is taken from', { anchor: 'end' }),
      cream(X0, 177, `Clock: ${k} ticks a bar`, { color: LIT.time }),
      pale(X1, 177, 'one bar, 2 s', { anchor: 'end' }),
      cream(X0, 201, 'The filter it moves', { color: LIT.filter }),
      pale(X0, BASE + 16, '0'),
      ...[1000, 2000, 3000].map((v) => pale(xOf(v), BASE + 16, hz(v), { anchor: 'middle' })),
      pale(X1, BASE + 16, hz(FMAX), { anchor: 'end' }),
      pale(X1, 201, 'orange: a saw’s harmonics', { anchor: 'end' }),
    );
    shown = NaN;
    follow();
    art.paint();
    flow.wake();
    f.readout.textContent = k <= 4
      ? `${k} ticks a bar: a few big, slow random steps. On a filter, each is a new vowel held for a while.`
      : k === 8
        ? '8 ticks a bar: a new random value every eighth note. On a filter this is a slow burble; the film computers ticked twice as fast.'
        : k === 16
        ? '16 ticks a bar: a new random value every sixteenth note. On a filter this is the classic burble of a film computer.'
        : `${k} ticks a bar: the steps are so close together that the staircase follows the noise itself, and the sound turns to a gargle.`;
    if (k >= 32) t.done();
  };
  const s = slider('Clock', 0, CLOCKS.length - 1, 1, pick, (v) => `${CLOCKS[v]} a bar`, (v) => { pick = v; sound.update(); paint(); }, 'filter');
  f.controls.append(s.node, sound.button);
  paint();
  return f.node;
});
