// @vitest-environment happy-dom
// Lesson 4's showpiece: the hanging cloth comes to rest, gives by its threads'
// rules in each direction, and the goal asks for a pull off the threads.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { CRIMP, hang, LOOP, type Cloth, type Cut } from '../src/figures/cloth-sim';
import { loopHeight } from '../src/figures/knit-art';
import { say } from '../src/figures/pull-cloth';
import { context } from './helpers';

/** The point of the cloth at a place in the flat square. */
const near = ({ sheet: { flat, count } }: ReturnType<typeof hang>, x: number, y: number) => {
  let k = 0;
  for (let i = 0; i < count; i++) if (Math.hypot(flat[2 * i] - x, flat[2 * i + 1] - y) < Math.hypot(flat[2 * k] - x, flat[2 * k + 1] - y)) k = i;
  return k;
};
/** Pull straight down at the lower right corner, under the peg, as far as it will go. */
const drawn = (cloth: Cloth, cut: Cut) => {
  const h = hang(cloth, cut);
  h.run(1);
  h.grab(near(h, 0.48, -0.96));
  h.pull(0.42, -2.4, 0.05);
  h.run(2);
  return { h, more: h.give()!.more };
};

describe('the cloth to pull', () => {
  it('falls to rest and stays there', () => {
    for (const cloth of ['plain', 'denim', 'knit'] as const) {
      const h = hang(cloth, 'straight');
      h.run(1);
      h.grab(near(h, 0, -0.98));
      h.pull(0.1, -0.2, 0.3);
      h.run(1.5);
      const start = h.energy();
      h.release();
      h.run(4);
      const end = h.energy();
      expect(end).toBeLessThan(start);
      expect(h.speed()).toBeLessThan(0.001);
      const at = h.sheet.at.slice();
      h.run(2);
      expect(Math.max(...h.sheet.at.map((x, i) => Math.abs(x - at[i])))).toBeLessThan(1e-4);
    }
  }, 60_000);
  it('gives about 3% along the threads, 20% off them, and more than either in a knit, with one hand', () => {
    const along = drawn('plain', 'straight').more;
    expect(along).toBeGreaterThan(0.02);
    expect(along).toBeLessThan(0.05);
    const off = drawn('plain', 'bias').more;
    expect(off).toBeGreaterThan(0.17);
    expect(off).toBeLessThan(0.22);
    for (const cut of ['straight', 'bias'] as const) expect(drawn('knit', cut).more).toBeGreaterThan(0.25);
  }, 60_000);
  it('lets no woven thread get much longer than its bends allow, but for the few pinched at a peg or in the hand, and shares a loop’s yarn between its two ways', () => {
    const longest = (h: ReturnType<typeof hang>, rule: (a: number, b: number) => number) => {
      const { at, next, count, mesh } = h.sheet;
      const len = (a: number, b: number) => (b < 0 ? 0 : Math.hypot(at[3 * a] - at[3 * b], at[3 * a + 1] - at[3 * b + 1], at[3 * a + 2] - at[3 * b + 2]) / mesh);
      return Array.from({ length: count }, (_, k) => rule(len(k, next[2 * k]), len(k, next[2 * k + 1]))).sort((a, b) => a - b)[Math.floor(count * 0.93)];
    };
    expect(longest(drawn('plain', 'bias').h, Math.max)).toBeLessThan(CRIMP * 1.04);
    expect(longest(drawn('knit', 'straight').h, (a, b) => LOOP.across * a + LOOP.up * b)).toBeLessThan(1.05);
    // The straight-line share agrees with the loop drawn in the knit figure.
    for (const wider of [0.1, 0.3, 0.6]) expect((1 - LOOP.across * (1 + wider)) / LOOP.up).toBeCloseTo(loopHeight(wider), 1);
  }, 60_000);
  it('stays whole when it is jerked about, and settles after', () => {
    const h = hang('knit', 'bias');
    h.grab(near(h, 0, -0.98));
    for (let i = 0; i < 90; i++) { h.pull(i % 2 ? 0.8 : -0.8, i % 3 ? -1.4 : 0.1, 0.05); h.run(1 / 60); }
    h.release();
    h.run(4);
    expect(h.sheet.at.every((x) => Math.abs(x) < 2)).toBe(true);
    expect(h.speed()).toBeLessThan(0.001);
  }, 60_000);
  it('says what the pull met', () => {
    expect(say('plain', { more: 0.034, angle: 1, weft: false, from: [0, 0, 0] })).toContain('along its warp');
    expect(say('denim', { more: 0.19, angle: 44, weft: false, from: [0, 0, 0] })).toContain('44°');
    expect(say('knit', { more: -0.1, angle: 0, weft: true, from: [0, 0, 0] })).toContain('slack');
  });
  it('can be pulled with the keyboard, and does not start at its goal', async () => {
    const f = FIGURES['pull-cloth'](context(), 'gives');
    let over = false;
    void f.done?.then(() => { over = true; });
    const sheet = f.node.querySelector('svg[tabindex]')!;
    sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(over).toBe(false);
  });
});
