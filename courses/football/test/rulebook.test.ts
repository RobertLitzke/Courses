// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { best, choiceValue, crossing, foul, PASS_RULES, SCORING } from '../src/figures/rulebook';

import { FIGURES } from '../src/figures';
import { charge } from '../src/figures/wedge-scene';
import { PLAYS } from '../src/plays';
import { context, setSlider } from './helpers';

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

  it('flip the better choice between 1884 and 1912 at the same odds', async () => {
    const of = (y: number) => SCORING.find((s) => s.year === y)!;
    expect(best(of(1884), 0.5, 0.4)).toBe('kick');
    expect(best(of(1912), 0.5, 0.4)).toBe('go');
    const h = FIGURES.scoring(context(), 'flip');
    setSlider(h.node, 1, 0.4);
    await expect(h.done).resolves.toBeUndefined();
  });

  it('judge a throw by where it crosses the line, not where it lands', () => {
    const of = (y: number) => PASS_RULES.find((r) => r.year === y)!;
    // Thrown from behind the center to a man ten yards wide: it crosses the line three yards out.
    const p = { from: [0, -5] as [number, number], to: [10, 12] as [number, number] };
    expect(crossing(p)).toBeCloseTo(2.94, 2);
    expect(foul(of(1906), p)).toBe('strip');
    expect(foul(of(1912), p)).toBeUndefined();
    expect(foul(of(1910), { ...p, to: [10, 21] })).toBe('ceiling');
    expect(foul(of(1910), { ...p, from: [0, -4] })).toBe('back');
  });
});

describe('the flying wedge', () => {
  it('arrives with far more momentum than Yale has', () => {
    const play = PLAYS['flying-wedge'];
    const harvard = 10 * charge(play, ['P', 'L1', 'R1', 'L2', 'R2', 'L3', 'R3', 'L4', 'R4', 'B'], 0.9, 1);
    const yale = 7 * charge(play, ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7'], 0.9, -1);
    expect(harvard / yale).toBeGreaterThan(2);
  });
});
