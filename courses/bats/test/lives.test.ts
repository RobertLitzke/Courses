// @vitest-environment happy-dom
// Lesson 8, Long lives, slow births: the lifespan line and where bats fall,
// the colony model against mice, and each figure's goal.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { BATS, BIRDS, colony, COLONY, expected, fitLine, GROUND, growthRate, heft, lasts, meanTimes, mouseMonths, recovery, times } from '../src/figures/lives';
import { context, guess, setSlider, settle } from './helpers';

describe('lesson 8: long lives, slow births', () => {
  it('the ground mammals fit a gentle line; bats and birds sit well above it', () => {
    const { b } = fitLine(GROUND);
    expect(b).toBeGreaterThan(0.15);
    expect(b).toBeLessThan(0.3);
    expect(meanTimes(GROUND)).toBeCloseTo(1, 5);
    expect(expected(0.02)).toBeGreaterThan(3);
    expect(expected(0.02)).toBeLessThan(6);
    expect(times(BATS[0])).toBeGreaterThan(8);
    expect(meanTimes(BATS)).toBeGreaterThan(3);
    expect(meanTimes(BIRDS)).toBeGreaterThan(2);
    for (const bat of BATS) expect(times(bat), bat[0]).toBeGreaterThan(2);
  });

  it('a colony with one pup a year grows at most a tenth a year and takes decades to recover', () => {
    expect(growthRate(1)).toBeCloseTo(0.1, 6);
    const run = colony(1, 0.9, 0);
    expect(run[COLONY.lossAt]).toBeCloseTo(0.1, 6);
    const back = recovery(run)!;
    expect(back).toBeGreaterThan(30);
    expect(back).toBeLessThan(55);
    expect(recovery(colony(3, 0.9, 0))!).toBeLessThan(10);
    expect(recovery(colony(1, 0.9, 0.12))).toBeNull();
    expect(colony(1, 0.5, 0.12)[COLONY.years]).toBeLessThan(0.1);
    expect(mouseMonths(0.9)).toBeLessThan(12);
  });

  it('a ground mammal must be as heavy as a bear to last as long as a 7 g bat', () => {
    expect(lasts(216, BATS[0])).toBe(true);
    expect(lasts(40, BATS[0])).toBe(false);
    expect(lasts(800, BATS[0])).toBe(false);
    expect(heft(216)).toBe('a brown bear');
    expect(heft(0.007)).toBe('a shrew');
  });

  it('the lifespan figure is done once the sizes match', async () => {
    const f = FIGURES.lifespan(context(), 'placed');
    settle(f.node, 0, 400);
    expect(f.node.textContent).toContain('The bat outlasts it');
    settle(f.node, 0, 780);
    expect(f.node.textContent).toContain('a brown bear');
    await expect(f.done).resolves.toBeUndefined();
  });

  it('the colony figure is done when the yearly toll outruns births', async () => {
    const f = FIGURES['colony-recovery'](context(), 'fail');
    guess(f.node, 'Hardly any better');
    setSlider(f.node, 0, 55);
    expect(f.node.textContent).toContain('The bats took 44 years');
    setSlider(f.node, 2, 0.12);
    await expect(f.done).resolves.toBeUndefined();
  });

  it('a guess kept from the old question, about years, is not taken for an answer to this one', async () => {
    for (const kept of [1, 7]) {
      const f = FIGURES['colony-recovery']({ ...context(), memo: { kept, keep: () => {}, restored: false } } as never, 'fail');
      await new Promise((r) => setTimeout(r, 5));
      expect(f.node.textContent).not.toContain('Your guess was');
      expect([...f.node.querySelectorAll('button')].some((b) => b.textContent === 'Lock it in')).toBe(true);
    }
  });

  it('a guess kept from an older question is not taken for an answer in the other reworked figures', async () => {
    for (const [id, goal] of [['het-steady', 'zero'], ['turbine-cutin', 'half'], ['fat-budget', 'starve']] as const) for (const kept of [0, 3]) {
      const f = FIGURES[id]({ ...context(), memo: { kept, keep: () => {}, restored: true } } as never, goal);
      await new Promise((r) => setTimeout(r, 5));
      expect(f.node.textContent, id).not.toContain('Your guess was');
    }
  });

  it('the rabies still draws', () => {
    expect(FIGURES['rabies-numbers'](context()).node.querySelectorAll('circle').length).toBe(400);
  });
});
