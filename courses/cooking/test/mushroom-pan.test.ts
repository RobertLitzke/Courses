// @vitest-environment happy-dom
// Lesson 10's showpiece: the pan of mushroom slices cooked one by one.
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/figures';
import { BURNT, browning, GOLD, JUICE, makePan, N, slice } from '../src/figures/pan-heat';
import { project, unproject } from '../src/figures/pan-mesh';
import { makeHeap, MOST, type Heap } from '../src/figures/pan-pieces';
import { golden } from '../src/figures/mushroom-pan';
import { click, context } from './helpers';

const spread = (h: Heap) => {
  h.list.forEach((p, i) => { const r = 9.6 * Math.sqrt((i + 0.4) / h.list.length); [p.x, p.y, p.live] = [r * Math.cos(i * 2.4), r * Math.sin(i * 2.4), 0.3]; });
  for (let i = 0; i < 40; i++) h.settle(0.05);
};
const heapOf = (n: number, loose: boolean) => {
  const h = makeHeap();
  h.add(n);
  for (let i = 0; i < 60; i++) h.settle(0.05);
  if (loose) spread(h);
  return h;
};
const ready = (h: Heap) => h.list.filter((p) => { const b = p.faces[p.down].brown; return b >= GOLD && b < BURNT; }).length;

describe('the heat of the pan', () => {
  it('browns about twice as fast each 10 °C, and dozens of times faster at 160 °C than at 120 °C', () => {
    expect(browning(165) / browning(155)).toBeCloseTo(2, 1);
    expect(browning(160) / browning(120)).toBeGreaterThan(20);
  });
  it('boils away 40 to 50 g of standing water a minute on 1.8 kW, near 100 °C (2.26 MJ/kg)', () => {
    const p = makePan(110);
    for (let i = 0; i < N * N; i++) if (p.on[i]) p.water[i] = 4;
    p.run(60, 1800, []);
    const was = p.pool();
    p.run(60, 1800, []);
    expect(was - p.pool()).toBeGreaterThan(38);
    expect(was - p.pool()).toBeLessThan(50);
    expect(p.mean()).toBeLessThan(115);
  });
  it('keeps a wet face at 100 °C or below, and lets a dry one climb', () => {
    const p = makePan(205);
    const s = slice();
    p.run(40, 1200, [s]);
    expect(s.faces[0].temp).toBeLessThanOrEqual(100.5);
    expect(s.faces[0].brown).toBeLessThan(0.05);
    p.run(120, 1200, [s]);
    expect(s.juice).toBeLessThan(0.3 * JUICE);
    expect(s.faces[0].temp).toBeGreaterThan(140);
    expect(s.faces[1].brown).toBe(0);
  });
  it('turns a loose layer golden in 4 to 6 minutes, and leaves a heap stewing in its juice', () => {
    const loose = heapOf(24, true);
    const a = makePan(205);
    a.run(200, 1200, loose.list);
    expect(ready(loose)).toBe(0);
    let most = 0;
    for (let i = 0; i < 16; i++) { a.run(10, 1200, loose.list); most = Math.max(most, ready(loose)); }
    expect(most).toBeGreaterThanOrEqual(20);
    const heaped = heapOf(48, false);
    const b = makePan(205);
    b.run(160, 1200, heaped.list);
    expect(b.pool()).toBeGreaterThan(40);
    expect(b.mean()).toBeLessThan(140);
    b.run(200, 1200, heaped.list);
    expect(ready(heaped)).toBe(0);
  }, 30_000);
});

describe('the slices', () => {
  it('stay in the pan, lie flat when spread and off the metal when heaped', () => {
    const heaped = heapOf(MOST, false);
    expect(heaped.list).toHaveLength(MOST);
    expect(heaped.list.every((p) => Math.hypot(p.x, p.y) < 11)).toBe(true);
    expect(heaped.list.filter((p) => p.touch < 0.4).length).toBeGreaterThan(20);
    expect(heapOf(20, true).list.every((p) => p.touch > 0.6)).toBe(true);
  });
  it('show the other face when turned', () => {
    const h = heapOf(3, true);
    const was = h.list.map((p) => p.down);
    const all = [...h.list];
    h.turnAll();
    for (let i = 0; i < 20; i++) h.settle(0.05);
    expect(all.every((p, i) => p.down === 1 - was[i])).toBe(true);
  });
  it('are found again under the finger', () => {
    const [x, y] = unproject(...project(5, -7, 1), 1);
    expect(x).toBeCloseTo(5, 5);
    expect(y).toBeCloseTo(-7, 5);
  });
});

describe('the figure', () => {
  it('does not count a slice as golden when its other side is burnt', () => {
    const [p] = heapOf(1, true).list;
    p.faces[1 - p.down].brown = GOLD;
    expect(golden(p)).toBe(true);
    p.faces[p.down].brown = BURNT;
    expect(golden(p)).toBe(false);
  });
  it('opens unfinished, takes handfuls until the pan is full, and starts over', () => {
    const h = FIGURES['mushroom-pan'](context(), 'golden');
    const said = () => h.node.querySelector('.fig-readout')!.textContent!;
    expect(said()).toContain('Eight cold slices');
    for (let i = 0; i < 6; i++) click(h.node, 'Add a handful');
    expect(h.node.textContent).toContain(`${MOST} slices`);
    expect([...h.node.querySelectorAll('button')].find((b) => b.textContent === 'Add a handful')!.disabled).toBe(true);
    click(h.node, 'Start over');
    expect(said()).toContain('Eight cold slices');
  });
});
