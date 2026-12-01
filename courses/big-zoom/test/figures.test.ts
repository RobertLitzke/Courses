// @vitest-environment happy-dom
// Every figure the lessons name builds, and each one with a task can reach it.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { emptyProgress } from 'didactics/progress';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';

const context = () => ({ save: emptyProgress('metric'), closed: new AbortController().signal, score: () => {} });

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

describe('figures', () => {
  it('all build', () => {
    for (const l of WRITTEN) for (const p of l.parts) for (const b of p.blocks) {
      if (!isDiagram(b)) continue;
      const handle = FIGURES[b.id](context(), b.goal, b.options);
      expect(handle.node, `${l.id}: ${b.id}`).toBeInstanceOf(HTMLElement);
    }
  });

  it('lesson 1: a low Sun over the crater, and Galileo’s mountain', async () => {
    const light = FIGURES.light(context(), 'low-sun');
    click(light.node, 'Just after the sunrise line passes it');
    click(light.node, 'Lock it in');
    setSlider(light.node, 0, 9.6);
    await expect(light.done).resolves.toBeUndefined();
    const peak = FIGURES.peak(context(), 'galileo');
    setSlider(peak.node, 0, 8.7);
    await expect(peak.done).resolves.toBeUndefined();
  });

  it('lesson 2: measuring the illusion, a Moon on the horizon, and perigee', async () => {
    const ill = FIGURES.illusion(context(), 'measured');
    setSlider(ill.node, 0, 18);
    click(ill.node, 'Measure');
    await expect(ill.done).resolves.toBeUndefined();
    const sq = FIGURES.squash(context(), 'low');
    setSlider(sq.node, 0, 0.8);
    await expect(sq.done).resolves.toBeUndefined();
    const orbit = FIGURES.orbit(context(), 'perigee');
    setSlider(orbit.node, 0, 0.2);
    await expect(orbit.done).resolves.toBeUndefined();
  });

  it('lesson 3: a star kept to two pixels at 24 mm, and two hours of trails', async () => {
    const d = FIGURES.drift(context(), 'wide-limit');
    setSlider(d.node, 0, 0);
    setSlider(d.node, 1, 13); // 8 s
    await expect(d.done).resolves.toBeUndefined();
    const tr = FIGURES.trails(context(), 'pole-arcs');
    setSlider(tr.node, 0, 2.2);
    await expect(tr.done).resolves.toBeUndefined();
  });

  it('lesson 4: a moon out of sight on 10 January 1610, and Jupiter weighed', async () => {
    const n = FIGURES.nights(context(), 'hidden');
    setSlider(n.node, 0, 3);
    await expect(n.done).resolves.toBeUndefined();
    const w = FIGURES.weigh(context(), 'weighed');
    setSlider(w.node, 0, Math.log10(318));
    await expect(w.done).resolves.toBeUndefined();
  });
});
