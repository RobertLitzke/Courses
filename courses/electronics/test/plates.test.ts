// @vitest-environment happy-dom
// The field guide's plates (src/plates.ts): every plate a lesson gives is
// well formed, names a drawing the course has, and draws.
import { describe, expect, it } from 'vitest';
import { lessonShapeProblems } from 'didactics/blocks';
import { PLATES } from '../src/plates';
import { isWritten, LESSONS } from '../src/core/lessons';

const WRITTEN = LESSONS.filter(isWritten);

describe('field guide plates', () => {
  const plated = WRITTEN.filter((l) => l.plate);
  it('has plates to check', () => expect(plated.length).toBeGreaterThan(0));
  it('draws every plate', () => {
    for (const l of plated) {
      expect(lessonShapeProblems(l, l.id)).toEqual([]);
      const draw = PLATES[l.plate!.draw];
      expect(draw, `${l.id}: ${l.plate!.draw}`).toBeDefined();
      const node = draw(l.plate!.options ?? {});
      expect(node.querySelector('svg') ?? node, l.id).toBeTruthy();
      expect(l.plate!.keep.length, l.id).toBeGreaterThanOrEqual(2);
      expect(l.plate!.keep.length, l.id).toBeLessThanOrEqual(4);
    }
  });
});
