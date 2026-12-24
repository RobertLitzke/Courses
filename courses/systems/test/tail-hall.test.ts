// @vitest-environment happy-dom
import { makeRng } from 'didactics/rng';
import { describe, expect, it, vi } from 'vitest';
import { FIGURES } from '../src/figures';
import { percentile, slowShare } from '../src/figures/tail';
import { ask, count, HALL, HEDGE, longer, machineAt, placeOf, SLOW, tally, twin } from '../src/figures/tail-hall-model';
import { lampAt, pickAt } from '../src/figures/tail-hall-art';
import { click, context, setSlider } from './helpers';

const many = (n: number, hedge: boolean, runs: number, sick = new Set<number>()) => {
  const rng = makeRng(5);
  const a = tally();
  const q = ask(rng, n, hedge, sick);
  for (let k = 0; k < runs; k++) count(a, ask(rng, n, hedge, sick, q));
  a.times.sort((x, y) => x - y);
  return { p50: percentile(a.times, 0.5), slow: a.times.filter((v) => v >= SLOW).length / runs, extra: a.copies / a.asked };
};

describe('the hall: the arithmetic', () => {
  it('one machine is slow 1 time in 100, 100 machines 63% (Dean and Barroso, 2013)', () => {
    expect(longer(SLOW)).toBeCloseTo(0.01, 6);
    expect(many(1, false, 20000).slow).toBeCloseTo(0.01, 2);
    expect(slowShare(100, 0.01)).toBeCloseTo(0.634, 3);
    expect(Math.abs(many(100, false, 8000).slow - slowShare(100, 0.01))).toBeLessThan(0.02);
    expect(many(HALL, false, 300).slow).toBe(1);
  });

  it('second copies: a query is slow only when both are, for under 5% more requests', () => {
    expect(longer(HEDGE)).toBeLessThan(0.05);
    expect(longer(12)).toBeGreaterThan(0.05);
    const r = many(HALL, true, 3000);
    expect(Math.abs(r.slow - slowShare(HALL, 0.0001))).toBeLessThan(0.025);
    expect(slowShare(HALL, 0.0001)).toBeCloseTo(0.181, 3);
    expect(r.extra).toBeCloseTo(longer(HEDGE), 3);
    expect(r.p50).toBeLessThan(SLOW);
  });

  it('a machine made slow holds up every query, until a second copy is sent', () => {
    expect(many(10, false, 500, new Set([3])).slow).toBe(1);
    expect(many(10, true, 2000, new Set([3])).slow).toBeLessThan(0.03);
  });

  it('every machine has one place, a twin across the aisle, and can be tapped', () => {
    const seen = new Set<string>();
    for (let i = 0; i < HALL; i++) {
      const p = placeOf(i);
      seen.add(Object.values(p).join());
      expect(machineAt(p.row, p.col, p.shelf, p.slot)).toBe(i);
      expect(twin(twin(i))).toBe(i);
      expect(twin(i)).not.toBe(i);
      const [x, y] = lampAt(i);
      expect(pickAt(x, y)).toBe(i);
    }
    expect(seen.size).toBe(HALL);
  });
});

describe('the hall: the figure', () => {
  it('starts with its goal unmet, and says what a query does', async () => {
    let done = false;
    const h = FIGURES['tail-hall'](context(), 'home');
    h.done!.then(() => (done = true));
    await Promise.resolve();
    expect(done).toBe(false);
    expect(h.node.textContent).toContain('2,000 machines');
  });

  it('is done with a second copy, not without one', async () => {
    // Reduced motion shows the thousand at once.
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    let done = false;
    const h = FIGURES['tail-hall'](context(), 'home');
    h.done!.then(() => (done = true));
    click(h.node, 'Send a query');
    expect(h.node.textContent).toContain('for the whole query');
    setSlider(h.node, 0, 1000);
    click(h.node, 'Send 1,000');
    await Promise.resolve();
    expect(h.node.textContent).toContain('100%');
    expect(done).toBe(false);
    click(h.node, 'Second copy to another machine after 12.5 ms');
    click(h.node, 'Send 1,000');
    await Promise.resolve();
    expect(done).toBe(true);
    vi.unstubAllGlobals();
  });
});
