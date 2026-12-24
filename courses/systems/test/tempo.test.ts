// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { LEADER_DIES, raft } from '../src/figures/chubby';
import { recordAppend } from '../src/figures/chunks';
import { QUIET, tempo } from '../src/figures/tempo-art';

describe('how a timeline plays', () => {
  const lanes = ['client', 'master', 'a', 'p', 'b'].map((id) => ({ id }));
  const append = tempo({ messages: recordAppend(true).messages, lanes, tMax: 190, w: 400, h: 342 });
  const run = raft(LEADER_DIES);
  const election = tempo({ ...run, w: 400, h: 318 });

  it('time only runs forward, and the whole takes a few seconds', () => {
    for (const pts of [append, election]) {
      for (let i = 1; i < pts.length; i++) {
        expect(pts[i][0]).toBeGreaterThan(pts[i - 1][0]);
        expect(pts[i][1]).toBeGreaterThan(pts[i - 1][1]);
      }
      const total = pts[pts.length - 1][1];
      expect(total).toBeGreaterThan(4);
      expect(total).toBeLessThan(15);
    }
    expect(append[append.length - 1][0]).toBe(190);
  });

  it('a wait with nothing on its way is short', () => {
    // Between the last heartbeat and the first election nothing is sent for 120 ms.
    const at = (t: number) => {
      const i = Math.max(1, election.findIndex(([x]) => x >= t));
      const [[a, s], [b, e]] = [election[i - 1], election[i]];
      return s + ((e - s) * (t - a)) / (b - a);
    };
    expect(at(515) - at(370)).toBeLessThanOrEqual(QUIET + 0.01);
  });
});
