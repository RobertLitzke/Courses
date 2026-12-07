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

describe('the cooling melt', () => {
  it('names the rock by cooling and melt', async () => {
    const { rockFrom } = await import('../src/figures/cooling');
    expect(rockFrom('pale', 4, false)).toEqual({ kind: 'coarse', name: 'granite' });
    expect(rockFrom('dark', 1, false)).toEqual({ kind: 'fine', name: 'basalt' });
    expect(rockFrom('pale', 0, false).kind).toBe('glass');
    expect(rockFrom('middle', 4, true).kind).toBe('porphyry');
  });
  it('is done on a coarse rock and a porphyry', async () => {
    const { setSlider } = await import('./helpers');
    const h = FIGURES.cooling(context(), 'porphyry');
    setSlider(h.node, 0, 4);
    click(h.node, 'Erupts halfway');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the lava froth', () => {
  it('floats pale froth with enough bubbles and never dark', async () => {
    const { froth } = await import('../src/figures/bubbles');
    expect(froth('pale', 0.5).floats).toBe(false);
    expect(froth('pale', 0.7).floats).toBe(true);
    expect(froth('pale', 0.7).name).toBe('pumice');
    expect(froth('dark', 0.9).floats).toBe(false);
    expect(froth('dark', 0.9).name).toBe('scoria');
  });
  it('is done when a stone floats', async () => {
    const { setSlider, guess } = await import('./helpers');
    const h = FIGURES.bubbles(context(), 'float');
    guess(h.node, 'It sinks');
    setSlider(h.node, 0, 0.75);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the sand journey', () => {
  it('matures from greywacke to quartz sandstone', async () => {
    const { sandAt } = await import('../src/figures/sand');
    expect(sandAt(0).name).toBe('greywacke');
    expect(sandAt(150).name).toBe('arkose');
    expect(sandAt(900).name).toBe('quartz sandstone');
  });
  it('is done after an immature and a mature sand', async () => {
    const { setSlider, guess } = await import('./helpers');
    const h = FIGURES.sand(context(), 'mature');
    guess(h.node, 'Quartz');
    setSlider(h.node, 0, 900);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the squeeze', () => {
  it('names the rock by squeeze and heat', async () => {
    const { rockAt } = await import('../src/figures/squeeze');
    expect(rockAt(0, 0)).toBe('shale');
    expect(rockAt(0, 2)).toBe('hornfels');
    expect(rockAt(0.8, 0)).toBe('slate');
    expect(rockAt(0.8, 3)).toBe('gneiss');
  });
  it('is done after slate and gneiss', async () => {
    const { setSlider, guess } = await import('./helpers');
    const h = FIGURES.squeeze(context(), 'grade');
    guess(h.node, 'Upright, at right angles to the squeeze');
    setSlider(h.node, 1, 3);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the indicator trail', () => {
  it('peaks at the pipe and is empty up-ice of it', async () => {
    const { grains, PIPE } = await import('../src/figures/trail');
    expect(grains(PIPE.c, PIPE.r)).toBe(60);
    expect(grains(PIPE.c + 1, PIPE.r)).toBe(0);
    expect(grains(PIPE.c - 2, PIPE.r)).toBeGreaterThan(grains(PIPE.c - 5, PIPE.r));
  });
  it('is done when the pipe is sampled', async () => {
    const { guess } = await import('./helpers');
    const { PIPE } = await import('../src/figures/trail');
    const h = FIGURES.trail(context(), 'find');
    guess(h.node, 'Up-ice, the way the ice came from');
    h.node.querySelector(`[data-site="${PIPE.c},${PIPE.r}"]`)?.dispatchEvent(new Event('click'));
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the headstones', () => {
  it('blurs marble in smoke and keeps granite sharp', async () => {
    const { legible } = await import('../src/figures/headstones');
    expect(legible('marble', 60, true)).toBe(0);
    expect(legible('marble', 150, false)).toBeGreaterThan(0.5);
    expect(legible('granite', 300, true)).toBeGreaterThan(0.8);
  });
  it('is done after 150 smoky years', async () => {
    const { guess } = await import('./helpers');
    const h = FIGURES.headstones(context(), 'smoke');
    guess(h.node, 'Marble');
    await expect(h.done).resolves.toBeUndefined();
  });
});
