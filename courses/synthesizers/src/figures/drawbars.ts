// Branch lesson O2, Organs by telephone: a Hammond organ's nine drawbars.
// Each one is a sine at one harmonic of the note (or, for the brown pair,
// under it), pulled out in nine steps of about 3 dB. The figure draws the bars
// as they stand, the wave they add up to, and plays it.
//
// For: mixing a sound the organist's way, one sine a bar, and reading the
// registration off the bars. The bars in the drawing are the controls.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { harmonicWave, sounder } from '../audio/tone';
import { COL, figure, slider, trace } from './kit';
import { beamLine, group, LIT, LOOK, scope, TONE } from './look';
import { rule } from './parts';

const W = 400;
const H = 306;
/** The bars: their footage, and the harmonic of the 8-foot pitch they sound. */
export const DRAWBARS = [
  { name: '16′', h: 0.5, tone: 'brown' },
  { name: '5⅓′', h: 1.5, tone: 'brown' },
  { name: '8′', h: 1, tone: 'white' },
  { name: '4′', h: 2, tone: 'white' },
  { name: '2⅔′', h: 3, tone: 'black' },
  { name: '2′', h: 4, tone: 'white' },
  { name: '1⅗′', h: 5, tone: 'black' },
  { name: '1⅓′', h: 6, tone: 'black' },
  { name: '1′', h: 8, tone: 'white' },
] as const;
const FILL = { brown: '#8a5a3c', white: '#fbfaf6', black: '#23232b' } as const;
const F0 = 130.8;
const BAR_TOP = 156;
const STEP = 13;
const PITCH = 40.4;
const BAR_W = 26;
const xBar = (i: number) => 25.4 + i * PITCH;
/** How far above the note (or under it) a bar sounds. */
const TIMES = ['½', '1½', '1', '2', '3', '4', '5', '6', '8'];

/** A drawbar position (0 to 8) as an amplitude: each step about 3 dB. */
export const barLevel = (pos: number) => (pos <= 0 ? 0 : Math.pow(10, ((pos - 8) * 3) / 20));

/** The harmonics of the 16-foot pitch that a registration sounds (index 0 is the 16′). */
export function registration(levels: readonly number[]): number[] {
  const amps = new Array(16).fill(0);
  DRAWBARS.forEach((b, i) => (amps[b.h * 2 - 1] += barLevel(levels[i])));
  return amps;
}

