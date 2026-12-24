// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { FigureContext } from '../src/app/figures/kit';
import { FIGURES } from '../src/app/figures';
import { covered, landing, leanAt, levelOf, lifeOf, stormAt, updraftOf } from '../src/core/storm-tower';
import { stormFuel, stormKind } from '../src/core/violent';
import { emptySave } from '../src/core/save';

describe('one storm, from its fuel and the wind', () => {
  it('has the updraft the rest of the lesson gives it', () => {
    // sqrt(2 x 3,000 J/kg) is 77 m/s; drag and the weight of its water leave about half (the lesson: 40 m/s).
    expect(updraftOf(3000)).toBeCloseTo(38.7, 1);
    const day = stormFuel({ groundC: 32, dewC: 22, capC: 0 });
    expect(updraftOf(day.cape)).toBeCloseTo(day.updraft, 0);
    expect(levelOf(2500)).toBe(11500);
  });

  it('measures how far one disc covers another', () => {
    expect(covered(0, 2, 3)).toBe(1);
    expect(covered(5, 2, 3)).toBe(0);
    // Two equal discs whose edges pass through each other's middles share 2/3 - sqrt(3)/(2 pi) of each.
    expect(covered(1, 1, 1)).toBeCloseTo(2 / 3 - Math.sqrt(3) / (2 * Math.PI), 6);
  });

  it('lands the rain farther off the more the wind changes, and leans a weaker updraft more', () => {
    expect(landing(2500, 0)).toBe(0);
    expect(landing(2500, 80)).toBeGreaterThan(6000);
    expect(leanAt(11000, 1000, 50)).toBeGreaterThan(leanAt(11000, 4000, 50));
  });

  it('agrees with the storm sorter on how each storm lives', () => {
    for (const cape of [2000, 2500, 3000, 4000]) {
      for (let kmh = 0; kmh <= 100; kmh += 5) {
        const life = lifeOf(cape, kmh);
        const { towers } = stormAt(cape, kmh, 180);
        const kind = stormKind(cape, kmh);
        if (kind === 'supercell') expect(life, `${cape} ${kmh}`).toBeNull();
        else if (kmh !== 60) expect(life, `${cape} ${kmh}`).toBeLessThan(60);
        if (kind === 'single') expect(towers).toHaveLength(1);
        if (kind === 'multicell' && life) expect(towers.length).toBeGreaterThan(2);
      }
    }
  });

  it('gives the most fuel in even wind the tallest tower and the shortest life', () => {
    expect(lifeOf(4000, 0)!).toBeLessThan(lifeOf(1500, 0)!);
    expect(stormAt(4000, 0, 30).towers[0].top).toBeGreaterThan(stormAt(1500, 0, 30).towers[0].top + 2000);
  });
});

describe('the storm to walk round', () => {
  it('starts unsolved, answers its sliders and opens up', () => {
    const ctx: FigureContext = { save: emptySave(), closed: AbortSignal.abort(), score: () => {} };
    const { node, done } = FIGURES.livingStorm(ctx, 'lives');
    let met = false;
    void done!.then(() => (met = true));
    const before = node.querySelector('.fig-text, .readout, [aria-live]')?.textContent ?? node.textContent;
    const wind = node.querySelectorAll<HTMLInputElement>('input[type=range]')[1];
    wind.value = '80';
    wind.dispatchEvent(new Event('input', { bubbles: true }));
    expect(node.textContent).toContain('carries the rain 7 km');
    expect(node.textContent).not.toBe(before);
    const button = [...node.querySelectorAll('button')].find((b) => b.textContent === 'See inside')!;
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(met).toBe(false);
  });
});
