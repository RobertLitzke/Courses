// @vitest-environment happy-dom
// Every figure the lessons name builds, in both unit systems. Each lesson's
// own figures are tested in test/<lesson id>.test.ts.
import { describe, expect, it } from 'vitest';
import { isDiagram } from 'didactics/blocks';
import { FIGURES } from '../src/figures';
import { WRITTEN } from '../src/lessons';
import { context } from './helpers';

describe('figures', () => {
  for (const units of ['imperial', 'metric'] as const) {
    it(`all build (${units})`, () => {
      for (const l of WRITTEN) for (const p of l.parts) for (const b of p.blocks) {
        if (!isDiagram(b)) continue;
        const handle = FIGURES[b.id](context(units), b.goal, b.options);
        expect(handle.node, `${l.id}: ${b.id}`).toBeInstanceOf(HTMLElement);
      }
    });
  }

  it('a guess kept before the questions changed opens without a wrong verdict', async () => {
    const open = async (id: string, goal: string, kept: number) => {
      const node = FIGURES[id]({ ...context(), memo: { restored: false, kept, keep: () => {} } }, goal).node;
      await new Promise((r) => setTimeout(r, 0));
      return node;
    };
    // The guess is gone: an old one is let go.
    for (const [id, goal] of [['celilo-stair', 'end'], ['floods-discharge', 'flood'], ['tables-current', 'slack'], ['waves-ebb', 'break']]) {
      expect((await open(id, goal, 2)).textContent, id).not.toMatch(/Your guess/);
    }
    // The old right answer is still the right one, in the same place.
    for (const [id, goal, was] of [['gauge-section', 'storm', 2], ['gauge-rating', 'rating', 1]] as const) {
      const text = (await open(id, goal, was)).textContent;
      expect(text, id).toMatch(/Your guess/);
      expect(text, id).not.toMatch(/wrong/);
    }
    expect((await open('cedar-seep', 'double', 1)).querySelector('.chip.on')?.textContent).toBe('It about doubles');
    expect((await open('floods-dice', 'roll', 1)).querySelector('.chip.on')?.textContent).toBe('About a quarter of them');
  });

  it('each lesson names its own figures by its own id', () => {
    const own = Object.keys(FIGURES).filter((id) => id.includes('-') && WRITTEN.some((l) => id.startsWith(`${l.id}-`)));
    for (const id of own) expect(id).toMatch(/^[a-z]+-[a-z0-9-]+$/);
  });
});
