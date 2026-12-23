// Lesson 1's marquee: two bulbs in a line on a circuit board. What the reader
// should be able to work out: whether the first bulb uses up some of the
// current before the second gets it. (It does not: the current is the same in
// all three stretches of copper, while the volts step down at each bulb and
// the bulb with more resistance takes the larger step and glows brighter.)
//
// A playground with no guess. The parts are not to scale and the marks
// on the copper are slowed down to be seen, as the caption says.

import { redraw } from 'didactics/draw';
import { svg } from 'didactics/dom';
import type { Part } from 'circuit-kit/parts';
import { solve } from 'circuit-kit/solve';
import { stage, stir, type Stage } from '../../../../../models/diagram-art/src/stage';
import { wire } from '../circuit/build';
import { currents } from '../circuit/current';
import { amps, ohms, volts } from '../circuit/units';
import { figure, slider } from './kit';
import { frame } from 'didactics/figure';
import { LOOK, voltWord } from './look';
import { AT, board, H, RUNS, scene, W, type Lit } from './series-bulbs-art';

const TOP_VOLTS = 9;
/** Volts to two places and never in millivolts, so the stretches compare at a glance. */
const v2 = (v: number) => `${Number(v.toFixed(2))} V`;

export const seriesBulbsFigure = figure(['reveal'], (ctx, t) => {
  const bat = { id: 'bat', kind: 'source' as const, a: 'top', b: 'gnd', volts: TOP_VOLTS };
  const a = { id: 'a', kind: 'lamp' as const, a: 'a-in', b: 'mid', ohms: 30, rated: 4.5 };
  const b = { id: 'b', kind: 'lamp' as const, a: 'mid2', b: 'b-out', ohms: 30, rated: 4.5 };
  const parts: Part[] = [bat, wire('w1', 'top', 'a-in'), a, wire('w2', 'mid', 'mid2'), b, wire('w3', 'b-out', 'gnd')];

  let lit: Lit = { v: [9, 4.5, 0], top: TOP_VOLTS, a: 0, b: 0 };
  let i = 0;
  const art: Stage = stage(W, H, (c) => {
    art.still(c, 'board', board);
    art.still(c, 'scene', (k) => scene(k, lit), { key: `${bat.volts}/${a.ohms}/${b.ohms}` });
  }, 0.5);
  const f = frame({ drawing: art.node, lines: 4 });
  const words = svg('g');
  // 180 units a second at 150 mA: twice the current, twice the speed.
  const marks = currents(RUNS, { edge: LOOK.dusk[1], lit: true });
  const flow = (dt: number) => marks.run(dt, () => i * 1200);
  art.svg.append(marks.node, words);
  const current = stir(art.node, ctx, flow, 6);

  const paint = () => {
    const s = solve(parts);
    i = Math.abs(s.i.a);
    lit = { v: [s.v.top, s.v.mid, 0], top: TOP_VOLTS, a: s.p.a, b: s.p.b };
    const at: [number, number][] = [[82, 170], [(AT.a + AT.b) / 2 - 8, 208], [228, 262]];
    redraw(words,
      ...([['Bulb A', AT.a, s.p.a], ['Bulb B', AT.b, s.p.b]] as const).flatMap(([name, x, p]) => [
        LOOK.cream(x, 28, name, { as: 'title', anchor: 'middle' }),
        LOOK.pale(x, 44, `${(p + 1e-6).toFixed(2)} W`, { anchor: 'middle' }),
      ]),
      ...RUNS.flatMap((_, k) => {
        const [x, y] = at[k];
        return [
          LOOK.cream(x, y, v2(lit.v[k]), { anchor: 'end', color: voltWord(lit.v[k], TOP_VOLTS), edge: LOOK.dusk[1] }),
          LOOK.cream(x + 7, y, amps(i), { color: '#ffd968', edge: LOOK.dusk[1] }),
        ];
      }),
      LOOK.cream(34, 208, '+', { as: 'title', anchor: 'middle' }), LOOK.cream(34, 257, '−', { as: 'title', anchor: 'middle' }));
    art.paint();
    flow(0);
    current.wake();

    const [va, vb] = [s.v['a-in'] - s.v.mid, s.v.mid2 - s.v['b-out']];
    const even = Math.abs(a.ohms - b.ohms) < 1e-6;
    const more = b.ohms > a.ohms ? 'B' : 'A';
    f.readout.textContent = `${amps(i)} goes into A, on through B and back to the battery: none is used up. ` + (even
      ? `The bulbs share the battery's ${volts(bat.volts)} equally, ${v2(va)} each, so they glow the same.`
      : `Bulb ${more} is brighter: its higher resistance takes more of the ${volts(bat.volts)}, with ${v2(va)} across A and ${v2(vb)} across B.`);
    if (Math.abs(a.ohms - b.ohms) >= 15) t.done();
  };

  f.controls.append(
    slider('Battery', 1.5, 9, 0.5, bat.volts, volts, (x) => { bat.volts = x; paint(); }, 'voltage').node,
    slider('Bulb A', 10, 90, 5, a.ohms, (x) => `${ohms(x)} lit`, (x) => { a.ohms = x; paint(); }, 'resistance').node,
    slider('Bulb B', 10, 90, 5, b.ohms, (x) => `${ohms(x)} lit`, (x) => { b.ohms = x; paint(); }, 'resistance').node,
  );
  paint();
  return f.node;
});
