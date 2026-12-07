// @vitest-environment happy-dom
// Part IV's own figure: one cook, several dishes.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { best, DINNER, PREP, READY_PREP, schedule } from '../src/figures/kitchen-timeline';
import { click, context, guess } from './helpers';

describe('kitchen timeline', () => {
  it('lays out dinner in the recipe order and in the best one', () => {
    expect(schedule(DINNER, [0, 1, 2]).end).toBe(39);
    expect(schedule(DINNER, [1, 0, 2]).end).toBe(32);
    expect(best(DINNER)).toBe(32);
    expect(best([{ ...DINNER[0], prep: READY_PREP }, DINNER[1], DINNER[2]])).toBe(29);
  });
  it('keeps the hands to one job at a time', () => {
    const plan = schedule(PREP, [1, 2, 4, 0, 3]);
    const busy = plan.slots.filter((s) => s.kind !== 'cook').sort((a, b) => a.from - b.from);
    for (let i = 1; i < busy.length; i++) expect(busy[i].from).toBeGreaterThanOrEqual(busy[i - 1].to);
    expect(plan.end).toBe(best(PREP));
  });
  it('is done for dinner with rice first and the base ready', async () => {
    const h = FIGURES['kitchen-timeline'](context(), 'dinner', { mode: 'dinner' });
    guess(h.node, 'About 32 minutes');
    click(h.node, 'Onion masala ready: no');
    for (const d of ['Rice', 'Egg curry', 'Kachumber']) click(h.node, d);
    await expect(h.done).resolves.toBeUndefined();
  });
  it('is done for the prep session with the longest dishes first', async () => {
    const h = FIGURES['kitchen-timeline'](context(), 'prep', { mode: 'prep' });
    guess(h.node, 'About 56 minutes');
    for (const d of ['Black beans', 'Roast squash', 'Pickled onions', 'Rice', 'Tahini sauce']) click(h.node, d);
    await expect(h.done).resolves.toBeUndefined();
  });
});
