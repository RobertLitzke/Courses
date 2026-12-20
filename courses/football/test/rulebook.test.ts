import { describe, expect, it } from 'vitest';
import { choiceValue, PASS_RULES, SCORING } from '../src/figures/rulebook';

describe('the rule-book figures', () => {
  it('weigh a kick against a touchdown with the year\'s values', () => {
    const of = (y: number) => SCORING.find((s) => s.year === y)!;
    // 1884: a field goal (5) outscores a bare touchdown (4) but not one with the goal after (6).
    expect(choiceValue(of(1884), 1, 1, 0)).toEqual({ kick: 5, go: 4 });
    expect(choiceValue(of(1884), 1, 1, 1)).toEqual({ kick: 5, go: 6 });
    expect(choiceValue(of(1912), 0.5, 0.5, 1).go).toBeGreaterThan(choiceValue(of(1912), 0.5, 0.5, 1).kick);
  });

  it('list the years in order', () => {
    for (const list of [SCORING, PASS_RULES]) for (let i = 1; i < list.length; i++) expect(list[i].year).toBeGreaterThan(list[i - 1].year);
  });
});
