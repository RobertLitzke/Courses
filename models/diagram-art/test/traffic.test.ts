// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { traffic } from '../src/traffic';

describe('traffic', () => {
  it('keeps one element for each mark while it is there, and drops it when it goes', () => {
    const t = traffic();
    const [a, b] = [{}, {}];
    t.draw([{ key: a, x: 0, y: 5, angle: 0, color: '#123456' }, { key: b, x: 9, y: 5, color: '#123456' }]);
    const [first] = t.node.children;
    t.draw([{ key: a, x: 4.25, y: 5, angle: 0, color: '#123456', trail: 4 }]);
    expect(t.node.children.length).toBe(1);
    expect(t.node.children[0]).toBe(first);
    expect(first.getAttribute('transform')).toContain('translate(4.25 5.00)');
  });

  it('starts a waiting mark where it came from, not at its place', () => {
    const t = traffic();
    t.draw([{ key: 'w', x: 100, y: 0, from: [0, 0], color: '#123456' }]);
    const x = Number(t.node.children[0].getAttribute('transform')!.match(/-?[\d.]+/)![0]);
    expect(x).toBeLessThan(100);
  });
});
