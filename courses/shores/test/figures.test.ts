// @vitest-environment happy-dom
// Every figure the lessons name builds, in both unit systems; the models say
// what the lessons say they do; and each figure's task can be met.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { emptyProgress } from 'didactics/progress';
import type { Units } from 'didactics/units';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { readRock, SPRAY } from '../src/figures/bands';
import { BANDS, bandAfter } from '../src/figures/lifted';
import { CLEAR, GLACIAL, HIGH_MARSH, LOW_MARSH, yearsTo } from '../src/figures/sunk';
import { cycle, GAP, marshReturns } from '../src/figures/next';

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

  it('lesson 1: old line against new line gives the lift on both rocks, within the wobble', async () => {
    for (const lift of [0.5, 1.5, 3]) {
      const cove = readRock(lift, 0, 1);
      const point = readRock(lift, SPRAY, 2);
      expect(Math.abs(cove.measured - lift)).toBeLessThan(0.15);
      expect(Math.abs(point.measured - lift)).toBeLessThan(0.15);
      // Against the tide, the point reads a metre too much.
      expect(point.aboveTide - cove.aboveTide).toBeGreaterThan(0.8);
    }
    const ruler = FIGURES.ruler(context(), 'measured');
    guess(ruler.node, 'Both the same');
    setSlider(ruler.node, 0, 1.5);
    expect(ruler.node.textContent).toMatch(/in the cove/);
    await expect(ruler.done).resolves.toBeUndefined();
  });

  it('lesson 2: barnacles return whatever the lift, kelp only after a small one', async () => {
    const [, barnacles, , , kelp] = BANDS;
    expect(bandAfter(barnacles, 4, 1).cover).toBe(1);
    expect(bandAfter(kelp, 0.5, 0).survivors).not.toBeNull();
    expect(bandAfter(kelp, 0.5, 2).cover).toBe(1);
    expect(bandAfter(kelp, 2, 6).cover).toBe(0);
    const lift = FIGURES.lift(context(), 'both');
    setSlider(lift.node, 0, 0.5);
    setSlider(lift.node, 1, 6);
    expect(lift.node.textContent).toMatch(/spread back/);
    setSlider(lift.node, 0, 4);
    setSlider(lift.node, 1, 6);
    expect(lift.node.textContent).toMatch(/none has come back/);
    await expect(lift.done).resolves.toBeUndefined();
  });

  it('marsh: a guess kept from the old question is not taken for an answer to this one', async () => {
    for (const kept of [0, 2]) {
      const f = FIGURES.marsh({ ...context(), memo: { kept, keep: () => {}, restored: false } } as never, 'compare');
      await new Promise((ok) => setTimeout(ok));
      expect(f.node.textContent).toContain('When will the mud pile up fastest?');
      expect(f.node.textContent).not.toContain('Your guess was');
    }
  });

  it('lesson 3: glacial silt rebuilds a 2 m drop in about the 17 years of Portage, a clear bay takes a century', async () => {
    const low = yearsTo(LOW_MARSH, 2, GLACIAL);
    const high = yearsTo(HIGH_MARSH, 2, GLACIAL);
    expect(low).toBeGreaterThan(5);
    expect(high).toBeLessThan(20);
    expect(yearsTo(HIGH_MARSH, 1, CLEAR)).toBeGreaterThan(60);
    const marsh = FIGURES.marsh(context(), 'compare');
    guess(marsh.node, 'At first, while it lies deep');
    expect(marsh.node.textContent).toContain('Your guess was right');
    setSlider(marsh.node, 1, 60);
    expect(marsh.node.textContent).toMatch(/High marsh returned in year/);
    setSlider(marsh.node, 0, 1);
    setSlider(marsh.node, 1, 60);
    await expect(marsh.done).resolves.toBeUndefined();
  });

  it('lesson 4: a marsh keeps up with a slow sea and drowns under a fast one with little mud', async () => {
    const slow = cycle({ sea: 1, land: 2, mud: 0.02 });
    expect(marshReturns(slow, 0)).not.toBeNull();
    expect(marshReturns(slow, GAP)).not.toBeNull();
    const fast = cycle({ sea: 10, land: 1, mud: 0.01 });
    expect(marshReturns(fast, GAP)).toBeNull();
    const fig = FIGURES.cycle(context(), 'drown');
    setSlider(fig.node, 0, 10);
    setSlider(fig.node, 2, 0.01);
    expect(fig.node.textContent).toMatch(/never came back/);
    await expect(fig.done).resolves.toBeUndefined();
  });
});
