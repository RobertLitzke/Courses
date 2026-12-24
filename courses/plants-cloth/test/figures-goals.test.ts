// @vitest-environment happy-dom
// Each figure's model against the numbers in its lesson, and every goal reachable.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { PONDS, maxStretch, retProgress, retState, wellRetted } from '../src/figures/flax';
import { CHANNELS, fibreOn, pressure } from '../src/figures/cotton';
import { FIBRES, breakingKm } from '../src/figures/cellulose';
import { bombState } from '../src/figures/dye-plants';
import { click, context, guess, setSlider } from './helpers';

describe('flax', () => {
  it('rets in about ten days at 20 °C, about twice as fast for every 10 °C warmer', () => {
    const right = (temp: number) => [...Array(121).keys()].map((d) => d / 4).filter((d) => wellRetted(retProgress(d, temp)));
    expect(right(20)[0]).toBeGreaterThan(7);
    expect(right(20)[0]).toBeLessThan(11);
    expect(right(30)[0]).toBeLessThan(right(20)[0] / 1.8);
    expect(right(12).length).toBeGreaterThan(0);
    expect(retState(0.2).clean).toBeLessThan(0.1);
    expect(retState(3).strength).toBeLessThan(0.5);
    expect(PONDS.map((p) => p.temp)).toEqual([12, 20, 30]);
  });
  it('lets a wall stretch until its strands lie straight', () => {
    expect(maxStretch(8)).toBeGreaterThan(0.015);
    expect(maxStretch(8)).toBeLessThan(0.03);
    expect(maxStretch(25)).toBeGreaterThan(0.08);
    expect(maxStretch(40)).toBeGreaterThan(0.25);
  });
  it('reaches its goals', async () => {
    const ret = FIGURES.ret(context(), 'retted');
    setSlider(ret.node, 0, 4);
    click(ret.node, 'Lift the flax out');
    expect(ret.node.textContent).toContain('Under-retted');
    setSlider(ret.node, 0, 10);
    expect(ret.node.textContent).not.toContain('Well retted');
    click(ret.node, 'Lift the flax out');
    expect(ret.node.textContent).toContain('Well retted');
    await expect(ret.done).resolves.toBeUndefined();

    const angle = FIGURES.angle(context(), 'ends');
    click(angle.node, 'Flax');
    setSlider(angle.node, 1, 0.1);
    click(angle.node, 'Coir');
    setSlider(angle.node, 1, 0.2);
    await expect(angle.done).resolves.toBeUndefined();
  });
});

describe('cotton', () => {
  it('grows upland length with its channels shut a week, longer shut longer, short never shut', () => {
    const at = (i: number) => fibreOn(50, CHANNELS[i].shut).mm;
    expect(at(0)).toBeGreaterThan(25);
    expect(at(0)).toBeLessThan(31);
    expect(at(1)).toBeGreaterThan(34);
    expect(at(1)).toBeLessThan(40);
    expect(at(2)).toBeLessThan(at(0) / 2);
    expect(pressure(13, CHANNELS[0].shut)).toBeGreaterThan(pressure(13, undefined));
    expect(fibreOn(50, CHANNELS[0].shut).wall).toBeGreaterThan(0.9);
    expect(fibreOn(15, CHANNELS[0].shut).wall).toBe(0);
  });
  it('reaches its goals', async () => {
    const grow = FIGURES.grow(context(), 'compare');
    guess(grow.node, 'Shorter');
    click(grow.node, 'Shut days 10 to 16');
    setSlider(grow.node, 0, 30);
    click(grow.node, 'Never shut');
    setSlider(grow.node, 0, 31);
    await expect(grow.done).resolves.toBeUndefined();

    const dry = FIGURES.collapse(context(), 'dried');
    setSlider(dry.node, 0, 1);
    click(dry.node, 'Immature');
    setSlider(dry.node, 0, 0.98);
    await expect(dry.done).resolves.toBeUndefined();
  });
});

describe('cellulose', () => {
  it('keeps cotton about as strong wet, and halves viscose', () => {
    const cotton = FIBRES.findIndex((f) => f.name === 'Cotton');
    const viscose = FIBRES.findIndex((f) => f.name === 'Viscose');
    expect(breakingKm(cotton, true)).toBeGreaterThanOrEqual(breakingKm(cotton, false));
    expect(breakingKm(viscose, true) / breakingKm(viscose, false)).toBeCloseTo(0.5, 1);
  });
  it('reaches its goal', async () => {
    const h = FIGURES.chains(context(), 'wet');
    click(h.node, 'Viscose');
    setSlider(h.node, 0, 25);
    click(h.node, 'Wet');
    setSlider(h.node, 0, 12);
    click(h.node, 'Cotton');
    setSlider(h.node, 0, 40);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('dye plants', () => {
  it('makes no blue from a scalded leaf, and blue only after air', () => {
    expect(bombState('steeped', false, 3).indigo).toBe(0);
    expect(bombState('steeped', false, 3).indoxyl).toBeCloseTo(1);
    expect(bombState('beaten', true, 3).indigo).toBe(0);
    expect(bombState('beaten', false, 3).indigo).toBeCloseTo(1);
  });
  it('reaches its goal', async () => {
    const h = FIGURES.bomb(context(), 'blue');
    click(h.node, 'Crush and steep');
    click(h.node, 'Beat in air');
    click(h.node, 'Scalded leaf');
    click(h.node, 'Crush and steep');
    await expect(h.done).resolves.toBeUndefined();
  });
});
