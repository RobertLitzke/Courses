// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { axes } from '../src/axes';
import { smooth } from '../src/lines';
import { look } from '../src/look';
import { fade, mix, wander } from '../src/paint';
import { stage } from '../src/stage';
import { contrast } from '../src/tone';
import { span, words } from '../src/type';

describe('paint', () => {
  it('mixes palette colors and makes them see-through', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('rgba(128,128,128,1)');
    expect(mix('#000000', '#ffffff', 7)).toBe('rgba(255,255,255,1)');
    expect(fade('#3d7ea6', 0.4)).toBe('rgba(61,126,166,0.4)');
  });

  it('wanders the same way every time, smoothly, between -1 and 1', () => {
    const [a, b] = [wander(5, 30), wander(5, 30)];
    for (let x = -500; x < 500; x += 7) {
      expect(a(x)).toBe(b(x));
      expect(Math.abs(a(x))).toBeLessThanOrEqual(1);
      expect(Math.abs(a(x + 0.1) - a(x))).toBeLessThan(0.05);
    }
  });
});

describe('stage and type', () => {
  it('builds where there is no canvas to paint on, words first for a screen reader', () => {
    let painted = 0;
    const s = stage(400, 300, () => painted++);
    s.svg.append(words(10, 20, '6.4 km', { as: 'figure' }), span(0, 0, 10, 0));
    s.paint();
    s.flow();
    expect(painted).toBe(0);
    expect(s.node.querySelector('svg, canvas')).toBe(s.svg);
    expect(s.node.textContent).toBe('6.4 km');
  });
});

describe('a course\'s look', () => {
  const L = look({ paper: ['#faf4e8', '#f1e7d5'], dusk: ['#232a45', '#74392e'], ink: '#2b2118' });

  it('gives any palette color a shade that can be read on each ground', () => {
    for (const hex of ['#f7cf74', '#6fc3e6', '#c23a2b', '#2b2118', '#ffffff']) {
      for (const g of L.paper) expect(contrast(L.deep(hex), g)).toBeGreaterThanOrEqual(4.5);
      for (const g of L.dusk) expect(contrast(L.lit(hex), g)).toBeGreaterThanOrEqual(4.5);
    }
    expect(L.color.ink).toBe('#2b2118');
  });

  it('puts data where the axes say, on even and log scales', () => {
    const a = axes(L, { x: 50, y: 20, w: 300, h: 100, across: { from: 0, to: 10, marks: [0, 5, 10] }, up: { from: 10, to: 1000, marks: [10, [100, '100 ms'], 1000], log: true, name: 'time' } });
    expect([a.X(5), a.Y(100), a.Y(10)]).toEqual([200, 70, 120]);
    const words = a.ground.map((e) => e.textContent).join(' ');
    expect(words).toContain('100 ms');
    expect(words).toContain('1,000');
  });

  it('draws a smooth line through every point', () => {
    const d = smooth([[0, 0], [10, 20], [30, 5]]);
    for (const p of ['0.0,0.0', '10.0,20.0', '30.0,5.0']) expect(d).toContain(p);
  });
});
