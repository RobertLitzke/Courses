// Lesson 4's marquee: a quarter-watt resistor on a board, and the volts
// turned up. What the reader should be able to work out: that twice the volts
// makes four times the heat, because twice the volts also pushes twice the
// amps, and so how soon a small resistor goes past its rating.
//
// A playground with no guess. The square at the right is volts by amps, so
// its area is the heat: at half the volts it is one tile of the four.

import { redraw } from 'didactics/draw';
import { svg } from 'didactics/dom';
import type { Part } from 'circuit-kit/parts';
import { solve } from 'circuit-kit/solve';
import { stage, stir, type Ctx, type Stage } from '../../../../../models/diagram-art/src/stage';
import { fade, ramp } from '../../../../../models/diagram-art/src/paint';
import { wire } from '../circuit/build';
import { currents } from '../circuit/current';
import { amps, volts, watts } from '../circuit/units';
import { frame } from 'didactics/figure';
import { figure, slider } from './kit';
import { copper, LOOK, volt, voltWord } from './look';
import { bandsOf, bareBoard, joint, resistor, type Pt } from './board-art';

const [W, H] = [400, 304];
const TOP = 12;
const RATING = 0.25;
const FEET = [[150, 190], [294, 190]] as const;
const OUT: readonly Pt[] = [[82, 208], [98, 208], [116, 190], [150, 190]];
const BACK: readonly Pt[] = [[294, 190], [346, 190], [366, 210], [366, 260], [346, 280], [122, 280], [98, 258], [82, 258]];
/** The square of volts by amps: its corner, and how far 12 V and 120 mA reach. */
const SQ = { x: 290, y: 116, side: 88 } as const;

/** The bench supply: a dark case with a lit window, and its two posts. */
function supply(c: Ctx): void {
  c.fillStyle = 'rgba(2,16,11,0.55)';
  c.beginPath(); c.roundRect(-8, 176, 84, 108, 8); c.fill();
  c.fillStyle = ramp(c, 0, 164, 0, 276, [[0, '#4b525b'], [0.12, '#363c44'], [1, '#1e2227']]);
  c.beginPath(); c.roundRect(-8, 164, 78, 112, 6); c.fill();
  c.fillStyle = '#0b1512';
  c.beginPath(); c.roundRect(4, 174, 54, 26, 3); c.fill();
  for (const [y, color] of [[208, '#c8402f'], [258, '#23282d']] as const) {
    c.fillStyle = ramp(c, 0, y - 8, 0, y + 8, [[0, '#f0eee4'], [0.5, '#a4a8a5'], [1, '#53585a']]);
    c.fillRect(66, y - 5, 18, 10);
    c.fillStyle = color;
    c.beginPath(); c.roundRect(60, y - 9, 13, 18, 3); c.fill();
    c.fillStyle = fade('#ffffff', 0.25);
    c.fillRect(61, y - 7, 11, 2.5);
  }
}

/** Smoke off a coat that is burning: a few soft strands, stronger the further past the rating it is. */
function smoke(c: Ctx, run: number, much: number): void {
  if (much <= 0) return;
  c.save();
  c.lineCap = 'round';
  for (let s = 0; s < 3; s++) {
    for (let k = 0; k < 16; k++) {
      const up = k / 16;
      const sway = Math.sin(up * 5 + s * 2.1 + run / 26) * (4 + 13 * up);
      c.fillStyle = fade('#cfd6d0', 0.17 * much * (1 - up) * Math.min(1, k / 3));
      c.beginPath();
      c.arc(200 + s * 22 + sway, 138 - up * 104, 5 + 13 * up, 0, 7);
      c.fill();
    }
  }
  c.restore();
}

