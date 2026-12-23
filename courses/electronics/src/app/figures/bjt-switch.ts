// Lesson 8's marquee: a small current steering a big one. A transistor stands
// on a board between a lamp and ground, and the reader picks the resistor
// that feeds its base. What they should be able to work out: that the lamp's
// current is the base's many times over until the lamp can take no more, and
// that a transistor left half on is the one that gets hot.

import { el, svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { frame } from 'didactics/figure';
import type { Part } from 'circuit-kit/parts';
import { solve } from 'circuit-kit/solve';
import { stage, stir, type Ctx, type Stage } from '../../../../../models/diagram-art/src/stage';
import { fade, glow, ramp } from '../../../../../models/diagram-art/src/paint';
import { wire } from '../circuit/build';
import { currents } from '../circuit/current';
import { amps, ohms, volts, watts } from '../circuit/units';
import { stars } from './guess';
import { figure } from './kit';
import { copper, LOOK, volt, voltWord } from './look';
import { bandsOf, bareBoard, joint, resistor, type Pt } from './board-art';
import { battery, bulb } from './series-bulbs-art';

const [W, H] = [400, 314];
const TOP = 9;
const LAMP = 162;
const Q = 292;
const LAMP_IN: readonly Pt[] = [[82, 202], [98, 202], [116, 184], [LAMP - 24, 184]];
const COLLECTOR: readonly Pt[] = [[LAMP + 24, 184], [Q - 24, 184]];
const EMITTER: readonly Pt[] = [[Q + 24, 184], [354, 184], [376, 206], [376, 262], [356, 282], [122, 282], [98, 252], [82, 252]];
const BASE_IN: readonly Pt[] = [[134, 236], [160, 236]];
const BASE: readonly Pt[] = [[236, 236], [Q - 16, 236], [Q, 220], [Q, 190]];
const BASE_RS = [1e6, 100000, 22000, 4700, 1000];

/** A transistor in the usual black case, flat side to us, on its three legs: collector, base, emitter. */
function transistor(c: Ctx, heat: number): void {
  c.fillStyle = 'rgba(2,14,10,0.45)';
  c.beginPath(); c.ellipse(Q + 4, 190, 40, 11, 0, 0, 7); c.fill();
  for (const [foot, top] of [[Q - 24, Q - 11], [Q, Q], [Q + 24, Q + 11]]) {
    joint(c, foot, foot === Q ? 190 : 184);
    for (const [color, w] of [['#59605d', 5], ['#cfd4d1', 2.8]] as const) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.moveTo(top, 138); c.lineTo(top, 154); c.lineTo(foot, 168); c.lineTo(foot, foot === Q ? 188 : 183); c.stroke();
    }
  }
  if (heat > 0.02) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, Q, 116, 92, '#e2391c', 0.95 * heat, 0.55);
    c.restore();
  }
  // The round back behind, then the flat face.
  const [x0, x1, y0, y1] = [Q - 27, Q + 27, 88, 142];
  c.fillStyle = ramp(c, 0, y0 - 9, 0, y0 + 6, [[0, '#4b5055'], [1, '#2b2f33']]);
  c.beginPath(); c.moveTo(x0, y0 + 3); c.quadraticCurveTo(Q, y0 - 20, x1, y0 + 3); c.closePath(); c.fill();
  c.fillStyle = ramp(c, x0, 0, x1, 0, [[0, '#2d3236'], [0.16, '#1c1f22'], [0.84, '#16181b'], [1, '#0d0f10']]);
  c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, 2.5); c.fill();
  c.fillStyle = fade('#ff4a1e', 0.42 * heat);
  c.fill();
  c.strokeStyle = fade('#ffffff', 0.22);
  c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(x0 + 1, y0 + 1); c.lineTo(x1 - 1, y0 + 1); c.stroke();
}

/** The control's pad on the board, where the 5 V comes in. */
function controlPad(c: Ctx): void {
  c.fillStyle = ramp(c, 0, 224, 0, 248, [[0, '#ecc27a'], [0.5, '#c08a3c'], [1, '#7c521f']]);
  c.beginPath(); c.roundRect(120, 226, 20, 20, 4); c.fill();
  c.fillStyle = '#0a2219';
  c.beginPath(); c.arc(130, 236, 4, 0, 7); c.fill();
}

