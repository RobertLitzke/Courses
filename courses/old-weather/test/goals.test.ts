// @vitest-environment happy-dom
// Every goal a lesson sets can be met by moving the figure's own controls.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { compass, meanDirection, roseCounts } from '../src/figures/fossil-dunes';
import { deposit, settling } from '../src/figures/ice-winds';
import { lakeRun } from '../src/figures/lake-mud';
import { click, context, guess, setSlider } from './helpers';

const settled = async (p: Promise<void> | undefined) => {
  let done = false;
  void p?.then(() => (done = true));
  await new Promise((r) => setTimeout(r, 0));
  return done;
};

describe('the figures\' goals', () => {
  it('rose: measured after 30 readings', async () => {
    const h = FIGURES.rose(context(), 'measured');
    for (let i = 0; i < 3; i++) click(h.node, 'Measure 10 more');
    expect(await settled(h.done)).toBe(true);
  });

  it('drift-winds: westerlies once the film reaches the Late Jurassic', async () => {
    const h = FIGURES['drift-winds'](context(), 'westerlies');
    guess(h.node, 'From the west');
    setSlider(h.node, 0, 155);
    expect(await settled(h.done)).toBe(true);
  });

  it('caliche: matched at 40 cm', async () => {
    const h = FIGURES.caliche(context(), 'matched');
    setSlider(h.node, 0, 700);
    expect(h.node.textContent).toContain('it took less rain');
    setSlider(h.node, 0, 380);
    expect(h.node.textContent).toContain('sits where it was found');
    expect(await settled(h.done)).toBe(true);
  });

  it('heavy-rain: tall at 2,000 m', async () => {
    const h = FIGURES['heavy-rain'](context(), 'tall');
    setSlider(h.node, 0, 2000);
    expect(await settled(h.done)).toBe(true);
  });

  it('dust-fall: far in a strong wind', async () => {
    const h = FIGURES['dust-fall'](context(), 'far');
    setSlider(h.node, 0, 16);
    expect(await settled(h.done)).toBe(true);
  });

  it('lake-level: drowned once a long drought ends', async () => {
    const h = FIGURES['lake-level'](context(), 'drowned');
    setSlider(h.node, 0, 299);
    expect(await settled(h.done)).toBe(true);
  });
});

describe('the models', () => {
  it('average directions as arrows, across north', () => {
    expect(meanDirection([350, 10]).mean).toBeCloseTo(0, 5);
    expect(roseCounts([0, 5, 90, 180], 4)).toEqual([2, 1, 1, 0]);
    expect(compass(225)).toBe('south-west');
  });

  it('settle silt at Stokes speeds', () => {
    expect(settling(10)).toBeCloseTo(0.008, 3);
    expect(settling(30)).toBeCloseTo(0.072, 2);
  });

  it('lay coarser loess further in a stronger wind, thinning downwind', () => {
    expect(deposit(100, 20).median).toBeGreaterThan(deposit(100, 6).median);
    expect(deposit(100, 8).total).toBeLessThan(deposit(10, 8).total);
  });

  it('let a closed lake fall in a drought and recover after', () => {
    const run = lakeRun(50, 60);
    expect(run[109].level).toBeLessThan(-40);
    expect(run[299].level).toBeGreaterThan(-5);
    expect(run[109].heavy).toBeGreaterThan(run[20].heavy);
  });
});
