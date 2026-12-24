// @vitest-environment happy-dom
// Every figure the lessons name builds, and each one with a task can reach it.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { emptyProgress } from 'didactics/progress';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { HALL_DELTA, SEARCH_LIMIT, hallTurning, vulcanMagnitude, vulcanTurning } from '../src/figures/vulcan';
import { SETS_1919, combine, ruledOut } from '../src/figures/eclipse';
import { MISS_FULL, MISS_SHRINKING, SEARCHES, belief, shareExplained } from '../src/figures/saving';
import { speedUp } from '../src/figures/dark';

const context = () => ({ save: emptyProgress('metric'), closed: new AbortController().signal, score: () => {} });

describe('figures', () => {
  it('all build', () => {
    for (const l of WRITTEN) for (const p of l.parts) for (const b of p.blocks) {
      if (!isDiagram(b)) continue;
      const handle = FIGURES[b.id](context(), b.goal, b.options);
      expect(handle.node, `${l.id}: ${b.id}`).toBeInstanceOf(HTMLElement);
    }
  });
});

const click = (node: HTMLElement, text: string) => {
  const b = [...node.querySelectorAll('button')].find((x) => x.textContent?.trim() === text);
  if (!b) throw new Error(`no button "${text}"`);
  b.dispatchEvent(new Event('click'));
};
const guess = (node: HTMLElement, choice: string) => {
  click(node, choice);
  click(node, 'Lock it in');
};
function setSlider(node: HTMLElement, n: number, value: number): void {
  const input = node.querySelectorAll('input[type=range]')[n] as HTMLInputElement;
  input.value = String(value);
  input.dispatchEvent(new Event('input'));
}

describe('lesson figures', () => {
  it('fix Mercury: every fix that works for Mercury costs something, but Einstein', async () => {
    expect(hallTurning(HALL_DELTA)[0]).toBeCloseTo(43, 0);
    expect(hallTurning(HALL_DELTA)[3]).toBeGreaterThan(130);
    expect(vulcanTurning(0.2)[0]).toBeCloseTo(43, 0);
    expect(vulcanMagnitude(0.2)).toBeLessThan(SEARCH_LIMIT);
    expect(vulcanMagnitude(0.05)).toBeLessThan(vulcanMagnitude(0.3));
    const f = FIGURES['fix-mercury'](context(), 'all-four');
    for (const b of ['Hall', 'Dust', 'Einstein']) click(f.node, b);
    await expect(f.done).resolves.toBeUndefined();
  });

  it('blame and choice', async () => {
    const opts = { title: 'T', predicted: 'P', seen: 'S', parts: [{ name: 'The one', who: 'a' }, { name: 'Two', who: 'b' }] };
    const b = FIGURES.blame(context(), 'all-blamed', opts);
    click(b.node, 'Blame the one');
    click(b.node, 'Blame Two');
    await expect(b.done).resolves.toBeUndefined();
    const c = FIGURES.choice(context(), 'answer', { ask: 'Q', choices: ['A', 'B'], replies: ['ra', 'rb'] });
    guess(c.node, 'B');
    await expect(c.done).resolves.toBeUndefined();
  });

  it('the 1919 plates: the 4-inch set carries Einstein, Príncipe alone cannot decide', async () => {
    expect(ruledOut(combine(SETS_1919)!)).toEqual(['Unbent', 'Newtonian bullet']);
    expect(ruledOut(combine([SETS_1919[0]])!)).toEqual(['Unbent']);
    const f = FIGURES['score-plates'](context(), 'both-ways');
    click(f.node, 'Sobral astrographic');
    await expect(f.done).resolves.toBeUndefined();
  });

  it('Vulcan searches: a full-sized Vulcan drains, a shrinking one explains nothing', async () => {
    expect(belief(0.6, MISS_FULL, SEARCHES.length)).toBeLessThan(0.001);
    expect(belief(0.6, MISS_SHRINKING, SEARCHES.length)).toBeGreaterThan(0.3);
    expect(shareExplained(8)).toBeLessThan(0.001);
    const f = FIGURES.searches(context(), 'both');
    for (let i = 0; i < SEARCHES.length; i++) click(f.node, 'Next eclipse search');
    click(f.node, 'Shrinking Vulcan');
    for (let i = 0; i < SEARCHES.length; i++) click(f.node, 'Next eclipse search');
    await expect(f.done).resolves.toBeUndefined();
  });

  it('wide binaries: the laws part at a few thousand AU', async () => {
    expect(speedUp(300)).toBeLessThan(0.01);
    expect(speedUp(20000)).toBeGreaterThan(0.15);
    const f = FIGURES['wide-binaries'](context(), 'parted');
    expect(f.node.textContent).toContain('the same places');
    setSlider(f.node, 0, 4);
    expect(f.node.textContent).toContain('the laws part');
    await expect(f.done).resolves.toBeUndefined();
  });
});
