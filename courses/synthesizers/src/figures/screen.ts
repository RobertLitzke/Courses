// The live synth's screen: what is sounding now, its wave on the left and its
// spectrum on the right, as beams on the dark (look.ts). The game keeps its own
// plainer scope (game/components/scope.ts); this one is for lessons, so it says
// what each half shows and carries the scale of both.
//
// For: seeing what a knob did, in the same moment as hearing it.

import { el } from 'didactics/dom';
import type { Scope } from '../game/components/scope';
import { beam, LIT, TONE } from './look';
import { fade, mix } from '../../../../models/diagram-art/src/paint';

/** The spectrum's ends, in hertz, on a scale where equal steps are equal times over. */
const [LOW, HIGH] = [50, 12000];
const place = (f: number) => Math.log(f / LOW) / Math.log(HIGH / LOW);
const MARKS = [[100, '100 Hz'], [1000, '1 kHz'], [10000, '10 kHz']] as const;
const BARS = 48;
/** The gap between the halves, as a share of the width. */
const SPLIT = 0.5;

export function createScreen(idle: string): Scope {
  const canvas = el('canvas.screen-canvas', { 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const wait = el('p.screen-idle', {}, idle);
  const span = el('span.screen-mark', {}, '');
  const glass = el('div.screen', {}, canvas, wait);
  const scale = el('div.screen-scale', {}, span, ...MARKS.map(([f, name]) => {
    const m = el('span.screen-mark.at', {}, name) as HTMLElement;
    m.style.left = `${((SPLIT + 0.02 + (0.98 - SPLIT) * place(f)) * 100).toFixed(1)}%`;
    return m;
  }));
  const root = el('div.screen-box', {},
    el('div.screen-names', {}, el('span.screen-name.wave', {}, 'Wave'), el('span.screen-name.spectrum', {}, 'Spectrum')), glass, scale);
  let frame = 0;

  /** The grid, whatever is playing. Returns the size in CSS pixels, or null with nowhere to draw. */
  const clear = (): { g: CanvasRenderingContext2D; w: number; h: number } | null => {
    const g = canvas.getContext?.('2d');
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!g || !w || !h) return null;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = fade(TONE.pale, 0.2);
    g.lineWidth = 0.7;
    g.beginPath();
    for (const k of [0.125, 0.25, 0.375]) { g.moveTo(k * w, 0); g.lineTo(k * w, h); }
    g.moveTo(0, h / 2); g.lineTo(w * (SPLIT - 0.01), h / 2);
    for (const [f] of MARKS) { const x = w * (SPLIT + 0.02 + (0.98 - SPLIT) * place(f)); g.moveTo(x, 0); g.lineTo(x, h); }
    g.stroke();
    if (!wait.hidden) { g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w * SPLIT - 4, h / 2); beam(g, LIT.wave, 1.9, 0.5); }
    g.beginPath();
    g.moveTo(w * SPLIT, 0); g.lineTo(w * SPLIT, h);
    g.strokeStyle = fade(TONE.pale, 0.45);
    g.stroke();
    return { g, w, h };
  };

  const start = (analyser: AnalyserNode) => {
    cancelAnimationFrame(frame);
    wait.hidden = true;
    const wave = new Float32Array(analyser.fftSize);
    const spectrum = new Uint8Array(analyser.frequencyBinCount);
    const nyquist = analyser.context.sampleRate / 2;
    const shown = wave.length / 2;
    span.textContent = `${Math.round((shown / analyser.context.sampleRate) * 1000)} ms`;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const at = clear();
      if (!at) return;
      const { g, w, h } = at;
      // The wave starts at a rising zero crossing, so it stands still.
      analyser.getFloatTimeDomainData(wave);
      let from = 0;
      for (let i = 1; i < shown; i++) if (wave[i - 1] < 0 && wave[i] >= 0) { from = i; break; }
      const right = w * SPLIT - 4;
      g.save();
      g.beginPath();
      g.rect(0, 0, right, h);
      g.clip();
      g.beginPath();
      for (let i = 0; i < shown; i += 2) g.lineTo((i / shown) * right, h / 2 - wave[from + i] * h * 0.9);
      beam(g, LIT.wave, 1.9);
      g.restore();
      // The spectrum: the loudest part of each band.
      analyser.getByteFrequencyData(spectrum);
      const x0 = w * (SPLIT + 0.02);
      const step = (w - x0) / BARS;
      for (let b = 0; b < BARS; b++) {
        const [f0, f1] = [LOW * Math.pow(HIGH / LOW, b / BARS), LOW * Math.pow(HIGH / LOW, (b + 1) / BARS)];
        const i0 = Math.floor((f0 / nyquist) * spectrum.length);
        const i1 = Math.max(i0 + 1, Math.ceil((f1 / nyquist) * spectrum.length));
        let peak = 0;
        for (let i = i0; i < i1 && i < spectrum.length; i++) peak = Math.max(peak, spectrum[i]);
        const tall = Math.max(1, (peak / 255) * (h - 4));
        g.fillStyle = fade(LIT.harmonic, 0.18);
        g.fillRect(x0 + b * step - 0.8, h - tall - 1, step + 0.6, tall + 1);
        g.fillStyle = mix(LIT.harmonic, '#ffffff', 0.16);
        g.fillRect(x0 + b * step, h - tall, Math.max(1, step - 1.2), tall);
      }
    };
    draw();
  };
  // The grid is there before anything plays.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!wait.hidden) clear(); }).observe(glass);

  return { el: root, start, stop: () => cancelAnimationFrame(frame) };
}
