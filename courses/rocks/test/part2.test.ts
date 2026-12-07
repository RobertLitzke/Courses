// @vitest-environment happy-dom
// Part II's figures: the models against known numbers, and each goal reachable.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { bodyOf } from '../src/figures/kiln';
import { boosted, colourWord, flashBrightness } from '../src/figures/layers';
import { strike } from '../src/figures/knap';
import { context, setSlider } from './helpers';

describe('the porcelain kiln', () => {
  it('makes porcelain from the classic recipe and not from clay alone', () => {
    expect(bodyOf(0.25, 1350)).toBe('porcelain');
    expect(bodyOf(0, 1450)).toBe('porous');
    expect(bodyOf(0.25, 1000)).toBe('porous');
    expect(bodyOf(0.5, 1400)).toBe('slumped');
  });
  it('is done on a porcelain cup', async () => {
    const h = FIGURES.kiln(context(), 'porcelain');
    setSlider(h.node, 0, 0.25);
    setSlider(h.node, 1, 1350);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('thin layers', () => {
  it('boosts blue from thin layers and orange from thicker ones', () => {
    expect(colourWord(boosted(155))).toBe('blue');
    expect(colourWord(boosted(200))).toBe('orange');
    expect(flashBrightness(0)).toBe(1);
    expect(flashBrightness(15)).toBeLessThan(0.01);
  });
  it('is done after a blue and an orange flash', async () => {
    const h = FIGURES.layers(context(), 'flash');
    setSlider(h.node, 0, 0);
    setSlider(h.node, 1, 156);
    setSlider(h.node, 1, 200);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the silicate builder', () => {
  it('is done after all five structures', async () => {
    const { click } = await import('./helpers');
    const h = FIGURES.silicates(context(), 'all');
    for (const s of ['Single chains', 'Double chains', 'Sheets', 'Frameworks']) click(h.node, s);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the knapping block', () => {
  it('takes a flake only off an acute edge, struck near it', () => {
    expect(strike(75, 8)).toEqual({ result: 'flake', length: 40 });
    expect(strike(95, 8).result).toBe('none');
    expect(strike(75, 1).result).toBe('crush');
    expect(strike(85, 15).result).toBe('none');
  });
  it('is done on a long flake', async () => {
    const { click } = await import('./helpers');
    const h = FIGURES.knap(context(), 'flake');
    setSlider(h.node, 0, 75);
    setSlider(h.node, 1, 8);
    click(h.node, 'Strike');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the crystal grower', () => {
  it('leaves the slow faces', async () => {
    const { habit, outline } = await import('../src/figures/grower');
    expect(habit(1)).toBe('both');
    expect(habit(2)).toBe('cube');
    expect(habit(0.5)).toBe('octahedron');
    expect(outline(1, 1)).toHaveLength(8);
    expect(outline(1, 2)).toHaveLength(4);
  });
  it('is done on a cube and an octahedron', async () => {
    const h = FIGURES.grower(context(), 'both');
    setSlider(h.node, 0, 2);
    setSlider(h.node, 0, 0.5);
    await expect(h.done).resolves.toBeUndefined();
  });
});
