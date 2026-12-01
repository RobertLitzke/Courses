// @vitest-environment happy-dom
// Every figure the lessons name builds, and the ones with a task can reach it.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { emptyProgress } from 'didactics/progress';
import { makeRng } from 'didactics/rng';
import type { Units } from 'didactics/units';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { FIRST, harm, LESSON_SEED, witnessCase } from '../src/figures/fault-trees';
import { lastRing } from '../src/figures/ghost-cedars';
import { END, front, valley } from '../src/figures/overridden';
import { lichenDate, treeDate, TRUE_YEAR } from '../src/figures/wrong-clock';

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

describe('every figure', () => {
  it('builds, in both unit systems', () => {
    for (const l of WRITTEN) {
      for (const part of l.parts) {
        for (const b of part.blocks) {
          if (!isDiagram(b) || b.id === 'check') continue;
          for (const units of ['metric', 'imperial'] as const) {
            const f = FIGURES[b.id](context(units), (b as { goal?: string }).goal, b.options);
            expect(f.node, `${l.id} ${b.id}`).toBeTruthy();
          }
        }
      }
    }
  });
});

describe('lesson 1: witness trees', () => {
  it('damages only trees near the fault, and the drought reaches every tree', () => {
    expect(harm(0)).toBeGreaterThan(0.5);
    expect(harm(300)).toBe(0);
    for (let s = 1; s < 40; s++) {
      const c = witnessCase(makeRng(s));
      expect(Math.abs(c.drought - c.quake)).toBeGreaterThanOrEqual(4);
      const i = c.quake - FIRST;
      const near = c.trees[0].rings;
      const far = c.trees[4].rings;
      // On the fault: a normal ring, then a thin one.
      expect(near[i]).toBeLessThan(0.45 * near[i - 1]);
      expect(far[i]).toBeGreaterThan(0.45);
      for (const tr of c.trees) expect(tr.rings[c.drought - FIRST]).toBeLessThan(0.3);
    }
  });

  it('is found by coring near and far and setting the quake year', async () => {
    const c = witnessCase(makeRng(LESSON_SEED));
    const w = FIGURES.witness(context(), 'found');
    setSlider(w.node, 0, c.quake);
    click(w.node, '1.5 km');
    click(w.node, 'On the fault');
    setSlider(w.node, 0, c.drought);
    setSlider(w.node, 0, c.quake);
    await expect(w.done).resolves.toBeUndefined();
  });
});

describe('lesson 2: the last ring', () => {
  it('reads the season a tree stopped growing', () => {
    expect(lastRing(12)).toEqual({ year: 1699, state: 'complete' }); // January 1700
    expect(lastRing(5)).toEqual({ year: 1699, state: 'early' }); // June 1699
    expect(lastRing(7)).toEqual({ year: 1699, state: 'late' }); // August 1699
    expect(lastRing(10)).toEqual({ year: 1699, state: 'complete' }); // November 1699
    expect(lastRing(0)).toEqual({ year: 1698, state: 'complete' }); // January 1699
  });

  it('asks about January first, then is done after a growing-season and a dormant death', async () => {
    const f = FIGURES['last-ring'](context(), 'seasons');
    click(f.node, 'A complete 1699 ring');
    click(f.node, 'Lock it in');
    setSlider(f.node, 0, 5);
    setSlider(f.node, 0, 14);
    await expect(f.done).resolves.toBeUndefined();
  });
});

describe('lesson 3: the forefield', () => {
  it('peaks in 1856, leaves stumps from several advances today, and grows trees on old ground', () => {
    expect(front(1856)).toBeGreaterThan(front(1678));
    expect(front(1678)).toBeGreaterThan(front(1500));
    const today = valley(END);
    const kills = today.filter((t) => t.killed !== undefined).map((t) => t.killed!);
    expect(kills.some((k) => k < 1400)).toBe(true);
    expect(kills.some((k) => k > 1580 && k < 1700)).toBe(true);
    expect(kills.some((k) => k > 1800)).toBe(true);
    // Below the 1856 front the forest stood through it all.
    expect(today.filter((t) => t.at > 3.4).every((t) => t.state === 'tree' && t.killed === undefined)).toBe(true);
  });

  it('is done at the end of the run', async () => {
    const f = FIGURES.forefield(context(), 'played');
    setSlider(f.node, 0, END);
    await expect(f.done).resolves.toBeUndefined();
  });
});

describe('lesson 4: four clocks', () => {
  it('needs every correction and a wait measured on the ground', () => {
    expect(Math.abs(treeDate([true, true, true], 14) - TRUE_YEAR)).toBeLessThanOrEqual(1);
    expect(treeDate([false, false, false], 14) - TRUE_YEAR).toBeGreaterThan(5);
    expect(treeDate([true, true, true], 35)).toBeLessThan(TRUE_YEAR - 15); // Harrison's wait: too early
    expect(treeDate([true, true, true], 5)).toBeGreaterThan(TRUE_YEAR + 5); // too late here
    expect(Math.abs(lichenDate(0).year - TRUE_YEAR)).toBeLessThanOrEqual(lichenDate(0).plus);
    expect(lichenDate(1).year - TRUE_YEAR).toBeGreaterThan(lichenDate(1).plus);
  });

  it("asks which way first, then is done when the tree's date is close", async () => {
    const f = FIGURES['four-clocks'](context(), 'close');
    click(f.node, 'Earlier');
    click(f.node, 'Lock it in');
    click(f.node, 'Cross-date the core');
    click(f.node, 'Allow for the missed pith');
    click(f.node, 'Allow for growing to coring height');
    setSlider(f.node, 0, 14);
    await expect(f.done).resolves.toBeUndefined();
  });
});
