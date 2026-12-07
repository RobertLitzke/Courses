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
    guess(h.node, 'About 10 hours');
    setSlider(h.node, 0, 2);
    const time = h.node.querySelectorAll('input[type=range]')[1] as HTMLInputElement;
    setSlider(h.node, 1, Number(time.max));
    await expect(h.done).resolves.toBeUndefined();
  });
});
