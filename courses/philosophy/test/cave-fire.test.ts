// @vitest-environment happy-dom
// The cave's two shadows (figure two-shadows): the light against plain geometry, and the match.
import { describe, expect, it, vi } from 'vitest';
import { FIGURES } from '../src/figures';
import { FIRE, HORSE, inside, larger, match, ODDS, outside, PART, REACH, shaded, SIDES, taper } from '../src/figures/cave-fire';
import { glare, onto, viewAt } from '../src/figures/cave-fire-view';
import { click, context, setSlider } from './helpers';

const still = { walk: 0, turn: 0 };

describe('shadows from the fire', () => {
  it('a taper with equal ends is a round-ended rod', () => {
    expect(taper([0.5, 0.3, 0], [0, 0, 0.1, 1, 0, 0.1])).toBeCloseTo(0.2, 6);
    expect(taper([-0.3, 0, 0.4], [0, 0, 0.1, 1, 0, 0.1])).toBeCloseTo(0.4, 6);
  });

  it('a shadow is larger than its thing by the ratio of the distances from the fire', () => {
    // Similar triangles: 8 m from fire to wall over 3.4 m from fire to horse.
    expect(larger(1)).toBeCloseTo(8 / 3.4, 1);
    expect(larger(0.5)).toBeCloseTo(2 * larger(1), 6);
  });

  it('places turn into a thing’s own coordinates and back', () => {
    const s = { walk: 0.17, turn: 0.6 };
    for (const h of [HORSE, ...ODDS]) {
      const q = inside(outside([0.12, 0.3, -0.05], 1, h, s), 1, h, s);
      [0.12, 0.3, -0.05].forEach((v, i) => expect(q[i]).toBeCloseTo(v, 9));
    }
  });

  it('the odds and ends stand far apart, yet a horse’s shadow and theirs match to within a few percent', () => {
    const z = ODDS.map((h) => outside([0, 0.3, 0], SIDES.odds, h, still)[2]);
    expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(1.5);
    expect(match(still)).toBeGreaterThan(0.93);
    expect(Object.keys(PART).every((k) => ODDS.some((h) => (h.parts as string[]).includes(k)))).toBe(true);
  });

  it('a short walk or a turn tells them apart', () => {
    // Walked, the clay horse's shadow moves whole, 2.35 times as far; the other comes to pieces.
    expect(match({ walk: 0.25, turn: 0 })).toBeLessThan(0.65);
    expect(match({ walk: 0, turn: Math.PI / 2 })).toBeLessThan(0.65);
    expect(shaded(-0.9, 1.9, 'horse', still)).toBe(shaded(-0.9 + 0.2 * (FIRE[2] / REACH), 1.9, 'horse', { walk: 0.2, turn: 0 }));
  });
});

describe('two-shadows', () => {
  it('the eyes meet the wall first, then the fire, then the wall again from behind', () => {
    expect(glare(viewAt(0), FIRE)).toBe(0);
    expect(glare(viewAt(0.44), FIRE)).toBeGreaterThan(0.95);
    expect(onto(viewAt(0), FIRE)[2]).toBeLessThan(0);
    expect(onto(viewAt(1), [-0.9, 1.9, 0])[2]).toBeGreaterThan(5);
  });

  it('is done once the reader has walked round, and not by moving the carriers', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    const f = FIGURES['two-shadows'](context(), 'seen');
    let done = false;
    void f.done!.then(() => { done = true; });
    setSlider(f.node, 0, 0.2);
    await Promise.resolve();
    expect(f.node.textContent).toContain('walked 20 cm');
    expect(done).toBe(false);
    click(f.node, 'Break the chain');
    click(f.node, 'Turn around');
    expect(f.node.textContent).toContain('The fire dazzles');
    click(f.node, 'Walk around behind');
    await Promise.resolve();
    expect(done).toBe(true);
    setSlider(f.node, 0, 0);
    click(f.node, 'Back to the seat');
    expect(f.node.textContent).toContain('opinion');
    vi.unstubAllGlobals();
  });
});
