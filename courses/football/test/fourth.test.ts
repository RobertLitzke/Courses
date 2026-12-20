import { describe, expect, it } from 'vitest';
import { CONVERT, ep, fourthDown, spot } from '../src/figures/fourth';

describe('the fourth-down chart', () => {
  it('values the field the way the play-by-play does', () => {
    expect(ep(1)).toBeGreaterThan(5);
    expect(ep(99)).toBeLessThan(0);
    for (let d = 1; d < CONVERT.length; d++) expect(CONVERT[d]).toBeLessThanOrEqual(CONVERT[d - 1]);
  });

  it('finds each choice best somewhere', () => {
    const best = (toGoal: number, toGo: number) => {
      const v = fourthDown(toGoal, toGo);
      return (['go', 'fg', 'punt'] as const).filter((c) => v[c] !== undefined).reduce((a, b) => (fourthDown(toGoal, toGo)[b]! > fourthDown(toGoal, toGo)[a]! ? b : a));
    };
    expect(best(50, 1)).toBe('go');
    expect(best(80, 10)).toBe('punt');
    expect(best(25, 9)).toBe('fg');
    // Belichick's call: fourth and 2 from his own 28 is worth more than the punt.
    const b = fourthDown(72, 2);
    expect(b.go).toBeGreaterThan(b.punt!);
  });

  it('names the spot', () => {
    expect(spot(72)).toBe('your own 28');
    expect(spot(50)).toBe('midfield');
    expect(spot(30)).toBe("the opponent's 30");
  });
});
