// @vitest-environment happy-dom
// The branches' figures: the models against known numbers, and each goal reachable.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { LANDS_KM } from '../src/figures/meteorite';
import { context, guess } from './helpers';

describe('the strewn field', () => {
  it('lands bigger stones further down-track', () => {
    for (let i = 1; i < LANDS_KM.length; i++) expect(LANDS_KM[i]).toBeGreaterThan(LANDS_KM[i - 1]);
  });
  it('is done once the biggest stones are shown', async () => {
    const h = FIGURES.strewn(context(), 'big');
    guess(h.node, 'At the far end, the way it was flying');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the agate hunt', () => {
  it('glows with the sun ahead and not behind', async () => {
    const { glow } = await import('../src/figures/backlight');
    expect(glow(0)).toBe(1);
    expect(glow(180)).toBe(0);
    expect(glow(90)).toBeLessThan(0.01);
  });
  it('is done after three agates', async () => {
    const h = FIGURES.backlight(context(), 'find');
    guess(h.node, 'Ahead of you, shining towards you');
    // Each pick redraws the patch, so take the first agate left each time.
    for (let i = 0; i < 3; i++) h.node.querySelector('[data-stone="agate"]')?.dispatchEvent(new Event('click'));
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the varves', () => {
  it('lays thick silt in the melt season and thin clay under the ice', async () => {
    const { laid, melting } = await import('../src/figures/varves');
    expect(melting(5)).toBe(true);
    expect(melting(0)).toBe(false);
    expect(laid(5)).toBeGreaterThan(laid(0));
  });
  it('is done after a year', async () => {
    const h = FIGURES.varves(context(), 'year');
    guess(h.node, 'Only fine clay, slowly, in a thin layer');
    await expect(h.done).resolves.toBeUndefined();
  });
});
