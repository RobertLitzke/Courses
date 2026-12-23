// Lesson 6's marquee: a capacitor filling through a resistor. What the reader
// should be able to work out: why the charge rushes in and then slows (the
// fuller the capacitor, the less of the battery's push is left over for the
// resistor), and that a larger resistor or a larger capacitor makes it take
// longer, so R times C is the time.
//
// A playground with no guess. The capacitor is drawn open, two plates and the
// gap between them, with twelve signs on a plate when it is full. The curve
// underneath is drawn in real time, over the last run for comparison.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import type { Part } from 'circuit-kit/parts';
import { simulate, type Sim } from 'circuit-kit/sim';
import { axes } from '../../../../../models/diagram-art/src/axes';
import { glowLine, pathOf } from '../../../../../models/diagram-art/src/lines';
import { fade, glow, ramp } from '../../../../../models/diagram-art/src/paint';
import { stage, type Ctx, type Stage } from '../../../../../models/diagram-art/src/stage';
import { wire } from '../circuit/build';
import { currents, speedOf } from '../circuit/current';
import { ohms, si, volts } from '../circuit/units';
import { bandsOf, bareBoard, joint, resistor, type Pt } from './board-art';
import { stars } from './guess';
import { animate, figure, slider } from './kit';
import { copper, LOOK, volt, voltWord } from './look';
import { battery } from './series-bulbs-art';

const [W, H] = [400, 346];
const TOP = 9;
const WINDOW = 5;
const RS = [1000, 4700, 10000, 47000, 100000];
const CS = [1e-6, 10e-6, 22e-6, 47e-6, 100e-6];
const SIGNS = 12;
/** The capacitor's plates: where they are, how wide, and the two levels. */
const CAP = { x: 322, half: 56, up: 78, low: 132 } as const;
const FEET = [[140, 62], [226, 62]] as const;
const TO_R: readonly Pt[] = [[82, 52], [98, 52], [108, 62], [140, 62]];
const TO_CAP: readonly Pt[] = [[226, 62], [240, 62], [246, 56], [CAP.x - 18, 56], [CAP.x, CAP.up]];
const BACK: readonly Pt[] = [[CAP.x, CAP.low], [CAP.x, 162], [CAP.x - 14, 176], [122, 176], [98, 152], [98, 112], [82, 102]];

const farads = (f: number) => si(f, 'F');
const seconds = (s: number) => si(s, 's');

/** One plate, seen a little from above. */
function plate(c: Ctx, y: number, color: string): void {
  const { x, half } = CAP;
  c.fillStyle = 'rgba(2,14,10,0.4)';
  c.beginPath(); c.ellipse(x, y + 9, half, 12, 0, 0, 7); c.fill();
  c.fillStyle = ramp(c, x - half, 0, x + half, 0, [[0, '#5d6663'], [0.3, '#dfe4e0'], [0.6, '#a7afab'], [1, '#59615e']]);
  c.beginPath(); c.ellipse(x, y, half, 12, 0, 0, Math.PI); c.lineTo(x - half, y - 5); c.ellipse(x, y - 5, half, 12, 0, Math.PI, 0, true); c.closePath(); c.fill();
  c.fillStyle = ramp(c, x - half, 0, x + half, 0, [[0, '#a9b1ad'], [0.4, '#f2f5f0'], [1, '#98a19d']]);
  c.beginPath(); c.ellipse(x, y - 5, half, 12, 0, 0, 7); c.fill();
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.stroke();
}

