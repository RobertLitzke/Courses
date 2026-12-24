// @vitest-environment happy-dom
// The slice of rock between polarizers (lesson 404): its colors against the
// Michel-Lévy chart, and its goal.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { crossed, encode, lag, lagColor, section, single, type Vec } from '../src/figures/slice-optics';
import { ROCKS } from '../src/figures/slice-plans';
import { grow, MINERALS } from '../src/figures/slice-rocks';
import { crystalAt, look } from '../src/figures/slice-view';
import { click, context, setSlider } from './helpers';

const X: Vec = [1, 0, 0], Y: Vec = [0, 1, 0], Z: Vec = [0, 0, 1];
const screen = (nm: number) => lagColor(nm).map((v) => 255 * encode(v));

describe('the interference colors', () => {
  it('puts quartz at 0.03 mm about 270 nm behind, a first-order white', () => {
    const nm = lag(MINERALS.quartz.most, 0.03);
    expect(nm).toBeCloseTo(270, 0);
    const c = screen(nm);
    expect(Math.min(...c)).toBeGreaterThan(225);
    expect(Math.max(...c) - Math.min(...c)).toBeLessThan(30);
  });
  it('runs black, gray, yellow, red, blue, green as on the Michel-Lévy chart', () => {
    expect(Math.max(...screen(0))).toBe(0);
    const [r1, g1, b1] = screen(400); // yellow
    expect(Math.min(r1, g1)).toBeGreaterThan(b1 + 80);
    const [r2, g2, b2] = screen(530); // first-order red, a magenta
    expect(Math.min(r2, b2)).toBeGreaterThan(g2 + 60);
    const [r3, , b3] = screen(650); // second-order blue
    expect(b3).toBeGreaterThan(r3 + 150);
    const [r4, g4, b4] = screen(800); // green
    expect(g4).toBeGreaterThan(Math.max(r4, b4));
    const pale = screen(3600);
    expect(Math.max(...pale) - Math.min(...pale)).toBeLessThan(60);
  });
  it('goes dark every quarter turn, with no change of color between', () => {
    const [c, one] = [lagColor(800), [1, 1, 1] as Vec];
    for (const d of [0, 90, 180, 270]) expect(Math.max(...crossed((d * Math.PI) / 180, c, one, one))).toBeLessThan(1e-9);
    const [a, b] = [crossed(Math.PI / 4, c, one, one), crossed(0.3, c, one, one)];
    expect(a[0]).toBeCloseTo(c[0], 9);
    expect(b[0] / b[1]).toBeCloseTo(a[0] / a[1], 9);
    expect(single(0.7, one, one)[0]).toBeCloseTo(1, 9);
  });
});

describe('a crystal cut by the slide', () => {
  it('splits light by the two indices that lie in the slide', () => {
    const n = MINERALS.olivine.n;
    expect(section(n, [X, Y, Z]).split).toBeCloseTo(n[1] - n[0], 6);
    const s = section(n, [X, Z, Y]);
    expect(s.split).toBeCloseTo(0.036, 6);
    expect(Math.abs(Math.sin(s.slow))).toBeCloseTo(1, 6); // slow along the direction of the largest index
  });
  it('splits nothing down the axis of quartz, nor anywhere in garnet', () => {
    expect(section(MINERALS.quartz.n, [X, Y, Z]).split).toBeCloseTo(0, 9);
    expect(section(MINERALS.garnet.n, [X, Z, Y]).split).toBeCloseTo(0, 9);
  });
});

describe('the rocks', () => {
  for (const r of ROCKS) it(`${r.name} keeps its glass and garnet black and lights the rest`, () => {
    const s = grow(r.plan(), 160, r.seed);
    let bright = 0;
    for (let i = 0; i < 900; i++) {
      const [x, y] = [((i % 30) + 0.5) / 15 - 1, (Math.floor(i / 30) + 0.5) / 15 - 1];
      const id = crystalAt(s, x, y, 0.5);
      if (id < 0) continue;
      const light = Math.max(...look(s, x, y, { turn: 0.5, thick: 0.05, sheet: -2, picked: -1 }));
      if (['garnet', 'glass', 'ore'].includes(s.crystals[id].kind)) expect(light).toBeLessThan(1e-6);
      else if (light > 0.1) bright++;
    }
    expect(bright).toBeGreaterThan(200);
    // Its gray mineral is short of color at the standard thickness and reaches it in a thick slice.
    expect(lag(MINERALS[r.gray].most, 0.03)).toBeLessThan(300);
    expect(lag(MINERALS[r.gray].most, 0.055)).toBeGreaterThan(440);
  });
});

describe('the figure', () => {
  it('is done when the polarizers are crossed and the slice is thick enough to color a gray mineral, not before', async () => {
    const calm = globalThis.matchMedia;
    globalThis.matchMedia = (() => ({ matches: true })) as unknown as typeof matchMedia;
    try {
      const h = FIGURES.slice(context(), 'color');
      let done = false;
      void h.done!.then(() => { done = true; });
      setSlider(h.node, 0, 0.055);
      await Promise.resolve();
      expect(done).toBe(false);
      setSlider(h.node, 0, 0.03);
      click(h.node, 'Cross the polarizers');
      await Promise.resolve();
      expect(done).toBe(false);
      setSlider(h.node, 0, 0.055);
      await expect(h.done).resolves.toBeUndefined();
    } finally { globalThis.matchMedia = calm; }
  });
});
