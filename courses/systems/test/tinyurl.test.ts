// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { collisionChance, dropCodes, evenChance, expectedPairs, keySpace, shortenerEstimate } from '../src/figures/tinyurl';
import { click, context, guess, returning } from './helpers';

describe('tinyurl: the numbers', () => {
  it('seven characters from 62 symbols make 3.5 trillion codes', () => {
    expect(keySpace(62, 7)).toBe(3_521_614_606_208);
  });

  it('an even chance of a repeat comes after about 2.2 million random codes', () => {
    const n = evenChance(keySpace(62, 7));
    expect(n / 1e6).toBeCloseTo(2.21, 1);
    expect(collisionChance(n, keySpace(62, 7))).toBeCloseTo(0.5, 2);
  });

  it('the birthday problem: 23 people, an even chance', () => {
    expect(collisionChance(23, 365)).toBeGreaterThan(0.5);
    expect(collisionChance(22, 365)).toBeLessThan(0.5);
  });

  it('six billion random codes make about five million repeats', () => {
    expect(expectedPairs(6e9, keySpace(62, 7)) / 1e6).toBeCloseTo(5.1, 1);
  });

  it('100 million links a month: 40 writes, 4,000 reads a second, 3 TB in five years', () => {
    const e = shortenerEstimate();
    expect(e.writes).toBeCloseTo(38.6, 1);
    expect(e.reads).toBeCloseTo(3858, -1);
    expect(e.rows).toBe(6e9);
    expect(e.bytes).toBe(3e12);
  });
});

// Run the figures by hand: everything is on screen, and frames come when pumped.
const frames: FrameRequestCallback[] = [];
let clock = 0;
globalThis.requestAnimationFrame = (cb) => frames.push(cb);
globalThis.IntersectionObserver = class {
  constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {}
  observe() { this.cb([{ isIntersecting: true }]); }
  disconnect() {}
} as unknown as typeof IntersectionObserver;
const pump = (seconds: number) => {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < seconds * 20; i++) {
    clock += 50;
    for (const f of frames.splice(0)) f(clock);
  }
};

describe('tinyurl: the figures', () => {
  it('a thousand codes clash with most of them still free', () => {
    const runs = Array.from({ length: 400 }, (_, i) => dropCodes(1000, i + 1).length).sort((a, b) => a - b);
    expect(runs[200]).toBeGreaterThan(evenChance(1000) - 6);
    expect(runs[200]).toBeLessThan(evenChance(1000) + 6);
    expect(runs[399]).toBeLessThan(200);
  });

  it('the keys figure is done once the codes have dropped to a clash', async () => {
    let done = false;
    const h = FIGURES['tinyurl-keys'](context(), 'guess');
    h.done!.then(() => (done = true));
    guess(h.node, 'Very little of it');
    await Promise.resolve();
    expect(done).toBe(false);
    pump(8);
    await Promise.resolve();
    expect(done).toBe(true);
    expect(h.node.textContent).toContain('already taken');
    expect(h.node.textContent).toContain('2.2 million');
  });

  it('a guess kept from the older question, which had a fourth option, keeps its verdict', async () => {
    for (const [kept, verdict] of [[1, 'right'], [3, 'wrong']] as const) {
      const h = FIGURES['tinyurl-keys'](returning(kept), 'guess');
      await Promise.resolve();
      expect(h.node.querySelector(`.fig-verdict.${verdict}`)).toBeTruthy();
      expect(h.node.textContent).not.toContain('undefined');
    }
  });

  it('the api still builds', () => {
    expect(FIGURES['tinyurl-api'](context()).node.textContent).toContain('301 Moved Permanently');
  });

  it('the flow is done once both paths are seen', async () => {
    let done = false;
    const h = FIGURES['tinyurl-flow'](context(), 'both');
    h.done!.then(() => (done = true));
    click(h.node, 'New links');
    await Promise.resolve();
    expect(done).toBe(true);
  });
});
