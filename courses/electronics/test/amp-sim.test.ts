// The amplifier of the relief figure: its gain is Rc / (Re + r_e), it stops at the supply and at the
// emitter, and leaving the capacitor's charge fixed for a cycle changes nothing worth seeing.
import { describe, expect, it } from 'vitest';
import type { Part } from 'circuit-kit/parts';
import { simulate } from 'circuit-kit/sim';
import { atBottom, atTop, makeAmp, RC, RE } from '../src/app/figures/amp-sim';

describe('the amplifier in relief', () => {
  it('rests where the lesson says', () => {
    const m = makeAmp().rest();
    expect(m.b).toBeGreaterThan(1.5);
    expect(m.b).toBeLessThan(1.6); // 1.58 V before the base draws its current
    expect(m.c).toBeGreaterThan(4.4);
    expect(m.c).toBeLessThan(5);
  });

  it('gains Rc / (Re + 26 mV / Ie), upside down', () => {
    const a = makeAmp();
    const re = 0.026 / a.rest().main;
    const gain = (a.at(0.02).c - a.at(-0.02).c) / 0.04;
    expect(gain).toBeLessThan(0);
    expect(-gain / (RC / (RE + re))).toBeGreaterThan(0.98);
    expect(-gain / (RC / (RE + re))).toBeLessThan(1.02);
  });

  it('stops at the supply and at the emitter', () => {
    const a = makeAmp();
    const [low, high] = [a.at(-1), a.at(1)];
    expect(atTop(low)).toBe(true);
    expect(low.c).toBeGreaterThan(8.9);
    expect(low.c).toBeLessThanOrEqual(9);
    expect(atBottom(high)).toBe(true);
    // The two resistors share the whole 9 V: about 9 / (Rc + Re) amps and no more, while the base stays near there.
    expect(a.at(0.72).main / (9 / (RC + RE))).toBeCloseTo(1, 1);
  });

  it('clips first on the side the bias leaves short', () => {
    const [low, high] = [makeAmp(4700), makeAmp(15_000)];
    expect([atTop(low.at(-0.5)), atBottom(low.at(0.5))]).toEqual([true, false]);
    expect([atTop(high.at(-0.5)), atBottom(high.at(0.5))]).toEqual([false, true]);
  });

  it('matches the real input capacitor stepped through a cycle', () => {
    const [amp, hz] = [0.3, 1000];
    const parts: Part[] = [
      { id: 'bat', kind: 'source', a: 'v9', b: 'gnd', volts: 9 },
      { id: 'r1', kind: 'resistor', a: 'v9', b: 'b', ohms: 47_000 }, { id: 'r2', kind: 'resistor', a: 'b', b: 'gnd', ohms: 10_000 },
      { id: 'rc', kind: 'resistor', a: 'v9', b: 'c', ohms: RC }, { id: 're', kind: 'resistor', a: 'e', b: 'gnd', ohms: RE },
      { id: 'q', kind: 'bjt', type: 'npn', c: 'c', b: 'b', e: 'e', beta: 200 },
      { id: 'sig', kind: 'source', a: 'in', b: 'gnd', volts: 0, wave: { shape: 'sine', amp, hz } },
      { id: 'cin', kind: 'capacitor', a: 'in', b: 'b', farads: 10e-6 },
    ];
    const sim = simulate(parts, { settled: true });
    const a = makeAmp();
    for (let k = 1; k <= 100; k++) {
      const s = sim.step(1e-5);
      expect(Math.abs(s.v.c - a.at(amp * Math.sin(2 * Math.PI * hz * k * 1e-5)).c)).toBeLessThan(0.05);
    }
  });
});
