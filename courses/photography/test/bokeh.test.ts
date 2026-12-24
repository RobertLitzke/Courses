// @vitest-environment happy-dom
// The bokeh figure's optics, against values worked by hand.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/app/figures';
import { empty } from '../src/store';
import { P950, blurCircle, sharpEnough } from '../src/core/camera';
import { FRAME_WIDE, LAYERS, discAt, discBeside, discLight, edgeAt, lens, opening, roundness, scaleAt, sharpAt } from '../src/core/bokeh';

describe('the lens opening', () => {
  it('is the focal length over the f-number', () => {
    expect(opening(50, 2)).toBe(25); // the textbook case: a 50 mm lens at f/2 opens 25 mm
    expect(lens({ eqFocal: 2000, n: 2.8, focus: 0 }).open).toBeCloseTo(55, 0); // 357 mm at f/6.5
  });
  it('is round wide open and six-sided stopped down', () => {
    expect(roundness(6.5, 6.5)).toBe(1);
    expect(roundness(8, 4)).toBe(0);
    for (const a of [0, 1, 2, 3]) expect(edgeAt(a, 1)).toBeCloseTo(1, 9);
    expect(edgeAt(0.2, 0, 0.2)).toBeCloseTo(1, 9);
    expect(edgeAt(0.2 + Math.PI / 6, 0, 0.2)).toBeLessThan(0.9);
    expect(edgeAt(0.7, 0)).toBeCloseTo(edgeAt(0.7 + Math.PI / 3, 0), 9);
  });
});

describe('the discs', () => {
  it('are as wide as the opening for a light far beyond, measured at what is in focus', () => {
    for (const s of [{ eqFocal: 200, n: 4, focus: 0 }, { eqFocal: 900, n: 8, focus: 14 }, { eqFocal: 2000, n: 6.5, focus: 0 }]) {
      const l = lens(s);
      expect(discBeside(l, 1e7)).toBeCloseTo(l.open, 2);
      for (const d of [1.7, 6, 200]) expect(discBeside(l, d)).toBeCloseTo((l.open * Math.abs(d - l.focusAt)) / d, 6);
    }
  });
  it('match the course’s own blur circle', () => {
    const l = lens({ eqFocal: 1000, n: 8, focus: 0 });
    expect(discAt(l, 60) * P950.sensor.w).toBeCloseTo(blurCircle(l.focal, 8, l.stand, 60), 9);
    expect(sharpAt(l, l.stand)).toBe(true);
    expect(blurCircle(l.focal, 8, l.stand, l.stand + 60)).toBeGreaterThan(sharpEnough(P950));
  });
  it('keep their brightness as you zoom and step back, once spread wide', () => {
    const at = (eqFocal: number) => { const l = lens({ eqFocal, n: 8, focus: 0 }); return discLight(l, l.stand + 110, 0).bright; };
    expect(at(2000) / at(1000)).toBeCloseTo(1, 1);
  });
});

describe('the scene', () => {
  it('keeps the bird the same size, and has something to focus on near and far', () => {
    for (const eqFocal of [200, 2000]) { const l = lens({ eqFocal, n: 8, focus: 0 }); expect(scaleAt(l, l.stand) * FRAME_WIDE).toBeCloseTo(1, 9); }
    expect(LAYERS.map((x) => x.behind)).toEqual([...LAYERS.map((x) => x.behind)].sort((a, b) => b - a));
  });
});

describe('the bokeh figure', () => {
  const build = () => {
    const fig = FIGURES.bokeh({ save: empty(), closed: new AbortController().signal, score: () => {} }, 'head-wide');
    const set = (n: number, v: number) => { const i = fig.node.querySelectorAll('input')[n] as HTMLInputElement; i.value = String(v); i.dispatchEvent(new Event('input')); };
    let done = false;
    void fig.done?.then(() => { done = true; });
    return { fig, set, isDone: () => done };
  };
  const wait = (ms: number) => new Promise((r) => { setTimeout(r, ms); });
  it('is done with the bird in focus and far lights wider than its head, by the keyboard too', async () => {
    const { fig, set, isDone } = build();
    set(0, 1000);
    await wait(50);
    expect(isDone()).toBe(false); // the focus is still on the pines
    const scene = fig.node.querySelector('[tabindex="0"]')!;
    for (let i = 0; i < 2; i++) scene.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await fig.done;
  });
  it('is not done with the bird in focus at a short zoom', async () => {
    const { fig, isDone } = build();
    for (let i = 0; i < 2; i++) fig.node.querySelector('[tabindex="0"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await wait(900);
    expect(isDone()).toBe(false);
  });
});
