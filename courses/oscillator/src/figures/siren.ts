// Lesson 4, the course's marquee: a slow 555 wired into pin 5 of one that
// plays, so one circuit turns the other's knob.
//
// For: hearing and seeing that the slow wave's shape becomes the shape of the
// pitch (a square jumps, a ramp slides) and that the resistor between them
// sets how far. One signal, followed down the screen: the two chips and the
// violet wire between them, the voltage on that wire, the note it makes, and
// the wave from the speaker, packed tight where the note is high. A line runs
// along all three in time with the sound while it plays.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, stir, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { RATE, speaker } from '../audio';
import { hz, ohms, sirenCv, sirenPitch, sirenSound, timing, VCC, type Tap } from '../circuit';
import { figure, pick, slider } from './kit';
import { beam, LIT, LOOK, PALE } from './look';
import { siren, slowAt, swing } from './voltage';

const W = 400;
const H = 344;
const X0 = 46;
const X1 = 388;
/** The voltage on the wire, 0 to 9 V, and the note, 110 to 1760 Hz, an octave to a step. */
const VOLTS = { y: 128, h: 66 };
const NOTE = { y: 214, h: 66 };
const WAVE = { y: 306, tall: 9 };
const yV = (v: number) => VOLTS.y + VOLTS.h * (1 - v / VCC);
const yN = (f: number) => NOTE.y + NOTE.h * (1 - Math.log2(f / 110) / 4);
/** The chips on the board: the slow one, the resistor between them, the one that plays. */
const SLOW = { x: 40, y: 34, w: 84, h: 44 };
const FAST_CHIP = { x: 226, y: 34, w: 84, h: 44 };
const WIRE = SLOW.y + 24;

type SirenOptions = {
  target?: { from: Tap; r2: number; rm: number; name: string };
}

/** A 555 in its eight-pin case, seen from above, its notch at the left. */
function dip(c: Ctx, b: typeof SLOW, lit: string): void {
  glow(c, b.x + b.w / 2, b.y + b.h / 2, 80, lit, 0.16, 0.7);
  for (let i = 0; i < 4; i++) for (const y of [b.y - 7, b.y + b.h]) {
    c.fillStyle = ramp(c, 0, y, 0, y + 7, [[0, '#d9dbe8'], [1, '#8d90a6']]);
    c.fillRect(b.x + 9 + i * 19, y, 8, 7);
  }
  c.fillStyle = ramp(c, 0, b.y, 0, b.y + b.h, [[0, '#3a3650'], [0.12, '#282539'], [1, '#191726']]);
  c.beginPath();
  c.roundRect(b.x, b.y, b.w, b.h, 4);
  c.fill();
  c.strokeStyle = fade('#8f8ab5', 0.5);
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = '#100f1a';
  c.beginPath();
  c.arc(b.x, b.y + b.h / 2, 6, -Math.PI / 2, Math.PI / 2);
  c.fill();
}