export const drawbarsFigure = figure(['drawbars-888'], (ctx, t) => {
  const f = LOOK.frame(W, H, 3);
  const g = svg('g');
  f.svg.append(g);
  /** The bar being pulled, or with the keyboard on it. */
  let held = -1;
  let touched = false;
  const levels = [0, 0, 8, 0, 0, 0, 0, 0, 0];

  const sound = sounder(ctx, (ac, out) => {
    const osc = ac.createOscillator();
    osc.frequency.value = F0 / 2;
    const level = ac.createGain();
    level.gain.value = 0.35;
    const set = () => osc.setPeriodicWave(harmonicWave(ac, registration(levels)));
    set();
    osc.connect(level).connect(out);
    osc.start();
    return { update: set, stop: () => osc.stop() };
  });

  const paint = () => {
    const amps = registration(levels);
    const peak = Math.max(0.3, amps.reduce((a, b) => a + b, 0));
    const wave = (x: number) => amps.reduce((y, a, n) => y + a * Math.sin(2 * Math.PI * (n + 1) * x), 0) / peak;
    const bars = DRAWBARS.flatMap((b, i) => {
      const x = xBar(i);
      const len = levels[i] * STEP;
      const mid = x + BAR_W / 2;
      return [
        // The slot it slides in, then the bar with its end to pull.
        svg('rect', { x: x + 4, y: BAR_TOP, width: BAR_W - 8, height: 8 * STEP, fill: TONE.soft, opacity: 0.13 }),
        ...(len ? [svg('rect', { x: x + 4, y: BAR_TOP, width: BAR_W - 8, height: len, fill: FILL[b.tone], stroke: COL.ink, 'stroke-width': 1 })] : []),
        svg('rect', { x, y: BAR_TOP + len - 4, width: BAR_W, height: 16, rx: 3, fill: FILL[b.tone], stroke: held === i ? COL.wave : COL.ink, 'stroke-width': held === i ? 3 : 1.4 }),
        LOOK.ink(mid, BAR_TOP - 13, b.name, { anchor: 'middle' }),
        LOOK.ink(mid, BAR_TOP + len + 8.5, String(levels[i]), { anchor: 'middle', color: b.tone === 'white' ? TONE.ink : '#ffffff' }),
        LOOK.soft(mid, 296, `×${TIMES[i]}`, { anchor: 'middle' }),
      ];
    });
    redraw(g,
      group(18, 14, 364, 'What they add up to', '#176f80'),
      scope(18, 31, 364, 76, [beamLine(trace(wave, 18, 69, 364, 30, 360), LIT.wave, 2.2)]),
      rule(18, BAR_TOP - 5, 382, BAR_TOP - 5, COL.ink, 3),
      ...bars,
    );
    const reg = `${levels.slice(0, 2).join('')} ${levels.slice(2, 6).join('')} ${levels.slice(6).join('')}`;
    f.readout.textContent = !touched ? `Registration ${reg}: the 8′ alone, a pure sine. Drag a bar down to pull it out, and up to push it in.` : `Registration ${reg}. ` + (levels.every((v) => v === 0)
      ? 'Every bar is in: silence. Drag one down to pull it out.'
      : `Sounding: ${DRAWBARS.filter((_, i) => levels[i] > 0).map((b) => b.name).join(', ')}. The bottom row is each bar’s pitch against the note’s.`);
    sound.update();
    if (levels.slice(0, 3).every((v) => v === 8) && levels.slice(3).every((v) => v === 0)) t.done();
  };
  const sliders = DRAWBARS.map((b, i) =>
    slider(b.name, 0, 8, 1, levels[i], (v) => String(v), (v) => { levels[i] = v; touched = true; paint(); }, i < 2 ? 'grit' : 'wave'));
  // The bars themselves are what the reader drags; the sliders behind them are for the keyboard and a screen reader.
  const behind = el('div', {}, ...sliders.map((s) => s.node));
  behind.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
  sliders.forEach((s, i) => {
    s.input.addEventListener('focus', () => { held = i; paint(); });
    s.input.addEventListener('blur', () => { held = -1; paint(); });
  });
  const pull = svg('rect', { x: 18, y: BAR_TOP - 6, width: 364, height: 8 * STEP + 20, fill: '#000000', 'fill-opacity': 0 });
  pull.style.cssText = 'cursor:ns-resize;touch-action:none';
  f.svg.append(pull);
  let bar = -1;
  let grip = 0;
  const point = (e: PointerEvent) => {
    const r = f.svg.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const move = (e: PointerEvent) => {
    if (bar < 0) return;
    const v = Math.max(0, Math.min(8, Math.round((point(e).y - grip - BAR_TOP) / STEP)));
    if (v === levels[bar]) return;
    sliders[bar].set(v);
    sliders[bar].input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  pull.addEventListener('pointerdown', (e) => {
    const p = point(e);
    bar = Math.max(0, Math.min(8, Math.floor((p.x - xBar(0) + (PITCH - BAR_W) / 2) / PITCH)));
    // Taken by its end it moves from there; a tap in the slot brings the end to the finger.
    const off = p.y - (BAR_TOP + levels[bar] * STEP);
    grip = off > -6 && off < 14 ? off : 4;
    pull.setPointerCapture(e.pointerId);
    held = bar;
    paint();
    move(e);
  });
  pull.addEventListener('pointermove', move);
  const drop = () => { bar = held = -1; paint(); };
  pull.addEventListener('pointerup', drop);
  pull.addEventListener('pointercancel', drop);
  f.controls.append(sound.button, behind);
  paint();
  return f.node;
});
