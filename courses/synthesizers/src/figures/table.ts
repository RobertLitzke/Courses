// Branch lesson O1, Scanning through tables: a wavetable drawn the way synth
// screens draw it, as its single-cycle frames stacked one behind the other.
// The place knob picks a spot in the stack; between two frames the wave is a
// blend of both, drawn bold in front, with its harmonics underneath. Play it
// and sweep the knob to hear the scan.
//
// For: working out that a table is a path through many recipes of harmonics,
// and that the knob is a place on that path, with blends between the frames.
// A marquee: the table as a surface of light above, and the harmonics of the
// wave that is playing below. Slices between the frames are the real blends.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import { stage, type Ctx } from '../../../../models/diagram-art/src/stage';
import { fade, glow, ramp } from '../../../../models/diagram-art/src/paint';
import { glide } from '../../../../models/diagram-art/src/sheet';
import { harmonicWave, sounder } from '../audio/tone';
import { TABLE_FRAMES, TABLE_LAST } from '../core/tables';
import { figure, slider } from './kit';
import { beam, LIT, LOOK, TONE } from './look';

const W = 400;
const H = 342;
/** The front frame's box; each frame further back moves up and right. */
const FX = 18;
const FY = 224;
const FW = 212;
const FH = 17;
const DX = 10;
const DY = -21;
const STEPS = 212;
/** Slices of the surface drawn between one frame and the next. */
const BETWEEN = 4;
const BAR_X = 18;
const BAR_W = 364;
const BAR_Y = 312;
const BAR_H = 50;
const F0 = 130.8;

/** The harmonics at a place in the table: the two neighbouring frames, blended. */
export function tableAmps(pos: number): number[] {
  const i = Math.min(TABLE_LAST - 1, Math.floor(pos));
  const f = pos - i;
  return TABLE_FRAMES[i].amps.map((a, n) => a * (1 - f) + TABLE_FRAMES[i + 1].amps[n] * f);
}

