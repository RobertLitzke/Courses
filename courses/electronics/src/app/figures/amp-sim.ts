// The one-transistor amplifier worked out moment by moment, for amp-relief.ts:
// the stage of the lesson (9 V, R1 47 kΩ, Rc 4.7 kΩ, Re 1 kΩ, β 200), solved
// by circuit-kit with its real, curved transistor at every step.
//
// A cycle at 1 kHz is far too short for the 10 µF input capacitor to change
// its charge, so the capacitor is a source holding its resting voltage in
// series with the input, and each moment is a steady solve. (Checked against
// the capacitor stepped through time in amp-sim.test.ts.) Left out: the output
// capacitor and what it feeds, and the transistor's own tiny capacitances.

import type { Part } from 'circuit-kit/parts';
import { solve } from 'circuit-kit/solve';

export const SUPPLY = 9;
export const RC = 4700;
export const RE = 1000;
/** Below this the transistor is as good as off (the collector within 0.1 V of the supply), amps. */
const OFF = 0.1 / RC;
/** Closer than this the collector has come down to the emitter, volts. */
const SHUT = 0.2;

export interface Moment {
  /** Volts at the base, collector and emitter. */
  b: number;
  c: number;
  e: number;
  /** Amps down through Rc, and down the divider (R1). */
  main: number;
  side: number;
}

export const atTop = (m: Moment): boolean => m.main < OFF;
export const atBottom = (m: Moment): boolean => m.c - m.e < SHUT;

export interface Amp {
  /** The divider's lower resistor, ohms: it sets where the base rests. */
  bias: (r2: number) => void;
  /** With no signal. */
  rest: () => Moment;
  /** With the input `x` volts from its own rest. */
  at: (x: number) => Moment;
}

export function makeAmp(r2 = 10_000): Amp {
  const low = { id: 'r2', kind: 'resistor' as const, a: 'b', b: 'gnd', ohms: r2 };
  const held = { id: 'cin', kind: 'source' as const, a: 'b', b: 'gnd', volts: 0 };
  const stage: Part[] = [
    { id: 'bat', kind: 'source', a: 'v9', b: 'gnd', volts: SUPPLY },
    { id: 'r1', kind: 'resistor', a: 'v9', b: 'b', ohms: 47_000 }, low,
    { id: 'rc', kind: 'resistor', a: 'v9', b: 'c', ohms: RC },
    { id: 're', kind: 'resistor', a: 'e', b: 'gnd', ohms: RE },
    { id: 'q', kind: 'bjt', type: 'npn', c: 'c', b: 'b', e: 'e', beta: 200 },
  ];
  let guess: Record<string, number> | undefined;
  const run = (parts: Part[]): Moment => {
    const s = solve(parts, { guess });
    guess = s.v;
    return { b: s.v.b, c: s.v.c, e: s.v.e, main: s.i.rc, side: s.i.r1 };
  };
  let still = run(stage);
  return {
    bias(ohms) {
      if (ohms === low.ohms) return;
      low.ohms = ohms;
      still = run(stage);
    },
    rest: () => still,
    at(x) {
      held.volts = still.b + x;
      return run([...stage, held]);
    },
  };
}