export const bjtSwitchFigure = figure(['hard'], (ctx, t) => {
  const bat = { id: 'bat', kind: 'source' as const, a: 'v9', b: 'gnd', volts: 9 };
  const lamp = { id: 'lamp', kind: 'lamp' as const, a: 'lt', b: 'c', ohms: 90, rated: 9 };
  const ctl = { id: 'ctl', kind: 'source' as const, a: 'ctl', b: 'gnd', volts: 5 };
  const rb = { id: 'rb', kind: 'resistor' as const, a: 'ctl', b: 'b', ohms: 100000 };
  const q = { id: 'q', kind: 'bjt' as const, type: 'npn' as const, c: 'c', b: 'b', e: 'gnd', beta: 200 };
  const parts: Part[] = [bat, wire('w1', 'v9', 'lt'), lamp, ctl, rb, q];
  let [ib, ic, vce, vb, lampW, heat] = [0, 0, 0, 0, 0, 0];

  const art: Stage = stage(W, H, (c) => {
    art.still(c, 'board', (k) => bareBoard(k, W, H, [230, 170]));
    art.still(c, 'scene', (k) => {
      const lit = Math.min(1.25, Math.sqrt(Math.max(0, lampW) / 0.75));
      k.save();
      k.globalCompositeOperation = 'lighter';
      glow(k, LAMP, 190, 190, '#4f8a4a', 0.6 * lit, 0.55);
      glow(k, LAMP, 188, 96, '#d59a3c', 0.55 * lit, 0.5);
      k.restore();
      copper(k, LAMP_IN, volt(TOP, TOP, true), 1);
      copper(k, COLLECTOR, volt(vce, TOP, true), vce / TOP);
      copper(k, EMITTER, volt(0, TOP, true), 0);
      copper(k, BASE_IN, volt(5, TOP, true), 5 / TOP, 5);
      copper(k, BASE, volt(vb, TOP, true), vb / TOP, 5);
      battery(k);
      controlPad(k);
      resistor(k, 198, 226, 48, 9.5, [[160, 236], [236, 236]], bandsOf(rb.ohms));
      transistor(k, heat);
      bulb(k, LAMP, lit);
    }, { key: rb.ohms });
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 5 });
  const words = svg('g');
  // The lamp's marks keep pace with its current. The base's would hardly move beside them, so they are speeded up, as the caption says.
  const marks = currents([LAMP_IN, COLLECTOR, EMITTER, BASE], { edge: LOOK.dusk[1], lit: true });
  const run = (dt: number) => marks.run(dt, (lane) => (lane === 3 ? 60 + 45 * Math.log10(Math.max(1, ib / 1e-6)) : ic > 1e-5 ? ic * 2400 : 0));
  art.svg.append(marks.node, words);
  const flow = stir(art.node, ctx, run, 6);

  const row = el('div.chips');
  const earned = el('div');
  let done = false;
  let leanest = Infinity;

  const paint = () => {
    row.replaceChildren(...BASE_RS.map((r) => el('button.chip', { type: 'button', className: r === rb.ohms ? 'chip on' : 'chip', onclick: () => { rb.ohms = r; paint(); } }, ohms(r))));
    const s = solve(parts);
    [ib, ic, vce, vb, lampW] = [s.i.rb, s.i.q, s.v.c, s.v.b, s.p.lamp];
    const pq = vce * ic;
    heat = Math.min(1, pq / 0.2);
    const hard = vce < 0.25;
    const amber = '#ffd968';
    const at = (x: number, y: number, v: number, i: number) => [
      LOOK.cream(x, y, volts(v), { anchor: 'end', color: voltWord(v, TOP), edge: LOOK.dusk[1] }),
      LOOK.cream(x + 7, y, amps(i), { color: amber, edge: LOOK.dusk[1] }),
    ];
    redraw(words,
      LOOK.cream(LAMP, 28, 'Lamp', { as: 'title', anchor: 'middle' }),
      LOOK.pale(LAMP, 44, watts(lampW), { anchor: 'middle' }),
      LOOK.cream(Q + 8, 28, 'Transistor', { as: 'title', anchor: 'middle' }),
      LOOK.cream(Q + 8, 44, `${watts(pq)} of heat`, { anchor: 'middle', color: heat > 0.3 ? '#ffb3a3' : LOOK.color.pale }),
      LOOK.cream(Q, 112, volts(vce), { anchor: 'middle' }),
      LOOK.pale(Q, 128, 'across', { anchor: 'middle' }),
      ...['c', 'b', 'e'].map((n, k) => LOOK.pale(Q + [-34, 9, 34][k], [168, 178, 168][k], n, { anchor: k === 0 ? 'end' : 'start', edge: LOOK.dusk[1] })),
      ...at(222, 207, vce, ic),
      LOOK.cream(116, 261, '5 V in', { color: voltWord(5, TOP), edge: LOOK.dusk[1] }),
      LOOK.cream(199, 256, ohms(rb.ohms), { anchor: 'middle', edge: LOOK.dusk[1] }),
      LOOK.cream(248, 256, `base ${amps(ib)}`, { color: amber, edge: LOOK.dusk[1] }),
      LOOK.cream(240, 303, amps(ic + ib), { anchor: 'middle', color: amber, edge: LOOK.dusk[1] }),
      LOOK.cream(34, 208, '+', { as: 'title', anchor: 'middle' }), LOOK.cream(34, 257, '−', { as: 'title', anchor: 'middle' }));
    art.paint();
    run(0);
    flow.wake();

    f.readout.textContent =
      `${ohms(rb.ohms)} lets ${amps(ib)} into the base, and the transistor lets ${amps(ic)} through the lamp, ${Math.round(ic / Math.max(ib, 1e-12))} times as much. It drops ${volts(vce)} and turns ${watts(pq)} into heat. ` +
      (hard ? 'Hard on: the lamp gets nearly all of the 9 V, and the transistor barely warms.' : ic < 0.002 ? 'Cut off, or nearly so.' : 'Half on: the lamp is dim, and the transistor turns the volts it holds back into heat. For a switch, that middle is the worst place to be.');
    if (hard) {
      leanest = Math.min(leanest, ib);
      done = true;
      t.done();
    }
    if (done) earned.replaceChildren(stars([
      { text: 'Switched hard on', got: true },
      { text: 'With no more base current than it needs, under 2 mA', got: leanest < 0.002 },
    ]));
  };
  f.controls.append(el('p.fig-hint', {}, 'Base resistor'), row, earned);
  paint();
  return f.node;
});
