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

const setRange = (node: HTMLElement, value: number) => {
  const input = node.querySelector('input[type=range]') as HTMLInputElement;
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
};

describe('tiles round a point', () => {
  it('closes the circle only for triangles, squares and hexagons', async () => {
    const { around } = await import('../src/figures/crystals');
    expect(around(3)).toEqual({ fit: 6, gap: 0 });
    expect(around(4)).toEqual({ fit: 4, gap: 0 });
    expect(around(6)).toEqual({ fit: 3, gap: 0 });
    expect(around(5)).toEqual({ fit: 3, gap: 36 });
    expect(around(8)).toEqual({ fit: 2, gap: 90 });
  });
  it('is done once the pentagons are shown', async () => {
    const h = FIGURES.tiles(context(), 'gap');
    guess(h.node, 'Pentagons');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('Bragg reflection', () => {
  it('is bright only where the extra path is a whole number of wavelengths', async () => {
    const { bragg, extra } = await import('../src/figures/crystals');
    expect(extra(14)).toBeCloseTo(1, 6);
    expect(bragg(14)).toBeCloseTo(1, 6);
    expect(bragg(10)).toBeLessThan(0.05);
    expect(bragg(29)).toBeGreaterThan(0.8);
  });
  it('is done at a bright angle after the guess', async () => {
    const h = FIGURES.bragg(context(), 'bright');
    guess(h.node, 'It flashes bright only at a few exact angles');
    setRange(h.node, 14);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('a grain between crossed polarisers', () => {
  it('goes dark four times a turn', async () => {
    const { shine } = await import('../src/figures/crystals');
    for (const d of [0, 90, 180, 270]) expect(shine(d)).toBeLessThan(1e-9);
    for (const d of [45, 135, 225, 315]) expect(shine(d)).toBeCloseTo(1, 9);
  });
  it('is done when a quartz grain is turned to extinction', async () => {
    const h = FIGURES.polar(context(), 'dark');
    guess(h.node, 'Four times');
    setRange(h.node, 90);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the cut stone', () => {
  it('returns light over a wide range for diamond and a narrow one for glass', async () => {
    const { returned, critical } = await import('../src/figures/gems');
    expect(critical(2.42)).toBeCloseTo(24.4, 1);
    expect(returned(44, 2.42)).toBe(5);
    expect(returned(50, 2.42)).toBe(5);
    expect(returned(44, 1.54)).toBe(5);
    expect(returned(50, 1.54)).toBe(0);
    expect(returned(34, 1.54)).toBe(0);
  });
  it('is done when a glass stone returns all five rays', async () => {
    const h = FIGURES.cut(context(), 'back');
    guess(h.node, 'Diamond');
    const glass = [...h.node.querySelectorAll('button')].find((b) => b.textContent === 'Glass' && !(b as HTMLButtonElement).disabled);
    (glass as HTMLButtonElement | undefined)?.click();
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the cut-off grade', () => {
  it('falls as the price rises, so more blocks become ore', async () => {
    const { cutoff, oreBlocks } = await import('../src/figures/ores');
    expect(cutoff(6)).toBeLessThan(cutoff(3));
    expect(oreBlocks(6)).toBeGreaterThan(oreBlocks(3));
  });
  it('is done once the price reaches $6 after the guess', async () => {
    const h = FIGURES.cutoff(context(), 'price');
    guess(h.node, 'More of the same rock becomes ore');
    setRange(h.node, 6);
    await expect(h.done).resolves.toBeUndefined();
  });
});
