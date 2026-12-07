// @vitest-environment happy-dom
// Part II's own figures: the crowded pan and wok.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { cook, PAN, WOK } from '../src/figures/crowded-pan';
import { context, guess, setSlider } from './helpers';

describe('the crowded pan', () => {
  it('browns 250 g in about 3 minutes and 500 g in about 7', () => {
    expect(cook({ load: 250, ...PAN }).brownAt / 60).toBeCloseTo(3, 0);
    expect(cook({ load: 500, ...PAN }).brownAt / 60).toBeGreaterThan(6);
    expect(cook({ load: 500, ...PAN }).wetSeconds).toBeGreaterThan(cook({ load: 250, ...PAN }).wetSeconds + 120);
  });
  it('lets a strong burner keep 500 g of greens out of the wet stage', () => {
    expect(cook({ load: 500, power: 2000, ...WOK }).wetSeconds).toBeGreaterThan(120);
    expect(cook({ load: 500, power: 6000, ...WOK }).wetSeconds).toBe(0);
  });
  it('is done in pan mode after a guess and a 200 g load', async () => {
    const h = FIGURES['crowded-pan'](context(), 'brown', { mode: 'pan' });
    guess(h.node, 'After about 7 minutes');
    setSlider(h.node, 0, 200);
    await expect(h.done).resolves.toBeUndefined();
  });
  it('is done in wok mode after a guess and a strong burner', async () => {
    const h = FIGURES['crowded-pan'](context(), 'wok', { mode: 'wok' });
    guess(h.node, 'About 6 kW');
    const p = h.node.querySelectorAll('input[type=range]')[1] as HTMLInputElement;
    setSlider(h.node, 1, Number(p.max));
    await expect(h.done).resolves.toBeUndefined();
  });
});
