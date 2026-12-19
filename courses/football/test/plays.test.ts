import { describe, expect, it } from 'vitest';
import { playProblems } from 'playboard/rules';
import { PLAYS } from '../src/plays';

describe('plays', () => {
  for (const [id, play] of Object.entries(PLAYS)) {
    it(`${id} is a legal play`, () => {
      expect(play.id).toBe(id);
      expect(playProblems(play)).toEqual([]);
    });
  }
});
