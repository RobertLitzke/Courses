// @vitest-environment happy-dom
// Each live figure's goal can be met by the moves the lesson asks for.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { context, guess, setSlider } from './helpers';

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('goals', () => {
  it('the lessons are all written', () => {
    expect(WRITTEN.map((l) => l.id)).toEqual(['blue', 'sunset', 'rainbow', 'halos', 'twinkle']);
  });

  it.each([
    ['particles', 'droplet', (n: HTMLElement) => { guess(n, 'It turns white'); setSlider(n, 0, 1000); }],
    ['sky-mix', 'violet', (n: HTMLElement) => setSlider(n, 0, 4)],
    ['path', 'horizon', (n: HTMLElement) => setSlider(n, 0, 0)],
    ['afterglow', 'dark', (n: HTMLElement) => setSlider(n, 0, 25)],
    ['flash', 'green', (n: HTMLElement) => setSlider(n, 0, 0.7)],
    ['drop', 'bow', (n: HTMLElement) => setSlider(n, 0, 0.86)],
    ['bow-height', 'second', (n: HTMLElement) => { guess(n, 'Nowhere: it is below the horizon'); setSlider(n, 0, 50); }],
    ['crystal-sky', 'no-arcs', (n: HTMLElement) => setSlider(n, 0, 45)],
    ['crystal-sky', 'no-sundogs', (n: HTMLElement) => setSlider(n, 0, 65)],
    ['twinkle', 'steady', (n: HTMLElement) => setSlider(n, 0, 30)],
  ])('%s: %s', async (id, goal, moves) => {
    const h = FIGURES[id](context(), goal);
    let met = false;
    void h.done?.then(() => { met = true; });
    moves(h.node);
    await settle();
    expect(met).toBe(true);
  });
});
