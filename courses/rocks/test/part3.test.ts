// @vitest-environment happy-dom
// Part III's figures: the models against known numbers, and each goal reachable.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { SAMPLES, TEXTURES } from '../src/figures/textures';
import { click, context, guess } from './helpers';

const clickLast = (node: HTMLElement, text: string) => {
  const b = [...node.querySelectorAll('button')].filter((x) => x.textContent?.trim() === text).pop();
  b?.dispatchEvent(new Event('click'));
};

describe('the texture sorter', () => {
  it('has two rocks of each texture', () => {
    for (const k of TEXTURES) expect(SAMPLES.filter((s) => s.texture === k)).toHaveLength(2);
  });
  it('is done when all six are sorted', async () => {
    const h = FIGURES.textures(context(), 'sort');
    const label = { crystals: 'Interlocking crystals', grains: 'Grains cemented together', aligned: 'Aligned flakes or bands' } as const;
    guess(h.node, label[SAMPLES[0].texture]);
    for (const s of SAMPLES.slice(1)) {
      click(h.node, 'Next rock');
      clickLast(h.node, label[s.texture]);
    }
    await expect(h.done).resolves.toBeUndefined();
  });
});
