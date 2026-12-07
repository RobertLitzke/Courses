// @vitest-environment happy-dom
// Part I's figures: the models against known numbers, and each goal reachable.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { graphiteSlide, honeycomb } from '../src/figures/lattice';
import { scratchMark } from '../src/figures/scratch';
import { cleave } from '../src/figures/cleave';
import { bands, colourName } from '../src/figures/chromium';
import { washedOut } from '../src/figures/pan';
import { click, context, guess, setSlider } from './helpers';

describe('the lattice, carbon mode', () => {
  it('joins every inner diamond atom to three on the page', () => {
    const { atoms, bonds } = honeycomb(0, 0, 200, 150, 17);
    const count = atoms.map(() => 0);
    for (const b of bonds) { count[b.a]++; count[b.b]++; }
    const inner = atoms.map((a, i) => ({ a, i })).filter(({ a }) => a.x > 20 && a.x < 180 && a.y > 20 && a.y < 130);
    expect(inner.length).toBeGreaterThan(10);
    for (const { i } of inner) expect(count[i]).toBe(3);
  });
  it('slides graphite only once the push beats the weak bonds', () => {
    expect(graphiteSlide(1, 3)).toBe(0);
    expect(graphiteSlide(3, 3)).toBeGreaterThan(graphiteSlide(3, 1));
  });
  it('is done once both have been pushed', async () => {
    const h = FIGURES.lattice(context(), 'compare', { mode: 'carbon' });
    setSlider(h.node, 0, 4);
    click(h.node, 'Diamond');
    setSlider(h.node, 0, 10);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the scratch test', () => {
  it('marks the softer of two, and calls a near tie a draw', () => {
    expect(scratchMark('steel', 3)).toEqual({ mark: 'groove', on: 'stone' });
    expect(scratchMark('steel', 7)).toEqual({ mark: 'trail', on: 'stone' });
    expect(scratchMark('nail', 7).mark).toBe('none');
    expect(scratchMark('glass', 7)).toEqual({ mark: 'groove', on: 'glass' });
    expect(scratchMark('glass', 3)).toEqual({ mark: 'trail', on: 'glass' });
    expect(scratchMark('steel', 5).mark).toBe('faint');
  });
  it('is done after a trail is wiped and a groove seen', async () => {
    const h = FIGURES.scratch(context(), 'wipe');
    guess(h.node, 'Steel worn off onto the quartz');
    click(h.node, 'Wipe the line');
    click(h.node, 'calcite');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('cleavage', () => {
  it('splits the biggest piece into two that fill it', () => {
    const one = [{ u0: 0, u1: 1, v0: 0, v1: 1 }];
    const two = cleave(one, 0.5, true);
    expect(two).toHaveLength(2);
    expect(two.reduce((a, p) => a + (p.u1 - p.u0) * (p.v1 - p.v0), 0)).toBeCloseTo(1);
  });
  it('is done after calcite twice and quartz once', async () => {
    const h = FIGURES.cleave(context(), 'cleave');
    click(h.node, 'Strike it');
    click(h.node, 'Strike it');
    click(h.node, 'Quartz');
    click(h.node, 'Strike it');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('chromium colour', () => {
  it('puts the bands where ruby and emerald have them', () => {
    expect(bands(1)[0]).toBe(555);
    expect(bands(0)[0]).toBe(610);
  });
  it('looks red with a strong field and green with a weak one', () => {
    expect(colourName(1)).toBe('red');
    expect(colourName(0)).toBe('green');
    expect(colourName(0.5)).toBe('between');
  });
  it('is done once both have been seen', async () => {
    const h = FIGURES.chromium(context(), 'both');
    setSlider(h.node, 0, 1);
    setSlider(h.node, 0, 0);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the streak plate', () => {
  it('is done after three minerals, one with no streak', async () => {
    const h = FIGURES.streak(context(), 'rub');
    guess(h.node, 'Red-brown');
    click(h.node, 'pyrite');
    click(h.node, 'Rub it on the plate');
    click(h.node, 'quartz');
    click(h.node, 'Rub it on the plate');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the gold pan', () => {
  it('washes out light grains before heavy ones', () => {
    const quartz = { sg: 2.65, flat: false };
    const mica = { sg: 2.9, flat: true };
    const gold = { sg: 17, flat: true };
    expect(washedOut(mica, 2)).toBe(true);
    expect(washedOut(quartz, 2)).toBe(false);
    expect(washedOut(quartz, 3)).toBe(true);
    expect(washedOut(gold, 9)).toBe(false);
    expect(washedOut(gold, 10)).toBe(true);
  });
  it('is done with only heavy grains and gold left', async () => {
    const h = FIGURES.pan(context(), 'pan');
    guess(h.node, 'The grains heaviest for their size');
    setSlider(h.node, 0, 4);
    await expect(h.done).resolves.toBeUndefined();
  });
});