export const sirenFigure = figure<SirenOptions>(['both', 'match'], (ctx, t, o) => {
  const target = o?.target;
  let from: Tap = 'out';
  let r2 = 47e3;
  let rm = 4.7e3;
  const tried = new Set<Tap>();
  /** Two cycles of the slow 555: the volts on pin 5 and the note, sampled across the screen. */
  const N = 342;
  let cvs: number[] = [];
  let notes: number[] = [];
  let period = 1;
  /** Where the sound has got to, seconds, and whether it is playing. */
  let at = 0;
  let playing = false;

  const art = stage(W, H, draw, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);

  function draw(c: Ctx): void {
    const x = (i: number) => X0 + (i / (N - 1)) * (X1 - X0);
    const here = Math.round((at / (2 * period)) * (N - 1)) % N;
    const now = playing ? cvs[here] : cvs[0];
    art.still(c, 'ground', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.4, '#17142a'], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
      glow(s, 170, 60, 190, '#5b45a8', 0.22, 0.6);
      s.strokeStyle = fade(PALE, 0.16);
      s.lineWidth = 0.8;
      s.beginPath();
      for (const v of [3, 6]) { s.moveTo(X0, yV(v)); s.lineTo(X1, yV(v)); }
      for (const n of [220, 440, 880]) { s.moveTo(X0, yN(n)); s.lineTo(X1, yN(n)); }
      s.stroke();
      s.strokeStyle = fade(PALE, 0.5);
      s.beginPath();
      for (const b of [VOLTS, NOTE]) { s.moveTo(X0, b.y); s.lineTo(X0, b.y + b.h); s.lineTo(X1, b.y + b.h); }
      s.stroke();
      // The speaker's cone, and the plain wire to it.
      s.strokeStyle = fade(LIT.out, 0.6);
      s.lineWidth = 2;
      s.beginPath();
      s.moveTo(FAST_CHIP.x + FAST_CHIP.w, WIRE); s.lineTo(340, WIRE);
      s.stroke();
      s.fillStyle = ramp(s, 340, 0, 368, 0, [[0, '#3b3760'], [1, '#7a76a8']]);
      s.beginPath();
      s.moveTo(340, WIRE - 9); s.lineTo(349, WIRE - 9); s.lineTo(366, WIRE - 25); s.lineTo(366, WIRE + 25); s.lineTo(349, WIRE + 9); s.lineTo(340, WIRE + 9);
      s.fill();
    });
    // The wire from the slow chip to pin 5, brighter for a higher voltage, and the resistor in it: longer for more ohms.
    const bright = 0.35 + 0.65 * (now / VCC);
    const mid = (SLOW.x + SLOW.w + FAST_CHIP.x) / 2;
    const half = 10 + 24 * (Math.log(rm / 1e3) / Math.log(100));
    c.beginPath();
    c.moveTo(SLOW.x + SLOW.w, WIRE);
    c.lineTo(mid - half, WIRE);
    const teeth = Math.max(4, Math.round(half / 3.2));
    for (let i = 0; i < teeth; i++) c.lineTo(mid - half + ((i + 0.5) / teeth) * 2 * half, WIRE + (i % 2 ? 7 : -7));
    c.lineTo(mid + half, WIRE);
    c.lineTo(FAST_CHIP.x, WIRE);
    beam(c, LIT.cv, 2.2, bright);
    glow(c, FAST_CHIP.x, WIRE, 16, LIT.cv, bright * 0.8);
    dip(c, SLOW, '#7a5bc8');
    dip(c, FAST_CHIP, '#1f8fa3');
    if (playing) {
      // Sound off the cone, close together for a high note.
      const gap = Math.max(5, Math.min(13, 2600 / notes[here]));
      c.strokeStyle = fade(LIT.out, 0.8);
      c.lineWidth = 1.8;
      for (let k = 0; k < 3; k++) {
        c.globalAlpha = 0.9 - k * 0.26;
        c.beginPath();
        c.arc(352, WIRE, 20 + (k + 1) * gap * 0.7, -0.5, 0.5);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    for (const [list, y, color] of [[cvs, yV, LIT.cv], [notes, yN, LIT.out]] as const) {
      c.beginPath();
      list.forEach((v, i) => (i ? c.lineTo(x(i), y(v)) : c.moveTo(x(i), y(v))));
      beam(c, color, 2.3);
    }
    // The wave itself, one cycle drawn for every `every`.
    const every = perDrawn(period);
    c.beginPath();
    let phase = 0;
    for (let i = 0; i < N * 6; i++) {
      const k = i / (N * 6 - 1);
      phase += (notes[Math.min(N - 1, Math.floor(k * N))] * 2 * period) / (N * 6) / every;
      const px = X0 + k * (X1 - X0);
      const v = Math.sin(2 * Math.PI * phase) * WAVE.tall;
      if (i) c.lineTo(px, WAVE.y - v);
      else c.moveTo(px, WAVE.y - v);
    }
    beam(c, LIT.out, 1.3);
    if (!playing) return;
    const px = X0 + (at / (2 * period)) * (X1 - X0);
    c.strokeStyle = fade('#ffffff', 0.5);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(px, VOLTS.y); c.lineTo(px, WAVE.y + 12);
    c.stroke();
    for (const [y, color] of [[yV(cvs[here]), LIT.cv], [yN(notes[here]), LIT.out]] as const) {
      glow(c, px, y, 18, color, 0.9);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(px, y, 4, 0, 7);
      c.fill();
    }
  }

  const paint = () => {
    const sr = siren(from, r2, rm);
    period = timing(sr.slow).period;
    cvs = Array.from({ length: N }, (_, i) => sirenCv(sr, (i / (N - 1)) * 2 * period * 0.9999));
    notes = Array.from({ length: N }, (_, i) => sirenPitch(sr, (i / (N - 1)) * 2 * period * 0.9999));
    const rateHz = timing(sr.slow).freq;
    const { cream, pale } = LOOK;
    redraw(g,
      cream(SLOW.x + 42, 53, '555', { anchor: 'middle', as: 'title' }), cream(SLOW.x + 42, 69, 'slow', { anchor: 'middle' }),
      cream(FAST_CHIP.x + 42, 53, '555', { anchor: 'middle', as: 'title' }), cream(FAST_CHIP.x + 42, 69, 'plays', { anchor: 'middle' }),
      pale(SLOW.x + 42, 102, `${rateHz.toFixed(1)} times a second`, { anchor: 'middle' }),
      cream(175, 32, ohms(rm), { anchor: 'middle', color: LIT.cv }),
      pale(FAST_CHIP.x - 7, 78, 'pin 5', { anchor: 'end' }),
      pale(FAST_CHIP.x + 42, 102, 'its pitch follows', { anchor: 'middle' }),
      cream(X0, VOLTS.y - 7, 'The voltage on pin 5', { color: LIT.cv }),
      pale(X1, VOLTS.y + VOLTS.h + 13, `${(2 * period).toFixed(2)} s across`, { anchor: 'end' }),
      ...[0, 3, 6, 9].map((v) => pale(X0 - 5, yV(v) + 4, `${v} V`, { anchor: 'end' })),
      cream(X0, NOTE.y - 5, 'The note it plays, Hz', { color: LIT.out }),
      ...[110, 220, 440, 880, 1760].filter((_, i) => i % 2 === 0).map((n) => pale(X0 - 5, yN(n) + 4, String(n), { anchor: 'end' })),
      pale(X0 - 5, WAVE.y + 4, 'wave', { anchor: 'end' }),
      pale(X1, H - 9, perDrawn(period) > 1 ? `one cycle drawn for every ${perDrawn(period)}` : 'every cycle drawn', { anchor: 'end' }),
    );
    art.paint();
    const sw = swing(sr);
    tried.add(from);
    // A change starts the sound again from the top of the slow cycle.
    at = 0;
    speak.update();
    if (target) {
      const ts = swing(siren(target.from, target.r2, target.rm));
      const rate = rateHz / timing(slowAt(target.r2)).freq;
      const close = from === target.from && rate > 0.75 && rate < 1.33 && Math.abs(sw.semitones - ts.semitones) < Math.max(1, ts.semitones * 0.3);
      f.readout.textContent = close
        ? `Matched: the slow 555's ${from === 'out' ? 'output' : 'capacitor'}, ${rateHz.toFixed(1)} times a second, swinging ${sw.semitones.toFixed(1)} semitones.`
        : 'Play the target, then yours. Does the note jump or slide? How fast, and how far? Set the source, the rate and the depth to match.';
      if (close) t.done();
      return;
    }
    f.readout.textContent = `Pin 5 swings from ${sw.cvLow.toFixed(1)} to ${sw.cvHigh.toFixed(1)} V, ${rateHz.toFixed(1)} times a second, and the note from ${hz(sw.low)} to ${hz(sw.high)}: ${sw.semitones.toFixed(1)} semitones.`;
    if (t.goal === 'both' && tried.size === 2) t.done();
  };

  const source = pick(["Slow 555's output", "Slow 555's capacitor"], 0, (i) => { from = i ? 'cap' : 'out'; paint(); });
  const rate = slider('Rate: the slow 555’s R2', { min: 4.7e3, max: 150e3, value: r2, scale: 'log', show: (v) => `${ohms(v)}: ${timing(slowAt(v)).freq.toFixed(1)} a second`, onInput: (v) => { r2 = v; paint(); }, color: 'cv' });
  const depth = slider('Depth: the resistor into pin 5', { min: 1e3, max: 100e3, value: rm, scale: 'log', show: (v) => ohms(v), onInput: (v) => { rm = v; paint(); }, color: 'cv' });
  const speak = speaker(() => sirenSound(siren(from, r2, rm), RATE), ctx.closed);
  const row = el('div.chips', {}, speak.node);
  if (target) row.prepend(speaker(() => sirenSound(siren(target.from, target.r2, target.rm), RATE), ctx.closed, 'Target').node);
  f.controls.append(source.node, row, rate.node, depth.node);

  // The line runs in time with the sound, for as long as it plays.
  let last = 0;
  const run = stir(art.node, ctx, () => {
    const time = performance.now();
    const was = playing;
    playing = speak.on();
    if (playing) {
      at = was ? (at + Math.min(0.2, (time - last) / 1000)) % (2 * period) : 0;
      run.wake();
    }
    last = time;
    if (playing || was) art.paint();
  });
  speak.node.addEventListener('click', () => run.wake());
  paint();
  return f.node;
});

/** How many cycles of the note one drawn cycle stands for, so the wave can be told apart however long the slow cycle is. */
export function perDrawn(period: number): number {
  const all = 2 * period * 350;
  return [1, 2, 5, 10, 20, 50].find((k) => all / k < 32) ?? 50;
}
