// @vitest-environment happy-dom
// Lesson 11's globe: the air of 18 belts against the measured waves and averages.
import { describe, expect, it } from 'vitest';
import { emptyProgress } from 'didactics/progress';
import { FIGURES } from '../src/figures';
import { makeAir, yearAt } from '../src/figures/air-model';
import { MAUNA_LOA } from '../src/figures/breathes';
import { globe } from '../src/figures/breath-view';

const click = (node: HTMLElement, text: string) => [...node.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!.dispatchEvent(new Event('click'));
const setSlider = (node: HTMLElement, n: number, value: number) => {
  const input = node.querySelectorAll('input[type=range]')[n] as HTMLInputElement;
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
};

const between = (v: number, low: number, high: number) => { expect(v).toBeGreaterThan(low); expect(v).toBeLessThan(high); };

describe('the breathing globe', () => {
  const air = makeAir();
  it('follows NOAA’s yearly means at Mauna Loa within 4.5 ppm, and within 1 in 1959 and 2024', () => {
    for (const [year, ppm] of MAUNA_LOA) expect(Math.abs(yearAt(air, 19.5, year).mean - ppm), String(year)).toBeLessThan(year === 1959 || year === 2024 ? 1 : 4.5);
  });
  it('has the measured waves: about 15 to 18 ppm at Barrow, 6 to 7 at Mauna Loa, 1 to 2 at the South Pole', () => {
    const [barrow, loa, pole] = [71.3, 19.5, -90].map((d) => yearAt(air, d, 2015));
    between(barrow.swing, 14.5, 18);
    between(loa.swing, 6, 7.3);
    between(pole.swing, 1, 2);
    // Lowest in August at Barrow, at the end of September at Mauna Loa, and out of step in the south.
    between(barrow.lowAt, 7, 8);
    between(loa.highAt, 4, 5.2);
    between(loa.lowAt, 8.4, 9.3);
    between(pole.lowAt, 1, 4);
  });
  it('is a few ppm behind in the south, and without fuel breathes on but does not grow', () => {
    between(yearAt(air, 19.5, 2020).mean - yearAt(air, -90, 2020).mean, 2, 4.5);
    const calm = makeAir();
    calm.burn(1990, false);
    expect(calm.world(1989)).toBeCloseTo(air.world(1989), 5);
    expect(yearAt(calm, 19.5, 2020).mean).toBeLessThan(yearAt(calm, 19.5, 1990).mean);
    expect(yearAt(calm, 71.3, 2020).swing).toBeGreaterThan(12);
  });
  it('finds the place under a point again', () => {
    const g = globe(200, 178);
    const p = g.at(-156.6, 71.3);
    const back = g.under(p.x, p.y)!;
    expect(back.lat).toBeCloseTo(71.3, 3);
    expect(back.lon).toBeCloseTo(-156.6, 3);
    expect(g.under(5, 5)).toBeNull();
  });
  it('reaches its goal: Barrow at its fullest and its emptiest', async () => {
    const f = FIGURES['earth-breath']({ save: emptyProgress('metric'), closed: new AbortController().signal, score: () => {} }, 'breath');
    const art = f.node.querySelector('.fig-drawing') as HTMLElement;
    art.getBoundingClientRect = () => ({ left: 0, top: 0, right: 400, bottom: 430, width: 400, height: 430, x: 0, y: 0, toJSON: () => ({}) });
    const p = globe(200, 178).at(-156.6, 71.3);
    for (const type of ['pointerdown', 'pointerup']) art.dispatchEvent(new PointerEvent(type, { clientX: p.x, clientY: p.y, bubbles: true }));
    expect(f.node.textContent).toContain('Over Barrow the air holds');
    setSlider(f.node, 1, 4.25);
    expect(f.node.textContent).toContain('filled the shell to the brim');
    setSlider(f.node, 1, 7.75);
    await expect(f.done).resolves.toBeUndefined();
    click(f.node, 'no more fuel');
    setSlider(f.node, 0, 2010);
    expect(f.node.textContent).toContain('No coal, oil or gas since 1958');
  });
});
