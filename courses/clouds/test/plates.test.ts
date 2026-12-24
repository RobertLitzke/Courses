// @vitest-environment happy-dom
// The field guide's plates (src/plates.ts): every plate a lesson gives is
// well formed, names a drawing the course has, and draws.
import { beforeAll, describe, expect, it } from 'vitest';
import { lessonShapeProblems } from 'didactics/blocks';
import { PLATES } from '../src/plates';
import { LESSONS } from '../src/core/lessons';

beforeAll(() => {
  // happy-dom has no IntersectionObserver; figures only need it to start animating.
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  } as unknown as typeof IntersectionObserver;
});

describe('field guide plates', () => {
  it('gives every lesson a plate', () => expect(LESSONS.filter((l) => !l.plate).map((l) => l.id)).toEqual([]));
  it('draws every plate', () => {
    for (const l of LESSONS) {
      expect(lessonShapeProblems(l, l.id)).toEqual([]);
      const draw = PLATES[l.plate!.draw];
      expect(draw, `${l.id}: ${l.plate!.draw}`).toBeDefined();
      const node = draw(l.plate!.options ?? {});
      expect(node.querySelector('svg') ?? node, l.id).toBeTruthy();
      expect(l.plate!.keep.length, l.id).toBeGreaterThanOrEqual(2);
      expect(l.plate!.keep.length, l.id).toBeLessThanOrEqual(4);
    }
  });
  it('gives each drawing ids of its own', () => {
    const a = PLATES.sky({ rows: [{ sky: { genus: 'cirrostratus', sun: 'halo' }, name: 'x' }] });
    const b = PLATES.sky({ rows: [{ sky: { genus: 'cirrostratus', sun: 'halo' }, name: 'x' }] });
    const ids = (n: Element) => [...n.querySelectorAll('[id]')].map((e) => e.id);
    expect(ids(a).length).toBeGreaterThan(0);
    expect(ids(a).filter((id) => ids(b).includes(id))).toEqual([]);
  });
});
