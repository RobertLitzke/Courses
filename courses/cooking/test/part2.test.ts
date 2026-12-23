// @vitest-environment happy-dom
// Part II's own figures: the crowded pan and wok.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { cook, PAN, WOK } from '../src/figures/crowded-pan';
import { context, setSlider } from './helpers';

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
  it('is done in pan mode once a 200 g load is seen browning', async () => {
    const h = FIGURES['crowded-pan'](context(), 'brown', { mode: 'pan' });
    setSlider(h.node, 0, 200);
    setSlider(h.node, 1, 180);
    await expect(h.done).resolves.toBeUndefined();
  });
  it('is done in wok mode with a strong burner', async () => {
    const h = FIGURES['crowded-pan'](context(), 'wok', { mode: 'wok' });
    const p = h.node.querySelectorAll('input[type=range]')[1] as HTMLInputElement;
    setSlider(h.node, 1, Number(p.max));
    setSlider(h.node, 2, 120);
    await expect(h.done).resolves.toBeUndefined();
  });
});
