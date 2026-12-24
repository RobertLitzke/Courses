// The fungus behind lesson 9's soil window: how fast it grows, how a flow
// divides in it, how near its cords come to the shortest net, and what a cut does.
import { describe, expect, it } from 'vitest';
import { ROOTS, STONES, TOP } from '../src/figures/trade-art';
import { settle, spanning } from '../src/figures/trade-flow';
import { CM, CORD, makeNet } from '../src/figures/trade-sim';

const PLACES = [[86, 268], [196, 344], [322, 330]] as const;
const net = (seed: number, crumbs: readonly (readonly [number, number])[] = PLACES) => {
  const n = makeNet({ w: 400, h: 424, top: TOP, roots: ROOTS, stones: STONES, seed });
  for (const [x, y] of crumbs) expect(n.put(x, y)).toBe(true);
  return n;
};

describe('the soil window', () => {
  it('divides a flow as Kirchhoff has it: two ways side by side, one twice as easy, take 2/3 and 1/3', () => {
    // Forks: 0 is the root, 1 the crumb, 2 a point on the second way (two pieces of conductance 2 make 1).
    const [p, q, hold] = [Int32Array.of(0, 0, 2), Int32Array.of(1, 2, 1), Float64Array.of(2, 2, 2)];
    const u = new Float64Array(3);
    settle(u, 1, Uint8Array.of(1, 0, 0), Float64Array.of(4, 4, 4), p, q, hold, 40);
    expect(hold[0] * u[1]).toBeCloseTo(2 / 3);
    expect(hold[1] * u[2]).toBeCloseTo(1 / 3);
  });

  it('measures the shortest net: three sides of a square', () => {
    expect(spanning([[0, 0]], [[10, 10], [10, 0], [0, 10]]).length).toBeCloseTo(30);
  });

  it('spreads at 2 to 4 mm a day', () => {
    const n = net(21, []);
    const front = () => Math.max(...n.x.map((_, i) => n.y[i] - 146)) / CM;
    n.step(10);
    const early = front();
    n.step(15);
    const pace = ((front() - early) * 10) / 15;
    expect(pace).toBeGreaterThan(2);
    expect(pace).toBeLessThan(4);
  });

  it('thins from meters of thread to cords close to the shortest net, for any fan', () => {
    for (const seed of [21, 17, 15, 13]) {
      const n = net(seed);
      n.step(90);
      expect(n.crumbs.every((c) => c.served)).toBe(true);
      expect(n.threads()).toBeGreaterThan(1000);
      const over = n.cords() / (n.shortest().length / CM);
      expect(over).toBeGreaterThan(0.85); // branch points between crumbs can beat straight lines from crumb to crumb, a little
      expect(over).toBeLessThan(1.5);
    }
  }, 30_000);

  it('routes round a cut: another thread swells where none was a cord', () => {
    const n = net(21);
    n.step(80);
    const thin = n.wide.map((w) => w < 0.02);
    expect(n.cut(165, 205, 250, 205)).toBeGreaterThan(1);
    n.step(14);
    expect(n.crumbs.every((c) => c.served)).toBe(true);
    expect(n.wide.some((w, i) => thin[i] && n.alive[i] && w > 1)).toBe(true);
    for (let i = 0; i < n.a.length; i++) if (n.alive[i] && n.wide[i] > CORD) expect(Number.isFinite(n.carry[i])).toBe(true);
  });

  it('a crumb taken away loses its cord', () => {
    const n = net(21);
    n.step(80);
    const before = n.cords();
    n.take(0);
    n.step(20);
    expect(n.cords()).toBeLessThan(before - 4);
  });
});
