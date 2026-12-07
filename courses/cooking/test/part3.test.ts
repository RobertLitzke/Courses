// @vitest-environment happy-dom
// Part III's own figures: oil into a yolk, split or held.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { pour } from '../src/figures/split-rescue';
import { context, guess, setSlider } from './helpers';

describe('split and rescue', () => {
  it('holds a slow start and splits a fast one', () => {
    expect(pour(0.3, 0.3).splitAt).toBe(-1);
    expect(pour(1, 1).splitAt).toBeGreaterThan(0);
    expect(pour(1, 1).splitAt).toBeLessThan(15);
  });
  it('takes a faster pour once the first 30 ml are in', () => {
    expect(pour(0.3, 3).splitAt).toBe(-1);
    expect(pour(0.3, 8).splitAt).toBeGreaterThan(30);
  });
  it('is done after a guess, a slow start and a faster finish', async () => {
    const h = FIGURES['split-rescue'](context(), 'hold');
    guess(h.node, 'It splits within the first spoonful');
    const inputs = h.node.querySelectorAll('input[type=range]');
    const pos = (v: number, input: HTMLInputElement) => {
      // log slider: position runs 0..max between 0.05 and 8
      const max = Number(input.max);
      return Math.round((Math.log(v / 0.05) / Math.log(8 / 0.05)) * max);
    };
    setSlider(h.node, 0, pos(0.25, inputs[0] as HTMLInputElement));
    setSlider(h.node, 1, pos(2.5, inputs[1] as HTMLInputElement));
    await expect(h.done).resolves.toBeUndefined();
  });
});