export const heatFigure = figure(['rating'], (ctx, t) => {
  const sup = { id: 'sup', kind: 'source' as const, a: 'top', b: 'gnd', volts: 2.5 };
  const r = { id: 'r', kind: 'resistor' as const, a: 'r-in', b: 'r-out', ohms: 100 };
  const parts: Part[] = [sup, wire('w1', 'top', 'r-in'), r, wire('w2', 'r-out', 'gnd')];
  let [i, p, run] = [0, 0, 0];

  const art: Stage = stage(W, H, (c) => {
    art.still(c, 'board', (k) => bareBoard(k, W, H, [222, 170]));
    art.still(c, 'scene', (k) => {
      copper(k, OUT, volt(sup.volts, TOP, true), sup.volts / TOP);
      copper(k, BACK, volt(0, TOP, true), 0);
      supply(k);
      FEET.forEach(([x, y]) => joint(k, x, y));
      resistor(k, 222, 150, 96, 18, FEET, bandsOf(100), p / RATING);
    }, { key: sup.volts });
    smoke(c, run, Math.min(1, (p / RATING - 1) / 1.6));
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const words = svg('g');
  const marks = currents([OUT, BACK], { edge: LOOK.dusk[1], lit: true });
  const flow = (dt: number) => marks.run(dt, () => i * 3600);
  art.svg.append(marks.node, words);
  const current = stir(art.node, ctx, (dt) => {
    flow(dt);
    // Only smoke needs the scene painted again.
    run += dt * (12 + i * 520);
    if (p > RATING) art.flow();
  }, 6);

  const paint = () => {
    const s = solve(parts);
    i = s.i.r;
    p = s.p.r;
    const [w, h] = [(sup.volts / TOP) * SQ.side, (i / 0.12) * SQ.side];
    const rated = SQ.side * (5 / TOP);
    const hot = p > RATING + 1e-9;
    const line = (d: string, o: Record<string, string | number> = {}) => svg('path', { d, fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 1.3, ...o });
    redraw(words,
      LOOK.cream(20, 42, watts(p), { as: 'figure', color: '#ffb3a3', edge: LOOK.dusk[0] }),
      LOOK.cream(20, 62, 'of heat'),
      LOOK.cream(20, 82, `${Math.round((p / RATING) * 100)}% of its rating`, { color: hot ? '#ffb3a3' : LOOK.color.cream }),
      // Volts by amps, with its quarter.
      svg('rect', { x: SQ.x, y: SQ.y - h, width: w, height: h, fill: '#e5493a', 'fill-opacity': 0.72 }),
      ...(w > 14 ? [
        svg('rect', { x: SQ.x, y: SQ.y - h / 2, width: w / 2, height: h / 2, fill: '#ffd0bf', 'fill-opacity': 0.42 }),
        line(`M${SQ.x + w / 2},${SQ.y} v${-h} M${SQ.x},${SQ.y - h / 2} h${w}`, { 'stroke-width': 0.8, 'stroke-opacity': 0.7 }),
      ] : []),
      line(`M${SQ.x},${SQ.y - rated} h${rated} v${rated}`, { 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }),
      line(`M${SQ.x},${SQ.y - SQ.side - 4} V${SQ.y} h${SQ.side + 4}`),
      LOOK.pale(SQ.x - 6, SQ.y - SQ.side + 5, 'amps', { anchor: 'end' }),
      LOOK.cream(SQ.x - 6, Math.min(SQ.y - 4, Math.max(SQ.y - SQ.side + 22, SQ.y - h / 2 + 4)), amps(i), { anchor: 'end', color: '#ffd968' }),
      LOOK.pale(SQ.x + SQ.side + 4, SQ.y + 16, 'volts', { anchor: 'end' }),
      LOOK.cream(SQ.x, SQ.y + 16, volts(sup.volts), { color: voltWord(sup.volts, TOP) }),
      LOOK.pale(SQ.x + rated + 4, SQ.y - 6, hot ? '' : 'rated ¼ W'),
      LOOK.cream(31, 192, volts(sup.volts), { anchor: 'middle', color: voltWord(sup.volts, TOP) }),
      LOOK.cream(222, 216, '100 Ω, rated ¼ W', { anchor: 'middle', edge: LOOK.dusk[1] }),
      LOOK.cream(222, 266, amps(i), { anchor: 'middle', color: '#ffd968', edge: LOOK.dusk[1] }),
      LOOK.cream(48, 213, '+', { anchor: 'middle' }), LOOK.cream(48, 263, '−', { anchor: 'middle' }));
    art.paint();
    flow(0);
    current.wake();

    const half = sup.volts > 0 ? ` At half the volts it would make ${watts(p / 4)}, a quarter as much.` : '';
    f.readout.textContent = sup.volts === 0 ? 'No volts, no current, no heat. Turn the supply up.'
      : `${volts(sup.volts)} pushes ${amps(i)}, and ${volts(sup.volts)} x ${amps(i)} is ${watts(p)}.${half} ` + (hot
        ? 'This is past its quarter-watt rating: a real one would be too hot to touch, char its coating and fail.'
        : 'Turn it up until it passes its rating.');
    if (hot) t.done();
  };
  f.controls.append(slider('Supply', 0, TOP, 0.5, sup.volts, volts, (x) => { sup.volts = x; paint(); }, 'voltage').node);
  paint();
  return f.node;
});
