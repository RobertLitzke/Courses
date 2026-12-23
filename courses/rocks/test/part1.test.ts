// @vitest-environment happy-dom
// Part I's figures: the models against known numbers, and each goal reachable.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { diamondBlock, graphiteBlock, graphiteSlide } from '../src/figures/lattice';
import { scratchMark } from '../src/figures/scratch';
import { apart } from '../src/figures/double';
import { bondsOf, network } from '../src/figures/order';
import { boxEdges, cleave } from '../src/figures/cleave';
import { bands, colourName } from '../src/figures/chromium';
import { washedOut } from '../src/figures/pan';
import { click, context, guess, setSlider } from './helpers';

describe('the lattice', () => {
  const bondsPerAtom = (m: { atoms: { at: number[] }[]; bonds: { a: number; b: number }[] }) => {
    const n = m.atoms.map(() => 0);
    for (const b of m.bonds) { n[b.a]++; n[b.b]++; }
    return m.atoms.map((a, i) => ({ at: a.at, n: n[i] })).filter(({ at }) => Math.hypot(at[0], at[2]) < 1.6 && Math.abs(at[1]) < 1.9).map((x) => x.n);
  };
  it('joins every inner diamond atom to four others, and graphite to three in its own sheet', () => {
    const [d, g] = [bondsPerAtom(diamondBlock()), bondsPerAtom(graphiteBlock())];
    expect(d.length).toBeGreaterThan(5);
    expect(new Set(d)).toEqual(new Set([4]));
    expect(g.length).toBeGreaterThan(5);
    expect(new Set(g)).toEqual(new Set([3]));
    const m = graphiteBlock();
    for (const b of m.bonds) expect(m.atoms[b.a].sheet).toBe(m.atoms[b.b].sheet);
    for (const [a, b] of m.weak) expect(m.atoms[b].sheet - m.atoms[a].sheet).toBe(1);
  });
  it('slides graphite only once the push beats the weak bonds', () => {
    expect(graphiteSlide(1, 3)).toBe(0);
    expect(graphiteSlide(3, 3)).toBeGreaterThan(graphiteSlide(3, 1));
  });
  it('is done once the push has gone all the way', async () => {
    const h = FIGURES.lattice(context(), 'compare', { mode: 'carbon' });
    setSlider(h.node, 0, 4);
    setSlider(h.node, 0, 10);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the crystal and the glass', () => {
  it('gives the crystal rings of six only, and the glass several sizes with bonds as long', () => {
    const [q, o] = [network(176, 160, 21, 0, 3), network(176, 160, 21, 0.42, 8)];
    expect(new Set(q.rings.map((r) => r.length))).toEqual(new Set([6]));
    expect(new Set(o.rings.map((r) => r.length)).size).toBeGreaterThan(2);
    for (const [a, b] of bondsOf(o)) {
      const len = Math.hypot(o.at[a][0] - o.at[b][0], o.at[a][1] - o.at[b][1]);
      expect(len).toBeGreaterThan(21 * 0.7);
      expect(len).toBeLessThan(21 * 1.3);
    }
  });
});

describe('double refraction', () => {
  it('sets the images about a ninth of the thickness apart', () => {
    expect(apart(3)).toBeCloseTo(3.26, 1);
  });
  it('is done after a turn', async () => {
    const h = FIGURES.double(context(), 'turn');
    for (let a = 0; a < 360; a += 45) setSlider(h.node, 0, a);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the scratch test', () => {
  it('marks the softer of two, and calls a near tie a draw', () => {
    expect(scratchMark('steel', 3)).toEqual({ mark: 'groove', on: 'stone' });
    expect(scratchMark('steel', 7)).toEqual({ mark: 'trail', on: 'stone' });
    expect(scratchMark('nail', 7).mark).toBe('none');
    expect(scratchMark('glass', 7)).toEqual({ mark: 'groove', on: 'glass' });
    expect(scratchMark('glass', 3)).toEqual({ mark: 'trail', on: 'glass' });
    expect(scratchMark('steel', 5).mark).toBe('faint');
  });
  it('is done after a trail is wiped and a groove seen', async () => {
    const h = FIGURES.scratch(context(), 'wipe');
    guess(h.node, 'Steel worn off onto the quartz');
    click(h.node, 'Wipe the line');
    setSlider(h.node, 0, 3);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('cleavage', () => {
  it('gives calcite faces that meet at 105 and 75 degrees, and rock salt square ones', () => {
    const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const between = (deg: number) => {
      const [a, b, c] = boxEdges(deg);
      const [m, n] = [cross(a, b), cross(b, c)];
      const cos = (m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / (Math.hypot(...m) * Math.hypot(...n));
      return (Math.acos(cos) * 180) / Math.PI;
    };
    expect(between(101.9)).toBeCloseTo(75, 0);
    expect(between(90)).toBeCloseTo(90, 5);
  });
  it('splits the biggest piece into two that fill it', () => {
    const one = [{ u0: 0, u1: 1, v0: 0, v1: 1 }];
    const two = cleave(one, 0.5, true);
    expect(two).toHaveLength(2);
    expect(two.reduce((a, p) => a + (p.u1 - p.u0) * (p.v1 - p.v0), 0)).toBeCloseTo(1);
  });
  it('is done after calcite twice and quartz once', async () => {
    const h = FIGURES.cleave(context(), 'cleave');
    click(h.node, 'Strike it');
    click(h.node, 'Strike again');
    click(h.node, 'Quartz');
    click(h.node, 'Strike it');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('chromium colour', () => {
  it('puts the bands where ruby and emerald have them', () => {
    expect(bands(1)[0]).toBe(555);
    expect(bands(0)[0]).toBe(610);
  });
  it('looks red with a strong field and green with a weak one', () => {
    expect(colourName(1)).toBe('red');
    expect(colourName(0)).toBe('green');
    expect(colourName(0.5)).toBe('between');
  });
  it('is done once both have been seen', async () => {
    const h = FIGURES.chromium(context(), 'both');
    setSlider(h.node, 0, 1);
    setSlider(h.node, 0, 0);
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the streak plate', () => {
  it('is done after three minerals, one with no streak', async () => {
    const h = FIGURES.streak(context(), 'rub');
    guess(h.node, 'Red-brown');
    click(h.node, 'pyrite');
    click(h.node, 'Rub it on the plate');
    click(h.node, 'quartz');
    click(h.node, 'Rub it on the plate');
    await expect(h.done).resolves.toBeUndefined();
  });
});

describe('the gold pan', () => {
  it('washes out light grains before heavy ones', () => {
    const quartz = { sg: 2.65, flat: false };
    const mica = { sg: 2.9, flat: true };
    const gold = { sg: 17, flat: true };
    expect(washedOut(mica, 2)).toBe(true);
    expect(washedOut(quartz, 2)).toBe(false);
    expect(washedOut(quartz, 3)).toBe(true);
    expect(washedOut(gold, 9)).toBe(false);
    expect(washedOut(gold, 10)).toBe(true);
  });
  it('is done with only heavy grains and gold left', async () => {
    const h = FIGURES.pan(context(), 'pan');
    guess(h.node, 'The grains heaviest for their size');
    setSlider(h.node, 0, 4);
    await expect(h.done).resolves.toBeUndefined();
  });
});
