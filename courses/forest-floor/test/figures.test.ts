// @vitest-environment happy-dom
// Every figure the lessons name builds, in both unit systems; the models
// behave as the lessons say; and each live figure's task can be reached.
import { describe, expect, it } from 'vitest';
import { emptyProgress } from 'didactics/progress';
import type { Units } from 'didactics/units';
import { isDiagram } from 'didactics/blocks';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { rotRate, worst } from '../src/figures/rots';
import { coreTemp, hotCore, workers } from '../src/figures/heap';
import { ledger, payback, THRESHOLD } from '../src/figures/mulch';
import { fate } from '../src/figures/humus';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;

const context = (units: Units = 'metric') => ({ save: emptyProgress(units), closed: new AbortController().signal, score: () => {} });

function setSlider(node: HTMLElement, n: number, value: number): void {
  const input = node.querySelectorAll('input[type=range]')[n] as HTMLInputElement;
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
}

const click = (node: HTMLElement, text: string) => {
  const b = [...node.querySelectorAll('button')].find((x) => x.textContent?.trim() === text);
  if (!b) throw new Error(`no button "${text}"`);
  b.dispatchEvent(new Event('click'));
};

const guess = (node: HTMLElement, choice: string) => {
  click(node, choice);
  click(node, 'Lock it in');
};

describe('the figures', () => {
  it('all build, in both unit systems', () => {
    const blocks = WRITTEN.flatMap((l) => l.parts.flatMap((p) => p.blocks)).filter(isDiagram);
    for (const units of ['metric', 'imperial'] as const) {
      for (const b of blocks) expect(() => FIGURES[b.id](context(units), b.goal, b.options), b.id).not.toThrow();
    }
  });

  it('lesson 1: a post rots fastest near the soil line, deeper in sand, and not under water', async () => {
    for (const soil of [0, 1, 2]) { expect(worst(soil, 120)).toBeLessThanOrEqual(2); expect(worst(soil, 120)).toBeGreaterThanOrEqual(-12); }
    expect(rotRate(-25, 0, 120)).toBeGreaterThan(rotRate(-25, 2, 120));
    expect(rotRate(60, 1, 120)).toBeLessThan(rotRate(0, 1, 120));
    expect(rotRate(-50, 1, 40)).toBe(0);
    const f = FIGURES.post(context(), 'line');
    guess(f.node, 'Just at the soil line');
    click(f.node, 'Sandy');
    await expect(f.done).resolves.toBeUndefined();
  });

  it('lesson 2: no fungus in a core above 60 °C, fungi back as the heap cools', async () => {
    expect(coreTemp(3)).toBeGreaterThan(60);
    expect(hotCore(coreTemp(3))).toBeGreaterThan(0);
    expect(workers(65).thermoFungi || workers(65).fungi).toBe(false);
    expect(workers(30).fungi).toBe(true);
    expect(coreTemp(40)).toBeLessThan(40);
    expect(coreTemp(16, [14])).toBeGreaterThan(coreTemp(16));
    const f = FIGURES.heap(context(), 'turn');
    guess(f.node, 'In the cooler outer layer');
    setSlider(f.node, 0, 14);
    click(f.node, 'Turn the heap');
    setSlider(f.node, 0, 45);
    await expect(f.done).resolves.toBeUndefined();
  });

  it('lesson 3: chips on top borrow from the top layer only, dug in from the root zone, and pay back', async () => {
    const top = ledger(0, true, 12)[6];
    const dug = ledger(0, false, 12)[6];
    expect(top.top).toBeLessThan(0.5);
    expect(top.root).toBeGreaterThan(0.95);
    expect(dug.root).toBeLessThan(0.6);
    expect(payback(3, false)!).toBeLessThan(payback(0, false)!);
    expect(payback(0, false)!).toBeLessThan(payback(0, true)!);
    expect(THRESHOLD).toBeCloseTo(28.6, 0);
    const f = FIGURES.borrow(context(), 'depth');
    guess(f.node, 'In the top centimetre or two of soil');
    click(f.node, 'Dug in');
    setSlider(f.node, 0, 18);
    await expect(f.done).resolves.toBeUndefined();
  });

  it('lesson 4: leaves leave more mineral-bound carbon than wood, and more clay holds more', async () => {
    expect(fate(0, 30, 50).mineral).toBeGreaterThan(fate(1, 30, 50).mineral);
    expect(fate(1, 30, 10).fragments).toBeGreaterThan(fate(0, 30, 10).fragments);
    expect(fate(0, 60, 50).mineral).toBeGreaterThan(fate(0, 10, 50).mineral);
    const r = fate(2, 30, 20);
    expect(r.air + r.fragments + r.mineral).toBeCloseTo(1, 6);
    const f = FIGURES.fate(context(), 'lasting');
    guess(f.node, 'The leaves');
    click(f.node, 'Wood chips');
    setSlider(f.node, 1, 30);
    await expect(f.done).resolves.toBeUndefined();
  });
});
