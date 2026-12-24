// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { atLeastOne, discharge, FIRST_RIVER, FLOOD, FLOOD_FLOW, houses, hydrograph, rating, twoOrMore, wetBy } from '../src/figures/floods';
import { click, context, guess, setSlider } from './helpers';

const start = { rain: 150, soil: 0.85, freezing: 1000, snow: true, paved: 0.05 };

const finished = (h: { done?: Promise<void> }) => {
  let done = false;
  void h.done!.then(() => (done = true));
  return () => Promise.resolve().then(() => done);
};

describe('lesson 2, floods', () => {
  it('discharge is width times depth times speed', () => {
    expect(discharge(40, 1, 1)).toBe(40);
    expect(discharge(40, 3, 2.5) / discharge(40, 1, 1)).toBeCloseTo(7.5);
  });

  it('the rating curve rises ever faster with stage', () => {
    expect(rating(2)).toBe(0);
    expect(rating(12) - rating(10)).toBeGreaterThan(rating(6) - rating(4));
  });

  it('the starting storm stays below flood stage; warm rain on snow nearly doubles it', () => {
    const cold = hydrograph(start);
    const warm = hydrograph({ ...start, freezing: 2000 });
    expect(cold.peak).toBeLessThan(FLOOD);
    expect(warm.peak).toBeGreaterThan(FLOOD * 1.3);
    expect(warm.peak / cold.peak).toBeGreaterThan(1.6);
    expect(warm.melt).toBeGreaterThan(10);
  });

  it('dry soil lowers the peak; pavement brings it sooner', () => {
    expect(hydrograph({ ...start, soil: 0 }).peak).toBeLessThan(hydrograph(start).peak * 0.8);
    expect(hydrograph({ ...start, paved: 0.5 }).peakHour).toBeLessThan(hydrograph(start).peakHour);
  });

  it('the odds: 26% over a 30-year mortgage, 0.4% for two in a decade', () => {
    expect(atLeastOne(0.01, 30)).toBeCloseTo(0.26, 2);
    expect(twoOrMore(0.01, 10)).toBeCloseTo(0.0043, 4);
    let hit = 0;
    for (let s = 0; s < 200; s++) hit += wetBy(houses(s), 30);
    expect(hit / 20000).toBeGreaterThan(0.24);
    expect(hit / 20000).toBeLessThan(0.28);
  });

  it('no one slider carries the flood; the flood’s own depth and speed do', async () => {
    for (const [w, d, v] of [[120, 1, 1], [40, 6, 1], [40, 1, 4]]) expect(discharge(w, d, v)).toBeLessThan(FLOOD_FLOW);
    expect(discharge(80, 2, 2) / FIRST_RIVER).toBe(8); // twice each way is enough
    const h = FIGURES['floods-discharge'](context(), 'flood');
    const done = finished(h);
    setSlider(h.node, 1, 6);
    expect(h.node.textContent).toContain('That slider is at its end');
    expect(await done()).toBe(false);
    setSlider(h.node, 1, 3);
    setSlider(h.node, 2, 2.5);
    expect(h.node.textContent).toContain('7.5 times the first river');
    // A narrower river still adds up: half as wide, six times as deep, four times as fast.
    setSlider(h.node, 0, 20); setSlider(h.node, 1, 6); setSlider(h.node, 2, 4);
    expect(h.node.textContent).toContain('0.5 times as wide, 6 times as deep and 4 times as fast make 12 times the first river');
    expect(await done()).toBe(true);
  });

  it('the hydrograph is done when warm rain on snow floods the river', async () => {
    const h = FIGURES['floods-hydrograph'](context(), 'flood');
    const done = finished(h);
    guess(h.node, 'Yes, well over flood stage');
    setSlider(h.node, 1, 2000);
    expect(await done()).toBe(true);
  });

  it('the first hundred houses: one wet in a year, about a quarter in thirty', async () => {
    const h = FIGURES['floods-dice'](context(), 'roll');
    const done = finished(h);
    expect(h.node.textContent).toContain('1 of 100 houses flooded');
    guess(h.node, 'About a quarter of them');
    expect(await done()).toBe(false);
    setSlider(h.node, 0, 30);
    expect(h.node.textContent).toContain('26 of 100 houses flooded');
    expect(await done()).toBe(true);
    click(h.node, 'Roll 10,000 more');
    expect(h.node.textContent).toContain('10,100 houses');
  });
});
