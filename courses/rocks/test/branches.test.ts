// @vitest-environment happy-dom
// The branches' figures: the models against known numbers, and each goal reachable.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { LANDS_KM } from '../src/figures/meteorite';
import { context, guess } from './helpers';

describe('the strewn field', () => {
  it('lands bigger stones further down-track', () => {
    for (let i = 1; i < LANDS_KM.length; i++) expect(LANDS_KM[i]).toBeGreaterThan(LANDS_KM[i - 1]);
  });
  it('is done once the biggest stones are shown', async () => {
    const h = FIGURES.strewn(context(), 'big');
    guess(h.node, 'At the far end, the way it was flying');
    await expect(h.done).resolves.toBeUndefined();
  });
});