export const tableFigure = figure(['table-scanned'], (ctx, t) => {
  const art = stage(W, H, draw, LOOK.grain);
  const f = frame({ drawing: art.node, lines: 3 });
  const g = svg('g');
  art.svg.append(g);
  let pos = 0;
  /** Where the drawing has got to: it follows the knob over a moment. */
  let seen = 0;
  let low = 0;
  let high = 0;

  const sound = sounder(ctx, (ac, out) => {
    const osc = ac.createOscillator();
    osc.frequency.value = F0;
    const level = ac.createGain();
    level.gain.value = 0.5;
    const set = () => osc.setPeriodicWave(harmonicWave(ac, tableAmps(pos)));
    set();
    osc.connect(level).connect(out);
    osc.start();
    return { update: set, stop: () => osc.stop() };
  });

  const trace = (c: Ctx, amps: readonly number[], at: number) => {
    const [x0, y0] = [FX + at * DX, FY + at * DY];
    c.beginPath();
    for (let i = 0; i <= STEPS; i++) {
      const x = i / STEPS;
      let y = 0;
      for (let n = 0; n < amps.length; n++) y += amps[n] * Math.sin(2 * Math.PI * (n + 1) * x);
      c.lineTo(x0 + x * FW, y0 - y * FH);
    }
    return [x0, y0] as const;
  };
  function draw(c: Ctx): void {
    art.still(c, 'table', (s) => {
      s.fillStyle = ramp(s, 0, 0, 0, H, [[0, LOOK.dusk[0]], [0.6, '#17142a'], [1, LOOK.dusk[1]]]);
      s.fillRect(0, 0, W, H);
      glow(s, 190, 130, 210, '#3b4aa8', 0.26);
      // Back to front, each slice hiding what lies behind it.
      for (let k = TABLE_LAST * BETWEEN; k >= 0; k--) {
        const at = k / BETWEEN;
        const whole = k % BETWEEN === 0;
        const [x0, y0] = trace(s, tableAmps(at), at);
        s.lineTo(x0 + FW, y0 + 22);
        s.lineTo(x0, y0 + 22);
        s.closePath();
        s.fillStyle = ramp(s, 0, y0 - 24, 0, y0 + 22, [[0, fade('#1a2340', 0.92)], [0.55, fade('#15132a', 0.86)], [1, fade('#15132a', 0)]]);
        s.fill();
        trace(s, tableAmps(at), at);
        if (whole) beam(s, LIT.wave, 1.3, 0.5);
        else { s.strokeStyle = fade(LIT.wave, 0.2); s.lineWidth = 0.8; s.stroke(); }
      }
      // The way the knob moves, along the side of the table.
      s.strokeStyle = fade(TONE.pale, 0.55);
      s.lineWidth = 1.2;
      s.beginPath();
      s.moveTo(FX + FW + 5, FY);
      s.lineTo(FX + FW + 5 + TABLE_LAST * DX, FY + TABLE_LAST * DY);
      for (let i = 0; i <= TABLE_LAST; i++) { const [x, y] = [FX + FW + 5 + i * DX, FY + i * DY]; s.moveTo(x, y); s.lineTo(x + 5, y); }
      s.stroke();
    });
    const amps = tableAmps(seen);
    const [x0, y0] = trace(c, amps, seen);
    c.lineTo(x0 + FW, y0 + 8);
    c.lineTo(x0, y0 + 8);
    c.closePath();
    c.fillStyle = fade(LIT.wave, 0.09);
    c.fill();
    trace(c, amps, seen);
    beam(c, LIT.wave, 2.8);
    glow(c, x0 + FW + 5, y0, 11, LIT.wave, 0.9);
    c.beginPath();
    c.arc(x0 + FW + 5, y0, 3.6, 0, 7);
    c.fillStyle = '#ffffff';
    c.fill();
    c.lineCap = 'butt';
    amps.forEach((a, n) => {
      const h = Math.min(BAR_H, a * BAR_H * 1.25);
      const x = BAR_X + (n + 0.5) * (BAR_W / amps.length);
      c.beginPath(); c.moveTo(x, BAR_Y); c.lineTo(x, BAR_Y - BAR_H);
      c.strokeStyle = fade(LIT.harmonic, 0.1); c.lineWidth = 4; c.stroke();
      if (h < 0.6) return;
      c.beginPath(); c.moveTo(x, BAR_Y - 1); c.lineTo(x, BAR_Y - Math.max(1.5, h));
      beam(c, LIT.harmonic, 3.4);
    });
    c.beginPath(); c.moveTo(BAR_X, BAR_Y); c.lineTo(BAR_X + BAR_W, BAR_Y);
    c.strokeStyle = fade(TONE.pale, 0.7); c.lineWidth = 1.1; c.stroke();
  }
  let from = 0;
  const move = glide((k) => {
    seen = from + (pos - from) * k;
    art.paint();
  }, 0.25);

  const { cream, pale } = LOOK;
  const paint = () => {
    from = seen;
    move();
    redraw(g,
      cream(18, 24, 'The table, eight frames', { color: LIT.wave }),
      ...TABLE_FRAMES.map((fr, i) => (Math.abs(i - pos) < 0.51 ? cream : pale)(FX + FW + 24 + i * DX, FY + i * DY + 4, fr.name)),
      cream(18, 254, 'Its harmonics', { color: LIT.harmonic }),
      pale(382, 254, 'bright wave: the one playing', { anchor: 'end' }),
      ...[1, 8, 16, 24, 32].map((n) => pale(BAR_X + (n - 0.5) * (BAR_W / 32), BAR_Y + 17, String(n), { anchor: 'middle' })),
    );
    const i = Math.round(pos);
    f.readout.textContent = Math.abs(pos - i) < 0.05
      ? `On frame ${i + 1} of ${TABLE_LAST + 1}, the ${TABLE_FRAMES[i].name}.`
      : `Between the ${TABLE_FRAMES[Math.floor(pos)].name} and the ${TABLE_FRAMES[Math.ceil(pos)].name}: a blend of the two, harmonic by harmonic.`;
    sound.update();
    low = Math.min(low, pos);
    high = Math.max(high, pos);
    if (low <= 1 && high >= TABLE_LAST - 1) t.done();
  };
  const s = slider('Wave', 0, TABLE_LAST * 4, 1, 0, (v) => `${Math.round((v / (TABLE_LAST * 4)) * 100)}%`, (v) => { pos = v / 4; paint(); }, 'wave');
  f.controls.append(s.node, sound.button);
  paint();
  return f.node;
});
