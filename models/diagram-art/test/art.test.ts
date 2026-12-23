// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fade, mix, wander } from '../src/paint';
import { stage } from '../src/stage';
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
