// @vitest-environment happy-dom
// Part I's own figures: the salt bench's physics and goal.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { halfTime, slabConc } from '../src/figures/salt-bench';
import { context, guess, setSlider } from './helpers';

describe('the salt bench', () => {
  it('reaches half at the middle of a 1 cm slice in about 2.6 hours', () => {
    expect(halfTime(0.01) / 3600).toBeCloseTo(2.6, 1);
    expect(slabConc(0, 0.01, halfTime(0.01))).toBeCloseTo(0.5, 2);
  });
  it('follows the square law', () => {
    expect(halfTime(0.02) / halfTime(0.01)).toBeCloseTo(4, 5);
  });
  it('is salted fully at the faces and not at all in the middle at first', () => {
    expect(slabConc(0.005, 0.01, 60)).toBeCloseTo(1, 2);
    expect(slabConc(0, 0.01, 60)).toBeLessThan(0.001);
  });
  it('is done after a guess and a 2 cm slice salted through to half', async () => {
    const h = FIGURES['salt-bench'](context(), 'through');
    // The evidence for the answer: when the thin slice is half-salted, the thick one's middle has almost none.
    const words = [...h.node.querySelectorAll('text')].map((x) => x.textContent).join(' ');
    expect(words).toMatch(/1 cm: middle 50%/);
    expect(words).toMatch(/2 cm: middle 4%/);
    guess(h.node, 'Much more than twice as long');
    expect(h.node.querySelector('.fig-verdict.right')).not.toBeNull();
    const time = h.node.querySelectorAll('input[type=range]')[1] as HTMLInputElement;
    setSlider(h.node, 1, Number(time.max));
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the heat bench', () => {
  it('heats a 1 cm slice in about 3 minutes and a 2 cm one in about 11', async () => {
    const { minutesTo, simulate } = await import('../src/figures/heat-bench');
    expect(minutesTo(1)).toBeGreaterThan(2.5);
    expect(minutesTo(1)).toBeLessThan(3.2);
    expect(minutesTo(2)).toBeGreaterThan(10);
    expect(minutesTo(2)).toBeLessThan(12.5);
    const r = simulate(5, 30, 60);
    expect(Math.max(...r.centre)).toBeGreaterThan(r.centre[300] + 5);
  });
  it('is done after a guess and a 2 cm slice cooked through', async () => {
    const h = FIGURES['heat-bench'](context(), 'through');
    const words = [...h.node.querySelectorAll('text')].map((x) => x.textContent).join(' ');
    expect(words).toMatch(/1 cm: middle 9\d °C/);
    expect(words).toMatch(/2 cm: middle 46 °C/);
    guess(h.node, 'Much more than twice as long');
    expect(h.node.querySelector('.fig-verdict.right')).not.toBeNull();
    expect(h.node.querySelector('.fig-readout')!.textContent).toMatch(/4 times as long/);
    const time = h.node.querySelectorAll('input[type=range]')[1] as HTMLInputElement;
    setSlider(h.node, 1, Number(time.max));
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('guesses kept from before the questions changed', () => {
  it('marks nothing for an old pick, and asks the new question', async () => {
    for (const id of ['salt-bench', 'heat-bench']) {
      const h = FIGURES[id]({ ...context(), memo: { restored: true, kept: 1, keep: () => {} } }, 'through');
      await new Promise((r) => setTimeout(r, 0));
      expect(h.node.querySelector('.fig-verdict'), id).toBeNull();
      expect(h.node.querySelectorAll('.chip'), id).toHaveLength(3);
    }
  });
});
