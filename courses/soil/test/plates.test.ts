// @vitest-environment happy-dom
// The field guide's plates (src/plates.ts): every plate a lesson gives is
// well formed, names a drawing the course has, and draws.
import { describe, expect, it } from 'vitest';
import { lessonShapeProblems } from 'didactics/blocks';
import { PLATES } from '../src/plates';
import { isWritten, LESSONS } from '../src/core/lessons';

describe('field guide plates', () => {
  const written = LESSONS.filter(isWritten);
  const plated = written.filter((l) => l.plate);
  it('gives every written lesson a plate', () => expect(written.filter((l) => !l.plate).map((l) => l.id)).toEqual([]));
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
