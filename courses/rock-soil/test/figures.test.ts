// @vitest-environment happy-dom
// Every figure the lessons name builds, in both unit systems; each model
// behaves as its lesson says; and each figure with a goal can reach it.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { emptyProgress } from 'didactics/progress';
import type { Units } from 'didactics/units';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { blocks, rotDepth } from '../src/figures/rot';
import { limeDepth, NO_LIME, PLACES, topsoilPH } from '../src/figures/clay';
import { deposit, meanSize, thickest } from '../src/figures/loess';
import { airyRoots, daysToDry, perched, rootZone } from '../src/figures/till';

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

describe('figures', () => {
  for (const units of ['imperial', 'metric'] as const) {
    it(`all build (${units})`, () => {
      for (const l of WRITTEN) for (const p of l.parts) for (const b of p.blocks) {
        if (!isDiagram(b)) continue;
        const handle = FIGURES[b.id](context(units), b.goal, b.options);
        expect(handle.node, `${l.id}: ${b.id}`).toBeInstanceOf(HTMLElement);
      }
    });
  }

  it('lesson 1: rot reaches in from the joints, slower at depth, and wide joints keep cores longer', async () => {
    expect(rotDepth(0, 0)).toBe(0);
    expect(rotDepth(100, 0)).toBeGreaterThan(rotDepth(100, 4));
    const cores = (s: number) => blocks(s, 200).filter((b) => b.y < 2 && b.core > 0).length / blocks(s, 200).filter((b) => b.y < 2).length;
    expect(cores(4)).toBeGreaterThan(cores(1));
    const c = FIGURES.corestones(context(), 'tor');
    setSlider(c.node, 0, 4);
    setSlider(c.node, 1, 150);
    click(c.node, 'Strip away the grus');
    await expect(c.done).resolves.toBeUndefined();
  });

  it('lesson 2: more rain puts the lime deeper, then leaches it out, and lowers the pH', async () => {
    expect(limeDepth(210)!).toBeLessThan(limeDepth(300)!);
    expect(limeDepth(950)).toBeNull();
    expect(NO_LIME).toBeGreaterThan(500);
    expect(NO_LIME).toBeLessThan(700);
    expect(topsoilPH(210)).toBeGreaterThan(7.5);
    expect(topsoilPH(3000)).toBeLessThan(5);
    expect(PLACES.map((p) => p.rain)).toEqual([...PLACES.map((p) => p.rain)].sort((a, b) => a - b));
    const l = FIGURES.leaching(context(), 'transect');
    setSlider(l.node, 0, 1000);
    expect(l.node.textContent).toContain('you jumped a long way');
    setSlider(l.node, 0, 450);
    expect(l.node.textContent).toContain('It ran out with a little more rain than Pullman gets');
    setSlider(l.node, 0, 1000);
    await expect(l.done).resolves.toBeUndefined();
  });

  it('lesson 3: loess fines downwind, and the floods move its thickest part away from the source', async () => {
    expect(meanSize(20, 10)).toBeGreaterThan(meanSize(150, 10));
    expect(thickest(10, false)).toBe(0);
    expect(thickest(10, true)).toBeGreaterThan(50);
    expect(deposit(100, 10, true).reduce((a, b) => a + b, 0)).toBeGreaterThan(deposit(20, 10, true).reduce((a, b) => a + b, 0));
    const p = FIGURES.plume(context(), 'downwind');
    guess(p.node, 'The cut at 20 km');
    setSlider(p.node, 0, 15);
    click(p.node, 'Floods scoured near the source');
    await expect(p.done).resolves.toBeUndefined();
  });

  it('lesson 4: water perches over shallow till in winter, never over outwash, and a raised bed lifts the roots out of it', async () => {
    expect(perched(0, 2)).toBeGreaterThan(20); // December, till at 60 cm
    expect(perched(0, 9)).toBe(0); // July
    expect(perched(2, 2)).toBe(0); // outwash
    expect(rootZone(0, 0) - airyRoots(0, 0, 2)).toBeGreaterThan(20);
    expect(rootZone(0, 45) - airyRoots(0, 45, 2)).toBe(0);
    expect(daysToDry(2, 0, 9)).toBeLessThan(daysToDry(0, 0, 9));
    const f = FIGURES.perched(context(), 'remedy');
    click(f.node, 'Till at 60 cm');
    setSlider(f.node, 0, 2);
    setSlider(f.node, 1, 45);
    await expect(f.done).resolves.toBeUndefined();
  });
});
