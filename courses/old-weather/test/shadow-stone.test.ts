// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { alpha, crossing, depthFromRain, rainFromDepth } from '../src/figures/shadow-stone';

describe('the soil rain gauge', () => {
  it('follows Retallack\'s fit both ways', () => {
    expect(rainFromDepth(40)).toBeCloseTo(374, 0);
    expect(depthFromRain(rainFromDepth(80))).toBeCloseTo(80, 3);
    expect(depthFromRain(1200)).toBeNull();
  });
});

describe('heavy water across a range', () => {
  it('fractionates as measured', () => {
    expect(alpha(20)).toBeCloseTo(1.0098, 3);
    expect(alpha(0)).toBeCloseTo(1.0117, 3);
  });
  it('makes lee rain lighter as the range rises, and colder climates lighter still', () => {
    const low = crossing(500);
    const high = crossing(2500);
    expect(low.lee).toBeCloseTo(low.windward, 1);
    expect(high.lee).toBeLessThan(low.lee - 4);
    const cold = crossing(2500, 7);
    expect(cold.lee).toBeLessThan(high.lee - 1);
    expect(cold.windward).toBeLessThan(high.windward - 1);
    // The contrast across the range hardly changes: it belongs to the mountain.
    expect(Math.abs((cold.windward - cold.lee) - (high.windward - high.lee))).toBeLessThan(1);
  });
});
