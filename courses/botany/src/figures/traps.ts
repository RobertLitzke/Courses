// Lesson O1, Snap traps and sticky leaves: a Venus flytrap counting touches
// on its trigger hairs, with a memory that
// fades. The painting is in trap-art.ts.

import { svg } from 'didactics/dom';
import { redraw } from 'didactics/draw';
import { axes } from '../../../../models/diagram-art/src/axes';
import { stage, stir, type Stage } from '../../../../models/diagram-art/src/stage';
import { leader, words } from '../../../../models/diagram-art/src/type';
import { button, COL, figure, frame, slider } from './kit';
import { LOOK } from './look';
import { H, paintTrap, type TrapView } from './trap-art';

const W = 400;

/** How long (s) the memory of a touch takes to fade to a third. */
export const TAU = 40;
/** Remembered touches needed to shut the trap, and touches in all to start digesting. */
export const SHUT = 1.5;
export const DIGEST = 5;

export type Trap = { t: number; charge: number; shut: boolean; touches: number; digesting: boolean; trace: [number, number][] };

export const fresh = (): Trap => ({ t: 0, charge: 0, shut: false, touches: 0, digesting: false, trace: [[0, 0]] });

/** Wait `gap` seconds, then touch a trigger hair. */
export function touch(s: Trap, gap: number): Trap {
  const t = s.trace.length > 1 || s.touches ? s.t + gap : 0;
  const faded = s.charge * Math.exp(-(t - s.t) / TAU);
  const charge = faded + 1;
  const touches = s.touches + 1;
  const shut = s.shut || charge >= SHUT;
  const trace: [number, number][] = [...s.trace];
  for (let k = 1; k <= 10; k++) {
    const tt = s.t + ((t - s.t) * k) / 10;
    trace.push([tt, s.charge * Math.exp(-(tt - s.t) / TAU)]);
  }
  trace.push([t, charge]);
  return { t, charge, shut, touches, digesting: shut && touches >= DIGEST, trace };
}

/** What the reader should work out: the leaf's memory of a touch fades, so a second touch shuts the trap only if it comes while enough of the first is left. */
export const flytrapFigure = figure(['digest'], (ctx, t) => {
  let gap = 45;
  let s = fresh();
  let sawFade = false;
  const v: TrapView = { shut: 0, juice: 0, pulse: 1, charge: 0 };
  const art: Stage = stage(W, H, (c) => paintTrap(c, v), 0.4);
  const f = frame({ drawing: art.node, lines: 4 });
  const g = svg('g');
  art.svg.append(g);
  const rose = LOOK.lit(COL.hormone);
  const paint = () => {
    const tmax = Math.max(120, Math.ceil((s.t + 10) / 60) * 60);
    const a = axes(LOOK, { x: 34, y: 232, w: 262, h: 68, dusk: true, across: { from: 0, to: tmax, marks: [0, tmax / 2, [tmax, `${tmax} seconds`]] }, up: { from: 0, to: 3, marks: [0, 1, 2, 3], name: 'touches it still remembers' } });
    redraw(g,
      words(14, 26, s.digesting ? 'Digesting' : s.shut ? 'Shut' : 'Open', { as: 'title' }),
      ...(s.shut ? [] : [words(312, 26, 'trigger hair'), leader(330, 32, 237, 74)]),
      ...(s.digesting ? [words(388, 26, 'juice floods in', { anchor: 'end', color: '#ffd98a' })] : []),
      ...a.ground,
      a.curve([[0, SHUT], [tmax, SHUT]], LOOK.color.cream, 1.6, '5 4'),
      a.curve(s.trace.map(([x, y]) => [x, Math.min(3, y)] as const), rose, 3),
      ...(s.touches ? [a.dot(s.t, Math.min(3, s.charge), rose, 5)] : []),
      words(302, a.Y(SHUT) + 1, 'enough to', { as: 'note', edge: 'none' }), words(302, a.Y(SHUT) + 15, 'shut it', { as: 'note', edge: 'none' }),
      // Touches in all, counted toward the five that start it digesting.
      words(302, 224, `touches: ${s.touches}`, { edge: 'none' }),
      ...Array.from({ length: DIGEST }, (_, i) => svg('circle', { cx: 308 + i * 17, cy: 239, r: 5.6, fill: i < s.touches ? rose : 'none', stroke: rose, 'stroke-width': 1.5 })),
    );
    art.paint();
    f.readout.textContent = s.touches === 0
      ? 'An open trap. Set the wait, then touch a trigger hair.'
      : s.digesting
        ? `${s.touches} touches: a struggling insect. The trap seals tight, floods itself with digestive juices and starts absorbing the nitrogen; it will reopen in a week or so.`
        : s.shut
          ? `Shut, after two touches close together. A fly inside keeps touching the hairs; at ${DIGEST} touches in all the trap starts to digest.`
          : s.touches === 1
            ? 'One touch: an electrical signal runs across the leaf, but one touch could be a raindrop. The trap waits for a second.'
            : `The first touch had faded by the time the second came, ${gap} seconds later. A slow drip of rain or a passing breeze doesn't shut the trap.`;
    if (!s.shut && s.touches >= 2) sawFade = true;
    if (s.digesting && sawFade) t.done();
  };
  // A touch: its signal crosses the leaf, and then the lobes swing.
  const move = stir(art.node, ctx, (dt) => {
    v.pulse = Math.min(1, v.pulse + dt * 1.4);
    if (s.shut && v.pulse > 0.35) v.shut = Math.min(1, v.shut + dt * 4);
    if (s.digesting) v.juice = Math.min(1, v.juice + dt * 0.9);
    art.flow();
  }, 2.6);
  const settle = (touched: boolean) => {
    v.pulse = touched ? 0 : 1;
    if (!s.shut) v.shut = v.juice = 0;
    if (!move.wake()) Object.assign(v, { pulse: 1, shut: s.shut ? 1 : 0, juice: s.digesting ? 1 : 0 });
    paint();
  };
  const gs = slider('Wait before each touch', 2, 60, 1, gap, (x) => `${x} s`, (x) => { gap = x; }, 'hormone');
  const go = button('Touch a trigger hair', () => { s = touch(s, gap); settle(true); }, false);
  const reset = button('Reset the trap', () => { s = fresh(); settle(false); });
  f.controls.append(gs.node, go, reset);
  paint();
  return f.node;
});
