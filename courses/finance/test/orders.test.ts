// @vitest-environment happy-dom
// Every retirement as one land: the lesson's own numbers, and that the first ten years sort the failures.
import { describe, expect, it } from 'vitest';
import { cycle } from '../src/engine/history';
import { balances, emptyIn, inlets, lineUp, RETIREES, twinOf } from '../src/engine/orders';
import { FIGURES } from '../src/figures';
import { camera, DEEP, heightAt, lay, makeGround, TALL, touch } from '../src/figures/range-view';
import { context, setSlider } from './helpers';

const of = (y: number) => y - RETIREES[0].start;
const pathsAt = (rate: number) => RETIREES.map((r) => balances(r.returns, rate));

describe('the line of retirements', () => {
  it('agrees with the simulator the rest of the course runs on', () => {
    for (const rate of [0.035, 0.05]) {
      const mine = pathsAt(rate);
      cycle({ years: 30, rule: { kind: 'constant', rate }, stocks: 0.6 }, 1).forEach(({ path }, i) => {
        expect(emptyIn(mine[i])).toBe(path.ranOut + 1);
        if (path.ranOut < 0) expect(mine[i][30]).toBeCloseTo(path.balance[30], 9);
      });
    }
  });

  it('has the lesson’s numbers: 1965 to 1969 fail at 4 percent, 1969 in year 28 on 5.5 percent', () => {
    const p = pathsAt(0.04);
    expect(RETIREES.filter((_r, i) => emptyIn(p[i])).map((r) => r.start)).toEqual([1965, 1966, 1967, 1968, 1969]);
    expect(emptyIn(p[of(1969)])).toBe(28);
    expect(emptyIn(p[of(1966)])).toBe(25);
    expect(RETIREES[of(1969)].all).toBeCloseTo(0.055, 3);
    expect(RETIREES[of(1929)].all).toBeCloseTo(0.048, 3);
    expect(p[of(1929)][30]).toBeCloseTo(0.7, 1);
  });

  it('pairs 1969 with 1919: the same average, one empty and one with 2.5 times the start', () => {
    const p = pathsAt(0.04);
    const twin = twinOf(of(1969), p.map((b) => b[30]));
    expect(RETIREES[twin].start).toBe(1919);
    expect(p[twin][30]).toBeCloseTo(2.5, 1);
    expect(RETIREES[twin].early).toBeGreaterThan(0.12);
    expect(RETIREES[of(1969)].early).toBeLessThan(-0.02);
  });

  it('finds everyone a twin', () => {
    const ends = pathsAt(0.05).map((b) => b[30]);
    RETIREES.forEach((r, i) => expect(twinOf(i, ends), String(r.start)).toBeGreaterThanOrEqual(0));
  });

  it('gathers the failures at one end by the first ten years, not by the thirty-year average', () => {
    const p = pathsAt(0.05);
    const out = (i: number) => emptyIn(p[i]) > 0;
    const low = (o: 'all' | 'early') => lineUp(o).slice(0, 41).filter(out).length;
    expect(low('early')).toBe(28);
    expect(low('all')).toBeLessThan(22);
    expect(inlets(lineUp('all'), out)).toBeGreaterThan(15);
  });
});

describe('the land', () => {
  const p = pathsAt(0.04);
  const g = makeGround(RETIREES.length, 30);
  lay(g, p);
  it('passes through every balance', () => {
    for (const i of [0, 58, 95, 122]) for (const y of [0, 7, 30]) expect(heightAt(g, i / 122, y / 30)).toBeCloseTo(TALL * p[i][y], 5);
  });
  it('finds the ridge under a finger', () => {
    const view = camera(0, 400, 318, 200, 198);
    const slot = of(1961);
    const [x, y] = view.at([(slot / 122) * 2 - 1, heightAt(g, slot / 122, 0.6), 0.1 * DEEP]);
    expect((touch(g, view, x, y) ?? -1) * 122).toBeCloseTo(slot, 0);
  });
});

describe('the figure', () => {
  it('is done only when ten have sunk and the sea lies at one end', async () => {
    const fig = FIGURES.range(context(), 'coast');
    let done = false;
    void fig.done?.then(() => { done = true; });
    expect(fig.node.textContent).toContain('every one of 123 retirements lasted');
    setSlider(fig.node, 1, 2);
    await Promise.resolve();
    expect(done).toBe(false);
    setSlider(fig.node, 0, 0.05);
    expect(fig.node.textContent).toContain('Of the 41 lowest, 28 ran out, and only 4 of the other 82 did');
    await expect(fig.done).resolves.toBeUndefined();
  });
});