export const rcChargeFigure = figure(['tau'], (ctx, t) => {
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: TOP };
  const r = { id: 'r', kind: 'resistor' as const, a: 'v9', b: 'c', ohms: 10000 };
  const c = { id: 'c', kind: 'capacitor' as const, a: 'c', b: 'cb', farads: 47e-6 };
  const parts: Part[] = [bat, r, c, wire('w2', 'cb', 'gnd')];
  let sim: Sim = simulate(parts);
  let run: [number, number][] = [];
  let full = 0;

  const art: Stage = stage(W, H, (k) => {
    art.still(k, 'board', (b) => {
      bareBoard(b, W, H, [230, 100]);
      // Plain under the chart.
      b.fillStyle = ramp(b, 0, 186, 0, 214, [[0, fade('#08241b', 0)], [1, '#08241b']]);
      b.fillRect(0, 186, W, H);
    });
    // The copper's color follows the capacitor's volts in eighteen steps, so the scene is painted at most eighteen times a run.
    const v = Math.round(full * 18) / 2;
    art.still(k, 'scene', (b) => {
      copper(b, TO_R, volt(TOP, TOP, true), 1);
      copper(b, TO_CAP, volt(v, TOP, true), v / TOP);
      copper(b, BACK, volt(0, TOP, true), 0);
      b.save();
      b.translate(0, -150);
      battery(b);
      b.restore();
      FEET.forEach(([x, y]) => joint(b, x, y));
      resistor(b, 183, 48, 60, 11.5, FEET, bandsOf(r.ohms));
      plate(b, CAP.low, volt(0, TOP, true));
      if (v) {
        b.save();
        b.globalCompositeOperation = 'lighter';
        glow(b, CAP.x, 104, 78, '#d59a3c', 0.5 * (v / TOP), 0.4);
        b.restore();
      }
      plate(b, CAP.up, volt(v, TOP, true));
      // The glass in the gap.
      b.fillStyle = fade('#d9efe4', 0.1);
      b.fillRect(CAP.x - CAP.half, CAP.up + 6, 2 * CAP.half, CAP.low - CAP.up - 14);
    }, { key: `${r.ohms}/${v}` });
  }, 0.5);

  const chart = axes(LOOK, { x: 44, y: 222, w: 338, h: 84, dusk: true,
    across: { from: 0, to: WINDOW, marks: [0, 1, 2, 3, 4, [5, '5 s']] }, up: { from: 0, to: TOP, marks: [0, 3, 6, [9, '9 V']] } });
  const before = svg('g');
  const goal = svg('g');
  const curve = glowLine('M0,0', '#ff9b4a', 2.6);
  const tip = svg('circle', { r: 4.6, fill: '#fff6d8', stroke: LOOK.dusk[1], 'stroke-width': 1.4 });
  // The signs on the plates, in the order they arrive: the middle of the plate fills first.
  const signs = Array.from({ length: SIGNS }, (_, k) => {
    const n = (k % 2 ? 1 : -1) * Math.ceil(k / 2);
    const at = CAP.x + (n - (k % 2 ? 0.5 : 0.5) + 0.5) * 8.4 - 4;
    const put = (y: number, d: string, fill: string) => svg('g', { transform: `translate(${at.toFixed(1)} ${y})` },
      svg('circle', { r: 5.6, fill, stroke: LOOK.dusk[1], 'stroke-width': 1 }), svg('path', { d, stroke: '#0c2019', 'stroke-width': 1.7 }));
    return svg('g', { class: 'charge', display: 'none' }, put(CAP.up - 6 + (k % 2) * 2, 'M-3,0h6M0,-3v6', '#ffdf72'), put(CAP.low - 6 + (k % 2) * 2, 'M-3,0h6', '#9fc0ff'));
  });
  const marks = currents([TO_R, TO_CAP, BACK], { edge: LOOK.dusk[1], lit: true });
  const words = svg('g');
  art.svg.append(marks.node, ...signs, ...chart.ground, before, goal, curve, tip, words);
  const f = frame({ drawing: art.node, lines: 4 });
  const earned = el('div');
  const combos = new Set<string>();

  /** Everything that moves as it fills. */
  let shown = '';
  const show = () => {
    const v = sim.now.v.c;
    const i = Math.max(0, sim.now.i.r);
    full = v / TOP;
    const count = Math.round(full * SIGNS);
    signs.forEach((s, k) => (k < count ? s.removeAttribute('display') : s.setAttribute('display', 'none')));
    const [x, y] = [chart.X(Math.min(WINDOW, sim.t)), chart.Y(run.length ? run[run.length - 1][1] : 0)];
    const d = pathOf(run.map(([a, b]) => [chart.X(a), chart.Y(b)] as const));
    curve.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    tip.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    const now = `${volts(v)}|${si(i, 'A')}|${volts(TOP - v)}|${si(c.farads * v, 'C')}`;
    if (now === shown) return;
    shown = now;
    redraw(words,
      LOOK.cream(183, 26, ohms(r.ohms), { anchor: 'middle' }),
      LOOK.cream(183, 88, `${volts(TOP - v)} left over`, { anchor: 'middle', color: voltWord(TOP - v, TOP), edge: LOOK.dusk[1] }),
      LOOK.cream(CAP.x, 24, `C ${farads(c.farads)}`, { anchor: 'middle' }),
      LOOK.cream(CAP.x, 40, volts(v), { anchor: 'middle', color: voltWord(v, TOP), edge: LOOK.dusk[0] }),
      LOOK.pale(252, 109, `holds ${si(c.farads * v, 'C')}`, { anchor: 'end' }),
      LOOK.cream(200, 166, si(i, 'A'), { anchor: 'middle', color: '#ffd968', edge: LOOK.dusk[1] }),
      LOOK.cream(34, 57, '+', { as: 'title', anchor: 'middle' }), LOOK.cream(34, 106, '−', { as: 'title', anchor: 'middle' }),
      LOOK.cream(26, 84, '9 V', { anchor: 'middle' }));
  };

  const paint = () => {
    const tau = r.ohms * c.farads;
    const ok = Math.abs(tau - 1) < 0.1;
    if (ok) combos.add(`${r.ohms}:${c.farads}`);
    const at = chart.X(Math.min(WINDOW, tau));
    const y = chart.Y(0.632 * TOP);
    redraw(goal,
      svg('path', { d: tau <= WINDOW ? `M${chart.X(0)},${y} H${at} V${chart.Y(0)}` : `M${chart.X(0)},${y} H${chart.X(WINDOW)}`, fill: 'none', stroke: LOOK.color.cream, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }),
      tau <= WINDOW ? LOOK.cream(at < 180 ? Math.max(at + 7, chart.X(0) + 12) : at - 7, chart.Y(0) - 8, `R x C = ${seconds(tau)}: 63% full, ${volts(0.632 * TOP)}`, { anchor: at < 180 ? 'start' : 'end', edge: LOOK.dusk[1] })
        : LOOK.cream(chart.X(WINDOW) - 6, chart.Y(0) - 8, `R x C = ${seconds(tau)}, past the edge`, { anchor: 'end', edge: LOOK.dusk[1] }));
    f.readout.textContent =
      `R x C = ${ohms(r.ohms)} x ${farads(c.farads)} = ${seconds(tau)}, one time constant. By then it is 63% full, and after five it is over 99% full. ` +
      (tau > WINDOW ? 'This one fills too slowly to see it finish here. ' : 'The fuller it gets, the less push is left over for the resistor, so the current shrinks and the filling slows. ') +
      (ok ? 'That is a time constant of a second.' : 'Make R x C one second.');
    if (ok) {
      earned.replaceChildren(stars([
        { text: 'A time constant within 10% of a second', got: true },
        { text: 'With a capacitor of 22 µF or less: small capacitors are cheaper', got: [...combos].some((k) => Number(k.split(':')[1]) <= 22e-6) },
        { text: 'Found two different ways to make it', got: combos.size >= 2 },
      ]));
      t.done();
    }
  };
  const restart = () => {
    // The run just made stays as a dashed line, if it got anywhere.
    if (run.length > 20) redraw(before, chart.curve(run, LOOK.color.pale, 1.5, '5 4'));
    sim = simulate(parts);
    run = [[0, 0]];
    show();
    art.paint();
    marks.run(0, () => speedOf(sim.now.i.r / 0.0006));
  };
  const change = () => { restart(); paint(); };

  f.controls.append(
    slider('Resistor', { steps: RS, value: r.ohms, show: ohms, onInput: (v) => { r.ohms = v; change(); }, color: 'resistance' }).node,
    slider('Capacitor', { steps: CS, value: c.farads, show: farads, onInput: (v) => { c.farads = v; change(); } }).node,
    el('div.fig-buttons', {}, el('button.btn.btn-small', { type: 'button', onclick: restart }, 'Empty it and charge again')),
    earned);

  // In real time, for as long as the current is worth drawing.
  let painted = -1;
  animate(art.node, ctx, (dt) => {
    if (dt <= 0 || sim.t > 60) return;
    sim.step(dt, 4);
    if (sim.t <= WINDOW) run.push([sim.t, sim.now.v.c]);
    show();
    const i = sim.now.i.r;
    marks.run(dt, () => (i > 2e-6 ? speedOf(i / 0.0006) : 0));
    const step = Math.round(full * 18);
    if (step !== painted) {
      painted = step;
      art.flow();
    }
  });
  change();
  return f.node;
});
